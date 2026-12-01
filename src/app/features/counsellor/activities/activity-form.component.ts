/** CO-08 Activities: create or edit a draft; Save keeps it a draft, Submit publishes it (AD-15). */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { ACTIVITY_TYPE_LABELS, toOptions, type ActivityStatus } from '@contracts';
import type { ApiError } from '@core/api/api-error';
import { MasterOptionsApi } from '@core/api/master-options.api';
import { FieldOpsApi } from '@core/api/operations.api';
import { PATHS } from '@core/config/app-paths';
import { FormErrorPipe } from '@shared/forms/form-error.pipe';
import { PhotoCaptureComponent } from '@shared/forms/photo-capture.component';
import { SearchableSelectComponent } from '@shared/forms/searchable-select.component';
import { applyServerErrors, revealErrors } from '@shared/forms/server-errors';
import { ErrorStateComponent, SkeletonComponent } from '@shared/ui/states.component';
import { ToastService } from '@shared/ui/toast.service';
import { FormActionsComponent } from '../ui/form-actions.component';
import { injectOnlineGuard } from '../ui/online-guard';
import { createActivityForm, patchFromActivity, toActivityRequest } from './activity.form';

@Component({
  selector: 'app-activity-form',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatButtonModule,
    FormErrorPipe,
    SearchableSelectComponent,
    PhotoCaptureComponent,
    FormActionsComponent,
    ErrorStateComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './activity-form.component.html',
})
export class ActivityFormComponent implements OnInit {
  private readonly api = inject(FieldOpsApi);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isOnline = injectOnlineGuard();
  private readonly photos = viewChild(PhotoCaptureComponent);
  /** Route param for activities/:id/edit. */
  readonly id = input<string>();
  protected readonly form = createActivityForm();
  protected readonly types = toOptions(ACTIVITY_TYPE_LABELS);
  protected readonly today = new Date();
  protected readonly villages = toSignal(inject(MasterOptionsApi).options('villages'), {
    initialValue: [],
  });
  protected readonly status = signal<'loading' | 'ready' | 'locked' | 'error'>('ready');
  protected readonly loadError = signal('');
  protected readonly busy = signal<ActivityStatus | null>(null);

  ngOnInit(): void {
    const id = this.id();
    if (!id) return;
    this.status.set('loading');
    this.api
      .activity(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (a) => {
          patchFromActivity(this.form, a);
          queueMicrotask(() => this.photos()?.syncExisting());
          if (a.status !== 'DRAFT') this.form.disable();
          this.status.set(a.status === 'DRAFT' ? 'ready' : 'locked');
        },
        error: (e: ApiError) => {
          this.loadError.set(e.message);
          this.status.set('error');
        },
      });
  }

  protected save(status: ActivityStatus): void {
    if (this.form.invalid) return revealErrors(this.form, this.host.nativeElement);
    if (!this.isOnline() || this.busy()) return;
    this.busy.set(status);
    const body = toActivityRequest(this.form, status);
    const id = this.id();
    (id ? this.api.updateActivity(id, body) : this.api.createActivity(body))
      .pipe(
        finalize(() => this.busy.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toast.success(status === 'DRAFT' ? 'Activity saved as draft' : 'Activity submitted');
          void this.router.navigateByUrl(PATHS.counsellor.camps);
        },
        error: (e: ApiError) =>
          applyServerErrors(this.form, e)
            ? revealErrors(this.form, this.host.nativeElement)
            : this.toast.error(e.message),
      });
  }
}
