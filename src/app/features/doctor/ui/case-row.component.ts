/** Case list row (DR-03, styled like CO-04): avatar, name, age, village, gender + date chip. */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GENDER_LABELS, type CaseRow } from '@contracts';
import { PATHS } from '@core/config/app-paths';
import { DateChipComponent, GenderAvatarComponent } from '@shared/ui/display.components';
import { StatusBadgeComponent } from '@shared/ui/status-badge.component';

@Component({
  selector: 'app-case-row',
  imports: [RouterLink, GenderAvatarComponent, DateChipComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a
      [routerLink]="[path, row().id]"
      class="card flex min-h-[72px] items-center gap-3 px-3 py-3 no-underline hover:shadow-md"
    >
      <app-gender-avatar [gender]="row().gender" />
      <span class="min-w-0 flex-1">
        <span class="block truncate font-semibold text-ink-900">{{ row().patientName }}</span>
        <span class="block text-sm text-ink-600"
          >Age : {{ row().ageYears ?? 'NA' }} · {{ row().villageName }}</span
        >
        <span class="mt-1 block"><app-status-badge [status]="row().caseStatus" /></span>
      </span>
      <span class="flex flex-col items-end gap-1 text-sm text-ink-600">
        {{ genders[row().gender] }}
        <app-date-chip [date]="row().appointmentDate" />
      </span>
    </a>
  `,
})
export class CaseRowComponent {
  protected readonly path = PATHS.doctor.caseDetail;
  protected readonly genders = GENDER_LABELS;
  readonly row = input.required<CaseRow>();
}
