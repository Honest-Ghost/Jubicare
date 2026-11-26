/**
 * Signal-based async state `{ status, data, error }` (02 §4) for detail views and summaries.
 * Latest call wins (previous request is cancelled).
 */
import { computed, DestroyRef, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, map, of, startWith, switchMap, type Observable } from 'rxjs';
import { toApiError, type ApiError } from '@core/api/api-error';

export type LoadStatus = 'idle' | 'loading' | 'success' | 'error';

export interface LoadState<T> {
  readonly status: LoadStatus;
  readonly data: T | null;
  readonly error: ApiError | null;
}

export class Loadable<T> {
  private readonly trigger = new Subject<void>();
  readonly state = signal<LoadState<T>>({ status: 'idle', data: null, error: null });
  readonly data = computed(() => this.state().data);
  readonly status = computed(() => this.state().status);
  readonly error = computed(() => this.state().error);
  readonly isLoading = computed(() => this.state().status === 'loading');

  constructor(loader: () => Observable<T>, destroyRef: DestroyRef) {
    this.trigger
      .pipe(
        switchMap(() =>
          loader().pipe(
            map((data): LoadState<T> => ({ status: 'success', data, error: null })),
            catchError((e: unknown) =>
              of<LoadState<T>>({ status: 'error', data: this.state().data, error: toApiError(e) }),
            ),
            startWith<LoadState<T>>({ status: 'loading', data: this.state().data, error: null }),
          ),
        ),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe((s) => this.state.set(s));
  }

  /** Untracked so calling it from an effect never subscribes the effect to this state. */
  load(): void {
    untracked(() => this.trigger.next());
  }

  /** Replace data locally after a successful mutation (no optimistic UI for state changes). */
  set(data: T): void {
    this.state.set({ status: 'success', data, error: null });
  }
}

/** Creates a Loadable bound to the current injection context; loads immediately by default. */
export function injectLoadable<T>(
  loader: () => Observable<T>,
  options: { immediate?: boolean } = {},
): Loadable<T> {
  const loadable = new Loadable(loader, inject(DestroyRef));
  if (options.immediate !== false) loadable.load();
  return loadable;
}
