/** AD-06 / AD-09 / AD-12 staff Add / Edit (one form, role differences from STAFF_CONFIG). */
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, type Observable } from 'rxjs';
import { APPLICABLE_LABELS, toOptions, type StaffDetail, type StaffRoleSlug } from '@contracts';
import { toApiError } from '@core/api/api-error';
import { StaffApi } from '@core/api/people.api';
import { AuthStore } from '@core/auth/auth.store';
import { CascadingLocationSelectComponent } from '@shared/forms/cascading-location-select.component';
import { FormErrorPipe } from '@shared/forms/form-error.pipe';
import { PhotoCaptureComponent } from '@shared/forms/photo-capture.component';
import { applyServerErrors, revealErrors } from '@shared/forms/server-errors';
import { PageHeaderComponent } from '@shared/ui/page-header.component';
import { ErrorStateComponent, SkeletonComponent } from '@shared/ui/states.component';
import { ToastService } from '@shared/ui/toast.service';
import { crumbs } from '../ui/admin-crumbs';
import { AccessListsComponent } from './access-lists.component';
import { STAFF_CONFIG } from './staff-config';
import { createStaffForm, patchStaffForm, staffCreateBody, staffUpdateBody } from './staff-form';
import { FormSectionComponent } from '@shared/ui/form-section.component';

@Component({
  selector: 'app-staff-form-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    PageHeaderComponent,
    CascadingLocationSelectComponent,
    PhotoCaptureComponent,
    AccessListsComponent,
    FormErrorPipe,
    SkeletonComponent,
    ErrorStateComponent,
    FormSectionComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './staff-form.page.html',
})
export class StaffFormPage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(StaffApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly host = inject(ElementRef<HTMLElement>);
  protected readonly partnerName = inject(AuthStore).partner()?.name ?? '';
  protected readonly cfg = STAFF_CONFIG[this.route.snapshot.data['role'] as StaffRoleSlug];
  protected readonly id = this.route.snapshot.paramMap.get('id');
  protected readonly isCreate = this.id === null;
  protected readonly form = createStaffForm(this.cfg, this.isCreate);
  protected readonly applicableOptions = toOptions(APPLICABLE_LABELS);
  protected readonly title = `${this.isCreate ? 'Add' : 'Edit'} ${this.cfg.title}`;
  protected readonly crumbs = crumbs(
    { label: `${this.cfg.title} List`, link: this.cfg.basePath },
    { label: this.title },
  );
  protected readonly status = signal<'loading' | 'ready' | 'error'>(
    this.isCreate ? 'ready' : 'loading',
  );
  protected readonly loadError = signal('');
  protected readonly isSaving = signal(false);
  private readonly photos = viewChildren(PhotoCaptureComponent);

  constructor() {
    if (!this.isCreate) this.load();
  }

  protected load(): void {
    this.status.set('loading');
    this.api.detail(this.cfg.slug, this.id ?? '').subscribe({
      next: (d) => this.fill(d),
      error: (e: unknown) => {
        this.loadError.set(toApiError(e).message);
        this.status.set('error');
      },
    });
  }

  protected save(): void {
    if (this.form.invalid) return revealErrors(this.form, this.host.nativeElement);
    this.isSaving.set(true);
    const req: Observable<StaffDetail> = this.isCreate
      ? this.api.create(this.cfg.slug, staffCreateBody(this.form, this.cfg))
      : this.api.update(this.cfg.slug, this.id ?? '', staffUpdateBody(this.form, this.cfg));
    req.pipe(finalize(() => this.isSaving.set(false))).subscribe({
      next: (d) => {
        this.toast.success(`${this.cfg.title} ${this.isCreate ? 'added' : 'updated'}`);
        void this.router.navigate([this.cfg.basePath, d.id]);
      },
      error: (e: unknown) => {
        const err = toApiError(e);
        if (!applyServerErrors(this.form, err)) this.toast.error(err.message);
        else revealErrors(this.form, this.host.nativeElement);
      },
    });
  }

  private fill(d: StaffDetail): void {
    patchStaffForm(this.form, d);
    this.status.set('ready');
    queueMicrotask(() => this.photos().forEach((p) => p.syncExisting()));
  }
}
