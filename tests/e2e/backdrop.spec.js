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
