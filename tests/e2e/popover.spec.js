import { expect, test } from '@playwright/test';
import { FIXED_TIME, gotoFixture, settle } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(FIXED_TIME);
  await gotoFixture(page, 'popover');
});

// Opens the popover of the `id` block and the date picker inside it, then
// hit-tests a day cell that lies outside the popover's box: Playwright's
// visibility checks ignore overflow clipping, so only elementFromPoint tells
// whether that part of the calendar is drawn.
async function openCalendar(page, id) {
  await page.locator(`#${id}-trigger`).click();
  await settle(page);
  await page.locator(`#${id}-date`).click();
  await settle(page);
  return page.locator(`#${id}`).evaluate((block) => {
    const popover = block.querySelector('[data-slot=popover]');
    const calendar = block.querySelector('[data-slot=date-picker-calendar]');
    const box = popover.getBoundingClientRect();
    const point = [...calendar.querySelectorAll('[role=gridcell]')]
      .map((cell) => {
        const b = cell.getBoundingClientRect();
        return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
      })
      .find((p) => (p.y > box.bottom || p.y < box.top) && p.y >= 0 && p.y <= innerHeight);
    const hit = document.elementFromPoint(point.x, point.y);
    return {
      overflow: getComputedStyle(popover).overflow,
      outsideDayHit: calendar.contains(hit),
    };
  });
}

test('an overflow-visible popover shows the calendar of a date picker in full', async ({ page }) => {
  const visible = await openCalendar(page, 'visible');
  expect(visible.overflow).toBe('visible');
  expect(visible.outsideDayHit).toBe(true);
});

test('a no-scroll popover clips the calendar of a date picker', async ({ page }) => {
  const clipped = await openCalendar(page, 'clipped');
  expect(clipped.overflow).toBe('hidden');
  expect(clipped.outsideDayHit).toBe(false);
});
