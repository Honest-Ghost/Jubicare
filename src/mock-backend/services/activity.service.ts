/** Activities (CO-08/CO-09, AD-15): counsellors keep drafts; admins see submitted only. */
import type { ActivityType } from '@contracts/options';
import type {
  ActivityCreate,
  ActivityListQuery,
  ActivityRow as ActivityDto,
  ActivityUpdate,
} from '@contracts/schemas/field-ops';
import type { JubicareDb } from '../db';
import type { ActivityRow } from '../db-types';
import { forbidden, invalidState, must, notFound } from '../lib/errors';
import { matchesQuery, toId, toStr } from '../lib/text';
import { inScope, requireStaff, type AuthContext } from './auth-context';
import { claimAttachments, photosOf } from './files';
import { Lookups } from './lookups';

async function toDtos(db: JubicareDb, rows: ActivityRow[]): Promise<ActivityDto[]> {
  const lk = await Lookups.load(db);
  return Promise.all(
    rows.map(async (a) => ({
      id: toStr(a.id),
      type: a.type as ActivityType,
      topic: a.topic,
      venue: a.venue ?? null,
      activityDate: a.activityDate,
      villageId: toStr(a.villageId),
      villageName: lk.villageName(a.villageId),
      districtName: lk.districtName(a.districtId),
      stateName: lk.stateName(a.stateId),
      totalMale: a.totalMale,
      totalFemale: a.totalFemale,
      status: a.status,
      createdByName: lk.staffName(a.createdBy) ?? '',
      photos: await photosOf(db, 'activityId', a.id),
    })),
  );
}

/** RULE: ADMIN sees SUBMITTED activities only; a COUNSELLOR sees their own, drafts included. */
async function visibleActivities(db: JubicareDb, auth: AuthContext): Promise<ActivityRow[]> {
  if (auth.user.role === 'ADMIN')
    return (await db.activities.where('status').equals('SUBMITTED').toArray()).filter(
      (a) => a.partnerId === auth.partner.id,
    );
  return db.activities.where('createdBy').equals(requireStaff(auth).id).toArray();
}

export async function listActivities(
  db: JubicareDb,
  auth: AuthContext,
  q: ActivityListQuery,
): Promise<ActivityDto[]> {
  const rows = (await visibleActivities(db, auth))
    .filter(
      (a) =>
        (!q.stateId || a.stateId === toId(q.stateId)) &&
        (!q.districtId || a.districtId === toId(q.districtId)) &&
        (!q.status || a.status === q.status) &&
        matchesQuery(q.q, a.topic),
    )
    .sort((a, b) => b.activityDate.localeCompare(a.activityDate) || b.id - a.id);
  return toDtos(db, rows);
}

export async function activityDetail(
  db: JubicareDb,
  auth: AuthContext,
  id: number,
): Promise<ActivityDto> {
  const row = (await visibleActivities(db, auth)).find((a) => a.id === id);
  if (!row) throw notFound('Activity');
  return (await toDtos(db, [row]))[0] as ActivityDto;
}

async function villageGeo(
  db: JubicareDb,
  auth: AuthContext,
  villageId: string,
): Promise<Pick<ActivityRow, 'villageId' | 'districtId' | 'stateId'>> {
  const v = must(await db.villages.get(toId(villageId)), 'Village');
  if (!inScope(auth, v.id)) throw forbidden('This village is outside your area.');
  return { villageId: v.id, districtId: v.districtId, stateId: v.stateId };
}

/** RULE: The activity date is today; status DRAFT keeps it private, SUBMITTED publishes it to AD-15. */
export async function createActivity(
  db: JubicareDb,
  auth: AuthContext,
  body: ActivityCreate,
): Promise<ActivityDto> {
  const staff = requireStaff(auth);
  const id = await db.activities.add({
    partnerId: auth.partner.id,
    createdBy: staff.id,
    type: body.type,
    topic: body.topic,
    venue: body.venue?.trim() || null,
    activityDate: body.activityDate ?? auth.today,
    ...(await villageGeo(db, auth, body.villageId)),
    totalMale: body.totalMale,
    totalFemale: body.totalFemale,
    status: body.status,
    createdAt: new Date().toISOString(),
  });
  await claimAttachments(db, auth, body.photoIds, { activityId: id });
  return activityDetail(db, auth, id);
}

/** RULE: Only the author can edit, and only while the activity is a DRAFT. */
export async function updateActivity(
  db: JubicareDb,
  auth: AuthContext,
  id: number,
  body: ActivityUpdate,
): Promise<ActivityDto> {
  const staff = requireStaff(auth);
  const row = await db.activities.get(id);
  if (!row || row.createdBy !== staff.id) throw notFound('Activity');
  if (row.status !== 'DRAFT') throw invalidState('A submitted activity can no longer be edited.');
  const { photoIds, villageId, ...rest } = body;
  await db.activities.update(id, {
    ...rest,
    venue: rest.venue === undefined ? row.venue : rest.venue?.trim() || null,
    activityDate: rest.activityDate ?? row.activityDate,
    ...(villageId ? await villageGeo(db, auth, villageId) : {}),
  });
  if (photoIds) {
    const current = await db.attachments.where('activityId').equals(id).toArray();
    await Promise.all(
      current
        .filter((a) => !photoIds.includes(toStr(a.id)))
        .map((a) => db.attachments.update(a.id, { activityId: null })),
    );
    await claimAttachments(db, auth, photoIds, { activityId: id });
  }
  return activityDetail(db, auth, id);
}
