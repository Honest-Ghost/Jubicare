/** Global in-flight request counter for the top progress bar. */
import { computed, Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly count = signal(0);
  readonly isBusy = computed(() => this.count() > 0);

  start(): void {
    this.count.update((n) => n + 1);
  }
  stop(): void {
    this.count.update((n) => Math.max(0, n - 1));
  }
}
