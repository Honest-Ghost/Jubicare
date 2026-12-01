/** Home summary + queue loaders that reload on the app-bar refresh button. */
import { effect, inject } from '@angular/core';
import { map, type Observable } from 'rxjs';
import type { Page } from '@core/api/api-types';
import type { HomeSummary } from '@contracts';
import { HomeApi } from '@core/api/home.api';
import { ShellActions } from '../../layouts/shell-actions.service';
import { injectLoadable, type Loadable } from './loadable';

export function injectHomeSummary<R extends HomeSummary['role']>(
  role: R,
): Loadable<Extract<HomeSummary, { role: R }> | null> {
  const api = inject(HomeApi);
  const shell = inject(ShellActions);
  const summary = injectLoadable(
    () =>
      api
        .summary()
        .pipe(map((s) => (s.role === role ? (s as Extract<HomeSummary, { role: R }>) : null))),
    { immediate: false },
  );
  effect(() => {
    shell.refreshTick();
    summary.load();
  });
  return summary;
}

/** First page of a home queue (top N rows + total), reloaded with the app-bar refresh. */
export function injectHomeQueue<T>(
  fetch: () => Observable<Page<T>>,
): Loadable<{ rows: T[]; total: number }> {
  const shell = inject(ShellActions);
  const queue = injectLoadable(
    () => fetch().pipe(map((p) => ({ rows: p.items, total: p.meta.total }))),
    { immediate: false },
  );
  effect(() => {
    shell.refreshTick();
    queue.load();
  });
  return queue;
}
