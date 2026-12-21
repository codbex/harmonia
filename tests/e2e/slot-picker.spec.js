import { expect, test } from '@playwright/test';
import { FIXED_TIME, gotoFixture, nextTick } from './helpers.js';

const cell = (page, key) => page.locator(`#picker [data-slot="slot-picker-cell"][data-key="${key}"]`);
const center = async (locator) => {
  const box = await locator.boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
const logText = (page) => page.locator('#log').textContent();

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(FIXED_TIME);
  await gotoFixture(page, 'slot-picker');
});

test('a right-click on a slot opens the page menu at the pointer and names the slot', async ({ page }) => {
  const { x, y } = await center(cell(page, '2025-06-15T09:00'));
  await page.mouse.click(x, y, { button: 'right' });
  const menu = page.locator('#slot-menu');
  await expect(menu).toBeVisible();
  // The menu is placed as it scales in, so its box is final once the scale is.
  await expect(menu).toHaveCSS('scale', 'none');
  const box = await menu.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(x);
  expect(box.x).toBeLessThan(x + 16);
  expect(box.y).toBeGreaterThanOrEqual(y - 1);
  expect(box.y).toBeLessThan(y + 16);
  expect(await logText(page)).toContain('contextmenu b1');
});

test('a second right-click on another slot moves the open menu instead of closing it', async ({ page }) => {
  const first = await center(cell(page, '2025-06-15T09:00'));
  await page.mouse.click(first.x, first.y, { button: 'right' });
  // The open menu answers a click elsewhere a nextTick after it has taken focus.
  await expect(page.locator('#slot-menu')).toBeFocused();
  await nextTick(page);
  // A slot in the next day column, clear of the open menu.
  const { x, y } = await center(cell(page, '2025-06-16T09:00'));
  await page.mouse.click(x, y, { button: 'right' });
  const menu = page.locator('#slot-menu');
  await expect(menu).toBeVisible();
  await expect(async () => {
    const box = await menu.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(x);
    expect(box.x).toBeLessThan(x + 16);
  }).toPass();
  expect(await logText(page)).toContain('contextmenu f2');
});

test('Shift+F10 on a focused slot opens the menu under it and Escape returns focus to the slot', async ({ page }) => {
  const booking = cell(page, '2025-06-15T09:00');
  await booking.focus();
  await page.keyboard.press('Shift+F10');
  const menu = page.locator('#slot-menu');
  await expect(menu).toBeVisible();
  await expect(menu).toHaveCSS('scale', 'none');
  const b = await booking.boundingBox();
  const m = await menu.boundingBox();
  expect(m.x).toBeGreaterThanOrEqual(b.x);
  expect(m.x).toBeLessThan(b.x + 16);
  expect(m.y).toBeGreaterThanOrEqual(b.y + b.height - 1);
  expect(m.y).toBeLessThan(b.y + b.height + 16);
  await expect(menu).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  expect(await page.evaluate(() => document.activeElement.getAttribute('data-key'))).toBe('2025-06-15T09:00');
  expect(await logText(page)).toContain('contextmenu b1');
});

test('a real drag onto a droppable slot highlights it and reports the drop', async ({ page }) => {
  const booking = cell(page, '2025-06-15T09:00');
  const free = cell(page, '2025-06-15T10:00');
  const from = await center(booking);
  const to = await center(free);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await expect(free).toHaveAttribute('data-drop-target', 'true');
  await expect(page.locator('#picker [data-slot="slot-picker-ghost"]')).toHaveCount(1);
  await expect(booking).toHaveAttribute('data-dragging', 'true');
  await page.mouse.up();
  await expect(free).not.toHaveAttribute('data-drop-target', 'true');
  await expect(page.locator('#picker [data-slot="slot-picker-ghost"]')).toHaveCount(0);
  expect(await logText(page)).toContain('drop b1 onto f1');
});

