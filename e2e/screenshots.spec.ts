/** QA screenshots (07 §4) at 390/768/1440. Opt-in: `SHOTS=1 pnpm e2e --project=desktop e2e/screenshots.spec.ts`. */
import { test } from '@playwright/test';
import { login } from './fixtures';

const WIDTHS = [390, 768, 1440] as const;
const SCREENS: Record<string, readonly string[]> = {
  admin: ['/admin/dashboard', '/admin/patients', '/admin/doctors', '/admin/medicine-log'],
  counsellor1: ['/home', '/counsellor/patients', '/counsellor/families'],
  doctor1: ['/home', '/doctor/pending'],
  pharmacist1: ['/home', '/pharmacist/deliveries'],
};

test.skip(!process.env['SHOTS'], 'Screenshots are opt-in (SHOTS=1).');
test.setTimeout(300_000);

test('QA screenshots per role and breakpoint', async ({ browser }) => {
  for (const [user, paths] of Object.entries(SCREENS)) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await login(page, user);
    for (const path of paths) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
        await page.waitForTimeout(300);
        const name = `${user}${path.replaceAll('/', '-')}-${width}.png`;
        await page.screenshot({ path: `docs/qa/screenshots/${name}`, fullPage: true });
      }
    }
    await context.close();
  }
});
