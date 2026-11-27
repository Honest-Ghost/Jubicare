/** CO-07 Attendance: who was present, location, collection, MMU km (run computed), photos. */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { finalize, map, startWith } from 'rxjs';
import type { ApiError } from '@core/api/api-error';
import { FieldOpsApi } from '@core/api/operations.api';
import { CascadingLocationSelectComponent } from '@shared/forms/cascading-location-select.component';
import { FormErrorPipe } from '@shared/forms/form-error.pipe';
import { PhotoCaptureComponent } from '@shared/forms/photo-capture.component';
import { revealErrors } from '@shared/forms/server-errors';
import { ErrorStateComponent, SkeletonComponent } from '@shared/ui/states.component';
import { ToastService } from '@shared/ui/toast.service';
import { applyMappedErrors } from '../ui/apply-api-errors';
import { FormActionsComponent } from '../ui/form-actions.component';
import { injectOnlineGuard } from '../ui/online-guard';
import { injectScopeDefaults } from '../ui/scope-defaults';
import {
  createAttendanceForm,
  patchFromLog,
  toAttendanceRequest,
  totalRun,
} from './attendance.form';

@Component({
  selector: 'app-attendance',
  imports: [
    ReactiveFormsModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    FormErrorPipe,
    CascadingLocationSelectComponent,
    PhotoCaptureComponent,
    FormActionsComponent,
    ErrorStateComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './attendance.component.html',
})
export class AttendanceComponent implements OnInit {
  private readonly api = inject(FieldOpsApi);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isOnline = injectOnlineGuard();
  private readonly applyScope = injectScopeDefaults();
  private readonly photos = viewChild(PhotoCaptureComponent);
  protected readonly form = createAttendanceForm();
  protected readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly loadError = signal('');
  protected readonly isEditing = signal(false);
  protected readonly showLocation = signal(false);
  protected readonly isBusy = signal(false);
  protected readonly run = toSignal(
    this.form.valueChanges.pipe(
      startWith(null),
      map(() => totalRun(this.form.controls.mmuStartKm.value, this.form.controls.mmuEndKm.value)),
    ),
    { initialValue: null },
  );

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.status.set('loading');
    this.api
      .attendanceToday()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (log) => {
          if (log) {
            patchFromLog(this.form, log);
            this.isEditing.set(true);
            queueMicrotask(() => this.photos()?.syncExisting());
          } else
            this.applyScope({
              districtId: this.form.controls.location.controls.districtId,
              villageId: this.form.controls.location.controls.villageId,
            });
          this.status.set('ready');
        },
        error: (e: ApiError) => {
          this.loadError.set(e.message);
          this.status.set('error');
        },
      });
  }

  protected save(): void {
    if (this.form.invalid) {
      if (this.form.controls.location.invalid) this.showLocation.set(true);
      return revealErrors(this.form, this.host.nativeElement);
    }
    if (!this.isOnline() || this.isBusy()) return;
    this.isBusy.set(true);
    this.api
      .saveAttendance(toAttendanceRequest(this.form))
      .pipe(
        finalize(() => this.isBusy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toast.success('Attendance saved');
          void this.router.navigateByUrl('/home');
        },
        error: (e: ApiError) =>
          applyMappedErrors(this.form, e, {
            districtId: 'location.districtId',
            villageId: 'location.villageId',
          })
            ? revealErrors(this.form, this.host.nativeElement)
            : this.toast.error(e.message),
      });
  }
}
