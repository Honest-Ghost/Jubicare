/**
 * The only class that talks to HttpClient (02 §4). Prefixes `apiBaseUrl`, unwraps the
 * `{ data, meta }` envelope and builds query strings. Feature `*.api.ts` files build paths with
 * `apiPath()` from the contract.
 */
import { HttpClient, HttpParams, type HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { apiPath, type AttachmentKind, type PageMeta, type UploadResult } from '@contracts';
import { APP_CONFIG } from '../config/app-config';
import type { Download, Page, QueryParams } from './api-types';

interface Envelope<T, M = undefined> {
  readonly data: T;
  readonly meta: M;
}

export function toHttpParams(query: QueryParams = {}): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== null && value !== undefined && value !== '')
      params = params.set(key, String(value));
  }
  return params;
}

function filenameFrom(res: HttpResponse<Blob>, fallback: string): string {
  const header = res.headers.get('Content-Disposition') ?? '';
  return /filename="?([^";]+)"?/.exec(header)?.[1] ?? fallback;
}

@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);
  private readonly base = inject(APP_CONFIG).apiBaseUrl;

  url(path: string): string {
    return `${this.base}${path}`;
  }

  get<T>(path: string, query?: QueryParams): Observable<T> {
    return this.http
      .get<Envelope<T>>(this.url(path), { params: toHttpParams(query) })
      .pipe(map((e) => e.data));
  }

  getPage<T, M extends PageMeta = PageMeta>(
    path: string,
    query?: QueryParams,
  ): Observable<Page<T, M>> {
    return this.http
      .get<Envelope<T[], M>>(this.url(path), { params: toHttpParams(query) })
      .pipe(map((e) => ({ items: e.data, meta: e.meta })));
  }

  /**
   * `withCredentials` is only for the auth calls: the refresh token travels in an HttpOnly cookie
   * scoped to `/api/v1/auth`, which the browser sends cross-origin only when this is set.
   */
  post<T>(
    path: string,
    body: unknown = {},
    options: { withCredentials?: boolean } = {},
  ): Observable<T> {
    return this.http
      .post<Envelope<T>>(this.url(path), body, {
        withCredentials: options.withCredentials ?? false,
      })
      .pipe(map((e) => e.data));
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.http.put<Envelope<T>>(this.url(path), body).pipe(map((e) => e.data));
  }

  patch<T>(path: string, body: unknown): Observable<T> {
    return this.http.patch<Envelope<T>>(this.url(path), body).pipe(map((e) => e.data));
  }

  /** CSV export: same list endpoint with `format=csv` (server honours the current filters). */
  download(path: string, query: QueryParams, fallbackName: string): Observable<Download> {
    return this.http
      .get(this.url(path), {
        params: toHttpParams({ ...query, format: 'csv', page: undefined, pageSize: undefined }),
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((res) => ({ blob: res.body ?? new Blob(), filename: filenameFrom(res, fallbackName) })),
      );
  }

  upload(kind: AttachmentKind, file: Blob, filename = 'photo.jpg'): Observable<UploadResult> {
    const form = new FormData();
    form.append('kind', kind);
    form.append('file', file, filename);
    return this.post<UploadResult>(apiPath('uploadCreate'), form);
  }

  /** Authenticated file fetch (`/files/:id` paths from the API) as a Blob. */
  fileBlob(path: string): Observable<Blob> {
    return this.http.get(this.url(path), { responseType: 'blob' });
  }
}
