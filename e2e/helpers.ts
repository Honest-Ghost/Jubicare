/** Page helpers shared by journey specs. */
import { expect, type Page } from '@playwright/test';

/** Number shown on a home tile (waits for counts to load). */
export async function tileNumber(page: Page, label: string): Promise<number> {
  const num = page.locator('app-home-tile', { hasText: label }).locator('.num');
  await expect(num).toHaveText(/\d+/);
  return Number((await num.textContent())?.trim());
}

/** Number shown on one of the home counters (In queue / Dispensed today / …). */
export async function counterNumber(page: Page, label: string): Promise<number> {
  const num = page.locator('app-home-counters .counter', { hasText: label }).locator('.num');
  await expect(num).toHaveText(/\d+/);
  return Number((await num.textContent())?.trim());
}

/** Types into a searchable select (autocomplete) and picks the matching option. */
export async function pick(
  page: Page,
  label: string | RegExp,
  option: string,
  nth = 0,
): Promise<void> {
  const input = page.getByRole('combobox', { name: label }).nth(nth);
  // fill() focuses without a pointer click; the floating mat-label can overlay the input on phone.
  await input.fill(option);
  await page.locator('mat-option', { hasText: option }).first().click();
}

export async function logout(page: Page): Promise<void> {
  await page.goto('/home');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page).toHaveURL(/\/login/);
}
