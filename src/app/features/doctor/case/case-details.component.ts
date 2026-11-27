/**
 * DR-04 Case Details (core clinical form) and DR-05 recap. Pending case → editable form with
 * confirm-on-submit; attended case → read-only recap (a case is immutable after submit, A-01).
 */
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { LucideChevronRight, LucideDynamicIcon, LucideHistory } from '@lucide/angular';
import { filter, finalize, switchMap } from 'rxjs';
import type { CaseDetail } from '@contracts';
import { CasesApi } from '@core/api/care.api';
import { toApiError } from '@core/api/api-error';
import { MasterOptionsApi } from '@core/api/master-options.api';
import { PATHS } from '@core/config/app-paths';
import { injectLoadable } from '@shared/data/loadable';
import { FormErrorPipe } from '@shared/forms/form-error.pipe';
import { PrescriptionLinesComponent } from '@shared/forms/prescription-lines.component';
import { SearchableSelectComponent } from '@shared/forms/searchable-select.component';
import { applyServerErrors, revealErrors } from '@shared/forms/server-errors';
import { VitalsFieldsComponent } from '@shared/forms/vitals-fields.component';
import { ConfirmDialogService } from '@shared/ui/confirm-dialog';
import { SectionPanelComponent } from '@shared/ui/display.components';
import { ErrorStateComponent, SkeletonComponent } from '@shared/ui/states.component';
import { ToastService } from '@shared/ui/toast.service';
import { CasePatientInfoComponent } from './case-patient-info.component';
import { caseSubmitValue, createCaseForm, type CaseForm } from './case-form';
import { CaseRecapComponent, CaseRecapDialogComponent } from './case-recap.component';
import { HistoryDialogComponent } from './history-dialog.component';

@Component({
  selector: 'app-case-details',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    LucideDynamicIcon,
    FormErrorPipe,
    SectionPanelComponent,
    VitalsFieldsComponent,
    SearchableSelectComponent,
    PrescriptionLinesComponent,
    ErrorStateComponent,
    SkeletonComponent,
    CasePatientInfoComponent,
    CaseRecapComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './case-details.component.html',
  styles: `
    .history-pill {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      min-height: 48px;
      padding: 0 16px;
      border: 0;
      border-radius: 999px;
      background: var(--accent-400);
      color: var(--brand-900);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    .sticky-action {
      position: sticky;
      bottom: 0;
      z-index: 5;
      padding: 12px 0 calc(12px + env(safe-area-inset-bottom));
      background: linear-gradient(to top, var(--surface-50) 70%, transparent);
    }
  `,
})
export class CaseDetailsComponent implements OnInit {
  private readonly api = inject(CasesApi);
  private readonly options = inject(MasterOptionsApi);
  private readonly dialog = inject(MatDialog);
  private readonly confirm = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly id = input.required<string>();
  protected readonly icons = { history: LucideHistory, chevron: LucideChevronRight };
  protected readonly detail = injectLoadable(() => this.api.detail(this.id()), {
    immediate: false,
  });
  protected readonly form = signal<CaseForm | null>(null);
  protected readonly isSubmitting = signal(false);
  protected readonly searchDiseases = (q: string) => this.options.options('diseases', { q });

  constructor() {
    effect(() => {
      const c = this.detail.data();
      if (c && c.caseStatus === 'PENDING' && !this.form()) this.form.set(createCaseForm(c));
    });
  }

  ngOnInit(): void {
    this.detail.load();
  }

  protected openHistory(c: CaseDetail): void {
    this.dialog.open(HistoryDialogComponent, {
      data: { patientId: c.patient.id, name: c.patient.name },
      width: '560px',
      maxWidth: '94vw',
    });
  }

  protected submit(form: CaseForm): void {
    if (form.invalid) return revealErrors(form, this.host.nativeElement);
    this.confirm
      .confirm({
        title: 'Submit case?',
        message: "You can't edit it afterwards.",
        confirmLabel: 'Submit',
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.isSubmitting.set(true);
          return this.api
            .submit(this.id(), caseSubmitValue(form))
            .pipe(finalize(() => this.isSubmitting.set(false)));
        }),
      )
      .subscribe({
        next: (c) => this.onSubmitted(c),
        error: (e: unknown) => this.onError(form, e),
      });
  }

  protected backToList(): void {
    void this.router.navigate([PATHS.doctor.patients], { queryParams: { status: 'PENDING' } });
  }

  private onSubmitted(c: CaseDetail): void {
    this.toast.success('Case submitted');
    this.detail.set(c);
    this.form.set(null);
    this.dialog.open(CaseRecapDialogComponent, { data: c, width: '520px', maxWidth: '94vw' });
  }

  private onError(form: CaseForm, e: unknown): void {
    const err = toApiError(e);
    if (err.code === 'VALIDATION_ERROR' && applyServerErrors(form, err))
      return revealErrors(form, this.host.nativeElement);
    this.toast.error(err.message);
    if (err.code === 'INVALID_STATE') this.detail.load();
  }
}
