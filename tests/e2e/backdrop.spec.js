import { expect, test } from '@playwright/test';
import { gotoFixture, settle } from './helpers.js';

const scrollY = (page) => page.evaluate(() => window.scrollY);
const rootOverflow = (page) => page.evaluate(() => getComputedStyle(document.documentElement).overflow);

test('the page behind an open backdrop does not scroll', async ({ page }) => {
  await gotoFixture(page, 'backdrop');
  // Or a scroll that stayed put would prove nothing.
  expect(await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight)).toBe(true);
  await page.locator('#opener').click();
  await expect(page.locator('#backdrop')).toBeVisible();
  await settle(page);
  expect(await rootOverflow(page)).toBe('hidden');

  // Over the scrim beside the centred content.
  await page.mouse.move(20, 400);
  await page.mouse.wheel(0, 600);
  await settle(page);
  expect(await scrollY(page)).toBe(0);

  await page.keyboard.press('Escape');
  await expect(page.locator('#backdrop')).toBeHidden();
  await settle(page);
  expect(await rootOverflow(page)).toBe('visible');
  await page.mouse.move(20, 400);
  await page.mouse.wheel(0, 600);
  await settle(page);
  expect(await scrollY(page)).toBeGreaterThan(0);
});

const activeId = (page) => page.evaluate(() => document.activeElement.id);

// Alpine applies a bound :data-open before the backdrop directive runs, so a
// backdrop that mounts open never sees the attribute change.
test('a backdrop that mounts open inside a template opens', async ({ page }) => {
  await gotoFixture(page, 'backdrop-open-on-load');
  await page.locator('#mount').click();
  await expect(page.locator('#backdrop')).toBeVisible();
  await settle(page);
  expect(await rootOverflow(page)).toBe('hidden');

  // Focus moves in, as for a backdrop opened later.
  expect(await activeId(page)).toBe('close');

  await page.keyboard.press('Escape');
  await expect(page.locator('#backdrop')).toBeHidden();
  await settle(page);
  expect(await activeId(page)).toBe('mount');
});

// Left on the page, focus stayed on the opener, where Enter and Space ran its
// action again behind the scrim.
test('opening moves focus in, so Enter no longer reaches the opener', async ({ page }) => {
  await gotoFixture(page, 'backdrop');
  await page.locator('#opener').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#backdrop')).toBeVisible();
  await settle(page);
  expect(await activeId(page)).toBe('close');
  await expect(page.locator('#count')).toHaveText('1');

  // Enter now presses the close button inside rather than the opener behind.
  await page.keyboard.press('Enter');
  await expect(page.locator('#backdrop')).toBeHidden();
  await settle(page);
  await expect(page.locator('#count')).toHaveText('1');
  expect(await activeId(page)).toBe('opener');
});

// A click on the scrim focuses the backdrop through its tabindex="-1", which
// is inside the trap but not a stop.
test('Shift+Tab after a click on the scrim stays inside', async ({ page }) => {
  await gotoFixture(page, 'backdrop');
  await page.locator('#opener').click();
  await expect(page.locator('#backdrop')).toBeVisible();
  await settle(page);
  // Beside the centred content.
  await page.mouse.click(20, 400);
  expect(await activeId(page)).toBe('backdrop');
  await page.keyboard.press('Shift+Tab');
  expect(await activeId(page)).toBe('close');
});

// Every open trap listens for Tab, so the backdrop used to pull focus back to
// itself and the dialog back again, and focus never left the first field.
test('Tab moves inside a dialog opened over a backdrop', async ({ page }) => {
  await gotoFixture(page, 'backdrop-stacked');
  await page.locator('#opener').click();
  await expect(page.locator('#backdrop')).toBeVisible();
  await settle(page);
  await page.locator('#confirm').click();
  await expect(page.locator('#dialog')).toBeVisible();
  await settle(page);
  expect(await activeId(page)).toBe('reason');
  await page.keyboard.press('Tab');
  expect(await activeId(page)).toBe('cancel');

  // Closing the dialog hands Tab back to the backdrop.
  await page.keyboard.press('Enter');
  await expect(page.locator('#dialog')).toBeHidden();
  await settle(page);
  expect(await activeId(page)).toBe('confirm');
  await page.keyboard.press('Tab');
  expect(await activeId(page)).toBe('close');
  await page.keyboard.press('Tab');
  expect(await activeId(page)).toBe('confirm');
});
