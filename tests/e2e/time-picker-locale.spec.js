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
  // Every engine writes ko-KR's day periods alike, while bg-BG's words depend on
  // the engine's locale data (`pm` in Chromium and Firefox, `сл.об.` in WebKitGTK).
  const bg = await page.evaluate(() => {
    const format = new Intl.DateTimeFormat('bg-BG', { hour: 'numeric', hour12: true });
    const word = (hour) => format.formatToParts(new Date(2000, 0, 1, hour)).find((part) => part.type === 'dayPeriod').value;
    return [word(10), word(14)];
  });
  await expect(input(page, 'ko')).toHaveValue('오후 01:33');
  await expect(input(page, 'bg12')).toHaveValue(`01:33 ${bg[1]}`);
  await expect(input(page, 'ko')).toHaveAttribute('placeholder', '-- --:--');
  await expect(input(page, 'bg12')).toHaveAttribute('placeholder', '--:-- --');
  for (const [id, words] of [
    ['ko', ['오전', '오후']],
    ['bg12', bg],
  ]) {
    await input(page, id).click();
    await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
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
    await page.keyboard.press('Escape');
    await expect(popup(page, id)).toBeHidden();
  }
});

test('the popup lists day periods only for a 12-hour locale', async ({ page }) => {
  for (const [id, shown] of [
    ['us', true],
    ['bg', false],
  ]) {
    await input(page, id).click();
    await expect(popup(page, id)).toBeVisible();
    // Focus moves into the popup once it is placed, and Escape is handled there.
    await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
    await settle(page);
    const periods = popup(page, id).locator('[data-type=period]');
    if (shown) await expect(periods).toBeVisible();
    else await expect(periods).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(popup(page, id)).toBeHidden();
  }
});
