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

const activeId = (page) => page.evaluate(() => document.activeElement.id);

// Focus left inside a popover is lost once it hides, so closing hands it back to the trigger.
test('a click inside a popover closes it and hands focus back to the trigger', async ({ page }) => {
  await page.locator('#note-trigger').click();
  await settle(page);
  await page.locator('#note-text').click();
  await expect(page.locator('#note-text')).toBeHidden();
  expect(await activeId(page)).toBe('note-trigger');
});

// A dialog hands focus back to whatever had it when it opened, so the trigger must have it before the button's own click handler opens the dialog.
test('a dialog opened from inside a popover hands focus back to the trigger', async ({ page }) => {
  await page.locator('#actions-trigger').click();
  await settle(page);
  await page.locator('#actions-rename').click();
  await settle(page);
  expect(await activeId(page)).toBe('rename-close');
  await page.locator('#rename-close').click();
  await settle(page);
  expect(await activeId(page)).toBe('actions-trigger');
});

test('a button that closes a popover through its bound value hands focus back to the trigger', async ({ page }) => {
  await page.locator('#filter-trigger').click();
  await settle(page);
  await page.locator('#filter-field').click();
  await page.locator('#filter-done').click();
  await expect(page.locator('#filter-field')).toBeHidden();
  expect(await activeId(page)).toBe('filter-trigger');
});

test('a popover with data-innerclicks stays open and keeps focus where it was clicked', async ({ page }) => {
  await page.locator('#filter-trigger').click();
  await settle(page);
  await page.locator('#filter-field').click();
  await settle(page);
  await expect(page.locator('#filter-field')).toBeVisible();
  expect(await activeId(page)).toBe('filter-field');
});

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
