/** 3-part Unique Code `[part1][part2][member#]` with auto-advance + QR fill (CO-03/CO-05, A-10). */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { LIMITS } from '@contracts';
import { FormErrorPipe } from './form-error.pipe';
import { QrScanButtonComponent } from './qr-scan';
import { AppValidators } from './validators';

export type UniqueCodeGroup = FormGroup<{
  codePart1: FormControl<string>;
  codePart2: FormControl<string>;
  memberNo: FormControl<number | null>;
}>;

export function createUniqueCodeGroup(options: {
  required: boolean;
  memberNo?: number;
}): UniqueCodeGroup {
  const req = options.required ? [Validators.required] : [];
  return new FormGroup({
    codePart1: new FormControl('', {
      nonNullable: true,
      validators: [...req, AppValidators.codePart],
    }),
    codePart2: new FormControl('', {
      nonNullable: true,
      validators: [...req, AppValidators.codePart],
    }),
    memberNo: new FormControl<number | null>(options.memberNo ?? null, [
      ...req,
      AppValidators.range(LIMITS.TOTAL_MEMBERS, 'Member number'),
    ]),
  });
}

/** Full code `PART1-PART2-N` or null when incomplete. */
export function uniqueCodeOf(g: UniqueCodeGroup): string | null {
  const { codePart1, codePart2, memberNo } = g.getRawValue();
  return codePart1 && codePart2 && memberNo
    ? `${codePart1}-${codePart2}-${memberNo}`.toUpperCase()
    : null;
}

@Component({
  selector: 'app-unique-code-input',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, QrScanButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .code-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 76px auto;
      gap: 8px;
      align-items: start;
    }
  `,
  template: `
    <fieldset class="grid gap-1" [formGroup]="group()">
      <legend class="mb-1 text-sm font-medium text-ink-900">
        Unique Code
        @if (required()) {
          <span class="text-danger">*</span>
        }
      </legend>
      <div class="code-row">
        <mat-form-field appearance="outline"
          ><mat-label>Part 1</mat-label
          ><input
            #p1
            matInput
            formControlName="codePart1"
            maxlength="20"
            autocapitalize="characters"
            (input)="advance(p1, p2, 3)"
        /></mat-form-field>
        <mat-form-field appearance="outline"
          ><mat-label>Part 2</mat-label
          ><input
            #p2
            matInput
            formControlName="codePart2"
            maxlength="20"
            autocapitalize="characters"
            (input)="advance(p2, p3, 4)"
        /></mat-form-field>
        <mat-form-field appearance="outline"
          ><mat-label>No.</mat-label
          ><input
            #p3
            matInput
            type="number"
            inputmode="numeric"
            formControlName="memberNo"
            [readonly]="lockMember()"
        /></mat-form-field>
        <app-qr-scan-button
          class="mt-2 self-start"
          (scanned)="fill($event)"
          label="Scan unique code QR"
        />
      </div>
      @if (firstError(); as err) {
        <p class="-mt-3 text-xs text-danger" role="alert">{{ err }}</p>
      }
    </fieldset>
  `,
})
export class UniqueCodeInputComponent {
  readonly group = input.required<UniqueCodeGroup>();
  readonly required = input(false);
  /** Head of household is always member #1 in Family Registration. */
  readonly lockMember = input(false);

  /** Moves focus to the next box once the expected length is typed. */
  protected advance(current: HTMLInputElement, next: HTMLInputElement, length: number): void {
    if (current.value.length >= length) next.focus();
  }

  protected fill(code: string): void {
    const [p1 = '', p2 = '', n] = code
      .trim()
      .toUpperCase()
      .split(/[-\s]+/);
    this.group().patchValue({
      codePart1: p1,
      codePart2: p2,
      ...(this.lockMember() || !n ? {} : { memberNo: Number(n) || null }),
    });
    this.group().markAllAsTouched();
  }

  protected firstError(): string | null {
    const c = this.group().controls;
    const pipe = new FormErrorPipe();
    for (const [ctrl, label] of [
      [c.codePart1, 'Part 1'],
      [c.codePart2, 'Part 2'],
      [c.memberNo, 'Member number'],
    ] as const) {
      if (ctrl.touched && ctrl.errors) return pipe.transform(ctrl.errors, label);
    }
    return null;
  }
}