// A background refresh replaces the slots while the pointer is down (#192).
test('a drag survives a refresh of the slots and drops the refreshed slot onto the refreshed target', async ({ page }) => {
  const booking = cell(page, '2025-06-15T09:00');
  const free = cell(page, '2025-06-15T10:00');
  const from = await center(booking);
  const to = await center(free);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await expect(free).toHaveAttribute('data-drop-target', 'true');
  const old = await booking.elementHandle();
  await page.evaluate(() => {
    const picker = document.querySelector('#picker');
    const data = window.Alpine.$data(picker);
    data.config.slots = data.config.slots.map((slot) => ({ ...slot }));
    picker.addEventListener('slot-drop', (event) => {
      const slots = window.Alpine.$data(picker).config.slots;
      window.dropNamesRefreshed = event.detail.slot.item === slots[0] && event.detail.target.item === slots[1];
    });
  });
  await expect.poll(() => old.evaluate((node) => node.isConnected)).toBe(false);
  // No pointer move since the refresh: the new nodes take over the drag and the target at once.
  await expect(booking).toHaveAttribute('data-dragging', 'true');
  await expect(free).toHaveAttribute('data-drop-target', 'true');
  await expect(page.locator('#picker [data-slot="slot-picker-ghost"]')).toHaveCount(1);
  await page.mouse.up();
  await expect(page.locator('#picker [data-slot="slot-picker-ghost"]')).toHaveCount(0);
  await expect(booking).not.toHaveAttribute('data-dragging', 'true');
  expect(await logText(page)).toContain('drop b1 onto f1');
  expect(await page.evaluate(() => window.dropNamesRefreshed)).toBe(true);
});

test('a clickable day header dispatches day-click from the keyboard', async ({ page }) => {
  const header = page.locator('#picker [data-slot="slot-picker-header"]').first();
  await expect(header).toHaveJSProperty('tagName', 'BUTTON');
  await header.focus();
  await page.keyboard.press('Enter');
  expect(await logText(page)).toContain('day 2025-06-15');
});

test('a day description keeps the headers level and is cut short instead of widening its day', async ({ page }) => {
  await expect(async () => {
    const layout = await page.locator('#described').evaluate((picker) => {
      const headers = [...picker.querySelectorAll('[data-slot="slot-picker-header"]')];
      const columns = [...picker.querySelectorAll('[data-slot="slot-picker-day"]')];
      const pill = picker.querySelector('[data-slot="slot-picker-day-desc"]');
      const grid = picker.querySelector('[data-slot="slot-picker-day-grid"]');
      return {
        bottoms: headers.map((header) => header.getBoundingClientRect().bottom),
        // The pill of every header, the invisible ones of days without a description included.
        pills: headers.map((header) => header.children[2]?.firstElementChild.getBoundingClientRect().height ?? 0),
        widths: columns.map((column) => column.getBoundingClientRect().width),
        cut: pill.scrollWidth - pill.clientWidth,
        overflow: grid.scrollWidth - grid.clientWidth,
      };
    });
    expect(Math.max(...layout.bottoms) - Math.min(...layout.bottoms)).toBeLessThan(0.5);
    expect(layout.pills[0]).toBeGreaterThan(0);
    expect(new Set(layout.pills).size).toBe(1);
    expect(Math.max(...layout.widths) - Math.min(...layout.widths)).toBeLessThan(1);
    expect(layout.cut).toBeGreaterThan(0);
    expect(layout.overflow).toBe(0);
  }).toPass();
});

// The day headers stick to the top of the grid, and a description makes them taller.
// Walking back up a scrolled day from the keyboard must never leave the focused slot hidden under its header.
// Chromium and WebKit bring the slot fully into view, Firefox leaves one that already shows in part where it is.
test('a slot focused from the keyboard is never hidden under its day header', async ({ page }) => {
  const cells = page.locator('#described [data-slot="slot-picker-day"]').first().locator('[data-slot="slot-picker-cell"]');
  const count = await cells.count();
  await cells.last().focus();
  expect(await page.locator('#described [data-slot="slot-picker-day-grid"]').evaluate((grid) => grid.scrollTop)).toBeGreaterThan(0);
  for (let i = 1; i < count; i++) {
    await page.keyboard.press('Shift+Tab');
    const shown = await page.evaluate(() => {
      const cell = document.activeElement;
      const header = cell.closest('[data-slot="slot-picker-day"]').querySelector('[data-slot="slot-picker-header"]');
      return cell.getBoundingClientRect().bottom - header.getBoundingClientRect().bottom;
    });
    expect(shown).toBeGreaterThan(0);
  }
});

