/** Breakpoint signals (05 §2): phone < 640, tablet 640–1023, desktop ≥ 1024; table cards < 768. */
import { BreakpointObserver } from '@angular/cdk/layout';
import { inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

export function injectMediaQuery(query: string) {
  const observer = inject(BreakpointObserver);
  return toSignal(observer.observe(query).pipe(map((s) => s.matches)), {
    initialValue: observer.isMatched(query),
  });
}

export const MQ = {
  PHONE: '(max-width: 639.98px)',
  BELOW_TABLE: '(max-width: 767.98px)',
  BELOW_DESKTOP: '(max-width: 1023.98px)',
} as const;
