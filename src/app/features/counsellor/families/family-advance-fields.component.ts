/** CO-03 "Advance Details" fields (collapsed by default). */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { STATIC_OPTION_LISTS } from '@contracts';
import { CascadingLocationSelectComponent } from '@shared/forms/cascading-location-select.component';
import { FormErrorPipe } from '@shared/forms/form-error.pipe';
import type { FamilyForm } from './family.form';

@Component({
  selector: 'app-family-advance-fields',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatRadioModule,
    FormErrorPipe,
    CascadingLocationSelectComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let a = form().controls.advance;
    <div class="grid gap-x-3 sm:grid-cols-2" [formGroup]="a">
      <mat-form-field appearance="outline" class="sm:col-span-2">
        <mat-label>Aadhaar Number</mat-label>
        <input
          matInput
          formControlName="nationalId"
          type="password"
          inputmode="numeric"
          maxlength="12"
          autocomplete="off"
        />
        <mat-hint>12 digits · hidden while typing</mat-hint>
        <mat-error>{{ a.controls.nationalId.errors | formError: 'Aadhaar number' }}</mat-error>
      </mat-form-field>
      <mat-form-field appearance="outline"
        ><mat-label>Height (cm)</mat-label
        ><input matInput type="number" inputmode="decimal" formControlName="heightCm" />
        <mat-error>{{
          a.controls.heightCm.errors | formError: 'Height'
        }}</mat-error></mat-form-field
      >
      <mat-form-field appearance="outline"
        ><mat-label>Weight (kg)</mat-label
        ><input matInput type="number" inputmode="decimal" formControlName="weightKg" />
        <mat-error>{{
          a.controls.weightKg.errors | formError: 'Weight'
        }}</mat-error></mat-form-field
      >
      <mat-form-field appearance="outline"
        ><mat-label>Blood Group</mat-label>
        <mat-select formControlName="bloodGroup"
          ><mat-option [value]="null">—</mat-option>
          @for (o of opts.bloodGroups; track o.value) {
            <mat-option [value]="o.value">{{ o.label }}</mat-option>
          }
        </mat-select></mat-form-field
      >
      <mat-form-field appearance="outline"
        ><mat-label>Category</mat-label>
        <mat-select formControlName="category"
          ><mat-option [value]="null">—</mat-option>
          @for (o of opts.categories; track o.value) {
            <mat-option [value]="o.value">{{ o.label }}</mat-option>
          }
        </mat-select></mat-form-field
      >
      <fieldset class="mb-4">
        <legend class="mb-1 text-sm font-medium">Person with Disability</legend>
        <mat-radio-group
          formControlName="isPwd"
          class="flex gap-4"
          aria-label="Person with disability"
        >
          <mat-radio-button [value]="true">Yes</mat-radio-button
          ><mat-radio-button [value]="false">No</mat-radio-button>
        </mat-radio-group>
      </fieldset>
      <mat-form-field appearance="outline"
        ><mat-label>Pin Code</mat-label
        ><input matInput formControlName="pinCode" inputmode="numeric" maxlength="6" />
        <mat-error>{{
          a.controls.pinCode.errors | formError: 'Pin code'
        }}</mat-error></mat-form-field
      >
      <div class="sm:col-span-2">
        <app-cascading-location-select
          [group]="form().controls.region"
          [required]="['stateId', 'districtId']"
        />
      </div>
      <mat-form-field appearance="outline" class="sm:col-span-2"
        ><mat-label>Address</mat-label
        ><textarea matInput rows="2" formControlName="address"></textarea>
      </mat-form-field>
    </div>
  `,
})
export class FamilyAdvanceFieldsComponent {
  readonly form = input.required<FamilyForm>();
  protected readonly opts = STATIC_OPTION_LISTS;
}