// Every column is as tall as the day with the most slots, so a disabled day's label centered in its column would scroll out of view.
// It is measured by its text, between the bottom of its day header and the bottom of the scroll area.
test('the label of a disabled day stays centered in the visible part of its column while the grid scrolls', async ({ page }) => {
  const grid = page.locator('#described [data-slot="slot-picker-day-grid"]');
  const end = await grid.evaluate((area) => area.scrollHeight - area.clientHeight);
  expect(end).toBeGreaterThan(0);
  for (const top of [0, Math.round(end / 2), end]) {
    await grid.evaluate((area, to) => (area.scrollTop = to), top);
    await expect
      .poll(() =>
        grid.evaluate((area) => {
          const day = area.querySelector('[data-date="2025-06-17"]');
          const header = day.querySelector('[data-slot="slot-picker-header"]').getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(day.lastElementChild);
          const text = range.getBoundingClientRect();
          const areaBottom = area.getBoundingClientRect().top + area.clientTop + area.clientHeight;
          return Math.abs((text.top + text.bottom) / 2 - (header.bottom + areaBottom) / 2);
        })
      )
      .toBeLessThan(1);
  }
});

const weekCell = (page, key) => page.locator(`#week [data-slot="slot-picker-cell"][data-key="${key}"]`);

test('a narrow seven-day picker keeps its columns apart and scrolls sideways', async ({ page }) => {
  const layout = await page.locator('#week').evaluate((picker) => {
    const columns = [...picker.querySelectorAll('[data-slot="slot-picker-header"]')].map((header) => header.parentElement);
    const scrollBody = columns[0].parentElement.parentElement;
    const rects = columns.map((column) => column.getBoundingClientRect());
    return {
      overlaps: rects.slice(1).filter((rect, i) => rect.left < rects[i].right - 0.5).length,
      overflow: scrollBody.scrollWidth - scrollBody.clientWidth,
      monday: rects[0].width,
      friday: rects[4].width,
    };
  });
  expect(layout.overlaps).toBe(0);
  expect(layout.overflow).toBeGreaterThan(0);
  // Friday's tile group has a long description, which clips instead of
  // widening the day.
  expect(layout.friday).toBeLessThan(layout.monday * 2);
});

test('a drag after scrolling sideways drops on the day under the pointer', async ({ page }) => {
  const sunday = weekCell(page, '2025-06-22T09:30');
  await sunday.scrollIntoViewIfNeeded();
  const from = await center(weekCell(page, '2025-06-21T09:00'));
  const to = await center(sunday);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await page.mouse.up();
  await expect(page.locator('#week-log')).toHaveText('week drop 2025-06-22');
});

// The handler assigns to the configuration. A range-change dispatched inside the
// configuration effect would never re-run it, so the new week stayed empty.
test('slots assigned in a range-change handler render when the date changes in the configuration', async ({ page }) => {
  const desc = page.locator('#range [data-slot="slot-picker-desc"]');
  await expect(desc).toHaveText('Loaded 2025-06-15');
  await page.locator('#range-go').click();
  await expect(desc).toHaveText('Loaded 2025-06-22');
});

// Seven days in 22rem overflow sideways, so the grid is a tab stop of its own
// ahead of its slots. Given room for every column and slot, it leaves the tab
// order again, and keeps the focus it holds.
test('the day grid is a tab stop that scrolls with the keyboard while it overflows', async ({ page }) => {
  const grid = page.locator('#week [data-slot="slot-picker-day-grid"]');
  await expect(grid).toHaveAttribute('tabindex', '0');
  await expect(grid).toHaveAttribute('role', 'group');
  const host = page.locator('#week');
  await weekCell(page, '2025-06-16T09:00').focus();
  // An outline with no style reports the initial `medium` width, so the style says whether one is drawn.
  await expect(host).toHaveCSS('outline-style', 'none', { pseudo: 'after' });
  await page.keyboard.press('Shift+Tab');
  await expect(grid).toBeFocused();
  // The ring is drawn inside the picker, above the grid's sticky day headers.
  await expect(host).toHaveCSS('outline-style', 'solid', { pseudo: 'after' });
  await expect(host).toHaveCSS('outline-width', '3px', { pseudo: 'after' });
  await expect(host).toHaveCSS('outline-offset', '-3px', { pseudo: 'after' });
  await expect(host).toHaveCSS('outline-style', 'none');
  const [ringZ, headerZ] = await host.evaluate((el) => [getComputedStyle(el, '::after').zIndex, getComputedStyle(el.querySelector('[data-slot="slot-picker-header"]')).zIndex]);
  expect(Number(ringZ)).toBeGreaterThan(Number(headerZ));
  const before = await grid.evaluate((el) => el.scrollLeft);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => grid.evaluate((el) => el.scrollLeft)).toBeGreaterThan(before);
  await page.locator('#week').evaluate((el) => {
    el.style.width = '80rem';
    el.style.height = '60rem';
  });
  await expect(grid).toHaveAttribute('tabindex', '-1');
  await expect(grid).toBeFocused();
  await weekCell(page, '2025-06-16T09:00').focus();
  await page.locator('#week').evaluate((el) => (el.style.height = '61rem'));
  await expect(grid).not.toHaveAttribute('tabindex');
});

