/**
 * DR-01 Doctor Home (old-app parity): In queue / Completed today / Past 7 days counters and the
 * Patient Queue (top 5 pending → case), then the caseload tiles (Pending → DR-02, Attended → DR-03).
 */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LucideClipboardCheck, LucideHourglass } from '@lucide/angular';
import type { CaseRow } from '@contracts';
import { AuthStore } from '@core/auth/auth.store';
import { CasesApi } from '@core/api/care.api';
import { PATHS } from '@core/config/app-paths';
import { OnlineStatusService } from '@core/util/online-status.service';
import { injectHomeQueue, injectHomeSummary } from '@shared/data/home-summary';
import {
  HomeCountersComponent,
  HomeQueueComponent,
  type HomeCounter,
  type HomeQueueRow,
} from '@shared/ui/home-dashboard.components';
import { ErrorStateComponent } from '@shared/ui/states.component';
import { HomeHeroComponent } from '@shared/ui/home-hero.component';
import { HomeTileComponent } from '@shared/ui/tiles.component';

const QUEUE_SIZE = 5;

@Component({
  selector: 'app-doctor-home',
  imports: [
    HomeHeroComponent,
    HomeTileComponent,
    ErrorStateComponent,
    HomeCountersComponent,
    HomeQueueComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-home-hero [name]="auth.user()?.name ?? ''" role="Doctor" [online]="online()" />
    @if (summary.error(); as err) {
      <app-error-state [message]="err.message" (retry)="summary.load()" />
    }
    <div class="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
      <div class="grid grid-cols-[minmax(0,1fr)] gap-4">
        <app-home-counters [counters]="counters()" />
        <app-home-queue
          title="Patient Queue"
          [rows]="rows()"
          [total]="queue.data()?.total ?? null"
          emptyText="No patients waiting."
          [viewAllLink]="P.pending"
        />
      </div>
      <div>
        <h2 class="section-title">Your caseload</h2>
        <div class="grid auto-rows-fr grid-cols-2 gap-3 lg:grid-cols-1">
          <app-home-tile
            label="Pending Patient"
            [icon]="pendingIcon"
            [link]="P.pending"
            [value]="summary.data()?.pendingPatients ?? null"
          />
          <app-home-tile
            label="Attended Cases"
            [icon]="attendedIcon"
            [link]="P.patients"
            [queryParams]="{ status: 'ATTENDED' }"
            [value]="summary.data()?.attendedCases ?? null"
          />
        </div>
      </div>
    </div>
  `,
})
export class DoctorHomeComponent {
  protected readonly auth = inject(AuthStore);
  private readonly cases = inject(CasesApi);
  protected readonly online = inject(OnlineStatusService).isOnline;
  protected readonly P = PATHS.doctor;
  protected readonly pendingIcon = LucideHourglass;
  protected readonly attendedIcon = LucideClipboardCheck;
  protected readonly summary = injectHomeSummary('DOCTOR');
  protected readonly queue = injectHomeQueue<CaseRow>(() =>
    this.cases.list({ status: 'PENDING', page: 1, pageSize: QUEUE_SIZE }),
  );

  protected readonly counters = computed<HomeCounter[]>(() => {
    const s = this.summary.data();
    return [
      {
        label: 'In queue',
        value: s?.pendingPatients ?? null,
        tone: 'accent',
        link: this.P.pending,
      },
      {
        label: 'Completed today',
        value: s?.completedToday ?? null,
        tone: 'success',
        link: this.P.patients,
        queryParams: { status: 'ATTENDED' },
      },
      { label: 'Past 7 days', value: s?.completedPast7Days ?? null, tone: 'brand' },
    ];
  });

  protected readonly rows = computed<HomeQueueRow[] | null>(() => {
    const q = this.queue.data();
    if (!q) return null;
    return q.rows.map((r) => ({
      id: r.id,
      title: r.patientName,
      subtitle: [r.ageYears !== null ? `${r.ageYears}y` : null, r.villageName]
        .filter(Boolean)
        .join(' · '),
      status: 'IN_PROGRESS',
      statusLabel: 'In Progress',
      tone: 'brand' as const,
      link: `${PATHS.doctor.caseDetail}/${r.id}`,
    }));
  });
}
