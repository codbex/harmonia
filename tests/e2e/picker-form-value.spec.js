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

// A reset writes the default value of each input over the text shown and fires
// no `change`. The pickers have to take that value, or the model and the
// calendar keep the old one behind an empty input.
test('a reset empties every picker, its model and its calendar', async ({ page }) => {
  // Inside the month of the fixture's week, so the week popup opens on it without a value too.
  await page.clock.setFixedTime(new Date('2026-06-17T10:00:00'));
  await gotoFixture(page, 'picker-form-value');
  await expect(shown(page, 'week')).toHaveValue('Week 25, 2026');
  await page.locator('#reset').click();

  for (const name of ['date', 'stay', 'open', 'when', 'month', 'week']) await expect(shown(page, name)).toHaveValue('');
  expect(await sent(page)).toEqual([
    ['first', 'a'],
    ['time', ''],
    ['date', ''],
    ['stay', ''],
    ['open', ''],
    ['middle', 'm'],
    ['when', ''],
    ['month', ''],
    ['week', ''],
    ['slot', '08:00'],
    ['slot', '20:15'],
    ['last', 'z'],
  ]);
  // Each picker reads its input a task after the reset, so the models empty one picker at a time.
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { date, stay, when, month, week } = window.Alpine.$data(document.body);
        return { date, stay: stay.start ?? '', when, month, week };
      })
    )
    .toEqual({ date: '', stay: '', when: '', month: '', week: '' });
  await expect(page.locator('#form [data-slot$=picker-calendar] [aria-selected=true]')).toHaveCount(0);

  // The week picked after the reset is selected, not taken for the one picked before and cleared.
  await page.locator('#form [data-slot=week-picker-trigger]').click();
  const popup = page.locator('#form [data-slot=week-picker-calendar]');
  await expect(popup).toBeVisible();
  await popup.locator('tr[data-week="25"]').click();
  await expect(shown(page, 'week')).toHaveValue('Week 25, 2026');
});

const plainSent = (page) => page.evaluate(() => [...new FormData(document.querySelector('#plain'))]);
const plain = (page, name) => page.locator(`#plain input[name=${name}]`);

test('a picker without x-model takes the value attribute of its input, and returns to it on a reset', async ({ page }) => {
  await expect(plain(page, 'date')).toHaveValue('6/18/2026');
  await expect(plain(page, 'when')).toHaveValue('6/18/2026 13:33');
  await expect(plain(page, 'month')).toHaveValue('June 2026');
  await expect(plain(page, 'week')).toHaveValue('Week 25, 2026');
  const start = [
    ['date', '2026-06-18'],
    ['when', '2026-06-18T13:33'],
    ['month', '2026-06'],
    ['week', '2026-W25'],
  ];
  expect(await plainSent(page)).toEqual(start);
  await expect(page.locator('#plain [data-slot=week-picker-calendar] tr[aria-selected=true]')).toHaveAttribute('data-week', '25');

  const week = plain(page, 'week');
  await week.fill('2026-W30');
  await week.press('Tab');
  await expect(week).toHaveValue('Week 30, 2026');
  expect((await plainSent(page)).find(([name]) => name === 'week')).toEqual(['week', '2026-W30']);

  await page.locator('#plain-reset').click();
  await expect(week).toHaveValue('Week 25, 2026');
  expect(await plainSent(page)).toEqual(start);
});

