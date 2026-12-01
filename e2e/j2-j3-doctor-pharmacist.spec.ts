/** J2 (doctor treats a case) + J3 (pharmacist delivers it) — 07 §4. Runs serially on one fresh seed. */
import { expect, test } from '@playwright/test';
import { login, resetDemoData } from './fixtures';
import { counterNumber, logout, pick, tileNumber } from './helpers';

test.describe.configure({ mode: 'serial' });

test('J2 → J3: doctor submits a case, pharmacist delivers it', async ({ page }) => {
  resetDemoData();
  await login(page, 'doctor1');
  const pending = await tileNumber(page, 'Pending Patient');
  const attended = await tileNumber(page, 'Attended Cases');

  await page.goto('/doctor/patients?status=PENDING');
  await page.locator('app-case-row a, app-case-row button').first().click();
  await expect(page).toHaveURL(/\/doctor\/cases\/\d+/);
  const caseId = page.url().split('/').pop() ?? '';

  await page.getByText('Click Here for View Patient Previous History').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByLabel('BP Low (mmHg)').fill('82');
  await page.getByLabel('BP High (mmHg)').fill('128');
  await pick(page, /Select Disease/, 'Fever');
  await pick(page, /Select Disease/, 'Cold And Cough');
  await page.getByRole('button', { name: 'Add medicine' }).click();
  await pick(page, /Medicine 1/, 'Tab paracetamol 500 mg');
  await page.getByLabel(/Qty/).first().fill('10');
  await page.getByRole('button', { name: 'Add medicine' }).click();
  await pick(page, /Medicine 2/, 'Tab paracetamol 500 mg');
  await expect(page.getByText('Each medicine can only be added once')).toBeVisible();
  await page.getByRole('combobox', { name: /Medicine 2/ }).fill('');
  await pick(page, /Medicine 2/, 'Cap amoxicillin 500 mg');
  await page.getByLabel(/Qty/).nth(1).fill('5');
  await page.getByLabel('Remarks by Doctor').fill('Rest and fluids');
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByRole('dialog').getByText('Appointment on')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.goto('/home');
  expect(await tileNumber(page, 'Pending Patient')).toBe(pending - 1);
  expect(await tileNumber(page, 'Attended Cases')).toBe(attended + 1);
  await page.goto(`/doctor/cases/${caseId}`);
  await expect(page.getByText('Case recap')).toBeVisible();
  await logout(page);

  await login(page, 'pharmacist1');
  const toDeliver = await counterNumber(page, 'In queue');
  const delivered = await counterNumber(page, 'Dispensed today');
  await page.goto(`/pharmacist/dispense/${caseId}`);
  await page.getByRole('button', { name: 'Mark as Delivered' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Mark as Delivered' }).click();
  await expect(page.locator('app-status-badge', { hasText: 'Delivered' })).toBeVisible();
  await page.goto('/home');
  expect(await counterNumber(page, 'In queue')).toBe(toDeliver - 1);
  expect(await counterNumber(page, 'Dispensed today')).toBe(delivered + 1);

  await page.goto('/pharmacist/stock?tab=requisition');
  await pick(page, /Medicine/, 'Sachet ORS');
  await page.getByRole('combobox', { name: 'Dosage form' }).click();
  await page.locator('mat-option').first().click();
  await page.getByLabel(/Qty/).first().fill('100');
  await page.getByLabel(/Dosage \(mg\)/).first().fill('500');
  await page.getByRole('button', { name: 'Submit Requisition' }).click();
  await expect(page.getByText(/Requisition [A-Z]{3}\d+ submitted/)).toBeVisible();
});
