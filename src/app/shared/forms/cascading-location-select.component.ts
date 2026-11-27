/**
 * State → District → Block → Village cascade (05 §4). Renders a searchable select for each
 * control present in `group` (`stateId`, `districtId`, `blockId`, `villageId`). Changing a parent
 * clears its children. Options are scoped server-side for field roles ("locks to scope").
 */
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { FormControl, FormGroup } from '@angular/forms';
import type { SubscriptSizing } from '@angular/material/form-field';
import { startWith, switchMap, of, distinctUntilChanged } from 'rxjs';
import type { IdName, MasterEntity } from '@contracts';
import { MasterOptionsApi } from '@core/api/master-options.api';
import { SearchableSelectComponent } from './searchable-select.component';

export type LocationKey = 'stateId' | 'districtId' | 'blockId' | 'villageId';
interface Level {
  key: LocationKey;
  entity: MasterEntity;
  label: string;
  parent: LocationKey | null;
}

const LEVELS: readonly Level[] = [
  { key: 'stateId', entity: 'states', label: 'State', parent: null },
  { key: 'districtId', entity: 'districts', label: 'District', parent: 'stateId' },
  { key: 'blockId', entity: 'blocks', label: 'Block', parent: 'districtId' },
  { key: 'villageId', entity: 'villages', label: 'Village', parent: 'blockId' },
];

@Component({
  selector: 'app-cascading-location-select',
  imports: [SearchableSelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.contents]': 'inline()' },
  template: `
    <div [class]="inline() ? 'contents' : 'grid gap-3 ' + gridClass()">
      @for (level of activeLevels(); track level.key) {
        <app-searchable-select
          [control]="controlOf(level.key)"
          [label]="labels()[level.key] ?? level.label"
          [options]="optionsOf(level.key)"
          [required]="isRequired(level.key)"
          placeholder="Select"
          [subscriptSizing]="subscriptSizing()"
        />
      }
    </div>
  `,
})
export class CascadingLocationSelectComponent implements OnInit {
  private readonly api = inject(MasterOptionsApi);
  private readonly destroyRef = inject(DestroyRef);
  readonly group = input.required<FormGroup>();
  readonly required = input<readonly LocationKey[]>([]);
  readonly labels = input<Partial<Record<LocationKey, string>>>({});
  readonly gridClass = input('sm:grid-cols-2');
  /** Render selects as direct children of the parent grid (`display: contents`). */
  readonly inline = input(false);
  readonly subscriptSizing = input<SubscriptSizing>('fixed');
  private readonly loaded = signal<Partial<Record<LocationKey, readonly IdName[]>>>({});
  protected readonly activeLevels = computed(() =>
    LEVELS.filter((l) => this.group().contains(l.key)),
  );

  ngOnInit(): void {
    for (const level of this.activeLevels()) this.wire(level);
  }

  protected controlOf(key: LocationKey): FormControl<string | null> {
    return this.group().get(key) as FormControl<string | null>;
  }

  protected optionsOf(key: LocationKey): readonly IdName[] {
    return this.loaded()[key] ?? [];
  }

  protected isRequired(key: LocationKey): boolean {
    return this.required().includes(key);
  }

  /** Loads a level's options whenever its parent changes and clears stale children. */
  private wire(level: Level): void {
    const parent =
      level.parent && this.group().contains(level.parent) ? this.controlOf(level.parent) : null;
    const parentValue$ = parent
      ? parent.valueChanges.pipe(startWith(parent.value), distinctUntilChanged())
      : of(null);
    let isFirst = true;
    parentValue$
      .pipe(
        switchMap((parentId) => {
          if (!isFirst) this.controlOf(level.key).setValue(null);
          isFirst = false;
          if (parent && !parentId) return of<IdName[]>([]);
          return this.api.options(
            level.entity,
            level.parent && parentId ? { [level.parent]: parentId } : {},
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((rows) => this.loaded.update((m) => ({ ...m, [level.key]: rows })));
  }
}
