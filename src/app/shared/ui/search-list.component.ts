/**
 * Field-role search list (05 §3): sticky search (debounced 300 ms, clear button) → rows from a
 * projected `<ng-template appCell="row" let-row>` → "Load more" paging; empty/loading/error states.
 */
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  effect,
  input,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { LucideDynamicIcon, LucideSearch, LucideX } from '@lucide/angular';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import type { PagedList } from '../data/paged-list';
import { CellDefDirective } from './cell-def.directive';
import { EmptyStateComponent, ErrorStateComponent, SkeletonComponent } from './states.component';

@Component({
  selector: 'app-search-list',
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    LucideDynamicIcon,
    EmptyStateComponent,
    ErrorStateComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (searchable()) {
      <div class="sticky top-0 z-10 -mx-4 bg-surface-50 px-4 pb-2 pt-1">
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-full">
          <svg
            matIconPrefix
            [lucideIcon]="searchIcon"
            [size]="18"
            class="ml-3 mr-1 text-ink-400"
          ></svg>
          <input
            matInput
            [formControl]="search"
            [placeholder]="placeholder()"
            [attr.aria-label]="placeholder()"
            type="search"
            autocomplete="off"
          />
          @if (search.value) {
            <button
              matIconSuffix
              mat-icon-button
              type="button"
              aria-label="Clear search"
              (click)="search.setValue('')"
            >
              <svg [lucideIcon]="clearIcon" [size]="18"></svg>
            </button>
          }
        </mat-form-field>
      </div>
    }
    @if (list().status() === 'error' && list().items().length === 0) {
      <app-error-state [message]="list().error()?.message ?? ''" (retry)="list().load()" />
    } @else if (isInitialLoad()) {
      <div class="card p-4"><app-skeleton [rows]="5" [height]="44" /></div>
    } @else if (list().items().length === 0) {
      <app-empty-state [title]="emptyTitle()" [hint]="emptyHint()" />
    } @else {
      <ul role="list" class="grid gap-2" [attr.aria-label]="label()">
        @for (row of list().items(); track trackBy()(row)) {
          <li>
            <ng-container
              *ngTemplateOutlet="rowTpl()?.template ?? null; context: { $implicit: row }"
            />
          </li>
        }
      </ul>
      @if (list().hasMore()) {
        <div class="mt-3 flex justify-center">
          <button
            mat-stroked-button
            type="button"
            [disabled]="list().status() === 'loading'"
            (click)="list().loadMore()"
          >
            {{ list().status() === 'loading' ? 'Loading…' : 'Load more' }}
          </button>
        </div>
      }
    }
  `,
})
export class SearchListComponent<T> {
  protected readonly searchIcon = LucideSearch;
  protected readonly clearIcon = LucideX;
  readonly list = input.required<PagedList<T>>();
  readonly label = input.required<string>();
  readonly trackBy = input.required<(row: T) => string>();
  readonly placeholder = input('Search by name');
  readonly searchKey = input('q');
  readonly searchable = input(true);
  readonly emptyTitle = input('No data found!');
  readonly emptyHint = input<string>();
  protected readonly rowTpl = contentChild(CellDefDirective);
  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly isInitialLoad = computed(
    () =>
      this.list().status() !== 'error' &&
      this.list().status() !== 'success' &&
      this.list().items().length === 0,
  );

  constructor() {
    effect(() =>
      this.search.setValue(this.list().filters()[this.searchKey()] ?? '', { emitEvent: false }),
    );
    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((q) => this.list().applyFilters({ [this.searchKey()]: q.trim() }));
  }
}
