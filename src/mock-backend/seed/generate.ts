/**
 * Deterministic seed generator (07 §1). Pure: produces table rows only, so the same data feeds
 * the browser mock (IndexedDB) and the handoff export (`pnpm handoff:sql-seed`).
 */
import { encryptNationalId, hashPassword } from '../lib/crypto';
import { buildAppointments } from './build-appointments';
import { buildBranding, buildClinicalMasters, buildGeography } from './build-masters';
import {
  buildActivities,
  buildAttendance,
  buildDeviceReports,
  buildPregnantRecords,
} from './build-operations';
import { buildStockAndRequests } from './build-supply';
import { buildPatients } from './build-patients';
import { buildStaff } from './build-staff';
import { SeedContext, type SeedTables } from './context';
import { DEFAULT_DEMO_PASSWORD } from './data/people';

/** Bump to force every browser to reseed on next load. */
export const SEED_VERSION = 1;
const RNG_SEED = 20261127;

export interface SeedData {
  readonly tables: SeedTables;
  readonly attachmentSvg: ReadonlyMap<number, string>;
}

export interface SeedOptions {
  /** Seed "today" (YYYY-MM-DD, Asia/Kolkata). */
  readonly today: string;
  readonly demoPassword?: string;
}

export async function generateSeed(options: SeedOptions): Promise<SeedData> {
  const ctx = new SeedContext(RNG_SEED, options.today);
  buildBranding(ctx);
  buildGeography(ctx);
  buildClinicalMasters(ctx);
  buildStaff(ctx);
  buildPatients(ctx);
  buildAppointments(ctx);
  buildPregnantRecords(ctx);
  buildActivities(ctx);
  buildAttendance(ctx);
  buildDeviceReports(ctx);
  buildStockAndRequests(ctx);
  await finalizeSecrets(ctx, options.demoPassword ?? DEFAULT_DEMO_PASSWORD);
  return { tables: ctx.tables, attachmentSvg: ctx.attachmentSvg };
}

/** Hashes demo passwords and encrypts synthetic national ids "like production" (07 §1). */
async function finalizeSecrets(ctx: SeedContext, password: string): Promise<void> {
  for (const user of ctx.tables.users)
    user.passwordHash = await hashPassword(password, user.username);
  for (const patient of ctx.tables.patients) {
    const plain = ctx.pendingNationalIds.get(patient.id);
    if (!plain) continue;
    const nonce = new Uint8Array(12).map(() => ctx.rng.int(0, 255));
    patient.nationalIdEnc = await encryptNationalId(plain, nonce);
    patient.nationalIdLast4 = plain.slice(-4);
  }
}
