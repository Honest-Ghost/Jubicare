/** Seed: pregnant records, activities, attendance and device reports (07 §1). */
import { CALL_OUTCOMES, DEVICE_STATUSES, TRIMESTERS, type AttachmentKind } from '@contracts/enums';
import { ACTIVITY_TYPE_VALUES } from '@contracts/options';
import type { StaffProfileRow } from '../db-types';
import { placeholderPhotoSvg } from '../lib/placeholder-image';
import { addDays } from '../lib/dates';
import { SEED_PARTNER_ID } from './build-masters';
import type { SeedContext } from './context';

function addPhoto(
  ctx: SeedContext,
  kind: AttachmentKind,
  label: string,
  uploadedBy: number,
  link: { activityId?: number; attendanceId?: number },
): void {
  const id = ctx.nextId('attachments');
  const svg = placeholderPhotoSvg(label, id);
  ctx.attachmentSvg.set(id, svg);
  ctx.tables.attachments.push({
    id,
    partnerId: SEED_PARTNER_ID,
    kind,
    storageKey: `seed/photo-${id}.svg`,
    mime: 'image/svg+xml',
    sizeBytes: svg.length,
    uploadedBy,
    activityId: link.activityId ?? null,
    attendanceId: link.attendanceId ?? null,
    createdAt: `${ctx.today}T04:00:00.000Z`,
  });
}

const counsellors = (ctx: SeedContext): StaffProfileRow[] =>
  ctx.tables.staffProfiles.filter((s) => s.role === 'COUNSELLOR' && s.status === 'ACTIVE');

export function buildPregnantRecords(ctx: SeedContext): void {
  const candidates = ctx.tables.patients.filter(
    (p) => p.gender === 'FEMALE' && (p.ageYears ?? 0) >= 18 && (p.ageYears ?? 0) <= 40,
  );
  for (const patient of ctx.rng.sample(candidates, 40)) {
    const trimester = ctx.rng.pick(TRIMESTERS);
    const weeks =
      trimester === 'FIRST'
        ? ctx.rng.int(4, 12)
        : trimester === 'SECOND'
          ? ctx.rng.int(13, 26)
          : ctx.rng.int(27, 38);
    const record = {
      id: ctx.nextId('pregnantRecords'),
      partnerId: SEED_PARTNER_ID,
      patientId: patient.id,
      trimester,
      lmpDate: addDays(ctx.today, -weeks * 7),
      isActive: true,
      createdAt: patient.createdAt,
    };
    ctx.tables.pregnantRecords.push(record);
    for (let c = ctx.rng.int(0, 3); c > 0; c--) {
      ctx.tables.pregnantCalls.push({
        id: ctx.nextId('pregnantCalls'),
        recordId: record.id,
        calledBy: patient.registeredBy,
        calledAt: ctx.timestampOn(ctx.daysAgo(c * ctx.rng.int(3, 9))),
        outcome: ctx.rng.pick(CALL_OUTCOMES.slice(1)),
      });
    }
  }
}

export function buildActivities(ctx: SeedContext): void {
  const plan: [StaffProfileRow, number][] = counsellors(ctx).map((c, i) => [
    c,
    i === 0 ? 6 : i === 1 ? 4 : 1,
  ]);
  for (const [counsellor, count] of plan) {
    const area = ctx.areas.find((a) => a.counsellor.id === counsellor.id);
    for (let i = 0; i < count; i++) {
      const village = ctx.rng.pick(area?.villages ?? ctx.tables.villages);
      const id = ctx.nextId('activities');
      const date = ctx.daysAgo(ctx.rng.int(1, 40));
      ctx.tables.activities.push({
        id,
        partnerId: SEED_PARTNER_ID,
        createdBy: counsellor.id,
        type: ctx.rng.pick(ACTIVITY_TYPE_VALUES),
        topic: ctx.rng.pick([
          'Hand washing and hygiene',
          'Anaemia awareness',
          'Diabetes screening',
          'Nutrition for mothers',
          'Safe drinking water',
          'TB symptoms awareness',
        ]),
        activityDate: date,
        villageId: village.id,
        districtId: village.districtId,
        stateId: village.stateId,
        totalMale: ctx.rng.int(5, 40),
        totalFemale: ctx.rng.int(5, 45),
        status: i < 2 && count > 2 ? 'DRAFT' : 'SUBMITTED',
        createdAt: ctx.timestampOn(date),
      });
      for (let p = ctx.rng.int(1, 2); p > 0; p--)
        addPhoto(ctx, 'ACTIVITY_PHOTO', `Activity · ${village.name}`, counsellor.userId, {
          activityId: id,
        });
    }
  }
}

export function buildAttendance(ctx: SeedContext): void {
  for (const counsellor of counsellors(ctx)) {
    const area = ctx.areas.find((a) => a.counsellor.id === counsellor.id);
    let odometer = ctx.rng.int(20000, 60000);
    for (let day = 15; day >= 1; day--) {
      const village = ctx.rng.pick(area?.villages ?? ctx.tables.villages);
      const run = ctx.rng.int(18, 85);
      const id = ctx.nextId('attendanceLogs');
      const logDate = ctx.daysAgo(day);
      ctx.tables.attendanceLogs.push({
        id,
        partnerId: SEED_PARTNER_ID,
        counsellorId: counsellor.id,
        logDate,
        doctorPresent: ctx.rng.chance(0.9),
        pharmacistPresent: ctx.rng.chance(0.85),
        driverPresent: true,
        districtId: village.districtId,
        villageId: village.id,
        totalCollection: ctx.rng.int(0, 12) * 50,
        mmuStartKm: odometer,
        mmuEndKm: odometer + run,
        totalRunKm: run,
        createdAt: ctx.timestampOn(logDate, 6),
      });
      odometer += run;
      addPhoto(ctx, 'ATTENDANCE_PHOTO', `MMU · ${logDate}`, counsellor.userId, {
        attendanceId: id,
      });
    }
  }
}

export function buildDeviceReports(ctx: SeedContext): void {
  const [first, second] = counsellors(ctx);
  const plan: [StaffProfileRow | undefined, number[]][] = [
    [first, [3, 8, 13, 19, 26, 33, 41, 48]],
    [second, [5, 17, 29, 44]],
  ];
  const status = () => (ctx.rng.chance(0.65) ? 'WORKING' : ctx.rng.pick(DEVICE_STATUSES));
  for (const [counsellor, offsets] of plan) {
    if (!counsellor) continue;
    for (const days of offsets) {
      const reportDate = ctx.daysAgo(days);
      ctx.tables.deviceReports.push({
        id: ctx.nextId('deviceReports'),
        partnerId: SEED_PARTNER_ID,
        counsellorId: counsellor.id,
        reportDate,
        bpMachine: status(),
        sugarMachine: status(),
        hemoglobinMachine: status(),
        weightMachine: status(),
        createdAt: ctx.timestampOn(reportDate),
      });
    }
  }
}
