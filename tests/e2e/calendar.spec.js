import { expect, test } from '@playwright/test';
import { FIXED_TIME, gotoFixture } from './helpers.js';

// The fixture's event starts at 14:00 (840px at 1px per minute), so first-event
// opens the grid 8px above it at 832px. Under the fixed clock a lost anchor would
// fall back to "now" at 540 and the 08:00 default is 480, so neither can pass.
const EXPECTED_TOP = 832;

const gridScrollTop = (page, id) => page.evaluate((id) => document.querySelector(`#${id} .overflow-y-auto.flex-1`)?.scrollTop ?? -1, id);

// setFixedTime keeps "today" deterministic without freezing the setTimeout
// driven reveal of the loading fixture (clock.install would).
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(FIXED_TIME);
  await gotoFixture(page, 'calendar');
});

test('a visible week view opens just above the first event', async ({ page }) => {
  await expect.poll(() => gridScrollTop(page, 'visible')).toBe(EXPECTED_TOP);
});

test('a calendar hidden by x-show opens at the first event once revealed', async ({ page }) => {
  await page.locator('#reveal').click();
  await expect(page.locator('#revealed')).toBeVisible();
  await expect.poll(() => gridScrollTop(page, 'revealed')).toBe(EXPECTED_TOP);
});

test('a calendar configured while hidden opens at the first event after the reveal', async ({ page }) => {
  await expect(page.locator('#loaded')).toBeVisible();
  await expect.poll(() => gridScrollTop(page, 'loaded')).toBe(EXPECTED_TOP);
});

// The all-day cell stacks its children in a block box, where an inline-level
// trigger would pick up the line box's leading and sit lower than the pills do.
test('the all-day overflow trigger is spaced like the pills above it', async ({ page }) => {
  const gaps = await page.evaluate(() => {
    const cell = document.querySelector('#allday [data-slot="overflow-more-btn"]').parentElement;
    const boxes = [...cell.children].map((child) => child.getBoundingClientRect());
    return boxes.slice(1).map((box, i) => Math.round((box.top - boxes[i].bottom) * 100) / 100);
  });

  expect(gaps).toHaveLength(2);
  expect(gaps[1]).toBe(gaps[0]);
});

// The popover is placed by floating-ui, so focusing its list before that resolves
// sends the browser scrolling to wherever the unplaced popover happens to sit.
test('the all-day overflow opens over its trigger without scrolling the page', async ({ page }) => {
  const trigger = page.locator('#allday [data-slot="overflow-more-btn"]');
  await trigger.scrollIntoViewIfNeeded();
  const scrollBefore = await page.evaluate(() => window.scrollY);

  await trigger.click();
  const popover = page.locator('#allday [role="dialog"]');
  await expect(popover).toBeVisible();

  expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
  const box = await popover.boundingBox();
  const anchor = await trigger.boundingBox();
  expect(box.y).toBeGreaterThan(anchor.y);
  expect(box.y - (anchor.y + anchor.height)).toBeLessThan(16);
  await expect(popover.getByRole('button')).toHaveCount(5);
});

// WCAG 2.4.3: focus used to walk out of the open dialog, forward past the last
// event and out of the calendar, backward into the grid the popover covers.
test('Tab and Shift+Tab cycle within the open all-day overflow popover', async ({ page }) => {
  await page.locator('#allday [data-slot="overflow-more-btn"]').click();
  const focused = () =>
    page.evaluate(() => {
      const active = document.activeElement;
      const popover = document.querySelector('#allday [role="dialog"]');
      return { inside: popover.contains(active), label: (active.getAttribute('aria-label') || active.id || '').split(',')[0] };
    });

  const forward = [await focused()];
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab');
    forward.push(await focused());
  }
  expect(forward.every((step) => step.inside)).toBe(true);
  // Five events, so the sixth stop is the first one again rather than #outside.
  expect(forward[5].label).toBe(forward[0].label);

  // The wrap left focus on the first event again, so Shift+Tab goes to the last.
  const backward = [];
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press('Shift+Tab');
    backward.push(await focused());
  }
  expect(backward.every((step) => step.inside)).toBe(true);
  expect(backward[0].label).toBe(forward[4].label);
  expect(backward[1].label).toBe(forward[3].label);
});