// The scroll area's height against the bottom of its grid and of every day column.
const gridLayout = (page, id) =>
  page.locator(`${id} [data-slot="slot-picker-day-grid"]`).evaluate((area) => {
    const bottom = (el) => el.getBoundingClientRect().bottom;
    return {
      areaBottom: bottom(area),
      gridBottom: bottom(area.firstElementChild),
      columnBottoms: [...area.firstElementChild.children].map(bottom),
      overflow: area.scrollHeight - area.clientHeight,
      tabindex: area.getAttribute('tabindex'),
    };
  });

test('the day columns reach the bottom of a picker taller than its slots and scroll when it is shorter', async ({ page }) => {
  const tall = await gridLayout(page, '#picker');
  expect(tall.columnBottoms).toHaveLength(3);
  for (const columnBottom of tall.columnBottoms) expect(Math.abs(columnBottom - tall.areaBottom)).toBeLessThan(0.5);
  expect(tall.overflow).toBe(0);
  expect(tall.tabindex).toBeNull();
  await page.locator('#picker').evaluate((el) => (el.style.height = '8rem'));
  await expect(page.locator('#picker [data-slot="slot-picker-day-grid"]')).toHaveAttribute('tabindex', '0');
  const short = await gridLayout(page, '#picker');
  expect(short.overflow).toBeGreaterThan(0);
  for (const columnBottom of short.columnBottoms) expect(columnBottom).toBeGreaterThan(short.areaBottom);
});

test('a responsive picker fills its height side by side and keeps stacked days at their own height', async ({ page }) => {
  const wide = await gridLayout(page, '#stacked');
  for (const columnBottom of wide.columnBottoms) expect(Math.abs(columnBottom - wide.areaBottom)).toBeLessThan(0.5);
  // Below md the three days stack and end well above the bottom of the 30rem picker.
  await page.setViewportSize({ width: 600, height: 720 });
  await expect
    .poll(async () => {
      const stacked = await gridLayout(page, '#stacked');
      return stacked.areaBottom - stacked.gridBottom;
    })
    .toBeGreaterThan(50);
  expect((await gridLayout(page, '#stacked')).overflow).toBe(0);
});

// The picker reads the breakpoints from the stylesheet, which ships a theme
// variable only while the library names it. 18 June 2025 is a Wednesday.
test('a day count per breakpoint follows the viewport and keeps the chosen day in view', async ({ page }) => {
  const breakpoints = await page.evaluate(() => ['sm', 'md', 'lg', 'xl'].map((name) => getComputedStyle(document.documentElement).getPropertyValue(`--breakpoint-${name}`).trim()));
  expect(breakpoints).toEqual(['40rem', '48rem', '64rem', '80rem']);
  const headers = page.locator('#adaptive [data-slot="slot-picker-header"]');
  await expect(headers).toHaveCount(7);
  await expect(headers.first()).toContainText('June 16');
  // One pixel below md, where an `md:` class stops applying too.
  await page.setViewportSize({ width: 767, height: 720 });
  await expect(headers).toHaveCount(1);
  await expect(headers.first()).toContainText('June 18');
  await page.setViewportSize({ width: 768, height: 720 });
  await expect(headers).toHaveCount(7);
  await expect(headers.first()).toContainText('June 16');
  await expect(page.locator('#adaptive-log')).toHaveText('2025-06-16 to 2025-06-22 | 2025-06-18 to 2025-06-18 | 2025-06-16 to 2025-06-22');
});

