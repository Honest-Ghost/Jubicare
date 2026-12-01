/** "My Attendance" self check-in (old-app parity): one per user per business day. */
import type { CheckIn, CheckInCreate } from '@contracts/schemas/field-ops';
import type { JubicareDb } from '../db';
import type { StaffCheckinRow } from '../db-types';
import { conflict, validationError } from '../lib/errors';
import { toId, toStr } from '../lib/text';
import { requireStaff, type AuthContext } from './auth-context';
import { fileRef } from './files';

const toDto = (r: StaffCheckinRow): CheckIn => ({
  id: toStr(r.id),
  date: r.checkDate,
  checkedInAt: r.checkedInAt,
  photo: r.photoAttachmentId === null ? null : fileRef(r.photoAttachmentId),
  latitude: r.latitude,
  longitude: r.longitude,
});

export async function listCheckIns(db: JubicareDb, auth: AuthContext) {
  const rows = (await db.staffCheckins.where('userId').equals(auth.user.id).toArray()).sort(
    (a, b) => b.checkDate.localeCompare(a.checkDate) || b.id - a.id,
  );
  return {
    rows: rows.map(toDto),
    meta: { today: auth.today, checkedInToday: rows.some((r) => r.checkDate === auth.today) },
  };
}

export async function checkIn(db: JubicareDb, auth: AuthContext, body: CheckInCreate) {
  requireStaff(auth);
  const dup = await db.staffCheckins
    .where('[userId+checkDate]')
    .equals([auth.user.id, auth.today])
    .first();
  if (dup) throw conflict('You have already checked in today.');
  const photo = await db.attachments.get(toId(body.photoId));
  if (!photo || photo.partnerId !== auth.partner.id || photo.uploadedBy !== auth.user.id)
    throw validationError([
      { field: 'photoId', message: 'The selfie could not be found. Please retake it.' },
    ]);
  const id = await db.staffCheckins.add({
    partnerId: auth.partner.id,
    userId: auth.user.id,
    checkDate: auth.today,
    checkedInAt: new Date().toISOString(),
    photoAttachmentId: photo.id,
    latitude: body.latitude ?? null,
    longitude: body.longitude ?? null,
  } as StaffCheckinRow);
  return toDto((await db.staffCheckins.get(id)) as StaffCheckinRow);
}
