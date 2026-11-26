/** Lets field pages react to the app-bar refresh button (pull-to-refresh equivalent, CO-01). */
import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ShellActions {
  private readonly tick = signal(0);
  /** Read inside an effect to reload when the user taps refresh. */
  readonly refreshTick = this.tick.asReadonly();

  refresh(): void {
    this.tick.update((n) => n + 1);
  }
}
