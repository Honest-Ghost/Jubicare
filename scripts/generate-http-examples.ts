/**
 * `pnpm handoff:examples` — runs real requests against the mock (fake IndexedDB) and writes
 * docs/handoff/HTTP_EXAMPLES.md: request + response per endpoint group, arrays trimmed to 2 rows.
 */
import 'fake-indexeddb/auto';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MockHarness } from '../src/mock-backend/testing/mock-harness';

interface Example {
  readonly title: string;
  readonly method: string;
  readonly url: string;
  readonly as: string;
  readonly body?: unknown;
}

const EXAMPLES: Example[] = [
  { title: 'Current user', method: 'GET', url: '/auth/me', as: 'counsellor1' },
  { title: 'Home summary (counsellor)', method: 'GET', url: '/home/summary', as: 'counsellor1' },
  { title: 'Patients (paged)', method: 'GET', url: '/patients?page=1&pageSize=2', as: 'admin' },
  {
    title: 'Patient lookup by contact',
    method: 'GET',
    url: '/patients/lookup?q=a',
    as: 'counsellor1',
  },
  {
    title: 'Register a family',
    method: 'POST',
    url: '/families',
    as: 'counsellor1',
    body: {
      headName: 'Ramesh Patil',
      gender: 'MALE',
      ageYears: 42,
      employment: 'FARMER',
      income: 'BELOW_5K',
      contactNo: '9876543210',
      codePart1: 'PUS',
      codePart2: '9001',
      memberNo: 1,
      totalMembers: 4,
      stateId: '10',
      districtId: '1',
      blockId: '1',
      villageId: '1',
    },
  },
  {
    title: 'Validation error (422)',
    method: 'POST',
    url: '/families',
    as: 'counsellor1',
    body: { headName: '', contactNo: '123' },
  },
  {
    title: 'Appointment status counts',
    method: 'GET',
    url: '/appointments/status-summary',
    as: 'counsellor1',
  },
  { title: 'Doctor options', method: 'GET', url: '/staff/doctors/options', as: 'counsellor1' },
  { title: 'Case summary (doctor)', method: 'GET', url: '/cases/summary', as: 'doctor1' },
  {
    title: 'Pending cases by district',
    method: 'GET',
    url: '/cases/pending-by-district',
    as: 'doctor1',
  },
  { title: 'Dispensing summary', method: 'GET', url: '/dispensing/summary', as: 'pharmacist1' },
  {
    title: 'Medicine requests with tab counts',
    method: 'GET',
    url: '/medicine-requests?pageSize=2',
    as: 'admin',
  },
  { title: 'Forbidden (403)', method: 'GET', url: '/dashboard/summary', as: 'counsellor1' },
  { title: 'Dashboard summary', method: 'GET', url: '/dashboard/summary', as: 'admin' },
  {
    title: 'Dashboard chart (gender)',
    method: 'GET',
    url: '/dashboard/charts/gender',
    as: 'admin',
  },
  {
    title: 'Master options (villages in scope)',
    method: 'GET',
    url: '/master/options/villages',
    as: 'counsellor1',
  },
];

function trim(value: unknown): unknown {
  if (Array.isArray(value)) return value.slice(0, 2).map(trim);
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, trim(v)]));
  return value;
}

void (async () => {
  const api = new MockHarness('examples');
  const tokens = new Map<string, string>();
  const out = [
    '# HTTP EXAMPLES (generated)',
    '',
    'Captured from the mock by `pnpm handoff:examples`. The PHP API must answer identically (arrays trimmed to 2 items). All requests send `Authorization: Bearer <accessToken>` except login/captcha/refresh.',
    '',
  ];
  for (const ex of EXAMPLES) {
    if (!tokens.has(ex.as)) tokens.set(ex.as, await api.login(ex.as));
    const res = await api.call(ex.method, ex.url, tokens.get(ex.as), ex.body);
    out.push(
      `## ${ex.title}`,
      '',
      '```http',
      `${ex.method} /api/v1${ex.url}`,
      `# as ${ex.as}`,
      ...(ex.body ? ['Content-Type: application/json', '', JSON.stringify(ex.body, null, 2)] : []),
      '```',
      '',
      `**${res.status}**`,
      '',
      '```json',
      JSON.stringify(trim(res.body), null, 2),
      '```',
      '',
    );
  }
  writeFileSync(resolve(process.cwd(), 'docs/handoff/HTTP_EXAMPLES.md'), out.join('\n'));
  console.warn(`HTTP_EXAMPLES.md: ${EXAMPLES.length} examples`);
})();
