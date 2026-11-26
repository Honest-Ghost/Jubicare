/**
 * Server-paginated list state shared by every list screen (05 §3 data-table page / search list).
 * Filters, page and page size mirror the URL query string so views are shareable and survive a
 * refresh (02 §4). `append` mode accumulates pages for mobile infinite lists.
 */
import { computed, DestroyRef, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, catchError, finalize, of, switchMap, tap, type Observable } from 'rxjs';
import { PAGINATION, type PageMeta } from '@contracts';
import { toApiError, type ApiError } from '@core/api/api-error';
import type { Download, Page, QueryParams } from '@core/api/api-types';
import { saveBlob } from '@core/util/download';
import type { LoadStatus } from './loadable';

export type FilterValues = Record<string, string>;

export interface PagedListOptions<T, F extends FilterValues, M extends PageMeta> {
  readonly fetch: (query: QueryParams) => Observable<Page<T, M>>;
  readonly defaults: F;
  /** Fixed params always sent (e.g. `{ status: 'PENDING' }` for a pre-filtered list). */
  readonly fixed?: QueryParams;
  readonly pageSize?: number;
  readonly syncUrl?: boolean;
  readonly append?: boolean;
  readonly exportCsv?: (query: QueryParams) => Observable<Download>;
}

export class PagedList<T, F extends FilterValues = FilterValues, M extends PageMeta = PageMeta> {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly trigger = new Subject<{ append: boolean }>();
  readonly filters: ReturnType<typeof signal<F>>;
  readonly page = signal<number>(PAGINATION.DEFAULT_PAGE);
  readonly pageSize = signal<number>(PAGINATION.DEFAULT_PAGE_SIZE);
  readonly items = signal<T[]>([]);
  readonly meta = signal<M | null>(null);
  readonly status = signal<LoadStatus>('idle');
  readonly error = signal<ApiError | null>(null);
  readonly isExporting = signal(false);
  readonly total = computed(() => this.meta()?.total ?? 0);
  readonly hasMore = computed(() => this.page() < (this.meta()?.totalPages ?? 0));
  readonly query = computed<QueryParams>(() => ({
    ...this.options.fixed,
    ...this.filters(),
    page: this.page(),
    pageSize: this.pageSize(),
  }));

  constructor(private readonly options: PagedListOptions<T, F, M>) {
    this.filters = signal<F>(options.defaults);
    this.pageSize.set(options.pageSize ?? PAGINATION.DEFAULT_PAGE_SIZE);
    this.readUrl();
    this.trigger
      .pipe(
        tap(() => this.status.set('loading')),
        switchMap(({ append }) =>
          this.options.fetch(this.query()).pipe(
            tap((res) => {
              this.items.set(append ? [...this.items(), ...res.items] : res.items);
              this.meta.set(res.meta);
              this.status.set('success');
              this.error.set(null);
            }),
            catchError((e: unknown) => {
              this.error.set(toApiError(e));
              this.status.set('error');
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe();
    this.load();
  }

  /** Untracked so calling it from an effect never subscribes the effect to list state. */
  load(): void {
    untracked(() => this.trigger.next({ append: false }));
  }

  applyFilters(patch: Partial<F>): void {
    this.filters.update((f) => ({ ...f, ...patch }));
    this.page.set(1);
    this.commit();
  }

  reset(): void {
    this.filters.set(this.options.defaults);
    this.page.set(1);
    this.commit();
  }

  setPage(page: number, pageSize = this.pageSize()): void {
    this.page.set(pageSize === this.pageSize() ? page : 1);
    this.pageSize.set(pageSize);
    this.commit();
  }

  loadMore(): void {
    if (!this.hasMore() || this.status() === 'loading') return;
    this.page.update((p) => p + 1);
    untracked(() => this.trigger.next({ append: true }));
  }

  exportCsv(fallbackName: string): void {
    if (!this.options.exportCsv) return;
    this.isExporting.set(true);
    this.options
      .exportCsv({ ...this.options.fixed, ...this.filters() })
      .pipe(finalize(() => this.isExporting.set(false)))
      .subscribe({
        next: (d) => saveBlob(d.blob, d.filename || fallbackName),
        error: (e: unknown) => this.error.set(toApiError(e)),
      });
  }

  private commit(): void {
    this.writeUrl();
    this.load();
  }

  private readUrl(): void {
    if (this.options.syncUrl === false) return;
    const qp = this.route.snapshot.queryParamMap;
    const next = { ...this.options.defaults } as Record<string, string>;
    for (const key of Object.keys(next)) next[key] = qp.get(key) ?? next[key] ?? '';
    this.filters.set(next as F);
    if (!this.options.append) {
      this.page.set(Number(qp.get('page')) || PAGINATION.DEFAULT_PAGE);
      this.pageSize.set(Number(qp.get('pageSize')) || this.pageSize());
    }
  }

  private writeUrl(): void {
    if (this.options.syncUrl === false) return;
    const queryParams: Record<string, string | number | null> = {};
    for (const [k, v] of Object.entries(this.filters())) queryParams[k] = v || null;
    if (!this.options.append)
      Object.assign(queryParams, {
        page: this.page() > 1 ? this.page() : null,
        pageSize: this.pageSize(),
      });
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}

/** Creates a PagedList in the current injection context. */
export function injectPagedList<
  T,
  F extends FilterValues = FilterValues,
  M extends PageMeta = PageMeta,
>(options: PagedListOptions<T, F, M>): PagedList<T, F, M> {
  return new PagedList<T, F, M>(options);
}
