/**
 * SH-04 Download Master Data: pulls `/master/bundle` and the caller's scoped patients (and, for
 * counsellors, appointments) into IndexedDB for offline lookup (01 §10). No write queue (out of scope).
 */
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  apiPath,
  PAGINATION,
  type AppointmentRow,
  type MasterBundle,
  type PatientRow,
} from '@contracts';
import { ApiClient } from '../api/api-client';
import { AuthStore } from '../auth/auth.store';
import { OfflineDb } from './offline-db';

const LAST_SYNC_KEY = 'lastSyncedAt';
const BUNDLE_KEY = 'bundle';

export interface SyncProgress {
  readonly step: string;
  readonly percent: number;
}

@Injectable({ providedIn: 'root' })
export class OfflineSyncService {
  private readonly api = inject(ApiClient);
  private readonly auth = inject(AuthStore);
  private readonly db = new OfflineDb();
  readonly progress = signal<SyncProgress | null>(null);
  readonly lastSyncedAt = signal<string | null>(null);

  constructor() {
    void this.db.meta.get(LAST_SYNC_KEY).then((m) => this.lastSyncedAt.set(m?.value ?? null));
  }

  async syncAll(): Promise<void> {
    try {
      this.progress.set({ step: 'Master data', percent: 10 });
      const bundle = await firstValueFrom(this.api.get<MasterBundle>(apiPath('masterBundle')));
      this.progress.set({ step: 'Patients', percent: 40 });
      const patients = await this.fetchAll<PatientRow>(apiPath('patientList'));
      this.progress.set({ step: 'Appointments', percent: 70 });
      const appointments =
        this.auth.role() === 'COUNSELLOR'
          ? await this.fetchAll<AppointmentRow>(apiPath('appointmentList'))
          : [];
      const now = new Date().toISOString();
      await this.db.transaction('rw', this.db.tables, async () => {
        await Promise.all([this.db.patients.clear(), this.db.appointments.clear()]);
        await this.db.masterBundle.put({ ...bundle, key: BUNDLE_KEY });
        await this.db.patients.bulkPut(patients);
        await this.db.appointments.bulkPut(appointments);
        await this.db.meta.put({ key: LAST_SYNC_KEY, value: now });
      });
      this.lastSyncedAt.set(now);
      this.progress.set({ step: 'Done', percent: 100 });
    } finally {
      setTimeout(() => this.progress.set(null), 600);
    }
  }

  /** Offline Search (CO-06): name / mobile / unique code contains, optional village. */
  async searchPatients(query: string, villageName?: string): Promise<PatientRow[]> {
    const q = query.trim().toLowerCase();
    return this.db.patients
      .filter(
        (p) =>
          (!villageName || p.villageName === villageName) &&
          [p.name, p.contactNo, p.uniqueCode].some((f) => (f ?? '').toLowerCase().includes(q)),
      )
      .limit(50)
      .toArray();
  }

  async findByUniqueCode(code: string): Promise<PatientRow | undefined> {
    return this.db.patients.where('uniqueCode').equalsIgnoreCase(code.trim()).first();
  }

  bundle(): Promise<MasterBundle | undefined> {
    return this.db.masterBundle.get(BUNDLE_KEY);
  }

  private async fetchAll<T>(path: string): Promise<T[]> {
    const rows: T[] = [];
    for (let page = 1; ; page++) {
      const res = await firstValueFrom(
        this.api.getPage<T>(path, { page, pageSize: PAGINATION.MAX_PAGE_SIZE }),
      );
      rows.push(...res.items);
      if (page >= res.meta.totalPages) return rows;
    }
  }
}
