import { expect, test } from '@playwright/test';
import { gotoFixture, settle } from './helpers.js';

// A configuration read again while the popup is open must not open it a second
// time. Only real Alpine re-runs the effects, which the unit suite cannot see.

test.beforeEach(async ({ page }) => {
  await gotoFixture(page, 'time-picker-rerun');
});

const input = (page, id) => page.locator(`#${id} [data-slot=time-picker-input]`);
const popup = (page, id) => page.locator(`#${id} [data-slot=time-picker-popup]`);

for (const id of ['seconds-set', 'seconds-unset']) {
  test(`${id}: a configuration read again while the popup is open keeps its lists and its next opening`, async ({ page }) => {
    await input(page, id).click();
    await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
    await settle(page);
    const minutes = popup(page, id).locator('[data-type=minutes]');
    await minutes.evaluate((list) => (list.scrollTop = 0));
    await page.evaluate(() => window.Alpine.$data(document.body).tick++);
    await settle(page);
    // The lists stay where the user scrolled them.
    expect(await minutes.evaluate((list) => list.scrollTop)).toBe(0);

    await page.keyboard.press('Escape');
    await expect(popup(page, id)).toBeHidden();
    // A scroll of the page after the close must not reach the closed popup.
    await page.evaluate(() => window.scrollBy(0, 40));
    await settle(page);
    await expect(popup(page, id)).toHaveClass(/opacity-0/);
    await page.evaluate(() => window.scrollTo(0, 0));

    // The next opening moves focus into the popup again.
    await input(page, id).click();
    await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
  });
}
