/**
 * Config-driven filter card: text, select, date and cascading location fields with
 * Apply Filter / Reset (05 §3). Holds a draft until Apply; emits the full filter map.
 */
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  LucideChevronDown,
  LucideChevronUp,
  LucideDynamicIcon,
  LucideFunnel,
} from '@lucide/angular';
import type { OptionItem } from '@contracts';
import { isoDate } from '@core/util/date';
import {
  CascadingLocationSelectComponent,
  type LocationKey,
} from '../forms/cascading-location-select.component';
import type { FilterValues } from '../data/paged-list';

export type FilterField =
  | { readonly kind: 'text'; readonly key: string; readonly label: string }
  | {
      readonly kind: 'select';
      readonly key: string;
      readonly label: string;
      readonly options: readonly OptionItem[];
    }
  | { readonly kind: 'date'; readonly key: string; readonly label: string }
  | { readonly kind: 'location'; readonly levels: readonly LocationKey[] };

@Component({
  selector: 'app-filter-bar',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    CascadingLocationSelectComponent,
    LucideDynamicIcon,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './filter-bar.component.html',
})
export class FilterBarComponent {
  readonly fields = input.required<readonly FilterField[]>();
  readonly value = input.required<FilterValues>();
  readonly applied = output<FilterValues>();
  readonly cleared = output<void>();
  /** Render as a toolbar inside the table card instead of a standalone card. */
  readonly embedded = input(false);
  protected readonly icons = { filter: LucideFunnel, down: LucideChevronDown, up: LucideChevronUp };
  /** Phone-only disclosure state; tablet/desktop always show the fields. */
  protected readonly open = signal(false);
  protected readonly activeCount = computed(() => {
    const loc = this.fields().find((f) => f.kind === 'location');
    const keys = [...this.keys(), ...(loc?.kind === 'location' ? loc.levels : [])];
    return keys.filter((k) => !!this.value()[k]).length;
  });

  protected readonly form = computed(() => {
    const group = new FormGroup<Record<string, FormControl<string | Date | null>>>({});
    for (const key of this.keys())
      group.addControl(key, new FormControl<string | Date | null>(null));
    return group;
  });
  protected readonly locationGroup = computed(() => {
    const loc = this.fields().find((f) => f.kind === 'location');
    const group = new FormGroup<Record<string, FormControl<string | null>>>({});
    for (const key of loc?.kind === 'location' ? loc.levels : [])
      group.addControl(key, new FormControl<string | null>(null));
    return group;
  });
  protected readonly hasLocation = computed(() => this.fields().some((f) => f.kind === 'location'));

  constructor() {
    effect(() => this.patch(this.value()));
  }

  protected submit(): void {
    const out: FilterValues = {};
    for (const [k, v] of Object.entries(this.form().getRawValue()))
      out[k] = v instanceof Date ? isoDate(v) : (v ?? '');
    for (const [k, v] of Object.entries(this.locationGroup().getRawValue())) out[k] = v ?? '';
    this.applied.emit(out);
  }

  protected reset(): void {
    this.cleared.emit();
  }

  private keys(): string[] {
    return this.fields().flatMap((f) => (f.kind === 'location' ? [] : [f.key]));
  }

  private patch(value: FilterValues): void {
    for (const key of this.keys()) {
      const field = this.fields().find((f) => f.kind !== 'location' && f.key === key);
      const raw = value[key] ?? '';
      this.form()
        .get(key)
        ?.setValue(field?.kind === 'date' && raw ? new Date(`${raw}T12:00:00`) : raw || null, {
          emitEvent: false,
        });
    }
    // Location: set parents first so child option lists load in order.
    for (const key of ['stateId', 'districtId', 'blockId', 'villageId'] as const) {
      this.locationGroup()
        .get(key)
        ?.setValue(value[key] || null);
    }
  }
}
