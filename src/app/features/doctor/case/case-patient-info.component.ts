/** DR-04 read-only patient block: name, age, contact (tel:) and the "Advance Details" panel. */
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LucideDynamicIcon, LucidePhone } from '@lucide/angular';
import { GENDER_LABELS, type CaseDetail } from '@contracts';
import { SectionPanelComponent } from '@shared/ui/display.components';

@Component({
  selector: 'app-case-patient-info',
  imports: [LucideDynamicIcon, SectionPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card grid gap-2 p-4 text-sm" aria-label="Patient">
      <div class="grid grid-cols-[120px_1fr] gap-2">
        <span class="text-ink-600">Name</span><strong>{{ c().patient.name }}</strong>
      </div>
      <div class="grid grid-cols-[120px_1fr] gap-2">
        <span class="text-ink-600">Age (in years)</span
        ><span>{{ c().patient.ageYears ?? 'NA' }}</span>
      </div>
      <div class="grid grid-cols-[120px_1fr] items-center gap-2">
        <span class="text-ink-600">Contact Number</span>
        <span class="flex items-center gap-2"
          >{{ c().patient.contactNo ?? 'NA' }}
          @if (c().patient.contactNo) {
            <a
              [href]="'tel:' + c().patient.contactNo"
              class="grid h-11 w-11 place-items-center rounded-full bg-brand-50 text-brand-600"
              [attr.aria-label]="'Call ' + c().patient.name"
              ><svg [lucideIcon]="phone" [size]="18"></svg
            ></a>
          }
        </span>
      </div>
    </section>
    <app-section-panel class="mt-3 block" title="Advance Details" [collapsible]="true">
      <dl class="grid gap-2 text-sm sm:grid-cols-2">
        @for (f of fields(); track f.label) {
          <div class="grid grid-cols-[110px_1fr] gap-2">
            <dt class="text-ink-600">{{ f.label }}</dt>
            <dd class="m-0">{{ f.value || 'NA' }}</dd>
          </div>
        }
      </dl>
    </app-section-panel>
  `,
})
export class CasePatientInfoComponent {
  protected readonly phone = LucidePhone;
  readonly c = input.required<CaseDetail>();
  protected readonly fields = computed(() => {
    const p = this.c().patient;
    return [
      { label: 'Gender', value: GENDER_LABELS[p.gender] },
      { label: 'Height (cm)', value: p.heightCm?.toString() },
      { label: 'Weight (kg)', value: p.weightKg?.toString() },
      { label: 'Blood Group', value: p.bloodGroup },
      { label: 'Pin Code', value: p.pinCode },
      { label: 'State', value: p.stateName },
      { label: 'District', value: p.districtName },
      { label: 'Block', value: p.blockName },
      { label: 'Village', value: p.villageName },
      { label: 'Address', value: p.address },
      {
        label: 'Symptom',
        value: this.c()
          .symptoms.map((s) => s.name)
          .join(', '),
      },
    ];
  });
}
