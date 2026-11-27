/** CO-06 search mode persists across navigation for the session (in memory, 05 §5). */
import { Injectable, signal } from '@angular/core';

export type SearchMode = 'OFFLINE' | 'ONLINE';

@Injectable({ providedIn: 'root' })
export class AppointmentSearchState {
  readonly mode = signal<SearchMode>('ONLINE');
}
