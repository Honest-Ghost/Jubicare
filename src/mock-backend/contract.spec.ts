import { API_ROUTES, canAccess, type ApiRouteId } from '@contracts/routes';
import { ROLES, type Role } from '@contracts/enums';
import { HANDLERS } from './handlers';
import { DEMO_USERS, MockHarness, dataOf } from './testing/mock-harness';

const SAMPLE_PARAMS: Record<string, string> = {
  entity: 'diseases',
  role: 'doctors',
  id: '1',
  caseId: '1',
  medicineId: '1',
  key: 'gender',
};
const concretePath = (id: ApiRouteId) =>
  API_ROUTES[id].path.replace(/:([A-Za-z]+)/g, (_m, n: string) => SAMPLE_PARAMS[n] ?? '1');

describe('mock API contract', () => {
  const api = new MockHarness('contract');
  const tokens = {} as Record<Role, string>;

  beforeAll(async () => {
    for (const role of ROLES) tokens[role] = await api.login(DEMO_USERS[role]);
  }, 60_000);

  it('implements a handler for every endpoint in 04', () => {
    expect(Object.keys(API_ROUTES).filter((id) => !(id in HANDLERS))).toEqual([]);
  });

  it('enforces the RBAC matrix (04 §11) for every route × role', async () => {
    const failures: string[] = [];
    for (const id of Object.keys(API_ROUTES) as ApiRouteId[]) {
      const route = API_ROUTES[id];
      if (route.access === 'public' || id === 'authLogout') continue;
      for (const role of ROLES) {
        const res = await api.call(route.method, concretePath(id), tokens[role], {});
        const allowed = canAccess(route, role);
        if (allowed && (res.status === 403 || res.status === 401))
          failures.push(`${id} ${role} expected access, got ${res.status}`);
        if (!allowed && res.status !== 403)
          failures.push(`${id} ${role} expected 403, got ${res.status}`);
      }
    }
    expect(failures).toEqual([]);
  }, 120_000);

  it('rejects calls without a token', async () => {
    expect((await api.call('GET', '/patients')).status).toBe(401);
  });

  it('returns 404 envelope for unknown routes and 422 with field details', async () => {
    const missing = await api.call('GET', '/nope', tokens.ADMIN);
    expect(missing.status).toBe(404);
    const invalid = await api.call('POST', '/families', tokens.COUNSELLOR, { headName: '' });
    expect(invalid.status).toBe(422);
    expect(
      (invalid.body as { error: { details: unknown[] } }).error.details.length,
    ).toBeGreaterThan(0);
  });

  it('isolates scope: doctor2 cannot read doctor1 cases; counsellor2 cannot read counsellor1 patients', async () => {
    const cases = dataOf<{ id: string }[]>(
      await api.call('GET', '/cases?status=PENDING&pageSize=1', tokens.DOCTOR),
    );
    const caseId = cases[0]?.id ?? '0';
    const doctor2 = await api.login('doctor2');
    expect((await api.call('GET', `/cases/${caseId}`, doctor2)).status).toBe(404);
    const patients = dataOf<{ id: string }[]>(
      await api.call('GET', '/patients?pageSize=1', tokens.COUNSELLOR),
    );
    const counsellor2 = await api.login('counsellor2');
    expect((await api.call('GET', `/patients/${patients[0]?.id}`, counsellor2)).status).toBe(404);
  });

  it('never returns the national id outside the patient report', async () => {
    const detail = await api.call('GET', '/patients?pageSize=5', tokens.ADMIN);
    expect(JSON.stringify(detail.body)).not.toContain('nationalId');
    const report = dataOf<{ nationalId: string | null }[]>(
      await api.call('GET', '/reports/patients?pageSize=100', tokens.ADMIN),
    );
    expect(report.some((r) => r.nationalId && /^\d{12}$/.test(r.nationalId))).toBe(true);
  }, 30_000);

  it('runs the case → delivery pathway with idempotent transitions', async () => {
    const [pending] = dataOf<{ id: string }[]>(
      await api.call('GET', '/cases?status=PENDING&pageSize=1', tokens.DOCTOR),
    );
    const body = { diseaseIds: ['1'], prescription: [{ medicineId: '1', quantity: 2 }] };
    expect(
      (await api.call('POST', `/cases/${pending?.id}/submit`, tokens.DOCTOR, body)).status,
    ).toBe(200);
    expect(
      (await api.call('POST', `/cases/${pending?.id}/submit`, tokens.DOCTOR, body)).status,
    ).toBe(409);
    expect(
      (await api.call('POST', `/dispensing/${pending?.id}/deliver`, tokens.PHARMACIST)).status,
    ).toBe(200);
    expect(
      (await api.call('POST', `/dispensing/${pending?.id}/deliver`, tokens.PHARMACIST)).status,
    ).toBe(409);
  });

  it('exports CSV with BOM, header row and formula escaping', async () => {
    await api.call('POST', '/master/diseases', tokens.ADMIN, { name: '=cmd()' });
    const res = await api.call('GET', '/master/diseases?format=csv&q=cmd', tokens.ADMIN);
    const bytes = new Uint8Array(await (res.body as Blob).arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain('ID,Name');
    expect(text).toContain("'=cmd()");
  });

  it('rate-limits repeated failed logins', async () => {
    const harness = new MockHarness('throttle');
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const c = dataOf<{ captchaId: string }>(await harness.call('GET', '/auth/captcha'));
      statuses.push(
        (
          await harness.call('POST', '/auth/login', undefined, {
            username: 'doctor2',
            password: 'wrong-pass',
            captchaId: c.captchaId,
            captchaText: 'XXXX',
          })
        ).status,
      );
    }
    expect(statuses.slice(0, 5).every((s) => s === 400 || s === 401)).toBe(true);
    expect(statuses[5]).toBe(429);
  }, 30_000);
});
