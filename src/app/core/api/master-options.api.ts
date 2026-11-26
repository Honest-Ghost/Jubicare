/** Dropdown options for master entities (04 §2 `GET /master/options/:entity`), scoped server-side. */
import { inject, Injectable } from '@angular/core';
import { shareReplay, type Observable } from 'rxjs';
import { apiPath, type DoctorOption, type IdName, type MasterEntity } from '@contracts';
import { ApiClient } from './api-client';
import type { QueryParams } from './api-types';

@Injectable({ providedIn: 'root' })
export class MasterOptionsApi {
  private readonly api = inject(ApiClient);
  private readonly cache = new Map<string, Observable<IdName[]>>();

  /** Cached per (entity, filters); `q` searches skip the cache. */
  options(entity: MasterEntity, filters: QueryParams = {}): Observable<IdName[]> {
    const path = apiPath('masterOptions', { entity });
    if (filters['q']) return this.api.get<IdName[]>(path, filters);
    const key = `${entity}?${JSON.stringify(filters)}`;
    let cached = this.cache.get(key);
    if (!cached) {
      cached = this.api
        .get<IdName[]>(path, filters)
        .pipe(shareReplay({ bufferSize: 1, refCount: false }));
      this.cache.set(key, cached);
    }
    return cached;
  }

  /** Call after master data changes (AD-18…AD-23) so dropdowns refresh. */
  invalidate(): void {
    this.cache.clear();
  }

  doctors(): Observable<DoctorOption[]> {
    return this.api.get<DoctorOption[]>(apiPath('doctorOptions'));
  }
}
