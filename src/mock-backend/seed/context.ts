/** Shared state of one seed run: the RNG, the clock, the generated tables and name indexes. */
import type { Table } from 'dexie';
import type { JubicareDb, SeedTable } from '../db';
import type { BlockRow, DistrictRow, PatientRow, StaffProfileRow, VillageRow } from '../db-types';
import { SeededRandom } from './rng';
import { addDays } from '../lib/dates';

type RowOf<K extends SeedTable> =
  JubicareDb[K] extends Table<infer T, infer _Key, infer _Insert> ? T : never;
export type SeedTables = { [K in SeedTable]: RowOf<K>[] };

/** One field team: who works where (drives patients, appointments and deliveries). */
export interface SeedArea {
  readonly key: string;
  readonly counsellor: StaffProfileRow;
  readonly doctor: StaffProfileRow;
  readonly pharmacist: StaffProfileRow;
  readonly villages: readonly VillageRow[];
  readonly patientCount: number;
  readonly familyCount: number;
  readonly plan: {
    attended: number;
    delivered: number;
    notRequired: number;
    pending: number;
    notAssigned: number;
  };
}

export class SeedContext {
  readonly rng: SeededRandom;
  readonly tables: SeedTables;
  /** SVG content of seeded attachments, keyed by attachment id (turned into Blobs in the browser). */
  readonly attachmentSvg = new Map<number, string>();
  readonly areas: SeedArea[] = [];
  readonly districtsByName = new Map<string, DistrictRow>();
  readonly blocksByName = new Map<string, BlockRow>();
  readonly usernames = new Map<number, string>();
  /** Patients of each area (by area key), so appointments draw from the right people. */
  readonly areaPatients = new Map<string, PatientRow[]>();
  /** Synthetic national ids awaiting encryption in finalize (patient id → 12 digits). */
  readonly pendingNationalIds = new Map<number, string>();
  private readonly sequences = new Map<string, number>();

  constructor(
    seed: number,
    /** Seed "today" in Asia/Kolkata (YYYY-MM-DD). */
    readonly today: string,
  ) {
    this.rng = new SeededRandom(seed);
    this.tables = Object.fromEntries(TABLE_KEYS.map((k) => [k, []])) as unknown as SeedTables;
  }

  /** Next id for a table (1-based unless a start is given). */
  nextId(table: SeedTable, start = 1): number {
    const next = (this.sequences.get(table) ?? start - 1) + 1;
    this.sequences.set(table, next);
    return next;
  }

  /** `YYYY-MM-DD` that many days before today. */
  daysAgo(days: number): string {
    return addDays(this.today, -days);
  }

  /** ISO datetime on a date at a clinic-hours time (09:00–16:59 IST → UTC). */
  timestampOn(date: string, hourOffset = 0): string {
    const hourIst = Math.min(9 + this.rng.int(0, 7) + hourOffset, 21);
    const minute = this.rng.int(0, 59);
    const utc = new Date(`${date}T00:00:00Z`);
    utc.setUTCMinutes(hourIst * 60 + minute - 330);
    return utc.toISOString();
  }

  villagesOfBlock(blockId: number): VillageRow[] {
    return this.tables.villages.filter((v) => v.blockId === blockId);
  }

  villagesOfDistrict(districtId: number): VillageRow[] {
    return this.tables.villages.filter((v) => v.districtId === districtId);
  }

  district(name: string): DistrictRow {
    const row = this.districtsByName.get(name);
    if (!row) throw new Error(`Seed: unknown district ${name}`);
    return row;
  }

  block(name: string): BlockRow {
    const row = this.blocksByName.get(name);
    if (!row) throw new Error(`Seed: unknown block ${name}`);
    return row;
  }
}

const TABLE_KEYS: readonly SeedTable[] = [
  'partners',
  'sponsors',
  'states',
  'districts',
  'blocks',
  'villages',
  'diseases',
  'symptoms',
  'medicines',
  'users',
  'attachments',
  'staffProfiles',
  'staffBlockAccess',
  'staffVillageAccess',
  'families',
  'patients',
  'appointments',
  'appointmentSymptoms',
  'appointmentDiseases',
  'prescriptionItems',
  'pregnantRecords',
  'pregnantCalls',
  'activities',
  'attendanceLogs',
  'deviceReports',
  'medicineStock',
  'medicineRequests',
  'medicineRequestItems',
  'medicineRequestHistory',
];
