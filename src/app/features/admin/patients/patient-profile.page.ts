/** AD-03 Patient Profile: profile card + Latest Case Details, Print (→ AD-04), WhatsApp share, previous visits. */
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LucideDynamicIcon, LucidePrinter, LucideShare2 } from '@lucide/angular';
import { BLOOD_GROUPS, VITAL_KEYS, VITAL_LABELS } from '@contracts';
import { PatientsApi } from '@core/api/people.api';
import { PATHS } from '@core/config/app-paths';
import { formatDate } from '@core/util/date';
import { injectLoadable } from '@shared/data/loadable';
import { PageHeaderComponent } from '@shared/ui/page-header.component';
import { ProfileCardComponent, type ProfileLine } from '@shared/ui/profile-card.component';
import { SectionPanelComponent } from '@shared/ui/display.components';
import {
  EmptyStateComponent,
  ErrorStateComponent,
  SkeletonComponent,
} from '@shared/ui/states.component';
import { crumbs } from '../ui/admin-crumbs';
import { whatsAppLink } from './patient-share';
import { PatientVisitsComponent } from './patient-visits.component';

@Component({
  selector: 'app-patient-profile-page',
  imports: [
    PageHeaderComponent,
    ProfileCardComponent,
    SectionPanelComponent,
    SkeletonComponent,
    ErrorStateComponent,
    EmptyStateComponent,
    MatButtonModule,
    RouterLink,
    LucideDynamicIcon,
    PatientVisitsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './patient-profile.page.html',
  styleUrl: './patient-profile.page.scss',
})
export class PatientProfilePage {
  private readonly api = inject(PatientsApi);
  protected readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
  protected readonly icons = { print: LucidePrinter, share: LucideShare2 };
  protected readonly crumbs = crumbs(
    { label: 'Patient List', link: PATHS.admin.patients },
    { label: 'Patient Profile' },
  );
  protected readonly vitalKeys = VITAL_KEYS;
  protected readonly vitalLabels = VITAL_LABELS;
  protected readonly fmt = formatDate;
  protected readonly isNA = (v: number | null | undefined): boolean =>
    v === null || v === undefined;
  protected readonly patient = injectLoadable(() => this.api.detail(this.id));
  protected readonly visitsOpen = signal(false);
  protected readonly history = injectLoadable(() => this.api.history(this.id), {
    immediate: false,
  });
  protected readonly shareUrl = computed(() => {
    const p = this.patient.data();
    return p ? whatsAppLink(p) : '#';
  });
  protected readonly lines = computed<ProfileLine[]>(() => {
    const p = this.patient.data();
    if (!p) return [];
    return [
      { label: 'Patient ID', value: p.displayId },
      {
        label: 'Address',
        value: [p.address, p.villageName, p.blockName, p.districtName, p.stateName]
          .filter(Boolean)
          .join(', '),
      },
      { label: 'Contact', value: p.contactNo },
      {
        label: 'Blood Group',
        value:
          p.bloodGroup && (BLOOD_GROUPS as readonly string[]).includes(p.bloodGroup)
            ? p.bloodGroup
            : null,
      },
      { label: 'Height (cm)', value: p.heightCm?.toString() },
      { label: 'Weight (kg)', value: p.weightKg?.toString() },
    ];
  });

  protected toggleVisits(open: boolean): void {
    this.visitsOpen.set(open);
    if (open && this.history.status() === 'idle') this.history.load();
  }
}
