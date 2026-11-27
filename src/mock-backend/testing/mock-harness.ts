/** Test harness: an isolated mock server per suite with login helpers (no Angular needed). */
import type { Role } from '@contracts/enums';
import { JubicareDb } from '../db';
import { HANDLERS } from '../handlers';
import { MockRouter, type MockResponse } from '../router';

export const DEMO_USERS: Readonly<Record<Role, string>> = {
  ADMIN: 'admin',
  COUNSELLOR: 'counsellor1',
  DOCTOR: 'doctor1',
  PHARMACIST: 'pharmacist1',
};

export class MockHarness {
  private jar: string | null = null;
  private captcha = '';
  readonly router: MockRouter;

  constructor(name: string) {
    this.router = new MockRouter(new JubicareDb(`test-${name}-${Math.random()}`), HANDLERS, {
      responseCheck: 'throw',
      env: {
        cookieJar: {
          get: () => this.jar,
          set: (v) => (this.jar = v),
          clear: () => (this.jar = null),
        },
        onCaptchaIssued: (a) => (this.captcha = a),
      },
    });
  }

  call(method: string, url: string, token?: string, body?: unknown): Promise<MockResponse> {
    return this.router.handle({
      method,
      url,
      authorization: token ? `Bearer ${token}` : null,
      body,
    });
  }

  async login(username: string, password = 'Demo@1234'): Promise<string> {
    const captcha = (await this.call('GET', '/auth/captcha')) as {
      body: { data: { captchaId: string } };
    };
    const res = await this.call('POST', '/auth/login', undefined, {
      username,
      password,
      captchaId: captcha.body.data.captchaId,
      captchaText: this.captcha,
    });
    if (res.status !== 200)
      throw new Error(`login ${username} failed: ${JSON.stringify(res.body)}`);
    return (res.body as { data: { accessToken: string } }).data.accessToken;
  }
}

export const dataOf = <T>(res: MockResponse): T => (res.body as { data: T }).data;
