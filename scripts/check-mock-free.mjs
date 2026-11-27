// `pnpm check:mock-free` — after `pnpm build` (production), fails if any mock code reached dist (00 §2).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist/jubicare-web/browser';
const MARKERS = ['jubicare-mock', 'MockRouter', '__TEST_CAPTCHA__', 'Demo@1234', 'jubicare.mock.refresh', 'mock-backend'];
const files = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : [join(dir, f)]));
const hits = files(DIST)
  .filter((f) => /\.(js|html|css)$/.test(f))
  .flatMap((f) => MARKERS.filter((m) => readFileSync(f, 'utf8').includes(m)).map((m) => `${f}: ${m}`));
if (hits.length) {
  console.error('Mock code found in the production bundle:\n' + hits.join('\n'));
  process.exit(1);
}
console.warn(`OK: no mock markers in ${DIST}`);
