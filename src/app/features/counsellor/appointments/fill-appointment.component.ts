/** CO-05 Fill Appointment: books an appointment (creating the patient if new) and assigns a doctor. */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';
import { finalize, of } from 'rxjs';
import type { PatientCandidate, PatientDetail } from '@contracts';
import type { ApiError } from '@core/api/api-error';
import { AppointmentsApi } from '@core/api/care.api';
import { MasterOptionsApi } from '@core/api/master-options.api';
import { PatientsApi } from '@core/api/people.api';
import { PATHS } from '@core/config/app-paths';
import { revealErrors } from '@shared/forms/server-errors';
import { SearchableSelectComponent } from '@shared/forms/searchable-select.component';
import { uniqueCodeOf } from '@shared/forms/unique-code-input.component';
import { VitalsFieldsComponent } from '@shared/forms/vitals-fields.component';
import { SectionPanelComponent } from '@shared/ui/display.components';
import { ToastService } from '@shared/ui/toast.service';
import { applyMappedErrors } from '../ui/apply-api-errors';
import { FormActionsComponent } from '../ui/form-actions.component';
import { injectOnlineGuard } from '../ui/online-guard';
import { injectScopeDefaults } from '../ui/scope-defaults';
import { AppointmentIdentityComponent } from './appointment-identity.component';
import { AppointmentOtherFieldsComponent } from './appointment-other-fields.component';
import {
  createAppointmentForm,
  hasContactOrCode,
  prefillPatient,
  toAppointmentRequest,
  syncPregnancyValidators,
  unlockIdentity,
} from './appointment.form';
import { AdvanceDetailsFieldsComponent } from '../ui/advance-details-fields.component';

const FIELD_MAP: Record<string, string> = {
  'patient.contactNo': 'identity.contactNo',
  'patient.name': 'identity.name',
  'pregnancy.trimester': 'pregnancy.trimester',
  pregnancy: 'pregnancy.isPregnant',
  paidAmount: 'paidAmount',
  doctorId: 'doctorId',
};

@Component({
  selector: 'app-fill-appointment',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    SectionPanelComponent,
    SearchableSelectComponent,
    VitalsFieldsComponent,
    FormActionsComponent,
    AppointmentIdentityComponent,
    AppointmentOtherFieldsComponent,
    AdvanceDetailsFieldsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './fill-appointment.component.html',
})
export class FillAppointmentComponent implements OnInit {
  private readonly appointments = inject(AppointmentsApi);
  private readonly patients = inject(PatientsApi);
  private readonly options = inject(MasterOptionsApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isOnline = injectOnlineGuard();
  private readonly applyScope = injectScopeDefaults();
  /** `?patientId=` from CO-04 / CO-06 / CO-13. */
  readonly patientId = input<string>();
  protected readonly form = createAppointmentForm();
  protected readonly doctors = toSignal(this.options.doctors(), { initialValue: [] });
  protected readonly symptoms = toSignal(this.options.options('symptoms'), { initialValue: [] });
  protected readonly existing = signal<{ id: string; name: string } | null>(null);
  protected readonly candidates = signal<readonly PatientCandidate[]>([]);
  protected readonly contactOrCodeMissing = signal(false);
  protected readonly isBusy = signal(false);
  protected readonly advanceOpen = signal(false);
  protected readonly testOpen = signal(false);

  ngOnInit(): void {
    const { feeType, paidAmount } = this.form.controls;
    feeType.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((fee) => {
      paidAmount.setValidators(
        fee === 'PAID' ? [Validators.required, Validators.min(0), Validators.max(100000)] : [],
      );
      paidAmount.updateValueAndValidity();
    });
    const { isPregnant } = this.form.controls.pregnancy.controls;
    isPregnant.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => syncPregnancyValidators(this.form));
    // Only a female patient can be marked pregnant: untick when the gender changes away.
    this.form.controls.identity.controls.gender.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((g) => g !== 'FEMALE' && isPregnant.value && isPregnant.setValue(false));
    const id = this.patientId();
    if (id)
      this.patients
        .detail(id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (p) => this.usePatient(p),
          error: (e: ApiError) => this.toast.error(e.message),
        });
    else this.applyScope({ blockId: this.form.controls.location.controls.blockId });
  }

  protected lookupByContact(): void {
    this.lookup({ contact: this.form.controls.identity.controls.contactNo.value });
  }

  protected lookupByCode(): void {
    const code = uniqueCodeOf(this.form.controls.identity.controls.code);
    if (!code) return this.form.controls.identity.controls.code.markAllAsTouched();
    this.lookup({ code });
  }

  protected usePatient(p: PatientDetail | PatientCandidate): void {
    prefillPatient(this.form, p);
    this.existing.set({ id: p.id, name: p.name });
    this.candidates.set([]);
    this.contactOrCodeMissing.set(false);
  }

  protected unlock(): void {
    this.existing.set(null);
    unlockIdentity(this.form);
  }

  protected submit(): void {
    const missing = !this.existing() && !hasContactOrCode(this.form);
    this.contactOrCodeMissing.set(missing);
    if (this.form.invalid || missing) {
      if (this.form.controls.vitals.invalid) this.testOpen.set(true);
      if (this.form.controls.advance.invalid) this.advanceOpen.set(true);
      return revealErrors(this.form, this.host.nativeElement);
    }
    if (!this.isOnline() || this.isBusy()) return;
    this.isBusy.set(true);
    this.appointments
      .create(toAppointmentRequest(this.form, this.existing()?.id ?? null))
      .pipe(finalize(() => this.isBusy.set(false)))
      .subscribe({
        next: () => {
          this.toast.success('Appointment booked');
          void this.router.navigateByUrl(PATHS.counsellor.appointmentStatus);
        },
        error: (e: ApiError) =>
          applyMappedErrors(this.form, e, FIELD_MAP)
            ? revealErrors(this.form, this.host.nativeElement)
            : this.toast.error(e.message),
      });
  }

  private lookup(query: { contact?: string; code?: string }): void {
    (this.isOnline() ? this.patients.lookup(query) : of([]))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          if (rows.length === 1 && rows[0]) this.usePatient(rows[0]);
          else this.candidates.set(rows);
          if (!rows.length)
            this.toast.info('No registered patient found — continue as a new patient.');
        },
        error: (e: ApiError) => this.toast.error(e.message),
      });
  }
}
