import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

const LONG = "const greeting = 'this line of code is much wider than the block that holds it';";

// Whether a line fits is a matter of real fonts and layout.
test('code text with a line that is too long is a tab stop, and the arrow keys scroll it', async ({ page }) => {
  await gotoFixture(page, 'text');
  const long = page.locator('#long');
  await expect(long).toHaveAttribute('tabindex', '0');
  // It keeps the role of its element.
  await expect(long).not.toHaveAttribute('role');

  await page.locator('#before-long').focus();
  await page.keyboard.press('Tab');
  await expect(long).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => long.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
});

test('code text that fits is not a tab stop', async ({ page }) => {
  await gotoFixture(page, 'text');
  // The text above this one is a tab stop by then, so this one was looked at too.
  await expect(page.locator('#long')).toHaveAttribute('tabindex', '0');
  await expect(page.locator('#short')).not.toHaveAttribute('tabindex');

  await page.locator('#before-short').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#after-short')).toBeFocused();
});

// The text is inline, so the box of the block does not change with it.
test('the tab stop follows a bound text that grows and shrinks while the block keeps its box', async ({ page }) => {
  await gotoFixture(page, 'text');
  const bound = page.locator('#bound');
  await expect(page.locator('#long')).toHaveAttribute('tabindex', '0');
  await expect(bound).not.toHaveAttribute('tabindex');
  const size = () => bound.evaluate((el) => [el.offsetWidth, el.offsetHeight]);
  const before = await size();

  await page.locator('#grow').click();
  await expect(bound).toHaveAttribute('tabindex', '0');
  expect(await size()).toEqual(before);

  await page.locator('#shrink').click();
  await expect(bound).not.toHaveAttribute('tabindex');
});

test('the tab stop follows a text that is changed in place inside an element of its own', async ({ page }) => {
  await gotoFixture(page, 'text');
  const marked = page.locator('#marked');
  await expect(page.locator('#long')).toHaveAttribute('tabindex', '0');
  await expect(marked).not.toHaveAttribute('tabindex');

  await page.locator('#marked-code').evaluate((el, text) => (el.firstChild.data = text), LONG);
  await expect(marked).toHaveAttribute('tabindex', '0');

  await page.locator('#marked-code').evaluate((el) => (el.firstChild.data = 'short();'));
  await expect(marked).not.toHaveAttribute('tabindex');
});

test('focused code text draws its ring along its inside edge', async ({ page }) => {
  await gotoFixture(page, 'text');
  const long = page.locator('#long');
  await expect(long).toHaveAttribute('tabindex', '0');
  await expect(long).toHaveCSS('outline-style', 'none');

  await page.locator('#before-long').focus();
  await page.keyboard.press('Tab');
  await expect(long).toBeFocused();
  await expect(long).toHaveCSS('outline-style', 'solid');
  await expect(long).toHaveCSS('outline-width', '3px');
  await expect(long).toHaveCSS('outline-offset', '-3px');
});