// Every render empties the grid and builds its columns anew, so the columns
// added count the renders. A render that reads back reactive state it wrote
// runs a second time, through the configuration effect.
const watchColumns = (page, id) =>
  page.locator(`${id} [data-slot="slot-picker-day-grid"]`).evaluate((area) => {
    area.columnsAdded = 0;
    new MutationObserver((records) => records.forEach((record) => (area.columnsAdded += record.addedNodes.length))).observe(area.firstElementChild, { childList: true });
  });
const columnsAdded = (page, id) => page.locator(`${id} [data-slot="slot-picker-day-grid"]`).evaluate((area) => area.columnsAdded);

test('a move of the visible range builds the day grid once', async ({ page }) => {
  await watchColumns(page, '#picker');
  await page.locator('#next').click();
  await expect(page.locator('#picker [data-slot="slot-picker-header"]').first()).toContainText('June 18');
  expect(await columnsAdded(page, '#picker')).toBe(3);
  await watchColumns(page, '#adaptive');
  await page.setViewportSize({ width: 767, height: 720 });
  await expect(page.locator('#adaptive [data-slot="slot-picker-header"]')).toHaveCount(1);
  expect(await columnsAdded(page, '#adaptive')).toBe(1);
  // The move writes the day shown to a `date` the page reads, which re-runs the configuration.
  await watchColumns(page, '#sync');
  await page.locator('#sync-next').click();
  await expect(page.locator('#sync [data-slot="slot-picker-header"]').first()).toContainText('June 18');
  expect(await columnsAdded(page, '#sync')).toBe(3);
});

// Alpine drops an assignment of the value a property already holds. The picker
// keeps `date` on the day it shows, so the opening day is a new value again.
test('a date the configuration held before moves the range back after paging', async ({ page }) => {
  const first = page.locator('#sync [data-slot="slot-picker-header"]').first();
  const date = page.locator('#sync-date');
  await expect(date).toHaveText('2025-06-15');
  await page.locator('#sync-next').click();
  await expect(first).toContainText('June 18');
  await expect(date).toHaveText('2025-06-18');
  await page.locator('#sync-back').click();
  await expect(first).toContainText('June 15');
  await expect(date).toHaveText('2025-06-15');
  await expect(page.locator('#sync-dates')).toHaveText('2025-06-15 | 2025-06-18 | 2025-06-15');
});

// A reload that still names the opening day is not a move. The new object takes
// the day in view, so the text bound to it does not fall back to the opening day.
test('a new configuration object that repeats its date keeps the days in view and takes the day shown', async ({ page }) => {
  const first = page.locator('#sync [data-slot="slot-picker-header"]').first();
  await page.locator('#sync-next').click();
  await expect(first).toContainText('June 18');
  await page.locator('#sync-reload').click();
  await expect(page.locator('#sync [data-slot="slot-picker-cell"]')).toHaveCount(1);
  await expect(first).toContainText('June 18');
  await expect(page.locator('#sync-date')).toHaveText('2025-06-18');
});

// The configuration effect no longer follows the old object, so the picker must draw its own move.
test('paging still moves the range after the configuration becomes null', async ({ page }) => {
  const first = page.locator('#cleared [data-slot="slot-picker-header"]').first();
  await expect(first).toContainText('June 15');
  await page.locator('#cleared-clear').click();
  await page.locator('#cleared-next').click();
  await expect(first).toContainText('June 18');
});

// `date` is two-way, so a page can bind an input to it, and clearing that input writes an empty value.
// Only a value that cannot be read as a date is worth a warning.
test('an empty or impossible date keeps the days in view and takes the day shown back', async ({ page }) => {
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'warning' || message.type() === 'error') problems.push(message.text());
  });
  const first = page.locator('#sync [data-slot="slot-picker-header"]').first();
  const date = page.locator('#sync-date');
  const setDate = (value) => page.evaluate((next) => (window.Alpine.$data(document.querySelector('#sync')).sync.date = next), value);
  await page.locator('#sync-next').click();
  await expect(date).toHaveText('2025-06-18');
  await setDate('');
  await expect(date).toHaveText('2025-06-18');
  await expect(first).toContainText('June 18');
  await page.locator('#sync-next').click();
  await expect(first).toContainText('June 21');
  await expect(date).toHaveText('2025-06-21');
  expect(problems).toEqual([]);
  await setDate('2025-02-31');
  await expect(date).toHaveText('2025-06-21');
  await expect(first).toContainText('June 21');
  expect(problems).toEqual(['x-h-slot-picker: date is not a valid date - 2025-02-31']);
  // The picker never rewrites a bound, and every move runs the configuration again. It still warns once.
  await page.evaluate(() => (window.Alpine.$data(document.querySelector('#sync')).sync.minDate = '2025-02-31'));
  await page.locator('#sync-next').click();
  await expect(first).toContainText('June 24');
  await page.locator('#sync-next').click();
  await expect(first).toContainText('June 27');
  expect(problems).toEqual(['x-h-slot-picker: date is not a valid date - 2025-02-31', 'x-h-slot-picker: minDate is not a valid date - 2025-02-31']);
});

