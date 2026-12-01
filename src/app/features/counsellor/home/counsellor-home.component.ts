/**
 * CO-01 Counsellor Home: hero, old-app counters (Registered today / Completed today / Past 7 days),
 * today's registered patients with where each one is in the pathway, Register New Patient, then
 * the 9 tiles in spec order (A-08 for tiles 7–9).
 */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import {
  LucideBaby,
  LucideCalendarCheck,
  LucideClipboardCheck,
  LucideHousePlus,
  LucidePill,
  LucideStethoscope,
  LucideTent,
  LucideUsers,
  LucideUserSearch,
  LucideUserPlus,
  LucideDynamicIcon,
} from '@lucide/angular';
import type { AppointmentRow } from '@contracts';
import { AppointmentsApi } from '@core/api/care.api';
import {
  HomeCountersComponent,
  HomeQueueComponent,
  type HomeCounter,
  type HomeQueueRow,
} from '@shared/ui/home-dashboard.components';
import type { BadgeTone } from '@shared/ui/status-badge.component';
import { AuthStore } from '@core/auth/auth.store';
import { PATHS } from '@core/config/app-paths';
import { OnlineStatusService } from '@core/util/online-status.service';
import { injectHomeQueue, injectHomeSummary } from '@shared/data/home-summary';
import { ErrorStateComponent } from '@shared/ui/states.component';
import { HomeHeroComponent } from '@shared/ui/home-hero.component';
import { HomeTileComponent } from '@shared/ui/tiles.component';

@Component({
  selector: 'app-counsellor-home',
  imports: [
    HomeHeroComponent,
    HomeTileComponent,
    ErrorStateComponent,
    HomeCountersComponent,
    HomeQueueComponent,
    MatButtonModule,
    RouterLink,
    LucideDynamicIcon,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-home-hero [name]="auth.user()?.name ?? ''" role="Counsellor" [online]="online()" />
    @if (summary.error(); as err) {
      <app-error-state [message]="err.message" (retry)="summary.load()" />
    }
    <div class="mb-6 grid grid-cols-[minmax(0,1fr)] gap-4">
      <app-home-counters [counters]="counters()" />
      <app-home-queue
        title="Registered Patients (Today)"
        [rows]="rows()"
        [total]="queue.data()?.total ?? null"
        emptyText="No patients registered yet today."
        [viewAllLink]="P.appointmentList"
        [viewAllQuery]="{ fromDate: today, toDate: today }"
      />
      <a mat-flat-button class="register-cta" [routerLink]="P.appointmentNew">
        <svg [lucideIcon]="i.register" [size]="20" class="mr-2 inline"></svg>Register New Patient
      </a>
    </div>
    <h2 class="section-title">Today's work</h2>
    <div class="grid auto-rows-fr gap-3 sm:grid-cols-2">
      <app-home-tile
        label="Appointments"
        [icon]="i.appointments"
        [link]="P.appointmentStatus"
        [value]="s()?.appointments ?? null"
      />
      <app-home-tile
        label="Doctor to Address Appointment"
        [icon]="i.doctor"
        [link]="P.doctorCaseStatus"
        [value]="s()?.doctorToAddress ?? null"
      />
      <app-home-tile
        label="Medicine to be Delivered"
        [icon]="i.medicine"
        [link]="P.pharmacistCaseStatus"
        [value]="s()?.medicineToBeDelivered ?? null"
      />
      <app-home-tile
        label="Pending Attendance"
        [icon]="i.attendance"
        [link]="P.attendance"
        [value]="attendance()"
      />
    </div>
    <h2 class="section-title mt-6">Programmes & records</h2>
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <app-home-tile
        label="Nutrition Growth"
        [icon]="i.nutrition"
        [link]="P.nutrition"
        [compact]="true"
      />
      <app-home-tile
        label="Smart Clinic"
        [icon]="i.clinic"
        [link]="P.smartClinic"
        [compact]="true"
      />
      <app-home-tile
        label="Patient List"
        [icon]="i.patients"
        [link]="P.patients"
        [compact]="true"
      />
      <app-home-tile label="Family List" [icon]="i.families" [link]="P.families" [compact]="true" />
      <app-home-tile label="Camp List" [icon]="i.camps" [link]="P.camps" [compact]="true" />
    </div>
  `,
  styles: `
    .register-cta {
      min-height: 52px;
      font-size: 16px;
    }
  `,
})
export class CounsellorHomeComponent {
  private readonly appointments = inject(AppointmentsApi);
  protected readonly today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(
    new Date(),
  );
  protected readonly auth = inject(AuthStore);
  protected readonly online = inject(OnlineStatusService).isOnline;
  protected readonly P = PATHS.counsellor;
  protected readonly i = {
    appointments: LucideCalendarCheck,
    doctor: LucideStethoscope,
    medicine: LucidePill,
    attendance: LucideClipboardCheck,
    nutrition: LucideBaby,
    clinic: LucideHousePlus,
    patients: LucideUserSearch,
    families: LucideUsers,
    camps: LucideTent,
    register: LucideUserPlus,
  };
  protected readonly summary = injectHomeSummary('COUNSELLOR');
  protected readonly s = this.summary.data;
  protected readonly queue = injectHomeQueue<AppointmentRow>(() =>
    this.appointments.list({ fromDate: this.today, toDate: this.today, page: 1, pageSize: 5 }),
  );
  protected readonly counters = computed<HomeCounter[]>(() => {
    const s = this.s();
    return [
      {
        label: 'Registered today',
        value: s?.registeredToday ?? null,
        tone: 'brand',
        link: this.P.appointmentList,
        queryParams: { fromDate: this.today, toDate: this.today },
      },
      { label: 'Completed today', value: s?.completedToday ?? null, tone: 'accent' },
      { label: 'Past 7 days', value: s?.registeredPast7Days ?? null, tone: 'success' },
    ];
  });
  protected readonly rows = computed<HomeQueueRow[] | null>(() => {
    const q = this.queue.data();
    if (!q) return null;
    return q.rows.map((r) => {
      const [label, tone] = stageOf(r);
      return {
        id: r.id,
        title: r.patientName,
        subtitle: [r.ageYears !== null ? `${r.ageYears}y` : null, r.villageName]
          .filter(Boolean)
          .join(' · '),
        status: label,
        statusLabel: label,
        tone,
        link: this.P.patients,
        queryParams: { q: r.patientName },
      };
    });
  });
  protected readonly attendance = computed(() =>
    this.s() ? (this.s()?.attendance === 'DONE' ? 'Done' : 'Pending') : null,
  );
}

/** Where today's patient is in Counsellor → Doctor → Pharmacist (old app: "With Doctor"). */
function stageOf(r: AppointmentRow): [string, BadgeTone] {
  if (!r.doctorId) return ['Not assigned', 'warning'];
  if (r.caseStatus === 'PENDING') return ['With Doctor', 'brand'];
  if (r.deliveryStatus === 'PENDING') return ['At Pharmacy', 'info'];
  return ['Completed', 'success'];
}
