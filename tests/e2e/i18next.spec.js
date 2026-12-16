import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

// The fixture loads i18next without initializing it, and a click on #load initializes it with a German catalog.
// #search and #greeting are bound with `$t` and a default text, #welcome is an `x-h-translate` with fallback text,
// and #none is a `$t` whose key the catalog does not have.

test('a default text and a fallback are shown, with their placeholders filled, before i18next has initialized', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await gotoFixture(page, 'i18next');

  await expect(page.locator('#search')).toHaveAttribute('placeholder', 'Search orders');
  await expect(page.locator('#search')).toHaveAttribute('aria-label', 'Search orders');
  await expect(page.locator('#greeting')).toHaveText('Hello, Ada!');
  await expect(page.locator('#welcome')).toHaveText('Welcome, Ada!');
  await expect(page.locator('#none')).toHaveText('No orders for Ada');
  expect(await page.evaluate(() => !!window.i18next.isInitialized)).toBe(false);
  expect(errors).toEqual([]);
});

test('the translation replaces the default text once i18next has initialized, with the options after a default text', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await gotoFixture(page, 'i18next');
  await expect(page.locator('#greeting')).toHaveText('Hello, Ada!');

  await page.locator('#load').click();
  await expect(page.locator('#search')).toHaveAttribute('placeholder', 'Bestellungen suchen');
  await expect(page.locator('#search')).toHaveAttribute('aria-label', 'Bestellungen suchen');
  await expect(page.locator('#greeting')).toHaveText('Hallo, Ada!');
  await expect(page.locator('#welcome')).toHaveText('Willkommen, Ada!');
  // The catalog has no such key, so i18next itself returns the default text.
  await expect(page.locator('#none')).toHaveText('No orders for Ada');
  expect(errors).toEqual([]);
});

test('$t returns its default text, with its placeholders filled, when i18next is not on the page', async ({ page }) => {
  // The library's script arrives empty, so the page has no `i18next` global.
  await page.route('**/i18next.min.js', (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));
  await gotoFixture(page, 'i18next');
  expect(await page.evaluate(() => 'i18next' in window)).toBe(false);

  await expect(page.locator('#search')).toHaveAttribute('placeholder', 'Search orders');
  await expect(page.locator('#search')).toHaveAttribute('aria-label', 'Search orders');
  await expect(page.locator('#greeting')).toHaveText('Hello, Ada!');
  await expect(page.locator('#none')).toHaveText('No orders for Ada');
});
