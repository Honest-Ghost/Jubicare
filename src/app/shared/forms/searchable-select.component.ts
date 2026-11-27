/**
 * Searchable select for long lists (05 §4.1 "> 15 options are searchable"): single value or
 * multi-select chips; static options or server search (`search(q)`). Binds to a FormControl
 * holding ids (`string | null` or `string[]`).
 */
import {
  untracked,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  MatAutocompleteModule,
  type MatAutocompleteSelectedEvent,
} from '@angular/material/autocomplete';
import { MatChipsModule } from '@angular/material/chips';
import type { ErrorStateMatcher } from '@angular/material/core';
import { MatFormFieldModule, type SubscriptSizing } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  merge,
  of,
  startWith,
  switchMap,
  type Observable,
} from 'rxjs';
import type { IdName } from '@contracts';
import { FormErrorPipe } from './form-error.pipe';

type IdControl = FormControl<string | null> | FormControl<string[]>;

@Component({
  selector: 'app-searchable-select',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule,
    MatChipsModule,
    FormErrorPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './searchable-select.component.html',
})
export class SearchableSelectComponent {
  private readonly destroyRef = inject(DestroyRef);
  readonly control = input.required<IdControl>();
  readonly label = input.required<string>();
  readonly multiple = input(false);
  readonly options = input<readonly IdName[]>([]);
  readonly search = input<(q: string) => Observable<IdName[]>>();
  readonly placeholder = input('Type to search');
  readonly hint = input<string>();
  readonly required = input(false);
  /** 'fixed' keeps form rhythm; filter bars pass 'dynamic'. */
  readonly subscriptSizing = input<SubscriptSizing>('fixed');

  protected readonly text = new FormControl('', { nonNullable: true });
  protected readonly results = signal<readonly IdName[]>([]);
  /** Labels of every option seen so far, so selected ids always render a name. */
  private readonly known = signal(new Map<string, string>());
  private readonly value = signal<string[]>([]);
  protected readonly selected = computed(() =>
    this.value().map((id) => ({ id, name: this.known().get(id) ?? id })),
  );
  /** Input text: a picked id shows its name; typed or programmatic labels pass through; multi shows nothing (chips). */
  protected readonly displayFn = (value: string | null): string =>
    this.multiple() || !value ? '' : (this.known().get(value) ?? value);
  protected readonly errorMatcher: ErrorStateMatcher = {
    isErrorState: () => this.control().invalid && this.control().touched,
  };

  constructor() {
    effect(() => {
      const options = this.options();
      untracked(() => this.remember(options));
    });
    toObservable(this.control)
      .pipe(
        switchMap((c) =>
          (c.valueChanges as Observable<string | string[] | null>).pipe(startWith(c.value)),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((v) => this.syncFromControl(v));
    merge(this.text.valueChanges, toObservable(this.options))
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        switchMap(() => this.query(this.text.value)),
        takeUntilDestroyed(),
      )
      .subscribe((rows) => {
        this.remember(rows);
        this.results.set(rows);
      });
    this.query('')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((rows) => {
        this.remember(rows);
        this.results.set(rows);
      });
  }

  protected onSelected(event: MatAutocompleteSelectedEvent): void {
    const id = String(event.option.value);
    if (this.multiple()) {
      const next = [...new Set([...this.value(), id])];
      (this.control() as FormControl<string[]>).setValue(next);
      this.text.setValue('');
    } else {
      (this.control() as FormControl<string | null>).setValue(id);
      this.text.setValue(this.known().get(id) ?? '', { emitEvent: false });
    }
    this.control().markAsDirty();
  }

  protected remove(id: string): void {
    (this.control() as FormControl<string[]>).setValue(this.value().filter((v) => v !== id));
    this.control().markAsTouched();
  }

  protected onBlur(): void {
    this.control().markAsTouched();
    if (this.multiple()) return;
    const current = this.value()[0];
    if (!this.text.value) (this.control() as FormControl<string | null>).setValue(null);
    else this.text.setValue(current ? (this.known().get(current) ?? '') : '', { emitEvent: false });
  }

  protected isChosen(id: string): boolean {
    return this.value().includes(id);
  }

  private query(q: string): Observable<readonly IdName[]> {
    const search = this.search();
    if (search) return search(q).pipe(catchError(() => of([])));
    const needle = q.trim().toLowerCase();
    const selectedLabel = this.multiple()
      ? ''
      : (this.known().get(this.value()[0] ?? '') ?? '').toLowerCase();
    const isShowingSelection = needle === selectedLabel;
    return of(
      this.options().filter((o) => isShowingSelection || o.name.toLowerCase().includes(needle)),
    );
  }

  private syncFromControl(v: string | string[] | null): void {
    this.value.set(Array.isArray(v) ? v : v ? [v] : []);
    if (!this.multiple())
      this.text.setValue(v && !Array.isArray(v) ? (this.known().get(v) ?? '') : '', {
        emitEvent: false,
      });
    if (this.control().disabled) this.text.disable({ emitEvent: false });
    else this.text.enable({ emitEvent: false });
  }

  private remember(rows: readonly IdName[]): void {
    if (!rows.length) return;
    const next = new Map(this.known());
    rows.forEach((r) => next.set(r.id, r.name));
    this.known.set(next);
    if (!this.multiple() && this.value()[0] && !this.text.value)
      this.text.setValue(next.get(this.value()[0] as string) ?? '', { emitEvent: false });
  }
}
