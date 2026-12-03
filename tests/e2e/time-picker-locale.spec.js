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
