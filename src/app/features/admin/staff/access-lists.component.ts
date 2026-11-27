/** AD-12 Block Access* and Village Access* multi-selects, filtered by district → blocks. */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { FormControl } from '@angular/forms';
import { forkJoin, map, of, startWith, switchMap } from 'rxjs';
import type { IdName } from '@contracts';
import { MasterOptionsApi } from '@core/api/master-options.api';
import { SearchableSelectComponent } from '@shared/forms/searchable-select.component';

@Component({
  selector: 'app-access-lists',
  imports: [SearchableSelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid gap-3 sm:grid-cols-2">
      <app-searchable-select
        [control]="blocks()"
        label="Block Access *"
        [multiple]="true"
        [options]="blockOptions()"
        [required]="true"
        hint="Blocks in the selected district"
      />
      <app-searchable-select
        [control]="villages()"
        label="Village Access *"
        [multiple]="true"
        [options]="villageOptions()"
        [required]="true"
        hint="Villages in the selected blocks"
      />
    </div>
  `,
})
export class AccessListsComponent implements OnInit {
  private readonly api = inject(MasterOptionsApi);
  private readonly destroyRef = inject(DestroyRef);
  readonly district = input.required<FormControl<string | null>>();
  readonly blocks = input.required<FormControl<string[]>>();
  readonly villages = input.required<FormControl<string[]>>();
  protected readonly blockOptions = signal<IdName[]>([]);
  protected readonly villageOptions = signal<IdName[]>([]);

  ngOnInit(): void {
    this.district()
      .valueChanges.pipe(
        startWith(this.district().value),
        switchMap((d) => (d ? this.api.options('blocks', { districtId: d }) : of([]))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((rows) => this.blockOptions.set(rows));
    this.blocks()
      .valueChanges.pipe(
        startWith(this.blocks().value),
        switchMap((ids) =>
          ids.length
            ? forkJoin(ids.map((b) => this.api.options('villages', { blockId: b }))).pipe(
                map((lists) => lists.flat()),
              )
            : of([]),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((rows) => this.villageOptions.set(rows));
  }
}
