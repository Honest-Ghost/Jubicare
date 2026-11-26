/** `navigator.onLine` as a signal (field-role Online/Offline dot and offline banner). */
import { DestroyRef, inject, Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class OnlineStatusService {
  private readonly online = signal(typeof navigator === 'undefined' ? true : navigator.onLine);
  readonly isOnline = this.online.asReadonly();

  constructor() {
    const update = () => this.online.set(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    });
  }
}
