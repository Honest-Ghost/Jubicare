/**
 * PH-04/PH-05 Stock Management (old-app parity): one screen, three tabs —
 * Requisition (new request), Past (my requests) and Overall Status (my stock).
 * The tab lives in the URL (?tab=) so Back, refresh and home tiles land on the right one.
 */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { MedicineRequestsComponent } from '../requests/medicine-requests.component';
import { RequestFormComponent } from '../requests/request-form.component';
import { StockComponent } from './stock.component';

export const STOCK_TABS = [
  { id: 'requisition', label: 'Requisition' },
  { id: 'past', label: 'Past' },
  { id: 'overall', label: 'Overall Status' },
] as const;
export type StockTab = (typeof STOCK_TABS)[number]['id'];

@Component({
  selector: 'app-stock-management',
  imports: [RequestFormComponent, MedicineRequestsComponent, StockComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)] gap-4">
      <div class="tab-strip" role="tablist" aria-label="Stock management">
        @for (t of tabs; track t.id) {
          <button
            type="button"
            role="tab"
            [id]="'stock-tab-' + t.id"
            [attr.aria-selected]="tab() === t.id"
            [attr.aria-controls]="'stock-panel-' + t.id"
            [attr.tabindex]="tab() === t.id ? 0 : -1"
            (click)="select(t.id)"
            (keydown.arrowRight)="step(1)"
            (keydown.arrowLeft)="step(-1)"
          >
            {{ t.label }}
          </button>
        }
      </div>
      <section
        role="tabpanel"
        [id]="'stock-panel-' + tab()"
        [attr.aria-labelledby]="'stock-tab-' + tab()"
      >
        @switch (tab()) {
          @case ('requisition') {
            <app-request-form (created)="select('past')" />
          }
          @case ('past') {
            <app-medicine-requests />
          }
          @default {
            <app-stock />
          }
        }
      </section>
    </div>
  `,
})
export class StockManagementComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly tabs = STOCK_TABS;
  private readonly param = toSignal(this.route.queryParamMap.pipe(map((q) => q.get('tab'))));
  protected readonly tab = computed<StockTab>(() => {
    const t = this.param() ?? this.route.snapshot.data['tab'];
    return STOCK_TABS.some((x) => x.id === t) ? (t as StockTab) : 'requisition';
  });

  protected select(tab: StockTab): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected step(dir: 1 | -1): void {
    const i = STOCK_TABS.findIndex((t) => t.id === this.tab());
    const next = STOCK_TABS[(i + dir + STOCK_TABS.length) % STOCK_TABS.length] ?? STOCK_TABS[0];
    this.select(next.id);
    queueMicrotask(() => document.getElementById(`stock-tab-${next.id}`)?.focus());
  }
}
