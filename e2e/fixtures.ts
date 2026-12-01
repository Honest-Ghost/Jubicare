/** Shared e2e helpers: login through the real form and fresh demo data per test file. */
import { expect, type Page } from '@playwright/test';
import { CAPTCHA_ANSWER, resetDatabase } from './support/api';

export const PASSWORD = 'Demo@1234';

/** Logs in through the real form; the e2e API accepts a fixed captcha answer (APP_ENV=testing). */
export async function login(page: Page, username: string): Promise<void> {
  await page.goto('/login');
  await expect(page.getByTestId('captcha-image')).toBeVisible();
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Captcha', { exact: true }).fill(CAPTCHA_ANSWER);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).not.toHaveURL(/\/login/);
  await acceptTermsIfAsked(page);
}

/** Field staff see the Terms and Conditions until they accept once (the seed leaves it empty). */
async function acceptTermsIfAsked(page: Page): Promise<void> {
  const terms = page.getByRole('dialog', { name: 'Terms and Conditions' });
  const isAsked = await terms
    .waitFor({ state: 'visible', timeout: 5_000 })
    .then(() => true)
    .catch(() => false);
  if (!isAsked) return;
  await terms.getByRole('checkbox').check();
  await terms.getByRole('button', { name: 'Submit' }).click();
  await expect(terms).toBeHidden();
}

/** Rebuilds the e2e database from the demo seed so each journey starts from the same data. */
export function resetDemoData(): void {
  resetDatabase();
}

/** A tiny valid PNG for photo inputs. */
export const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
