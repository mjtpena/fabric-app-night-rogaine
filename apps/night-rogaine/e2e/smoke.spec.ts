import { expect, test } from '@playwright/test';
import { assertNoHorizontalScroll, openApp, watchConsole } from '@x10/shared/e2e';

test('smoke & AC1: loads dusk map, rejects duplicate punch of same control with reason, no console errors', async ({ page }) => {
  const consoleWatch = watchConsole(page);
  await openApp(page, '/', 'demo-captain');

  await expect(page.getByRole('heading', { name: 'Solstice Campus Map' })).toBeVisible();
  await assertNoHorizontalScroll(page);

  // Navigate to Punch Card as Maya Morales (Magenta Compass already punched M1 in seed)
  await openApp(page, '/punch', 'demo-captain');
  await expect(page.getByRole('heading', { name: 'Punch Card' })).toBeVisible();

  // Select M1 (already visited by Magenta Compass) and scan its valid token -> rejected as duplicate!
  await page.getByLabel('Control').selectOption({ index: 0 });
  await page.getByRole('button', { name: 'Scan token' }).click();
  await page.getByRole('button', { name: 'Submit punch' }).click();

  await expect(page.getByText(/Punch rejected/i)).toBeVisible();
  await expect(page.getByText(/Duplicate punch/i)).toBeVisible();
  await assertNoHorizontalScroll(page);

  consoleWatch.assertClean();
});

test('AC2: held implausible hop scores 0 in Hop Check and scores normally after organiser accepts it', async ({ page }) => {
  const consoleWatch = watchConsole(page);
  await openApp(page, '/hops', 'demo-organiser');

  await expect(page.getByRole('heading', { name: 'Hop Check' })).toBeVisible();
  await expect(page.getByText(/Frostbite Four/)).toBeVisible();
  await expect(page.getByText('Held (0 pts)')).toBeVisible();

  await page.getByLabel(/Ruling note for Frostbite Four/i).fill('Verified downhill trail run');
  await page.getByRole('button', { name: 'Accept hop' }).first().click();

  await expect(page.getByText('Completed rulings')).toBeVisible();
  await expect(page.getByText('Awarded 60 pts')).toBeVisible();

  consoleWatch.assertClean();
});

test('AC5: ?nowebgl renders SVG orienteering map with all 18 controls, routes, lens switch, Today focus, and List view', async ({ page }, info) => {
  const consoleWatch = watchConsole(page);
  const phone = info.project.name === 'phone';
  await openApp(page, '/?nowebgl=1', 'demo-organiser');

  const svgHost = page.getByTestId('rogaine-svg');
  await expect(svgHost).toBeVisible();
  await expect(svgHost.locator('[data-testid^="svg-control-"]')).toHaveCount(18);
  await expect(svgHost.locator('[data-testid="svg-route-leg"]').first()).toBeVisible();

  // Switch lens to Flags
  await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: 'Flags' }).click();
  await expect(page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: 'Flags' })).toHaveAttribute('aria-checked', 'true');

  // Click Today item to focus held hop control & open Control Inspector
  if (phone) {
    await page.getByRole('button', { name: /^Today/ }).click();
  }
  await page.getByRole('button', { name: /Frostbite Four.*hop held/i }).click();
  await expect(page.getByTestId('control-inspector')).toBeVisible();
  await expect(page.getByTestId('control-inspector').getByText(/C07/)).toBeVisible();

  // Switch to List view and verify controls table
  await page.getByRole('radio', { name: 'List' }).click();
  await expect(page.getByRole('cell', { name: 'North Ridge Cairn' })).toBeVisible();

  consoleWatch.assertClean();
});