// A render replaces every node of the day grid, the focused slot included.
test('a refresh of the slots keeps focus on the focused slot, and on its day once the slot is no longer a button', async ({ page }) => {
  const booking = cell(page, '2025-06-15T09:00');
  await booking.focus();
  const old = await booking.elementHandle();
  await page.evaluate(() => {
    const data = window.Alpine.$data(document.querySelector('#picker'));
    data.config.slots = data.config.slots.map((slot) => ({ ...slot }));
  });
  await expect.poll(() => old.evaluate((node) => node.isConnected)).toBe(false);
  await expect(booking).toBeFocused();
  // The first button of the day is its header, since the headers of this picker are buttons.
  await page.evaluate(() => {
    const data = window.Alpine.$data(document.querySelector('#picker'));
    data.config.slots = data.config.slots.map((slot) => (slot.id === 'b1' ? { ...slot, clickable: false } : slot));
  });
  await expect(booking).toHaveJSProperty('tagName', 'DIV');
  await expect(page.locator('#picker [data-slot="slot-picker-header"]').first()).toBeFocused();
});

// A rebuild would replace the focused slot and leave focus on the page.
test('a model changed from outside marks the slots in place and keeps focus', async ({ page }) => {
  const cells = page.locator('#sync [data-slot="slot-picker-cell"]');
  await cells.first().focus();
  await page.keyboard.press('Enter');
  await expect(cells.first()).toHaveAttribute('aria-pressed', 'true');
  await watchColumns(page, '#sync');
  await page.evaluate(() => (window.Alpine.$data(document.querySelector('#sync')).picked = '2025-06-15T10:00'));
  await expect(cells.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(cells.first()).toHaveAttribute('aria-pressed', 'false');
  await expect(cells.first()).toBeFocused();
  expect(await columnsAdded(page, '#sync')).toBe(0);
});

test('the day grid is named by the visible range', async ({ page }) => {
  const grid = page.locator('#picker [data-slot="slot-picker-day-grid"]');
  const title = page.locator('#picker [data-slot="slot-picker-title"]');
  const first = await title.innerText();
  await expect(grid).toHaveAccessibleName(first);
  await page.locator('#next').click();
  await expect(title).not.toHaveText(first);
  await expect(grid).toHaveAccessibleName(await title.innerText());
});

test('a rounded picker clips its day grid to the corners it reaches', async ({ page }) => {
  for (const id of ['#week', '#picker']) await page.locator(id).evaluate((el) => (el.style.borderRadius = '0.5rem'));
  // Nothing sits above #week's grid, so all four of its corners follow the picker.
  const week = page.locator('#week [data-slot="slot-picker-day-grid"]');
  await expect(week).toHaveCSS('border-top-left-radius', '8px');
  await expect(week).toHaveCSS('border-bottom-right-radius', '8px');
  // #picker's toolbar holds the top corners, so only the grid's bottom ones round.
  const picker = page.locator('#picker [data-slot="slot-picker-day-grid"]');
  await expect(picker).toHaveCSS('border-top-left-radius', '0px');
  await expect(picker).toHaveCSS('border-bottom-left-radius', '8px');
});

// The boxes of a slot's parts in viewport coordinates, so they compare with each other.
const markedLayout = (page, slot) =>
  page.locator(`#marked [data-slot="${slot}"]`).evaluate((node) => {
    const box = (part) => {
      const rect = part.getBoundingClientRect();
      return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height };
    };
    const group = (position) => node.querySelector(`[data-slot="slot-picker-icons"][data-position="${position}"]`);
    const part = (name) => node.querySelector(`[data-slot="slot-picker-${name}"]`);
    const badge = node.querySelector('[data-slot="badge-indicator"]');
    return {
      node: box(node),
      // A tile sits inside its slot, which clips what leaves it.
      holder: box(node.closest('[data-slot="slot-picker-slot"]') ?? node),
      time: part('time') && box(part('time')),
      desc: part('desc') && box(part('desc')),
      note: part('note') && box(part('note')),
      groups: Object.fromEntries(['left', 'right', 'top', 'bottom'].map((position) => [position, group(position) && { ...box(group(position)), icons: [...group(position).children].map(box) }])),
      images: [...node.querySelectorAll('img')].map(box),
      badge: badge && box(badge),
    };
  });

