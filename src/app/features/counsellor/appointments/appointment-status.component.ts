/** CO-06 Appointment Status: offline/online search, village filter, New / Assigned / Not Assigned cards. */
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';
import { LucideCalendarCheck, LucideCalendarClock, LucideCalendarPlus } from '@lucide/angular';
import { AppointmentsApi } from '@core/api/care.api';
import { MasterOptionsApi } from '@core/api/master-options.api';
import { PATHS } from '@core/config/app-paths';
import { injectLoadable } from '@shared/data/loadable';
import { ErrorStateComponent } from '@shared/ui/states.component';
import { HomeTileComponent } from '@shared/ui/tiles.component';
import { AppointmentSearchState } from './appointment-search.state';
import { PatientSearchPanelComponent } from './patient-search-panel.component';
import type { PatientHit } from './patient-search.service';

@Component({
  selector: 'app-appointment-status',
  imports: [
    FormsModule,
    MatRadioModule,
    MatFormFieldModule,
    MatSelectModule,
    HomeTileComponent,
    ErrorStateComponent,
    PatientSearchPanelComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="mb-3 text-sm text-ink-600">
      Search appointment by mobile number or name, if already registered.
    </p>
    <section class="card mb-4 grid gap-2 p-4">
      <mat-radio-group
        class="flex gap-6"
        aria-label="Search mode"
        [ngModel]="state.mode()"
        (ngModelChange)="state.mode.set($event)"
      >
        <mat-radio-button value="OFFLINE">Offline Search</mat-radio-button>
        <mat-radio-button value="ONLINE">Online Search</mat-radio-button>
      </mat-radio-group>
      <mat-form-field appearance="outline" subscriptSizing="dynamic"
        ><mat-label>Select Village</mat-label>
        <mat-select [ngModel]="village()" (ngModelChange)="village.set($event)">
          <mat-option [value]="''">All villages</mat-option>
          @for (v of villages(); track v.id) {
            <mat-option [value]="v.name">{{ v.name }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <app-patient-search-panel
        [isOffline]="state.mode() === 'OFFLINE'"
        [villageName]="village() || undefined"
        (picked)="book($event)"
      />
    </section>
    @if (summary.error(); as err) {
      <app-error-state [message]="err.message" (retry)="summary.load()" />
    }
    <div class="grid gap-3 sm:grid-cols-3">
      <app-home-tile
        label="New Appointments"
        [icon]="i.add"
        [link]="P.appointmentNew"
        [tall]="true"
        class="new"
      />
      <app-home-tile
        label="Assigned Appointments"
        [icon]="i.assigned"
        [link]="P.appointmentList"
        [queryParams]="{ assignment: 'ASSIGNED' }"
        [value]="assigned()"
        [tall]="true"
      />
      <app-home-tile
        label="Not Assigned Appointments"
        [icon]="i.notAssigned"
        [link]="P.appointmentList"
        [queryParams]="{ assignment: 'NOT_ASSIGNED' }"
        [value]="notAssigned()"
        [tall]="true"
      />
    </div>
  `,
  styles: `
    :host ::ng-deep .new .tile {
      background: var(--brand-600);
      color: #fff;
      border-color: var(--brand-600);
    }
  `,
})
export class AppointmentStatusComponent {
  private readonly api = inject(AppointmentsApi);
  private readonly router = inject(Router);
  protected readonly state = inject(AppointmentSearchState);
  protected readonly P = PATHS.counsellor;
  protected readonly i = {
    add: LucideCalendarPlus,
    assigned: LucideCalendarCheck,
    notAssigned: LucideCalendarClock,
  };
  protected readonly villages = toSignal(inject(MasterOptionsApi).options('villages'), {
    initialValue: [],
  });
  protected readonly village = signal('');
  protected readonly summary = injectLoadable(() => this.api.statusSummary());
  protected readonly assigned = computed(() => this.summary.data()?.assigned ?? null);
  protected readonly notAssigned = computed(() => this.summary.data()?.notAssigned ?? null);

  protected book(hit: PatientHit): void {
    void this.router.navigate([PATHS.counsellor.appointmentNew], {
      queryParams: { patientId: hit.id },
    });
  }
}
