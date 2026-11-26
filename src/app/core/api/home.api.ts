/** `GET /home/summary` (04 §9) — role-aware home tile counts. */
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import { apiPath, type HomeSummary } from '@contracts';
import { ApiClient } from './api-client';

@Injectable({ providedIn: 'root' })
export class HomeApi {
  private readonly api = inject(ApiClient);
  summary(): Observable<HomeSummary> {
    return this.api.get(apiPath('homeSummary'));
  }
}
