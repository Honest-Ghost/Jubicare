/** Dispensing row (PH-02/PH-06): patient, village, date, number of medicine lines. */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { DispensingRow } from '@contracts';
import { PATHS } from '@core/config/app-paths';
import { DateChipComponent, GenderAvatarComponent } from '@shared/ui/display.components';
import { StatusBadgeComponent } from '@shared/ui/status-badge.component';

@Component({
  selector: 'app-delivery-row',
  imports: [RouterLink, GenderAvatarComponent, DateChipComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a
      [routerLink]="[path, row().caseId]"
      class="card flex min-h-[72px] items-center gap-3 px-3 py-3 no-underline hover:shadow-md"
    >
      <app-gender-avatar [gender]="row().gender" />
      <span class="min-w-0 flex-1">
        <span class="block truncate font-semibold text-ink-900">{{ row().patientName }}</span>
        <span class="block text-sm text-ink-600"
          >{{ row().villageName }} · {{ row().lineCount }} medicine{{
            row().lineCount === 1 ? '' : 's'
          }}</span
        >
        <span class="mt-1 block"><app-status-badge [status]="row().deliveryStatus" /></span>
      </span>
      <app-date-chip [date]="row().deliveredAt ?? row().appointmentDate" />
    </a>
  `,
})
export class DeliveryRowComponent {
  protected readonly path = PATHS.pharmacist.dispense;
  readonly row = input.required<DispensingRow>();
}