test('the icons of a slot stack in a column at its side and form rows above and below its text', async ({ page }) => {
  await expect(async () => {
    const { node, time, desc, note, groups } = await markedLayout(page, 'slot-picker-cell');
    const { left, top, bottom } = groups;
    // A column in the top left corner, which the slot is tall enough to hold.
    expect(left.icons.length).toBe(3);
    left.icons.forEach((icon, i) => {
      expect(Math.abs(icon.left - left.icons[0].left)).toBeLessThan(0.5);
      if (i) expect(icon.top).toBeGreaterThanOrEqual(left.icons[i - 1].bottom);
    });
    expect(left.top - node.top).toBeLessThan(8);
    expect(left.bottom).toBeLessThan(node.bottom);
    // The text keeps clear of the column.
    [time, desc, note].forEach((line) => expect(line.left).toBeGreaterThanOrEqual(left.right));
    // A centered row above the time, and one below the note.
    expect(top.icons.length).toBe(2);
    expect(Math.abs(top.icons[0].top - top.icons[1].top)).toBeLessThan(0.5);
    expect(top.icons[1].left).toBeGreaterThanOrEqual(top.icons[0].right);
    expect(top.bottom).toBeLessThanOrEqual(time.top);
    expect(bottom.top).toBeGreaterThanOrEqual(note.bottom);
    [top, bottom].forEach((row) => expect(Math.abs((row.left + row.right) / 2 - (node.left + node.right) / 2)).toBeLessThan(1));
    expect(bottom.bottom).toBeLessThan(node.bottom);
  }).toPass();
});

test('a tile keeps a description that is cut short clear of its corner icon', async ({ page }) => {
  const desc = page.locator('#marked [data-slot="slot-picker-tile"] [data-slot="slot-picker-desc"]');
  // One line is shown, and the rest of the text is clamped away below it.
  expect(await desc.evaluate((node) => node.scrollHeight > node.clientHeight)).toBe(true);
  await expect(async () => {
    const layout = await markedLayout(page, 'slot-picker-tile');
    expect(layout.images.length).toBe(1);
    expect(layout.desc.right).toBeLessThanOrEqual(layout.images[0].left);
  }).toPass();
});

test('the badge of a slot is a badge indicator on the chosen corner, and a refresh of the slots builds it again', async ({ page }) => {
  const slotBadge = page.locator('#marked [data-slot="slot-picker-cell"] [data-slot="badge-indicator"]');
  const tileBadge = page.locator('#marked [data-slot="slot-picker-tile"] [data-slot="badge-indicator"]');
  const placed = async () => {
    await expect(slotBadge).toHaveText('3');
    await expect(slotBadge).toHaveCSS('position', 'absolute');
    await expect(async () => {
      // The top right corner by default, half outside the slot.
      const slot = await markedLayout(page, 'slot-picker-cell');
      expect(slot.badge.top).toBeLessThan(slot.node.top);
      expect(slot.badge.right).toBeGreaterThan(slot.node.right);
      expect(slot.badge.left).toBeLessThan(slot.node.right);
      // A dot on the bottom left corner of the tile, which its slot does not clip.
      const tile = await markedLayout(page, 'slot-picker-tile');
      expect(tile.badge.width).toBeGreaterThan(0);
      expect(Math.abs(tile.badge.width - tile.badge.height)).toBeLessThan(0.5);
      expect(tile.badge.bottom).toBeGreaterThan(tile.node.bottom);
      expect(tile.badge.left).toBeLessThan(tile.node.left);
      expect(tile.badge.left).toBeGreaterThan(tile.holder.left);
      expect(tile.badge.bottom).toBeLessThan(tile.holder.bottom);
    }).toPass();
  };
  await placed();
  await expect(tileBadge).toHaveText('');
  // A refresh replaces every slot, and the badge of the new one is initialized like the first.
  await slotBadge.evaluate((node) => node.setAttribute('data-before-refresh', ''));
  await page.locator('#marked-refresh').click();
  await expect(page.locator('#marked [data-before-refresh]')).toHaveCount(0);
  await placed();
});

