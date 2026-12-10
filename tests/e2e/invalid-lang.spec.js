import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

// A language tag `Intl` cannot read, such as `en_US`, makes every `Intl`
// constructor throw. Thrown while a directive starts, the error stops Alpine
// from starting everything after it on the page, which only real Alpine shows.
// The tag must be skipped and reported, and the browser's locale used.

// The browser's locale is the one left to use, so it is fixed here.
test.use({ locale: 'en-US' });

test('a malformed page language is skipped and reported once', async ({ page }) => {
  const warnings = [];
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'warning') warnings.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await gotoFixture(page, 'invalid-lang');

  // Every component started, the one after the pickers too.
  await expect(page.locator('#after')).toHaveAttribute('data-slot', 'button');
  await expect(page.locator('#time [data-slot=time-picker-input]')).toBeVisible();
  await expect(page.locator('#date [data-slot=date-picker-trigger]')).toBeVisible();
  await expect(page.locator('#month [data-slot=month-picker-trigger]')).toBeVisible();
  await expect(page.locator('#week [data-slot=week-picker-trigger]')).toBeVisible();
  expect(errors).toEqual([]);

  // The pickers show their values in the browser's locale, also the one with a malformed tag in its configuration.
  await expect(page.locator('#time input')).toHaveValue('01:33 PM');
  await expect(page.locator('#configured input')).toHaveValue('01:33 PM');
  await expect(page.locator('#date input')).toHaveValue(/2026/);
  await expect(page.locator('#month input')).toHaveValue('June 2026');
  await expect(page.locator('#week input')).toHaveValue('Week 25, 2026');
  await expect(page.locator('#week [data-slot=week-picker-calendar] h2')).toHaveText('June 2026');

  // Each tag is reported once, however many components read it.
  expect(warnings.filter((text) => text.includes('"en_US" is not a valid locale tag'))).toHaveLength(1);
  expect(warnings.filter((text) => text.includes('"bg_BG" is not a valid locale tag'))).toHaveLength(1);
});
