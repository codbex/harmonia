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

const expanded = (page, id) => page.locator(`#${id}`).getAttribute('aria-expanded');

// The popover used to stop every click inside it, so the click never reached the listener that closes the calendar.
test('a click elsewhere in a data-innerclicks popover closes the calendar opened inside it', async ({ page }) => {
  await page.locator('#inner-trigger').click();
  await settle(page);
  await page.locator('#inner-date').click();
  await settle(page);
  expect(await expanded(page, 'inner-date')).toBe('true');
  await page.locator('#inner-note').click();
  await settle(page);
  expect(await expanded(page, 'inner-date')).toBe('false');
  expect(await expanded(page, 'inner-trigger')).toBe('true');
});

test('a click elsewhere in a data-innerclicks popover closes the select list opened inside it', async ({ page }) => {
  await page.locator('#inner-trigger').click();
  await settle(page);
  const select = page.locator('#inner [data-slot=select-input]');
  await select.click();
  await settle(page);
  await expect(select).toHaveAttribute('aria-expanded', 'true');
  await page.locator('#inner-note').click();
  await settle(page);
  await expect(select).toHaveAttribute('aria-expanded', 'false');
  expect(await expanded(page, 'inner-trigger')).toBe('true');
});

test('Escape inside a popover closes it and hands focus back to the trigger', async ({ page }) => {
  await page.locator('#filter-trigger').click();
  await settle(page);
  await page.locator('#filter-field').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#filter-field')).toBeHidden();
  expect(await expanded(page, 'filter-trigger')).toBe('false');
  expect(await activeId(page)).toBe('filter-trigger');
});

test('Escape on the trigger closes its open popover', async ({ page }) => {
  await page.locator('#note-trigger').click();
  await settle(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('#note-text')).toBeHidden();
  expect(await activeId(page)).toBe('note-trigger');
});

// The calendar takes the first Escape and stops it, so the popover around it only closes on the second.
test('Escape in a calendar inside a popover closes the calendar, and the next one the popover', async ({ page }) => {
  await page.locator('#inner-trigger').click();
  await settle(page);
  await page.locator('#inner-date').click();
  await settle(page);
  await page.keyboard.press('Escape');
  await settle(page);
  expect(await expanded(page, 'inner-date')).toBe('false');
  expect(await expanded(page, 'inner-trigger')).toBe('true');
  await page.keyboard.press('Escape');
  await settle(page);
  expect(await expanded(page, 'inner-trigger')).toBe('false');
  expect(await activeId(page)).toBe('inner-trigger');
});

test('Escape in a popover inside a dialog leaves the dialog open', async ({ page }) => {
  await page.locator('#share-open').click();
  await settle(page);
  await page.locator('#share-trigger').click();
  await settle(page);
  await page.keyboard.press('Tab');
  expect(await activeId(page)).toBe('share-field');
  await page.keyboard.press('Escape');
  await settle(page);
  expect(await expanded(page, 'share-trigger')).toBe('false');
  await expect(page.locator('#share-overlay')).toHaveAttribute('data-open', 'true');
  // With the popover closed, the key is the dialog's again. Alpine removes an attribute bound to false.
  await page.keyboard.press('Escape');
  await expect(page.locator('#share-overlay')).not.toHaveAttribute('data-open');
});

// 3xs is 16rem. no-scroll lifts the height limit only.
test('data-max-w limits the width of a no-scroll popover', async ({ page }) => {
  await page.locator('#narrow-trigger').click();
  await settle(page);
  const width = await page.locator('#narrow [data-slot=popover]').evaluate((popover) => popover.getBoundingClientRect().width);
  expect(width).toBeLessThanOrEqual(256);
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