// Firefox writes the text an input showed back into it after a reload, before
// the page's scripts run. Without x-model nothing else holds the value, so the
// picker has to read its own text back. The other browsers restore nothing and
// start from the `value` attribute again.
test('text the browser restores after a reload is read back into the picker', async ({ page, browserName }) => {
  // The e2e server sends `no-store`, which stops a browser from restoring anything.
  await page.route('**/picker-form-value.html', async (route) => {
    const response = await route.fetch();
    const headers = response.headers();
    delete headers['cache-control'];
    await route.fulfill({ response, headers });
  });
  await gotoFixture(page, 'picker-form-value');

  for (const [name, typed, text] of [
    ['date', '6/19/2026', '6/19/2026'],
    ['month', '2027-01', 'January 2027'],
    ['week', '2026-W30', 'Week 30, 2026'],
  ]) {
    await plain(page, name).fill(typed);
    await plain(page, name).press('Tab');
    await expect(plain(page, name)).toHaveValue(text);
  }
  // The date time picker's input cannot be typed into, so its day is moved in the calendar.
  await page.locator('#plain [data-slot=datetime-picker-trigger]').click();
  await expect(page.locator('#plain [data-slot=datetime-picker-calendar]')).toBeVisible();
  // The arrow keys move the day that has focus, which the calendar takes a step after it opens.
  await expect(page.locator('#plain [data-slot=datetime-picker-calendar] :focus')).toHaveCount(1);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(plain(page, 'when')).toHaveValue('6/19/2026 13:33');

  await page.reload();
  await page.waitForFunction(() => window.Alpine && window.Harmonia);
  await page.waitForSelector('#plain [data-slot=week-picker-trigger]', { state: 'attached' });

  const restored = browserName === 'firefox';
  await expect(plain(page, 'date')).toHaveValue(restored ? '6/19/2026' : '6/18/2026');
  await expect(plain(page, 'when')).toHaveValue(restored ? '6/19/2026 13:33' : '6/18/2026 13:33');
  await expect(plain(page, 'month')).toHaveValue(restored ? 'January 2027' : 'June 2026');
  await expect(plain(page, 'week')).toHaveValue(restored ? 'Week 30, 2026' : 'Week 25, 2026');
  expect(await plainSent(page)).toEqual(
    restored
      ? [
          ['date', '2026-06-19'],
          ['when', '2026-06-19T13:33'],
          ['month', '2027-01'],
          ['week', '2026-W30'],
        ]
      : [
          ['date', '2026-06-18'],
          ['when', '2026-06-18T13:33'],
          ['month', '2026-06'],
          ['week', '2026-W25'],
        ]
  );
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

// Enter on a text field submits the form around it. On a time picker the key
// opens the popup, and it must not do both.
const countSubmits = (page) =>
  page.evaluate(() => {
    window.submits = 0;
    document.querySelector('#enter').addEventListener('submit', (event) => {
      event.preventDefault();
      window.submits++;
    });
  });

test('Enter on a time picker input opens its popup and does not submit the form', async ({ page }) => {
  await countSubmits(page);
  await page.locator('#enter input[name=start]').focus();
  await page.keyboard.press('Enter');
  const popup = page.locator('#enter [data-slot=time-picker-popup]').first();
  await expect(popup).toBeVisible();
  await expect(popup.locator('[role=option]:focus')).toHaveCount(1);
  expect(await page.evaluate(() => window.submits)).toBe(0);
});

// A read-only time picker opens no popup, so the key is left to the browser, as on a plain read-only field.
test('Enter on a read-only time picker input submits the form', async ({ page }) => {
  await countSubmits(page);
  await page.locator('#enter input[name=locked]').focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => window.submits)).toBe(1);
  await expect(page.locator('#enter [data-slot=time-picker-popup]').last()).toBeHidden();
});

// The picker toggles its popup on an Enter that reaches it, which is meant for the input.
// Pressed on a button of the popup, the key presses that button. Whether the button is still
// pressed after the keydown was handled is the browser's part, which the unit suite cannot see.
test('Enter on the Now button of a time picker sets the time and closes the popup', async ({ page }) => {
  await countSubmits(page);
  const input = page.locator('#enter input[name=start]');
  await input.focus();
  await page.keyboard.press('Enter');
  const popup = page.locator('#enter [data-slot=time-picker-popup]').first();
  await expect(popup.locator('[role=option]:focus')).toHaveCount(1);
  await popup.locator('button[data-action=time]').focus();
  await page.keyboard.press('Enter');
  await expect(input).toHaveValue(/^\d\d:\d\d [AP]M$/);
  await expect(popup).toBeHidden();
  await expect(input).toBeFocused();
  expect(await page.evaluate(() => window.submits)).toBe(0);
});
