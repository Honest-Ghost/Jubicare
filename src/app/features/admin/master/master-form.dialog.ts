/** Add / Edit dialog for a master row (name + direct parent); full-screen on phones. */
import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { finalize } from 'rxjs';
import type { MasterCreate, MasterRow } from '@contracts';
import { toApiError } from '@core/api/api-error';
import { MasterOptionsApi } from '@core/api/master-options.api';
import { MasterApi } from '@core/api/people.api';
import { CascadingLocationSelectComponent } from '@shared/forms/cascading-location-select.component';
import { FormErrorPipe } from '@shared/forms/form-error.pipe';
import { applyServerErrors, revealErrors } from '@shared/forms/server-errors';
import type { MasterDescriptor } from './master-descriptors';
import { FORM_FIELD_DEFAULTS } from '@shared/forms/form-field-defaults';

export interface MasterFormData {
  readonly descriptor: MasterDescriptor;
  readonly row: MasterRow | null;
}

@Component({
  selector: 'app-master-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    CascadingLocationSelectComponent,
    FormErrorPipe,
  ],
  providers: [FORM_FIELD_DEFAULTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>{{ data.row ? 'Edit' : 'Add' }} {{ data.descriptor.singular }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()" novalidate>
      <mat-dialog-content class="grid gap-2">
        @if (data.descriptor.parentLevels.length) {
          <app-cascading-location-select
            [group]="parents"
            [required]="data.descriptor.parentLevels"
            gridClass="grid-cols-1"
          />
        }
        <mat-form-field appearance="outline">
          <mat-label>{{ data.descriptor.singular }} Name</mat-label>
          <input matInput formControlName="name" required cdkFocusInitial />
          <mat-error>{{ form.controls.name.errors | formError: 'Name' }}</mat-error>
        </mat-form-field>
        @if (error()) {
          <p class="text-sm text-danger" role="alert">{{ error() }}</p>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancel</button>
        <button mat-flat-button type="submit" [disabled]="isSaving()">
          {{ isSaving() ? 'Saving…' : data.row ? 'Update' : 'Save' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
})
export class MasterFormDialog {
  protected readonly data = inject<MasterFormData>(MAT_DIALOG_DATA);
  private readonly ref = inject<MatDialogRef<MasterFormDialog, MasterRow>>(MatDialogRef);
  private readonly api = inject(MasterApi);
  private readonly options = inject(MasterOptionsApi);
  private readonly host = inject(ElementRef<HTMLElement>);
  protected readonly isSaving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = new FormGroup({
    name: new FormControl(this.data.row?.name ?? '', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)],
    }),
  });
  protected readonly parents = new FormGroup<Record<string, FormControl<string | null>>>(
    Object.fromEntries(
      this.data.descriptor.parentLevels.map((k) => [
        k,
        new FormControl<string | null>(
          (this.data.row as Partial<Record<string, string>> | null)?.[k] ?? null,
          Validators.required,
        ),
      ]),
    ),
  );

  protected save(): void {
    if (this.form.invalid || this.parents.invalid) {
      this.parents.markAllAsTouched();
      return revealErrors(this.form, this.host.nativeElement);
    }
    this.isSaving.set(true);
    const { entity } = this.data.descriptor;
    const req = this.data.row
      ? this.api.update(entity, this.data.row.id, this.body())
      : this.api.create(entity, this.body());
    req.pipe(finalize(() => this.isSaving.set(false))).subscribe({
      next: (row) => {
        this.options.invalidate();
        this.ref.close(row);
      },
      error: (e: unknown) => {
        const err = toApiError(e);
        if (!applyServerErrors(this.form, err)) this.error.set(err.message);
      },
    });
  }

  /** Name + the direct parent only (the API derives higher levels). */
  private body(): MasterCreate {
    const levels = this.data.descriptor.parentLevels;
    const parent = levels[levels.length - 1];
    const value = parent ? this.parents.controls[parent]?.value : null;
    return {
      name: this.form.controls.name.value.trim(),
      ...(parent && value ? { [parent]: value } : {}),
    };
  }
}
