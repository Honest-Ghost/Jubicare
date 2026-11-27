/** AD-07 Doctor summary · AD-10 Counsellor view · AD-13 Pharmacist profile. */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LucideCalendarCheck, LucideCalendarDays, LucideHourglass } from '@lucide/angular';
import type { StaffPatientRow, StaffRoleSlug } from '@contracts';
import { StaffApi } from '@core/api/people.api';
import { injectLoadable } from '@shared/data/loadable';
import { injectPagedList } from '@shared/data/paged-list';
import type { FilterField } from '@shared/ui/filter-bar.component';
import { PageHeaderComponent } from '@shared/ui/page-header.component';
import { ProfileCardComponent, type ProfileLine } from '@shared/ui/profile-card.component';
import { ErrorStateComponent, SkeletonComponent } from '@shared/ui/states.component';
import { StatTileComponent } from '@shared/ui/tiles.component';
import { crumbs } from '../ui/admin-crumbs';
import { TableSectionComponent } from '../ui/table-section.component';
import { PENDING_COLUMNS, STAFF_CONFIG } from './staff-config';

@Component({
  selector: 'app-staff-summary-page',
  imports: [
    PageHeaderComponent,
    ProfileCardComponent,
    StatTileComponent,
    TableSectionComponent,
    SkeletonComponent,
    ErrorStateComponent,
    MatButtonModule,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './staff-summary.page.html',
})
export class StaffSummaryPage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(StaffApi);
  protected readonly cfg = STAFF_CONFIG[this.route.snapshot.data['role'] as StaffRoleSlug];
  protected readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  protected readonly icons = {
    total: LucideCalendarDays,
    pending: LucideHourglass,
    today: LucideCalendarCheck,
  };
  protected readonly crumbs = crumbs(
    { label: `${this.cfg.title} List`, link: this.cfg.basePath },
    { label: this.cfg.title },
  );
  protected readonly summary = injectLoadable(() => this.api.summary(this.cfg.slug, this.id));
  protected readonly trackBy = (r: StaffPatientRow) => `${r.patientId}-${r.appointmentId ?? ''}`;
  protected readonly patientFilters: FilterField[] = [
    { kind: 'location', levels: ['stateId', 'districtId'] },
    { kind: 'text', key: 'q', label: 'Name' },
  ];
  protected readonly pending = injectPagedList<StaffPatientRow>({
    fetch: (q) => this.api.patients(this.cfg.slug, this.id, q),
    fixed: { pending: 'true' },
    defaults: {},
    pageSize: 10,
    syncUrl: false,
  });
  protected readonly patients = injectPagedList<StaffPatientRow>({
    fetch: (q) => this.api.patients(this.cfg.slug, this.id, q),
    defaults: { stateId: '', districtId: '', q: '' },
    pageSize: 10,
  });
  protected readonly lines = computed<ProfileLine[]>(() => {
    const p = this.summary.data()?.profile;
    if (!p) return [];
    const reg = p.registrationNo ? [{ label: 'Registration No', value: p.registrationNo }] : [];
    return [
      ...reg,
      { label: 'Contact No.', value: p.contactNo },
      { label: 'Address', value: p.address },
      { label: 'Location', value: `${p.districtName}, ${p.stateName}` },
    ];
  });
  protected readonly pendingColumns = PENDING_COLUMNS;
  protected readonly patientsTitle =
    this.cfg.slug === 'doctors'
      ? 'Total Patient'
      : this.cfg.slug === 'counsellors'
        ? 'Registered Patients'
        : 'Patients';
}
