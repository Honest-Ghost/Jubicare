/** J1 — counsellor field day (07 §4): family → appointment → attendance → devices → activity → monthly report. */
import { expect, test, type Page } from '@playwright/test';
import { login, PNG_1PX, resetDemoData } from './fixtures';

const pickOption = async (page: Page, label: string, text: string) => {
  const input = page.getByLabel(label, { exact: true }).filter({ visible: true }).first();
  await input.focus();
  await input.fill(text);
  await page.getByRole('option', { name: text, exact: true }).click();
};
const matSelect = async (page: Page, label: string, option: string) => {
  await page.getByLabel(label).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('option', { name: option, exact: true }).click();
  await page
    .locator('.cdk-overlay-backdrop')
    .waitFor({ state: 'detached' })
    .catch(() => undefined);
};
const toast = (page: Page, re: RegExp) =>
  expect(page.locator('mat-snack-bar-container').filter({ hasText: re })).toBeVisible();
const photo = { name: 'photo.png', mimeType: 'image/png', buffer: PNG_1PX };

test('J1: counsellor completes a field day', async ({ page }) => {
  await resetDemoData(page);
  await login(page, 'counsellor1');
  await expect(page.getByText('Pending', { exact: true })).toBeVisible();
  const appointmentsBefore = Number(
    await page.locator('app-home-tile').nth(0).locator('.num').innerText(),
  );

  await page.goto('/counsellor/families/new');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText('Head of household is required').first()).toBeVisible();
  await page.getByLabel('Head of Household').fill('Ganpat Kale');
  await page.getByRole('radio', { name: 'Male', exact: true }).check();
  await page.getByLabel('Age (years)').fill('45');
  await matSelect(page, 'Employment', 'Farmer');
  await matSelect(page, 'Income', 'Below ₹5,000');
  await page.getByLabel('Contact Number').fill('12345');
  await page.getByLabel('Total Family Members').focus();
  await expect(page.getByText('Contact number must be 10 digits').first()).toBeVisible();
  await page.getByLabel('Contact Number').fill('9876501234');
  await page.getByLabel('Total Family Members').fill('4');
  await page.getByLabel('Part 1').fill('J1T');
  await page.getByLabel('Part 2').fill('0042');
  await pickOption(page, 'Village', 'Pusane');
  await page.getByRole('button', { name: 'Submit' }).click();
  await toast(page, /registered|saved|success/i);

  await page.goto('/counsellor/appointments/new');
  await page.getByLabel('Part 1').fill('J1T');
  await page.getByLabel('Part 2').fill('0042');
  await page.getByLabel('No.').fill('1');
  await page.getByRole('button', { name: 'Find' }).nth(1).click();
  await expect(page.getByText('Ganpat Kale').first()).toBeVisible();
  await page.getByRole('radio', { name: 'Paid' }).check();
  await page.getByLabel('Paid Amount (in Rs)').fill('50');
  await page.getByLabel('Doctor Assignment').focus();
  await page.keyboard.press('Enter');
  await page.getByRole('option', { name: /Rohan Joshi/ }).click();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page).toHaveURL(/\/counsellor\/appointments$/);

  await page.goto('/counsellor/attendance');
  await page.getByRole('checkbox', { name: 'Doctor' }).check();
  await page.getByLabel('Total Collection (₹)').fill('100');
  await page.getByLabel('MMU Starting (in Km)').fill('200');
  await page.getByLabel('MMU Ending (in Km)').fill('150');
  await page.getByLabel('Total Collection (₹)').focus();
  await expect(page.getByText(/greater than or equal/i).first()).toBeVisible();
  await page.getByLabel('MMU Ending (in Km)').fill('260');
  await page.locator('app-photo-capture input[type=file]').setInputFiles(photo);
  await expect(page.getByText('1/3 photos')).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Save' }).click();
  await toast(page, /saved|attendance/i);

  await page.goto('/counsellor/devices');
  for (const group of await page.locator('mat-radio-group').all())
    await group.getByRole('radio', { name: 'Working', exact: true }).check();
  await page.getByRole('button', { name: 'Submit' }).click();
  await toast(page, /saved|submitted|report/i);

  await page.goto('/counsellor/activities/new');
  await matSelect(page, 'Type', 'Health Education');
  await pickOption(page, 'Village', 'Pusane');
  await page.getByLabel('Topic').fill('J1 hygiene session');
  await page.getByLabel(/Male/).first().fill('10');
  await page
    .getByLabel(/Female/)
    .first()
    .fill('12');
  await page.locator('app-photo-capture input[type=file]').setInputFiles(photo);
  await expect(page.getByText('1/3 photos')).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: /Save/ }).click();
  await toast(page, /draft|saved/i);
  await page.goto('/counsellor/camps');
  await page.getByText('J1 hygiene session').first().click();
  await expect(page).toHaveURL(/\/edit$/);
  await page.getByRole('button', { name: 'Submit' }).click();
  await toast(page, /submitted/i);

  await page.goto('/home');
  await expect(page.getByText('Done', { exact: true })).toBeVisible();
  expect(Number(await page.locator('app-home-tile').nth(0).locator('.num').innerText())).toBe(
    appointmentsBefore + 1,
  );
});
