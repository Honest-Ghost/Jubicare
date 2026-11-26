/**
 * Angular HTTP interceptor that answers `/api/v1/...` from the in-app mock server (02 §3).
 * Loaded only through a dynamic import when `environment.useMockBackend` is true.
 */
import {
  HttpErrorResponse,
  HttpHeaders,
  HttpResponse,
  type HttpEvent,
  type HttpInterceptorFn,
  type HttpRequest,
} from '@angular/common/http';
import { from, type Observable } from 'rxjs';
import { JubicareDb } from './db';
import { HANDLERS } from './handlers';
import type { CookieJar } from './handlers/types';
import { MockRouter, type MockResponse } from './router';

export interface MockBackendConfig {
  readonly apiBaseUrl: string;
  readonly latencyMs: readonly [number, number];
  /** E2E only: publish the captcha answer on `window.__TEST_CAPTCHA__` (07 §2). */
  readonly exposeCaptcha: boolean;
}

const REFRESH_KEY = 'jubicare.mock.refresh';

/** Prototype-only refresh "cookie" (A-27). The real API sets an HttpOnly cookie instead. */
export const sessionCookieJar: CookieJar = {
  get: () => sessionStorage.getItem(REFRESH_KEY),
  set: (value) => sessionStorage.setItem(REFRESH_KEY, value),
  clear: () => sessionStorage.removeItem(REFRESH_KEY),
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function toHttpEvent(req: HttpRequest<unknown>, res: MockResponse): HttpEvent<unknown> {
  if (res.status >= 400)
    throw new HttpErrorResponse({ status: res.status, error: res.body, url: req.urlWithParams });
  const headers =
    res.kind === 'blob' && res.filename
      ? new HttpHeaders({ 'Content-Disposition': `attachment; filename="${res.filename}"` })
      : new HttpHeaders();
  return new HttpResponse({ status: res.status, body: res.body, headers, url: req.urlWithParams });
}

export function createMockInterceptor(config: MockBackendConfig): HttpInterceptorFn {
  const router = new MockRouter(new JubicareDb(), HANDLERS, {
    responseCheck: 'log',
    env: {
      cookieJar: sessionCookieJar,
      onCaptchaIssued: config.exposeCaptcha
        ? (answer) => Object.assign(window, { __TEST_CAPTCHA__: answer })
        : undefined,
    },
  });
  const [min, max] = config.latencyMs;
  return (req, next): Observable<HttpEvent<unknown>> => {
    if (!req.url.startsWith(config.apiBaseUrl)) return next(req);
    const url = req.urlWithParams.slice(config.apiBaseUrl.length) || '/';
    return from(
      (async () => {
        if (max > 0) await sleep(min + Math.random() * (max - min));
        const res = await router.handle({
          method: req.method,
          url,
          authorization: req.headers.get('Authorization'),
          body: req.body,
        });
        return toHttpEvent(req, res);
      })(),
    );
  };
}
