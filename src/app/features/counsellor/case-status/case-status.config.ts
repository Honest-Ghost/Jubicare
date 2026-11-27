/** One config drives CO-14 (doctor cases) and CO-15 (medicine delivery) status screens + lists. */
import type { Observable } from 'rxjs';
import { map } from 'rxjs';
import type { CaseRow, DispensingRow, Gender } from '@contracts';
import type { Page, QueryParams } from '@core/api/api-types';
import type { CasesApi, DispensingApi } from '@core/api/care.api';

export type CaseSource = 'cases' | 'dispensing';

export interface CaseView {
  readonly id: string;
  readonly patientName: string;
  readonly gender: Gender;
  readonly ageYears: number | null;
  readonly villageName: string;
  readonly date: string;
  readonly doctorName: string | null;
  readonly status: string;
}

export interface StatusCard {
  readonly label: string;
  readonly status: string;
  readonly count: (summary: Record<string, number>) => number;
}

export const CASE_STATUS_SCREENS: Readonly<
  Record<
    CaseSource,
    { cards: readonly [StatusCard, StatusCard]; listTitle: Record<string, string> }
  >
> = {
  cases: {
    cards: [
      { label: 'Already Attended Cases', status: 'ATTENDED', count: (s) => s['attended'] ?? 0 },
      { label: 'Not Attended Cases', status: 'PENDING', count: (s) => s['notAttended'] ?? 0 },
    ],
    listTitle: { ATTENDED: 'Already Attended Cases', PENDING: 'Not Attended Cases' },
  },
  dispensing: {
    cards: [
      { label: 'Delivered Medicine', status: 'DELIVERED', count: (s) => s['delivered'] ?? 0 },
      { label: 'Pending Delivery', status: 'PENDING', count: (s) => s['pending'] ?? 0 },
    ],
    listTitle: { DELIVERED: 'Delivered Medicine', PENDING: 'Pending Delivery' },
  },
};

/** Normalises both list endpoints to one row view (DRY list component). */
const fromDispensing = (r: DispensingRow): CaseView => ({
  id: r.caseId,
  patientName: r.patientName,
  gender: r.gender,
  ageYears: r.ageYears,
  villageName: r.villageName,
  date: r.deliveredAt ?? r.appointmentDate,
  doctorName: r.doctorName,
  status: r.deliveryStatus,
});
const fromCase = (r: CaseRow): CaseView => ({
  id: r.id,
  patientName: r.patientName,
  gender: r.gender,
  ageYears: r.ageYears,
  villageName: r.villageName,
  date: r.appointmentDate,
  doctorName: r.doctorName,
  status: r.caseStatus,
});

export function fetchCaseViews(
  source: CaseSource,
  cases: CasesApi,
  dispensing: DispensingApi,
  q: QueryParams,
): Observable<Page<CaseView>> {
  return source === 'dispensing'
    ? dispensing.list(q).pipe(map((p) => ({ meta: p.meta, items: p.items.map(fromDispensing) })))
    : cases.list(q).pipe(map((p) => ({ meta: p.meta, items: p.items.map(fromCase) })));
}
