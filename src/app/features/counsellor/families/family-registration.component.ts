/** CO-03 Family Registration: creates Family + head-of-household patient (member #1). */
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';
import { LucideDynamicIcon, LucideUserRound } from '@lucide/angular';
import { finalize } from 'rxjs';
import { GENDER_LABELS, STATIC_OPTION_LISTS, toOptions } from '@contracts';
import type { ApiError } from '@core/api/api-error';
import { FamiliesApi } from '@core/api/people.api';
import { PATHS } from '@core/config/app-paths';
import { AgeOrDobComponent } from '@shared/forms/age-or-dob.component';
import { CascadingLocationSelectComponent } from '@shared/forms/cascading-location-select.component';
import { FormErrorPipe } from '@shared/forms/form-error.pipe';
import { revealErrors } from '@shared/forms/server-errors';
import { UniqueCodeInputComponent } from '@shared/forms/unique-code-input.component';
import { SectionPanelComponent } from '@shared/ui/display.components';
import { ToastService } from '@shared/ui/toast.service';
import { applyMappedErrors } from '../ui/apply-api-errors';
import { FormActionsComponent } from '../ui/form-actions.component';
import { injectOnlineGuard } from '../ui/online-guard';
import { injectScopeDefaults } from '../ui/scope-defaults';
import { FamilyAdvanceFieldsComponent } from './family-advance-fields.component';
import { createFamilyForm, toFamilyRequest } from './family.form';

@Component({
  selector: 'app-family-registration',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatRadioModule,
    MatButtonModule,
    LucideDynamicIcon,
    FormErrorPipe,
    AgeOrDobComponent,
    UniqueCodeInputComponent,
    CascadingLocationSelectComponent,
    SectionPanelComponent,
    FormActionsComponent,
    FamilyAdvanceFieldsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './family-registration.component.html',
})
export class FamilyRegistrationComponent implements OnInit {
  private readonly api = inject(FamiliesApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly isOnline = injectOnlineGuard();
  private readonly applyScope = injectScopeDefaults();
  protected readonly avatarIcon = LucideUserRound;
  protected readonly form = createFamilyForm();
  protected readonly genders = toOptions(GENDER_LABELS);
  protected readonly options = STATIC_OPTION_LISTS;
  protected readonly isBusy = signal(false);
  protected readonly advanceOpen = signal(false);

  ngOnInit(): void {
    const { location, region } = this.form.controls;
    this.applyScope({
      stateId: region.controls.stateId,
      districtId: region.controls.districtId,
      blockId: location.controls.blockId,
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      if (this.form.controls.advance.invalid || this.form.controls.region.invalid)
        this.advanceOpen.set(true);
      revealErrors(this.form, this.host.nativeElement);
      return;
    }
    if (!this.isOnline() || this.isBusy()) return;
    this.isBusy.set(true);
    this.api
      .register(toFamilyRequest(this.form))
      .pipe(finalize(() => this.isBusy.set(false)))
      .subscribe({
        next: (res) => {
          this.toast.success(`Family registered · ${res.family.uniqueCode}`);
          void this.router.navigateByUrl(PATHS.counsellor.families);
        },
        error: (e: ApiError) => this.onError(e),
      });
  }

  private onError(e: ApiError): void {
    if (!applyMappedErrors(this.form, e, FIELD_MAP)) this.toast.error(e.message);
    else revealErrors(this.form, this.host.nativeElement);
  }
}

/** API field → form path. */
const FIELD_MAP: Record<string, string> = {
  codePart1: 'code.codePart1',
  codePart2: 'code.codePart2',
  ageYears: 'age.ageYears',
  dob: 'age.dob',
  blockId: 'location.blockId',
  villageId: 'location.villageId',
  stateId: 'region.stateId',
  districtId: 'region.districtId',
  nationalId: 'advance.nationalId',
  heightCm: 'advance.heightCm',
  weightKg: 'advance.weightKg',
  pinCode: 'advance.pinCode',
};
