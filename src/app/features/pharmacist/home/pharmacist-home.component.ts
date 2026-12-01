/**
 * PH-01 Pharmacist Home (old-app parity): In queue / Dispensed today / Past 7 days counters, the
 * Pending Prescriptions queue (patient · diagnosis · N meds → Dispense), then the existing tiles.
 */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LucideBoxes, LucideClipboardList, LucidePackageCheck, LucideTruck } from '@lucide/angular';
import type { DispensingRow } from '@contracts';
import { AuthStore } from '@core/auth/auth.store';
import { DispensingApi } from '@core/api/care.api';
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

const QUEUE_SIZE = 6;

@Component({
  selector: 'app-pharmacist-home',
  imports: [
    HomeHeroComponent,
    HomeTileComponent,
    ErrorStateComponent,
    HomeCountersComponent,
    HomeQueueComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-home-hero [name]="auth.user()?.name ?? ''" role="Pharmacist" [online]="online()" />
    @if (summary.error(); as err) {
      <app-error-state [message]="err.message" (retry)="summary.load()" />
    }
    <div class="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
      <div class="grid grid-cols-[minmax(0,1fr)] gap-4">
        <app-home-counters [counters]="counters()" />
        <app-home-queue
          title="Pending Prescriptions"
          [rows]="rows()"
          [total]="queue.data()?.total ?? null"
          emptyText="No prescriptions waiting. Nice work!"
          [viewAllLink]="P.pending"
        />
      </div>
      <div>
        <h2 class="section-title">Deliveries & inventory</h2>
        <div class="grid grid-cols-2 gap-3">
          <app-home-tile
            label="Pending Delivery"
            [icon]="i.pending"
            [link]="P.pending"
            [compact]="true"
          />
          <app-home-tile
            label="Delivered Medicine"
            [icon]="i.delivered"
            [link]="P.deliveryStatus"
            [compact]="true"
          />
          <app-home-tile
            label="Overall Stock"
            [icon]="i.stock"
            [link]="P.stock"
            [queryParams]="{ tab: 'overall' }"
            [compact]="true"
          />
          <app-home-tile
            label="Requisition"
            [icon]="i.requests"
            [link]="P.stock"
            [queryParams]="{ tab: 'requisition' }"
            [compact]="true"
          />
        </div>
      </div>
    </div>
  `,
})
export class PharmacistHomeComponent {
  protected readonly auth = inject(AuthStore);
  private readonly dispensing = inject(DispensingApi);
  protected readonly online = inject(OnlineStatusService).isOnline;
  protected readonly P = PATHS.pharmacist;
  protected readonly i = {
    pending: LucideTruck,
    delivered: LucidePackageCheck,
    stock: LucideBoxes,
    requests: LucideClipboardList,
  };
  protected readonly summary = injectHomeSummary('PHARMACIST');
  protected readonly queue = injectHomeQueue<DispensingRow>(() =>
    this.dispensing.list({ status: 'PENDING', page: 1, pageSize: QUEUE_SIZE }),
  );

  protected readonly counters = computed<HomeCounter[]>(() => {
    const s = this.summary.data();
    return [
      {
        label: 'In queue',
        value: s?.pendingDelivery ?? null,
        tone: 'accent',
        link: this.P.pending,
      },
      {
        label: 'Dispensed today',
        value: s?.dispensedToday ?? null,
        tone: 'success',
        link: this.P.deliveryStatus,
      },
      { label: 'Past 7 days', value: s?.dispensedPast7Days ?? null, tone: 'brand' },
    ];
  });

  protected readonly rows = computed<HomeQueueRow[] | null>(() => {
    const q = this.queue.data();
    if (!q) return null;
    return q.rows.map((r) => ({
      id: r.caseId,
      title: r.patientName,
      subtitle: `${r.diagnosis ?? r.villageName} · ${r.lineCount} med${r.lineCount === 1 ? '' : 's'}`,
      status: 'PENDING',
      link: `${PATHS.pharmacist.dispense}/${r.caseId}`,
    }));
  });
}