test('a slot is named with the alt texts of its icons and the label of its badge', async ({ page }) => {
  await expect(page.locator('#marked [data-slot="slot-picker-cell"]')).toHaveAccessibleName('Sunday, June 15, 09:00 to 09:30, Checkup, Running late, Online, Paid, 3 places left');
  await expect(page.locator('#marked [data-slot="slot-picker-tile"]')).toHaveAccessibleName('Sunday, June 15, 10:00 to 11:00, A consulting room with a name far too long for its tile to show, Step-free');
});

// Seven days do not fit the picker, so it scrolls sideways and its day columns are as narrow as they get.
test('a week that scrolls sideways shows every time whole and keeps the text of a slot inside it and clear of its icons', async ({ page }) => {
  const grid = page.locator('#timed [data-slot="slot-picker-day-grid"]');
  expect(await grid.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
  await expect(async () => {
    const slots = await page.locator('#timed').evaluate((picker) => {
      const box = (node) => {
        const rect = node.getBoundingClientRect();
        return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
      };
      return [...picker.querySelectorAll('[data-slot="slot-picker-cell"], [data-slot="slot-picker-tile"]')].map((slot) => {
        const time = slot.querySelector('[data-slot="slot-picker-time"]');
        return {
          key: slot.getAttribute('data-key'),
          slot: box(slot),
          lines: [...slot.querySelectorAll('[data-slot="slot-picker-time"], [data-slot="slot-picker-desc"], [data-slot="slot-picker-note"]')].map(box),
          icons: [...slot.querySelectorAll('img')].map(box),
          timeCut: time.scrollWidth > time.clientWidth,
        };
      });
    });
    expect(slots.length).toBe(22);
    const overlap = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
    for (const { key, slot, lines, icons, timeCut } of slots) {
      expect(timeCut, `time of ${key}`).toBe(false);
      for (const line of lines) {
        expect(line.left, `text of ${key}`).toBeGreaterThanOrEqual(slot.left - 0.5);
        expect(line.right, `text of ${key}`).toBeLessThanOrEqual(slot.right + 0.5);
        expect(
          icons.some((icon) => overlap(line, icon)),
          `text of ${key} under an icon`
        ).toBe(false);
      }
    }
  }).toPass();
  // A one-word note wider than its slot is cut short inside it.
  const note = page.locator('#timed [data-slot="slot-picker-note"]').first();
  expect(await note.evaluate((node) => node.scrollHeight > node.clientHeight)).toBe(true);
});

test('the header of a slot with tiles keeps its time and its description apart', async ({ page }) => {
  const group = page.locator('#timed [data-slot="slot-picker-slot"]');
  await expect(group).toHaveAccessibleName('16:00 Rooms');
  await expect(async () => {
    const [time, desc] = await group.locator('[data-slot="slot-picker-slot-header"] > span').evaluateAll((nodes) =>
      nodes.map((node) => {
        const rect = node.getBoundingClientRect();
        return { left: rect.left, right: rect.right };
      })
    );
    expect(desc.left).toBeGreaterThan(time.right);
  }).toPass();
});

// Every refresh of the slots draws them again, and the same mistake is worth one report.
test('a badge that is not an object shows no badge and is reported once', async ({ page }) => {
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'warning' || message.type() === 'error') problems.push(message.text());
  });
  const drawnAgain = async (button) => {
    await page
      .locator('#timed [data-slot="slot-picker-cell"]')
      .first()
      .evaluate((node) => node.setAttribute('data-before-refresh', ''));
    await page.locator(button).click();
    await expect(page.locator('#timed [data-before-refresh]')).toHaveCount(0);
  };
  await drawnAgain('#timed-badge');
  await drawnAgain('#timed-refresh');
  await drawnAgain('#timed-refresh');
  await expect(page.locator('#timed [data-slot="badge-indicator"]')).toHaveCount(0);
  expect(problems).toEqual(['x-h-slot-picker: the badge of a slot or tile should be an object - 3']);
});
