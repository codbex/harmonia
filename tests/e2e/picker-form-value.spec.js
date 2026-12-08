import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

// A picker's input holds the text it shows, which depends on the locale and the
// display format. A form must get the value the model holds instead. Only a
// browser collects a form and fires `formdata`, so the unit suite cannot see it.

test.beforeEach(async ({ page }) => {
  await gotoFixture(page, 'picker-form-value');
});

// What the form sends, as the browser collects it.
const sent = (page) => page.evaluate(() => [...new FormData(document.querySelector('#form'))]);
const shown = (page, name) => page.locator(`#form input[name=${name}]`).first();

const values = [
  ['first', 'a'],
  ['time', '13:33'],
  ['date', '2026-06-18'],
  ['stay', '2026-06-18/2026-06-25'],
  ['open', '2026-06-18/'],
  ['middle', 'm'],
  ['when', '2026-06-18T13:33'],
  ['month', '2026-06'],
  ['week', '2026-W25'],
  ['slot', '08:00'],
  ['slot', '20:15'],
  ['last', 'z'],
];

test('a form gets the model value of every picker, with the fields in their order', async ({ page }) => {
  // The inputs show text in the format of the locale, and keep it.
  await expect(shown(page, 'time')).toHaveValue('01:33 PM');
  await expect(shown(page, 'date')).toHaveValue('6/18/2026');
  await expect(shown(page, 'stay')).toHaveValue('6/18/2026 - 6/25/2026');
  await expect(shown(page, 'month')).toHaveValue('June 2026');
  await expect(shown(page, 'week')).toHaveValue('Week 25, 2026');
  await expect(shown(page, 'slot')).toHaveValue('08:00 AM');

  expect(await sent(page)).toEqual(values);
  await expect(shown(page, 'time')).toHaveValue('01:33 PM');
  await expect(shown(page, 'date')).toHaveValue('6/18/2026');
});

test('a real submit sends the model values', async ({ page }) => {
  await expect(shown(page, 'week')).toHaveValue('Week 25, 2026');
  await Promise.all([page.waitForURL(/\?first=a/), page.evaluate(() => document.querySelector('#form').requestSubmit())]);
  expect([...new URL(page.url()).searchParams]).toEqual(values);
});

test('a typed date is sent as its value, and text that is no date as typed', async ({ page }) => {
  const date = shown(page, 'date');
  await date.fill('6/19/2026');
  await date.press('Tab');
  await expect(date).toHaveValue('6/19/2026');
  expect((await sent(page)).find(([name]) => name === 'date')).toEqual(['date', '2026-06-19']);

  // The month picker reads its model format too, and shows it as text.
  const month = shown(page, 'month');
  await month.fill('2027-01');
  await month.press('Tab');
  await expect(month).toHaveValue('January 2027');
  expect((await sent(page)).find(([name]) => name === 'month')).toEqual(['month', '2027-01']);

  // The picker has no value for this text. It marks the input invalid, which
  // stops a normal submit, and a form that skips validation gets the text.
  await date.fill('someday');
  await date.press('Tab');
  expect(await date.evaluate((input) => input.validity.valid)).toBe(false);
  expect((await sent(page)).find(([name]) => name === 'date')).toEqual(['date', 'someday']);
});

test('a picked time is sent as its 24-hour value', async ({ page }) => {
  const time = shown(page, 'time');
  await time.click();
  const popup = page.locator('#form [data-slot=time-picker-popup]').first();
  await expect(popup.locator('[role=option]:focus')).toHaveCount(1);
  // 09 in the afternoon is 21.
  await popup.locator('[data-type=hours] [role=option]').nth(9).click();
  await expect(time).toHaveValue('09:33 PM');
  expect((await sent(page)).find(([name]) => name === 'time')).toEqual(['time', '21:33']);
});
