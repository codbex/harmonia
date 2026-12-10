import { expect, test } from '@playwright/test';
import { gotoFixture, settle } from './helpers.js';

// The locale sets the picker's clock from the hour cycle the engine's own
// locale data gives it, which the unit suite, running on Node's data, cannot see.

test.beforeEach(async ({ page }) => {
  await gotoFixture(page, 'time-picker-locale');
});

const input = (page, id) => page.locator(`#${id} [data-slot=time-picker-input]`);
const popup = (page, id) => page.locator(`#${id} [data-slot=time-picker-popup]`);

test('the input shows the clock of the locale, unless is12Hour is set', async ({ page }) => {
  await expect(input(page, 'us')).toHaveValue('01:33 PM');
  await expect(input(page, 'bg')).toHaveValue('13:33');
  await expect(input(page, 'override')).toHaveValue('13:33');
  await expect(input(page, 'page')).toHaveValue('01:33 PM');
});

test('the day periods take the words and the place the locale gives them', async ({ page }) => {
  // The words depend on the engine's locale data: ko-KR is `오전` and `오후` in
  // Chromium and Firefox but `AM` and `PM` in newer data, and bg-BG is `pm` in
  // Chromium and Firefox but `сл.об.` in WebKitGTK. Every engine writes ko-KR's
  // day period before the time and bg-BG's after it.
  const [ko, bg] = await page.evaluate(() =>
    ['ko-KR', 'bg-BG'].map((locale) => {
      const format = new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true });
      const word = (hour) => format.formatToParts(new Date(2000, 0, 1, hour)).find((part) => part.type === 'dayPeriod').value;
      return [word(10), word(14)];
    })
  );
  await expect(input(page, 'ko')).toHaveValue(`${ko[1]} 01:33`);
  await expect(input(page, 'bg12')).toHaveValue(`01:33 ${bg[1]}`);
  await expect(input(page, 'ko')).toHaveAttribute('placeholder', '-- --:--');
  await expect(input(page, 'bg12')).toHaveAttribute('placeholder', '--:-- --');
  for (const [id, words, columns] of [
    ['ko', ko, ['period', 'hours', 'minutes']],
    ['bg12', bg, ['hours', 'minutes', 'period']],
  ]) {
    await input(page, id).click();
    // The popup opens on its first column shown.
    await expect(popup(page, id).locator(`[data-type=${columns[0]}] [role=option]:focus`)).toHaveCount(1);
    // The day period column stands on the side the locale writes the day period.
    expect(
      await popup(page, id)
        .locator('ul:visible')
        .evaluateAll((lists) => lists.map((list) => list.getAttribute('data-type')))
    ).toEqual(columns);
    await expect(popup(page, id).locator('[data-type=period] [role=option]')).toHaveText(words);
    await expect(popup(page, id).locator('[data-type=period] [aria-selected=true]')).toHaveText(words[1]);
    await settle(page);
    // A word wider than an hour must not run past its column, which clips it.
    const overflow = await popup(page, id)
      .locator('[data-type=period]')
      .evaluate((list) => {
        const edge = list.getBoundingClientRect().right;
        return [...list.children].map((option) => {
          const range = document.createRange();
          range.selectNodeContents(option);
          return Math.max(0, range.getBoundingClientRect().right - edge);
        });
      });
    expect(overflow).toEqual([0, 0]);
    // Tab takes the columns in the order shown, then the buttons, and loops back to the first column.
    const stops = [];
    for (let i = 0; i <= columns.length + 1; i++) {
      await page.keyboard.press('Tab');
      stops.push(await page.evaluate(() => document.activeElement.parentElement.getAttribute('data-type') ?? document.activeElement.getAttribute('data-action')));
    }
    expect(stops).toEqual([...columns.slice(1), 'time', 'close', columns[0]]);
    await page.keyboard.press('Escape');
    await expect(popup(page, id)).toBeHidden();
  }
});

test('the popup lists day periods only for a 12-hour locale', async ({ page }) => {
  for (const [id, shown] of [
    ['us', true],
    ['bg', false],
    ['ko', true],
  ]) {
    await input(page, id).click();
    await expect(popup(page, id)).toBeVisible();
    // Focus moves into the popup once it is placed, and Escape is handled there.
    await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
    await settle(page);
    const periods = popup(page, id).locator('[data-type=period]');
    if (shown) await expect(periods).toBeVisible();
    else await expect(periods).toBeHidden();
    // Columns are divided by a border, and the last one shown leaves the edge to the popup's own.
    const borders = await popup(page, id)
      .locator('ul:visible')
      .evaluateAll((lists) => lists.map((list) => getComputedStyle(list).borderRightWidth));
    expect(borders).toEqual([...borders.slice(0, -1).map(() => '1px'), '0px']);
    await page.keyboard.press('Escape');
    await expect(popup(page, id)).toBeHidden();
  }
});

test('a locale whose 12-hour clock counts from 0 lists the hours 00 to 11', async ({ page }) => {
  await expect(input(page, 'ja')).toHaveValue('午前 00:05');
  await input(page, 'ja').click();
  await expect(popup(page, 'ja').locator('[role=option]:focus')).toHaveCount(1);
  const hours = popup(page, 'ja').locator('[data-type=hours] [role=option]:visible');
  await expect(hours).toHaveText(Array.from({ length: 12 }, (_, h) => String(h).padStart(2, '0')));
  await expect(popup(page, 'ja').locator('[data-type=hours] [aria-selected=true]')).toHaveText('00');
  await page.keyboard.press('Escape');
  await expect(popup(page, 'ja')).toBeHidden();
});

test('the placeholder follows a bound locale', async ({ page }) => {
  await expect(input(page, 'bound')).toHaveAttribute('placeholder', '--:--');
  // ko-KR keeps a 12-hour clock and writes the day period before the time.
  await page.evaluate(() => (window.Alpine.$data(document.querySelector('#bound')).lang = 'ko-KR'));
  await expect(input(page, 'bound')).toHaveAttribute('placeholder', '-- --:--');
});

test('the picker keeps its left-to-right layout inside a right-to-left block', async ({ page }) => {
  await input(page, 'rtl').click();
  await expect(popup(page, 'rtl').locator('[role=option]:focus')).toHaveCount(1);
  await settle(page);
  const lists = await popup(page, 'rtl')
    .locator('ul:visible')
    .evaluateAll((lists) => lists.map((list) => ({ type: list.getAttribute('data-type'), left: list.getBoundingClientRect().left, border: getComputedStyle(list).borderRightWidth })));
  // The columns read hours, minutes, day period from the left, and the last one leaves the right edge to the popup's own.
  expect([...lists].sort((a, b) => a.left - b.left).map((list) => list.type)).toEqual(['hours', 'minutes', 'period']);
  expect(lists.map((list) => list.border)).toEqual(['1px', '1px', '0px']);
  // The clock icon stays after the input.
  const left = (selector) => page.locator(`#rtl ${selector}`).evaluate((el) => el.getBoundingClientRect().left);
  expect(await left('[data-slot=time-picker-input]')).toBeLessThan(await left('svg'));
  await page.keyboard.press('Escape');
  await expect(popup(page, 'rtl')).toBeHidden();
});
