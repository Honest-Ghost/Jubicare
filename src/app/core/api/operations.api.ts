/**
 * One typed client per API resource (04 §2–10), shared by every role's screens so no endpoint is
 * wrapped twice. Paths come from the contract route catalog.
 */
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import {
  apiPath,
  type ActivityCreate,
  type ActivityRow,
  type ActivityUpdate,
  type AttendanceLog,
  type AttendanceUpsert,
  type CheckIn,
  type CheckInCreate,
  type CheckInPageMeta,
  type ChartKey,
  type ChartResponse,
  type DashboardSummary,
  type DeviceMonthly,
  type DeviceReport,
  type DeviceReportUpsert,
  type PregnantRow,
} from '@contracts';
import { ApiClient } from './api-client';
import type { Download, Page, QueryParams } from './api-types';

@Injectable({ providedIn: 'root' })
export class FieldOpsApi {
  private readonly api = inject(ApiClient);
  attendanceToday(): Observable<AttendanceLog | null> {
    return this.api.get(apiPath('attendanceToday'));
  }
  saveAttendance(body: AttendanceUpsert): Observable<AttendanceLog> {
    return this.api.put(apiPath('attendanceUpsert'), body);
  }
  checkIns(q: QueryParams): Observable<Page<CheckIn, CheckInPageMeta>> {
    return this.api.getPage(apiPath('checkInList'), q);
  }
  checkIn(body: CheckInCreate): Observable<CheckIn> {
    return this.api.post(apiPath('checkInCreate'), body);
  }
  activities(q: QueryParams): Observable<Page<ActivityRow>> {
    return this.api.getPage(apiPath('activityList'), q);
  }
  exportActivities(q: QueryParams): Observable<Download> {
    return this.api.download(apiPath('activityList'), q, 'camp-activities.csv');
  }
  activity(id: string): Observable<ActivityRow> {
    return this.api.get(apiPath('activityDetail', { id }));
  }
  createActivity(body: ActivityCreate): Observable<ActivityRow> {
    return this.api.post(apiPath('activityCreate'), body);
  }
  updateActivity(id: string, body: ActivityUpdate): Observable<ActivityRow> {
    return this.api.patch(apiPath('activityUpdate', { id }), body);
  }
  latestDeviceReport(): Observable<DeviceReport | null> {
    return this.api.get(apiPath('deviceReportLatest'));
  }
  saveDeviceReport(body: DeviceReportUpsert): Observable<DeviceReport> {
    return this.api.put(apiPath('deviceReportUpsert'), body);
  }
  deviceMonthly(month: string): Observable<DeviceMonthly> {
    return this.api.get(apiPath('deviceReportMonthly'), { month });
  }
  pregnant(q: QueryParams): Observable<Page<PregnantRow>> {
    return this.api.getPage(apiPath('pregnantList'), q);
  }
  exportPregnant(q: QueryParams): Observable<Download> {
    return this.api.download(apiPath('pregnantList'), q, 'pregnant-women.csv');
  }
}

@Injectable({ providedIn: 'root' })
export class DashboardApi {
  private readonly api = inject(ApiClient);
  summary(q: QueryParams): Observable<DashboardSummary> {
    return this.api.get(apiPath('dashboardSummary'), q);
  }
  chart(key: ChartKey, q: QueryParams): Observable<ChartResponse> {
    return this.api.get(apiPath('dashboardChart', { key }), q);
  }
}
