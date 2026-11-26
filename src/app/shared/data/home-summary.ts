/** Home summary loader that reloads on the app-bar refresh button. */
import { effect, inject } from '@angular/core';
import { map } from 'rxjs';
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
