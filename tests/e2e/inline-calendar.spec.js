import { expect, test } from '@playwright/test';
import { FIXED_TIME, gotoFixture, settle } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(FIXED_TIME);
  await gotoFixture(page, 'inline-calendar-range');
});

// A range day and the shadows bridging the gaps beside it must paint one color,
// or the bar shows seams wherever the background is not the page's own.
for (const id of ['light', 'dark']) {
  test(`a range reads as one bar in the ${id} calendar`, async ({ page }) => {
    const middle = page.locator(`#${id} td[data-range="middle"]`).first();
    await expect(middle).toBeVisible();
    await settle(page);
    const { background, shadow } = await middle.evaluate((td) => {
      const style = getComputedStyle(td);
      return { background: style.backgroundColor, shadow: style.boxShadow };
    });
    expect(background).not.toBe('rgba(0, 0, 0, 0)');
    expect(shadow.startsWith(`${background} `)).toBe(true);
  });
}

// Two adjacent days have no middle day to bridge the gap between them, so the
// end day bridges it in the color of the days.
for (const id of ['light', 'dark']) {
  test(`a range of two adjacent days reads as one bar in the ${id} calendar`, async ({ page }) => {
    await page.evaluate(() => {
      window.Alpine.$data(document.getElementById('light')).range = { start: '2025-06-10', end: '2025-06-11' };
    });
    await expect(page.locator(`#${id} td[data-range="end"]`)).toHaveAttribute('data-day', '11');
    await expect(page.locator(`#${id} td[data-range="middle"]`)).toHaveCount(0);
    await settle(page);
    const background = await page.locator(`#${id} td[data-range="start"]`).evaluate((td) => getComputedStyle(td).backgroundColor);
    const shadow = await page.locator(`#${id} td[data-range="end"]`).evaluate((td) => getComputedStyle(td).boxShadow);
    expect(background).not.toBe('rgba(0, 0, 0, 0)');
    expect(shadow.startsWith(`${background} -4px `)).toBe(true);
  });
}

// Right-to-left is not supported yet, so the calendar keeps its left-to-right layout there.
test('a calendar on a right-to-left page lays out left to right', async ({ page }) => {
  const x = async (locator) => (await locator.boundingBox()).x;
  expect(await x(page.locator('#rtl button[aria-label="previous month"]'))).toBeLessThan(await x(page.locator('#rtl button[aria-label="next month"]')));
  const weekdays = page.locator('#rtl thead th');
  expect(await x(weekdays.first())).toBeLessThan(await x(weekdays.last()));

  const stop = page.locator('#rtl td[tabindex="0"]');
  await expect(stop).toHaveAttribute('data-day', '10');
  await stop.focus();
  await page.keyboard.press('ArrowRight');
  expect(await page.evaluate(() => document.activeElement.getAttribute('data-day'))).toBe('11');
});
