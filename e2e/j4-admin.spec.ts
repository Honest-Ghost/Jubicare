/** J4 — admin oversight (07 §4): dashboard KPIs + attention panel, patient list + CSV, profile, medicine log dispatch, RBAC. */
import { expect, test } from '@playwright/test';
import { login, resetDemoData } from './fixtures';

test('J4: admin reviews the programme', async ({ page }) => {
  await resetDemoData(page);
  await login(page, 'admin');
  await expect(page).toHaveURL(/\/admin\/dashboard/);
  await expect(page.getByRole('article', { name: 'Appointments' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Needs attention' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Awaiting dispatch/ })).toBeVisible();

  await page.goto('/admin/patients');
  await expect(page.getByRole('heading', { name: /Patient List/ })).toBeVisible();
  await expect(page.getByText(/Showing 1–\d+ of/)).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  expect((await download).suggestedFilename()).toMatch(/^patients-\d{8}\.csv$/);

  await page.locator('app-data-table').getByRole('button', { name: /view/i }).first().click();
  await expect(page).toHaveURL(/\/admin\/patients\/\d+/);
  await expect(page.getByText(/Latest Case/i).first()).toBeVisible();

  await page.goto('/admin/medicine-log');
  await page
    .locator('app-data-table')
    .getByRole('button', { name: /dispatch/i })
    .first()
    .click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /dispatch|confirm/i })
    .click();
  await expect(page.locator('mat-snack-bar-container')).toBeVisible();

  await page.goto('/home');
  await expect(page.getByText('No access')).toBeVisible();
});
