/** PH-06 Delivery Status: Delivered Medicine / Pending Delivery tiles → filtered lists. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LucidePackageCheck, LucideTruck } from '@lucide/angular';
import { DispensingApi } from '@core/api/care.api';
import { PATHS } from '@core/config/app-paths';
import { injectLoadable } from '@shared/data/loadable';
import { ErrorStateComponent } from '@shared/ui/states.component';
import { HomeTileComponent } from '@shared/ui/tiles.component';

@Component({
  selector: 'app-delivery-status',
  imports: [HomeTileComponent, ErrorStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (summary.error(); as err) {
      <app-error-state [message]="err.message" (retry)="summary.load()" />
    }
    <div class="grid grid-cols-2 gap-3">
      <app-home-tile
        [tall]="true"
        label="Delivered Medicine"
        [icon]="delivered"
        [link]="path"
        [queryParams]="{ status: 'DELIVERED' }"
        [value]="summary.data()?.delivered ?? null"
      />
      <app-home-tile
        [tall]="true"
        label="Pending Delivery"
        [icon]="pending"
        [link]="path"
        [queryParams]="{ status: 'PENDING' }"
        [value]="summary.data()?.pending ?? null"
      />
    </div>
  `,
})
export class DeliveryStatusComponent {
  private readonly api = inject(DispensingApi);
  protected readonly path = PATHS.pharmacist.deliveries;
  protected readonly delivered = LucidePackageCheck;
  protected readonly pending = LucideTruck;
  protected readonly summary = injectLoadable(() => this.api.summary());
}
