import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

// A value that is not a date leaves the element empty and is reported in the
// console. How often an effect, a bound attribute and a magic run again shows
// only under real Alpine, so the number of reports is counted here.

// The fixture sets no locale on its dates, so the format is the one of the page language.
test.use({ locale: 'en-US' });

const VALUE = 'x-h-date-format: value is not a valid date - ';
const MAGIC = '$dateFormat: value is not a valid date - ';

test('a value that is not a date is reported once, and an empty one is not', async ({ page }) => {
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'warning' || message.type() === 'error') problems.push(message.text());
  });
  await gotoFixture(page, 'date-format');
  const set = (key, value) => page.evaluate(([name, next]) => (window.Alpine.$data(document.body)[name] = next), [key, value]);
  const bound = page.locator('#bound');
  const good = page.locator('#good');
  const magic = page.locator('#magic');

  // Every directive started, the one after the dates too.
  await expect(page.locator('#after')).toHaveAttribute('data-slot', 'button');
  await expect(good).toHaveText('6/18/2026');
  await expect(bound).toHaveText('');
  await expect(bound).not.toHaveAttribute('datetime');
  await expect(page.locator('#empty')).toHaveText('');
  await expect(page.locator('#datetime')).toHaveText('');
  // The range keeps the start it can read.
  await expect(page.locator('#range')).toHaveText('6/1/2026');
  await expect(magic).toHaveText('/ 6/18/2026');
  const atStart = [`${VALUE}2026-02-31`, `${VALUE}2026-02-31T10:00`, 'x-h-date-format: end is not a valid date - 2026-06-31', `${MAGIC}2026-02-31`];
  expect([...problems].sort()).toEqual([...atStart].sort());

  // A formatting attribute that changes renders the same value again, and the magic runs again. Neither repeats its report.
  await set('order', 'DMY');
  await expect(good).toHaveText('18/6/2026');
  await expect(magic).toHaveText('/ 18/6/2026');
  expect(problems).toHaveLength(4);

  // Another value that is not a date is reported.
  await set('date', '2026-04-31');
  await expect.poll(() => problems.length).toBe(6);
  expect(problems.slice(4).sort()).toEqual([`${MAGIC}2026-04-31`, `${VALUE}2026-04-31`]);

  // A real date shows, and an empty value shows nothing. Neither is reported.
  await set('date', '2026-06-18');
  await expect(bound).toHaveText('18/6/2026');
  await expect(bound).toHaveAttribute('datetime', '2026-06-18');
  await set('date', '');
  await expect(bound).toHaveText('');
  await expect(magic).toHaveText('/ 18/6/2026');
  expect(problems).toHaveLength(6);

  // The directive reports a value again after it held another one. The magic reports each value of its element once.
  await set('date', '2026-02-31');
  await expect.poll(() => problems.length).toBe(7);
  await set('order', 'MDY');
  await expect(good).toHaveText('6/18/2026');
  expect(problems.slice(6)).toEqual([`${VALUE}2026-02-31`]);
});