// The grid holds 24 hours at 60px each in a 600px host, so it scrolls and is a
// tab stop of its own after the toolbar. Grown past its content, it leaves the
// tab order again, and keeps the focus it holds.
test('the time grid is a tab stop that scrolls with the keyboard while it overflows', async ({ page }) => {
  const grid = page.locator('#visible [data-slot="calendar-time-grid"]');
  await expect(grid).toHaveAttribute('tabindex', '0');
  await expect(grid).toHaveAttribute('role', 'group');
  await expect(grid).toHaveAccessibleName(await page.locator('#visible h2').innerText());
  const host = page.locator('#visible');
  await page.locator('#visible').getByRole('button', { name: 'Week' }).focus();
  // An outline with no style reports the initial `medium` width, so the style says whether one is drawn.
  await expect(host).toHaveCSS('outline-style', 'none', { pseudo: 'after' });
  await page.keyboard.press('Tab');
  await expect(grid).toBeFocused();
  // The ring is drawn inside the calendar, above the grid's sticky header.
  await expect(host).toHaveCSS('outline-style', 'solid', { pseudo: 'after' });
  await expect(host).toHaveCSS('outline-width', '3px', { pseudo: 'after' });
  await expect(host).toHaveCSS('outline-offset', '-3px', { pseudo: 'after' });
  await expect(host).toHaveCSS('outline-style', 'none');
  const [ringZ, headerZ] = await host.evaluate((el) => [getComputedStyle(el, '::after').zIndex, getComputedStyle(el.querySelector('[data-slot="calendar-time-grid"]').firstElementChild).zIndex]);
  expect(Number(ringZ)).toBeGreaterThan(Number(headerZ));
  const before = await grid.evaluate((el) => el.scrollTop);
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => grid.evaluate((el) => el.scrollTop)).toBeGreaterThan(before);
  await page.locator('#visible').evaluate((el) => (el.style.height = '1700px'));
  await expect(grid).toHaveAttribute('tabindex', '-1');
  await expect(grid).toBeFocused();
  await page.locator('#visible').getByRole('button', { name: 'Week' }).focus();
  await page.locator('#visible').evaluate((el) => (el.style.height = '1701px'));
  await expect(grid).not.toHaveAttribute('tabindex');
});

// A background refresh replaces the events while the pointer is down (#192, as in the slot picker).
const refreshEvents = (page, id) =>
  page.evaluate((id) => {
    const data = window.Alpine.$data(document.querySelector(`#${id}`));
    data.cal.events = data.cal.events.map((event) => ({ ...event, rev: 2 }));
  }, id);
