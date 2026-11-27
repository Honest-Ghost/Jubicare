/** PH-01 Pharmacist Home: Pending Delivery, Delivered Medicine, Medicine Stock, Medicine Requests. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LucideBoxes, LucideClipboardList, LucidePackageCheck, LucideTruck } from '@lucide/angular';
import { AuthStore } from '@core/auth/auth.store';
import { PATHS } from '@core/config/app-paths';
import { OnlineStatusService } from '@core/util/online-status.service';
import { injectHomeSummary } from '@shared/data/home-summary';
import { ErrorStateComponent } from '@shared/ui/states.component';
import { HomeHeroComponent } from '@shared/ui/home-hero.component';
import { HomeTileComponent } from '@shared/ui/tiles.component';

@Component({
  selector: 'app-pharmacist-home',
  imports: [HomeHeroComponent, HomeTileComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-home-hero [name]="auth.user()?.name ?? ''" role="Pharmacist" [online]="online()" />
    @if (summary.error(); as err) {
      <app-error-state [message]="err.message" (retry)="summary.load()" />
    }
    <h2 class="section-title">Deliveries</h2>
    <div class="grid auto-rows-fr gap-3 sm:grid-cols-2">
      <app-home-tile
        label="Pending Delivery"
        [icon]="i.pending"
        [link]="P.pending"
        [value]="summary.data()?.pendingDelivery ?? null"
      />
      <app-home-tile
        label="Delivered Medicine"
        [icon]="i.delivered"
        [link]="P.deliveryStatus"
        [value]="summary.data()?.delivered ?? null"
      />
    </div>
    <h2 class="section-title mt-6">Inventory</h2>
    <div class="grid grid-cols-2 gap-3">
      <app-home-tile label="Medicine Stock" [icon]="i.stock" [link]="P.stock" [compact]="true" />
      <app-home-tile
        label="Medicine Requests"
        [icon]="i.requests"
        [link]="P.requests"
        [compact]="true"
      />
    </div>
  `,
})
export class PharmacistHomeComponent {
  protected readonly auth = inject(AuthStore);
  protected readonly online = inject(OnlineStatusService).isOnline;
  protected readonly P = PATHS.pharmacist;
  protected readonly i = {
    pending: LucideTruck,
    delivered: LucidePackageCheck,
    stock: LucideBoxes,
    requests: LucideClipboardList,
  };
  protected readonly summary = injectHomeSummary('PHARMACIST');
}
