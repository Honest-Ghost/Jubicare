/**
 * One typed client per API resource (04 §2–10), shared by every role's screens so no endpoint is
 * wrapped twice. Paths come from the contract route catalog.
 */
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import {
  apiPath,
  type AppointmentCreate,
  type AppointmentCreated,
  type AppointmentRow,
  type AppointmentStatusSummary,
  type CaseDetail,
  type CaseRow,
  type CaseSubmit,
  type CaseSummary,
  type DeliverResult,
  type DispensingRow,
  type DispensingSummary,
  type MedicineRequestCreate,
  type MedicineRequestDetail,
  type MedicineRequestRow,
  type MedicineRequestStatus,
  type PendingByDistrict,
  type StockRow,
  type MedicineRequestCounts,
  type PageMeta,
} from '@contracts';
import { ApiClient } from './api-client';
import type { Download, Page, QueryParams } from './api-types';

@Injectable({ providedIn: 'root' })
export class AppointmentsApi {
  private readonly api = inject(ApiClient);
  create(body: AppointmentCreate): Observable<AppointmentCreated> {
    return this.api.post(apiPath('appointmentCreate'), body);
  }
  list(q: QueryParams): Observable<Page<AppointmentRow>> {
    return this.api.getPage(apiPath('appointmentList'), q);
  }
  statusSummary(): Observable<AppointmentStatusSummary> {
    return this.api.get(apiPath('appointmentStatusSummary'));
  }
  assign(id: string, doctorId: string): Observable<AppointmentRow> {
    return this.api.patch(apiPath('appointmentAssign', { id }), { doctorId });
  }
}

@Injectable({ providedIn: 'root' })
export class CasesApi {
  private readonly api = inject(ApiClient);
  summary(): Observable<CaseSummary> {
    return this.api.get(apiPath('caseSummary'));
  }
  pendingByDistrict(): Observable<PendingByDistrict> {
    return this.api.get(apiPath('casePendingByDistrict'));
  }
  list(q: QueryParams): Observable<Page<CaseRow>> {
    return this.api.getPage(apiPath('caseList'), q);
  }
  detail(id: string): Observable<CaseDetail> {
    return this.api.get(apiPath('caseDetail', { id }));
  }
  submit(id: string, body: CaseSubmit): Observable<CaseDetail> {
    return this.api.post(apiPath('caseSubmit', { id }), body);
  }
}

@Injectable({ providedIn: 'root' })
export class DispensingApi {
  private readonly api = inject(ApiClient);
  summary(): Observable<DispensingSummary> {
    return this.api.get(apiPath('dispensingSummary'));
  }
  list(q: QueryParams): Observable<Page<DispensingRow>> {
    return this.api.getPage(apiPath('dispensingList'), q);
  }
  deliver(caseId: string): Observable<DeliverResult> {
    return this.api.post(apiPath('dispensingDeliver', { caseId }));
  }
  stock(q: QueryParams): Observable<Page<StockRow>> {
    return this.api.getPage(apiPath('stockList'), q);
  }
  setStock(medicineId: string, quantity: number): Observable<StockRow> {
    return this.api.put(apiPath('stockUpdate', { medicineId }), { quantity });
  }
}

export type MedicineRequestMeta = PageMeta & { counts: MedicineRequestCounts };

@Injectable({ providedIn: 'root' })
export class MedicineRequestsApi {
  private readonly api = inject(ApiClient);
  list(q: QueryParams): Observable<Page<MedicineRequestRow, MedicineRequestMeta>> {
    return this.api.getPage(apiPath('medicineRequestList'), q);
  }
  export(q: QueryParams): Observable<Download> {
    return this.api.download(apiPath('medicineRequestList'), q, 'medicine-requests.csv');
  }
  detail(id: string): Observable<MedicineRequestDetail> {
    return this.api.get(apiPath('medicineRequestDetail', { id }));
  }
  create(body: MedicineRequestCreate): Observable<MedicineRequestDetail> {
    return this.api.post(apiPath('medicineRequestCreate'), body);
  }
  transition(id: string, to: MedicineRequestStatus): Observable<MedicineRequestDetail> {
    return this.api.post(apiPath('medicineRequestTransition', { id }), { to });
  }
  revert(id: string): Observable<MedicineRequestDetail> {
    return this.api.post(apiPath('medicineRequestRevert', { id }));
  }
}