const dropLog = (page, id) => page.evaluate((id) => [...window.Alpine.$data(document.querySelector(`#${id}`)).log], id);
const center = async (locator) => {
  const box = await locator.boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
// The loading fixture above appears after 200ms and pushes the drag calendars down, so wait for it before measuring.
const showDragCalendar = async (page, id) => {
  await expect(page.locator('#loaded')).toBeVisible();
  await page.locator(`#${id}`).scrollIntoViewIfNeeded();
};

test('a timed drag survives a refresh of the events and drops the refreshed event', async ({ page }) => {
  await showDragCalendar(page, 'drag');
  await expect.poll(() => page.locator('#drag [data-slot="calendar-time-grid"]').evaluate((el) => el.scrollTop)).toBe(EXPECTED_TOP);
  const review = page.locator('#drag [aria-label^="Review"]');
  const box = await review.boundingBox();
  // Low in the event, clear of the band under the sticky header that scrolls the grid.
  const from = { x: box.x + box.width / 2, y: box.y + 50 };
  const tuesday = await center(page.locator('#drag [role="group"][aria-label^="Tuesday"]'));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(tuesday.x, from.y + 30, { steps: 10 });
  await expect(review).toHaveAttribute('data-dragging', 'true');
  const old = await review.elementHandle();
  await refreshEvents(page, 'drag');
  await expect.poll(() => old.evaluate((node) => node.isConnected)).toBe(false);
  // No pointer move since the refresh: the new element takes over the drag at once.
  await expect(review).toHaveAttribute('data-dragging', 'true');
  await page.mouse.up();
  await expect(review).not.toHaveAttribute('data-dragging');
  expect(await dropLog(page, 'drag')).toEqual(['review 2025-06-17T14:30 rev 2']);
});

test('a month drag survives a refresh of the events and keeps its target cell', async ({ page }) => {
  await showDragCalendar(page, 'drag-month');
  const pill = page.locator('#drag-month [aria-label^="Review"]');
  const cell = page.locator('#drag-month [role="gridcell"]:has(time[datetime="2025-06-17"])');
  const from = await center(pill);
  const to = await center(cell);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await expect(cell).toHaveAttribute('data-drop-target', 'true');
  const old = await pill.elementHandle();
  await refreshEvents(page, 'drag-month');
  await expect.poll(() => old.evaluate((node) => node.isConnected)).toBe(false);
  await expect(pill).toHaveAttribute('data-dragging', 'true');
  await expect(cell).toHaveAttribute('data-drop-target', 'true');
  await page.mouse.up();
  await expect(cell).not.toHaveAttribute('data-drop-target');
  expect(await dropLog(page, 'drag-month')).toEqual(['review 2025-06-17T14:00 rev 2']);
});

test('an events refresh and an applied drop keep the time grid where the user scrolled it', async ({ page }) => {
  await showDragCalendar(page, 'drag');
  const grid = page.locator('#drag [data-slot="calendar-time-grid"]');
  await expect.poll(() => grid.evaluate((el) => el.scrollTop)).toBe(EXPECTED_TOP);
  await grid.evaluate((el) => (el.scrollTop = 800));
  await refreshEvents(page, 'drag');
  // Two frames, so a scroll the render queued would have landed.
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(await grid.evaluate((el) => el.scrollTop)).toBe(800);

  // Move Retro from Tuesday to Wednesday at the same time. The drop handler applies it.
  const from = await center(page.locator('#drag [aria-label^="Retro"]'));
  const wednesday = await center(page.locator('#drag [role="group"][aria-label^="Wednesday"]'));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(wednesday.x, from.y, { steps: 10 });
  await page.mouse.up();
  expect(await dropLog(page, 'drag')).toEqual(['retro 2025-06-18T18:00 rev 2']);
  await expect(page.locator('#drag [role="group"][aria-label^="Wednesday"] [aria-label^="Retro"]')).toHaveCount(1);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(await grid.evaluate((el) => el.scrollTop)).toBe(800);
});

// Alpine drops an assignment of the value a property already holds. The calendar
// keeps `view` and `date` on what it shows, so the opening ones are new values again.
test('the calendar writes the view and the date back, and returns to the ones the page set before', async ({ page }) => {
  const calendar = page.locator('#sync');
  const shown = page.locator('#sync-shown');
  await calendar.scrollIntoViewIfNeeded();
  await expect(shown).toHaveText('month 2025-06-15');
  await calendar.getByRole('button', { name: 'Next' }).click();
  await expect(calendar.locator('h2')).toHaveText('July 2025');
  await expect(shown).toHaveText('month 2025-07-15');
  await calendar.getByRole('button', { name: 'Month' }).click();
  await calendar.getByRole('menuitem', { name: 'Week' }).click();
  await expect(shown).toHaveText('week 2025-07-15');
  await page.locator('#sync-back').click();
  await expect(calendar.locator('h2')).toHaveText('June 2025');
  await expect(calendar.locator('[role="grid"]')).toHaveCount(1);
  await expect(shown).toHaveText('month 2025-06-15');
});

// The move writes the view and the date to a configuration the page reads, which
// re-runs it. A render that drew the move before that re-run would build the view twice.
test('a move builds the view once', async ({ page }) => {
  const view = page.locator('#sync [data-slot="calendar-view"]');
  await view.evaluate((area) => {
    area.built = 0;
    new MutationObserver((records) => records.forEach((record) => (area.built += record.addedNodes.length))).observe(area, { childList: true });
  });
  await page.locator('#sync').getByRole('button', { name: 'Next' }).click();
  await expect(page.locator('#sync h2')).toHaveText('July 2025');
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(await view.evaluate((area) => area.built)).toBe(1);
});

// With a reactive configuration the move is drawn when Alpine re-runs it, a microtask later.
test('an arrow key in the month view moves focus to the next day and writes it back', async ({ page }) => {
  const day = (date) => page.locator(`#sync [role="gridcell"]:has(time[datetime="${date}"])`);
  await day('2025-06-15').focus();
  await page.keyboard.press('ArrowRight');
  await expect(day('2025-06-16')).toBeFocused();
  await expect(page.locator('#sync-shown')).toHaveText('month 2025-06-16');
  await page.keyboard.press('ArrowDown');
  await expect(day('2025-06-23')).toBeFocused();
  await expect(page.locator('#sync-shown')).toHaveText('month 2025-06-23');
});
