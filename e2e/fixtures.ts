/** Shared e2e helpers: captcha-aware login and fresh demo data per test file. */
import { expect, type Page } from '@playwright/test';

export const PASSWORD = 'Demo@1234';

/** Logs in through the real form; the e2e build exposes the captcha answer on window. */
export async function login(page: Page, username: string): Promise<void> {
  await page.goto('/login');
  await expect(page.getByTestId('captcha-image')).toBeVisible();
  const captcha = await page.waitForFunction(
    () => (window as unknown as { __TEST_CAPTCHA__?: string }).__TEST_CAPTCHA__,
  );
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Captcha', { exact: true }).fill(String(await captcha.jsonValue()));
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/** Resets the mock database (prototype-only /__demo endpoint) so journeys start from the seed. */
export async function resetDemoData(page: Page): Promise<void> {
  await page.goto('/__demo');
  await page.getByRole('button', { name: 'Reset demo data' }).click();
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByText('Demo data reset')).toBeVisible({ timeout: 60_000 });
}

/** A tiny valid PNG for photo inputs. */
export const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
