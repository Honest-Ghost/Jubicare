/**
 * Online (API lookup) or offline (downloaded snapshot) patient search used by CO-06 and CO-13.
 * Results share one view shape; `isOffline` marks results "from device".
 */
import { inject, Injectable } from '@angular/core';
import { from, map, type Observable } from 'rxjs';
import type { Gender } from '@contracts';
import { PatientsApi } from '@core/api/people.api';
import { OfflineSyncService } from '@core/offline/offline-sync.service';
import { PATTERNS } from '@contracts';

export interface PatientHit {
  readonly id: string;
  readonly name: string;
  readonly gender: Gender;
  readonly ageYears: number | null;
  readonly villageName: string;
  readonly contactNo: string | null;
  readonly uniqueCode: string | null;
  readonly isOffline: boolean;
}

export interface PatientQuery {
  readonly text?: string;
  readonly code?: string;
  readonly villageName?: string;
}

@Injectable({ providedIn: 'root' })
export class PatientSearchService {
  private readonly api = inject(PatientsApi);
  private readonly offline = inject(OfflineSyncService);

  search(q: PatientQuery, isOffline: boolean): Observable<PatientHit[]> {
    const byVillage = (rows: PatientHit[]) =>
      rows.filter((r) => !q.villageName || r.villageName === q.villageName);
    return (isOffline ? this.searchOffline(q) : this.searchOnline(q)).pipe(map(byVillage));
  }

  private searchOnline(q: PatientQuery): Observable<PatientHit[]> {
    const text = q.text?.trim() ?? '';
    const query = q.code
      ? { code: q.code }
      : PATTERNS.MOBILE.test(text)
        ? { contact: text }
        : { q: text };
    return this.api
      .lookup(query)
      .pipe(map((rows) => rows.map((r) => ({ ...r, isOffline: false }))));
  }

  private searchOffline(q: PatientQuery): Observable<PatientHit[]> {
    const run = async () =>
      q.code
        ? [await this.offline.findByUniqueCode(q.code)].filter((r) => !!r)
        : await this.offline.searchPatients(q.text ?? '', q.villageName);
    return from(run()).pipe(
      map((rows) =>
        rows.map((r) => ({
          id: r.id,
          name: r.name,
          gender: r.gender,
          ageYears: r.ageYears,
          villageName: r.villageName,
          contactNo: r.contactNo,
          uniqueCode: r.uniqueCode,
          isOffline: true,
        })),
      ),
    );
  }
}
