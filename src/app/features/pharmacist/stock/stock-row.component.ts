/** PH-04 stock row with inline quantity edit (≥ 0) and per-row save. */
import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { LucideCheck, LucideDynamicIcon } from '@lucide/angular';
import { finalize } from 'rxjs';
import { LIMITS, type StockRow } from '@contracts';
import { DispensingApi } from '@core/api/care.api';
import { toApiError } from '@core/api/api-error';
import { FormErrorPipe } from '@shared/forms/form-error.pipe';
import { AppValidators } from '@shared/forms/validators';
import { ToastService } from '@shared/ui/toast.service';

@Component({
  selector: 'app-stock-row',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatTooltipModule,
    LucideDynamicIcon,
    FormErrorPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card flex items-center gap-2 px-3 py-2">
      <span class="min-w-0 flex-1 text-sm font-medium text-ink-900"
        >{{ row().medicineName }}
        @if (saved() === 0) {
          <span
            class="mt-0.5 block w-fit rounded-full bg-red-50 px-2 text-xs font-semibold text-danger"
            >Out of stock</span
          >
        }
      </span>
      <!-- Row context names the field (aria-label); a visible label per row is noise. -->
      <mat-form-field subscriptSizing="dynamic" floatLabel="auto" class="!w-24">
        <input
          matInput
          type="number"
          inputmode="numeric"
          min="0"
          [formControl]="qty"
          [attr.aria-label]="'Quantity of ' + row().medicineName"
        />
        <mat-error>{{ qty.errors | formError: 'Quantity' }}</mat-error>
      </mat-form-field>
      <button
        mat-icon-button
        type="button"
        [matTooltip]="'Save'"
        [attr.aria-label]="'Save quantity of ' + row().medicineName"
        [disabled]="qty.invalid || qty.value === saved() || isSaving()"
        (click)="save()"
      >
        <svg [lucideIcon]="saveIcon" [size]="20"></svg>
      </button>
    </div>
  `,
})
export class StockRowComponent {
  private readonly api = inject(DispensingApi);
  private readonly toast = inject(ToastService);
  protected readonly saveIcon = LucideCheck;
  readonly row = input.required<StockRow>();
  protected readonly qty = new FormControl<number | null>(0, [
    Validators.required,
    AppValidators.range(LIMITS.STOCK_QTY, 'Quantity'),
  ]);
  protected readonly saved = signal<number>(0);
  protected readonly isSaving = signal(false);

  constructor() {
    effect(() => {
      this.saved.set(this.row().quantity);
      this.qty.setValue(this.row().quantity);
    });
  }

  protected save(): void {
    const quantity = Number(this.qty.value);
    this.isSaving.set(true);
    this.api
      .setStock(this.row().medicineId, quantity)
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: (r) => {
          this.saved.set(r.quantity);
          this.toast.success(`${r.medicineName}: stock updated`);
        },
        error: (e: unknown) => this.toast.error(toApiError(e).message),
      });
  }
}
