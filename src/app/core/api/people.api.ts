/**
 * One typed client per API resource (04 §2–10), shared by every role's screens so no endpoint is
 * wrapped twice. Paths come from the contract route catalog.
 */
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import {
  apiPath,
  type FamilyCreate,
  type FamilyCreated,
  type FamilyRow,
  type MasterCreate,
  type MasterEntity,
  type MasterRow,
  type MasterUpdate,
  type OpdCard,
  type PatientCandidate,
  type PatientDetail,
  type PatientHistoryItem,
  type PatientReportRow,
  type PatientRow,
  type StaffCreate,
  type StaffDetail,
  type StaffPatientRow,
  type StaffRoleSlug,
  type StaffRow,
  type StaffSummary,
  type StaffUpdate,
} from '@contracts';
import { ApiClient } from './api-client';
import type { Download, Page, QueryParams } from './api-types';

@Injectable({ providedIn: 'root' })
export class MasterApi {
  private readonly api = inject(ApiClient);
  list(entity: MasterEntity, q: QueryParams): Observable<Page<MasterRow>> {
    return this.api.getPage(apiPath('masterList', { entity }), q);
  }
  export(entity: MasterEntity, q: QueryParams): Observable<Download> {
    return this.api.download(apiPath('masterList', { entity }), q, `${entity}.csv`);
  }
  create(entity: MasterEntity, body: MasterCreate): Observable<MasterRow> {
    return this.api.post(apiPath('masterCreate', { entity }), body);
  }
  update(entity: MasterEntity, id: string, body: MasterUpdate): Observable<MasterRow> {
    return this.api.patch(apiPath('masterUpdate', { entity, id }), body);
  }
}

@Injectable({ providedIn: 'root' })
export class StaffApi {
  private readonly api = inject(ApiClient);
  list(role: StaffRoleSlug, q: QueryParams): Observable<Page<StaffRow>> {
    return this.api.getPage(apiPath('staffList', { role }), q);
  }
  export(role: StaffRoleSlug, q: QueryParams): Observable<Download> {
    return this.api.download(apiPath('staffList', { role }), q, `${role}.csv`);
  }
  detail(role: StaffRoleSlug, id: string): Observable<StaffDetail> {
    return this.api.get(apiPath('staffDetail', { role, id }));
  }
  create(role: StaffRoleSlug, body: StaffCreate): Observable<StaffDetail> {
    return this.api.post(apiPath('staffCreate', { role }), body);
  }
  update(role: StaffRoleSlug, id: string, body: StaffUpdate): Observable<StaffDetail> {
    return this.api.patch(apiPath('staffUpdate', { role, id }), body);
  }
  resetPassword(role: StaffRoleSlug, id: string, newPassword: string): Observable<null> {
    return this.api.post(apiPath('staffResetPassword', { role, id }), { newPassword });
  }
  summary(role: StaffRoleSlug, id: string): Observable<StaffSummary> {
    return this.api.get(apiPath('staffSummary', { role, id }));
  }
  patients(role: StaffRoleSlug, id: string, q: QueryParams): Observable<Page<StaffPatientRow>> {
    return this.api.getPage(apiPath('staffPatients', { role, id }), q);
  }
}

@Injectable({ providedIn: 'root' })
export class PatientsApi {
  private readonly api = inject(ApiClient);
  list(q: QueryParams): Observable<Page<PatientRow>> {
    return this.api.getPage(apiPath('patientList'), q);
  }
  export(q: QueryParams): Observable<Download> {
    return this.api.download(apiPath('patientList'), q, 'patients.csv');
  }
  detail(id: string): Observable<PatientDetail> {
    return this.api.get(apiPath('patientDetail', { id }));
  }
  history(id: string): Observable<PatientHistoryItem[]> {
    return this.api.get(apiPath('patientHistory', { id }));
  }
  opdCard(id: string): Observable<OpdCard> {
    return this.api.get(apiPath('patientOpdCard', { id }));
  }
  lookup(q: { contact?: string; code?: string; q?: string }): Observable<PatientCandidate[]> {
    return this.api.get(apiPath('patientLookup'), q);
  }
  report(q: QueryParams): Observable<Page<PatientReportRow>> {
    return this.api.getPage(apiPath('patientReport'), q);
  }
  exportReport(q: QueryParams): Observable<Download> {
    return this.api.download(apiPath('patientReport'), q, 'patient-report.csv');
  }
}

@Injectable({ providedIn: 'root' })
export class FamiliesApi {
  private readonly api = inject(ApiClient);
  list(q: QueryParams): Observable<Page<FamilyRow>> {
    return this.api.getPage(apiPath('familyList'), q);
  }
  register(body: FamilyCreate): Observable<FamilyCreated> {
    return this.api.post(apiPath('familyCreate'), body);
  }
}
