import { expect, test } from '@playwright/test';
import { FIXED_TIME, gotoFixture, nextTick } from './helpers.js';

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
  await page.locator(`#${id}-date`).click();
  await expect(page.locator(`#${id}-date`)).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator(`#${id} [data-slot=date-picker-calendar]`)).toHaveCSS('opacity', '1');
  await expect(page.locator(`#${id} [data-slot=date-picker-calendar]:focus-within`)).toHaveCount(1);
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
  // The trigger listens for the click that closes it from the next tick on.
  await nextTick(page);
  await page.locator('#note-text').click();
  await expect(page.locator('#note-text')).toBeHidden();
  expect(await activeId(page)).toBe('note-trigger');
});

// A dialog hands focus back to whatever had it when it opened, so the trigger must have it before the button's own click handler opens the dialog.
test('a dialog opened from inside a popover hands focus back to the trigger', async ({ page }) => {
  await page.locator('#actions-trigger').click();
  await page.locator('#actions-rename').click();
  await expect(page.locator('#rename-close')).toBeFocused();
  await page.locator('#rename-close').click();
  await expect(page.locator('#actions-trigger')).toBeFocused();
});

test('a button that closes a popover through its bound value hands focus back to the trigger', async ({ page }) => {
  await page.locator('#filter-trigger').click();
  await page.locator('#filter-field').click();
  await page.locator('#filter-done').click();
  await expect(page.locator('#filter-field')).toBeHidden();
  expect(await activeId(page)).toBe('filter-trigger');
});

test('a popover with data-innerclicks stays open and keeps focus where it was clicked', async ({ page }) => {
  await page.locator('#filter-trigger').click();
  // The trigger listens for the click that closes it from the next tick on.
  await nextTick(page);
  await page.locator('#filter-field').click();
  // A close happens inside the click, so the trigger would already be collapsed.
  await expect(page.locator('#filter-trigger')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#filter-field')).toBeFocused();
});

const expanded = (page, id) => page.locator(`#${id}`).getAttribute('aria-expanded');

// The popover used to stop every click inside it, so the click never reached the listener that closes the calendar.
test('a click elsewhere in a data-innerclicks popover closes the calendar opened inside it', async ({ page }) => {
  await page.locator('#inner-trigger').click();
  await page.locator('#inner-date').click();
  await expect(page.locator('#inner-date')).toHaveAttribute('aria-expanded', 'true');
  // The calendar and the popover listen for the click that closes them from the next tick on.
  await nextTick(page);
  await page.locator('#inner-note').click();
  await expect(page.locator('#inner-date')).toHaveAttribute('aria-expanded', 'false');
  expect(await expanded(page, 'inner-trigger')).toBe('true');
});

test('a click elsewhere in a data-innerclicks popover closes the select list opened inside it', async ({ page }) => {
  await page.locator('#inner-trigger').click();
  const select = page.locator('#inner [data-slot=select-input]');
  await select.click();
  await expect(select).toHaveAttribute('aria-expanded', 'true');
  // The list and the popover listen for the click that closes them from the next tick on.
  await nextTick(page);
  await page.locator('#inner-note').click();
  await expect(select).toHaveAttribute('aria-expanded', 'false');
  expect(await expanded(page, 'inner-trigger')).toBe('true');
});

test('Escape inside a popover closes it and hands focus back to the trigger', async ({ page }) => {
  await page.locator('#filter-trigger').click();
  await page.locator('#filter-field').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#filter-field')).toBeHidden();
  expect(await expanded(page, 'filter-trigger')).toBe('false');
  expect(await activeId(page)).toBe('filter-trigger');
});

test('Escape on the trigger closes its open popover', async ({ page }) => {
  await page.locator('#note-trigger').click();
  await expect(page.locator('#note-trigger')).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#note-text')).toBeHidden();
  expect(await activeId(page)).toBe('note-trigger');
});

// The calendar takes the first Escape and stops it, so the popover around it only closes on the second.
test('Escape in a calendar inside a popover closes the calendar, and the next one the popover', async ({ page }) => {
  await page.locator('#inner-trigger').click();
  await page.locator('#inner-date').click();
  // The calendar takes focus on the next tick, and only then takes the key.
  await expect(page.locator('#inner [data-slot=date-picker-calendar]:focus-within')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('#inner-date')).toHaveAttribute('aria-expanded', 'false');
  expect(await expanded(page, 'inner-trigger')).toBe('true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#inner-trigger')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#inner-trigger')).toBeFocused();
});

test('Escape in a popover inside a dialog leaves the dialog open', async ({ page }) => {
  await page.locator('#share-open').click();
  await page.locator('#share-trigger').click();
  await expect(page.locator('#share-field')).toBeVisible();
  await page.keyboard.press('Tab');
  expect(await activeId(page)).toBe('share-field');
  await page.keyboard.press('Escape');
  await expect(page.locator('#share-trigger')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#share-overlay')).toHaveAttribute('data-open', 'true');
  await expect(page.locator('#share-trigger')).toBeFocused();
  // With the popover closed, the key is the dialog's again. Alpine removes an attribute bound to false.
  await page.keyboard.press('Escape');
  await expect(page.locator('#share-overlay')).not.toHaveAttribute('data-open');
});

test("Escape inside a manual popover closes it through the page's handler and hands focus back to the trigger", async ({ page }) => {
  await page.locator('#manual-trigger').click();
  await page.locator('#manual-field').click();
  await expect(page.locator('#manual-field')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#manual-trigger')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#manual-trigger')).toBeFocused();
});

test('Escape in a manual popover inside a dialog leaves the dialog open when the page stops it', async ({ page }) => {
  await page.locator('#invite-open').click();
  await page.locator('#invite-trigger').click();
  await page.locator('#invite-field').click();
  await expect(page.locator('#invite-field')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#invite-trigger')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#invite-overlay')).toHaveAttribute('data-open', 'true');
  await expect(page.locator('#invite-trigger')).toBeFocused();
  // With the popover closed, the page's handler lets the key through to the dialog. Alpine removes an attribute bound to false.
  await page.keyboard.press('Escape');
  await expect(page.locator('#invite-overlay')).not.toHaveAttribute('data-open');
});

// Focus stays on the trigger when a popover opens, so a popover that scrolls is a tab stop of its own right after it.
test('Tab moves from the trigger to a popover that scrolls, the arrow keys scroll it and Escape hands focus back', async ({ page }) => {
  const popover = page.locator('#long-popover');
  await expect(popover).toHaveAttribute('tabindex', '-1');
  await page.locator('#long-trigger').focus();
  await page.keyboard.press('Enter');
  await expect(popover).toHaveAttribute('tabindex', '0');

  await page.keyboard.press('Tab');
  await expect(popover).toBeFocused();
  await expect(popover).toHaveCSS('outline-style', 'solid');
  await expect(popover).toHaveCSS('outline-width', '3px');
  await expect(popover).toHaveCSS('outline-offset', '-3px');
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => popover.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

  await page.keyboard.press('Escape');
  await expect(page.locator('#long-trigger')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#long-trigger')).toBeFocused();
  // Hidden again it has nothing to scroll, and it still takes focus from a click.
  await expect(popover).toHaveAttribute('tabindex', '-1');
});

test('Tab goes from a popover that scrolls to the control inside it, then on', async ({ page }) => {
  await page.locator('#terms-trigger').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#terms-popover')).toHaveAttribute('tabindex', '0');

  const seen = [];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab');
    seen.push(await activeId(page));
  }
  expect(seen).toEqual(['terms-popover', 'terms-accept', 'after-terms']);
});

test('a popover whose content fits is not a tab stop', async ({ page }) => {
  await page.locator('#note-trigger').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#note-text')).toBeVisible();
  // The Tab press looks at every popover again, so a stop would be there by now.
  await page.keyboard.press('Tab');
  expect(await activeId(page)).toBe('actions-trigger');
  await expect(page.locator('#note-text').locator('..')).toHaveAttribute('tabindex', '-1');
});

// By its sizes alone such a popover would count as scrolling.
for (const id of ['cut', 'spill']) {
  test(`a popover that holds more than its box and does not scroll is not a tab stop (${id})`, async ({ page }) => {
    const popover = page.locator(`#${id}-popover`);
    await page.locator(`#${id}-trigger`).focus();
    await page.keyboard.press('Enter');
    await expect(popover).toBeVisible();
    expect(await popover.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(1);
    // The Tab press looks at every popover again, so a stop would be there by now.
    await page.keyboard.press('Tab');
    expect(await activeId(page)).toBe(`after-${id}`);
    await expect(popover).toHaveAttribute('tabindex', '-1');
  });
}

// 3xs is 16rem. no-scroll lifts the height limit only.
test('data-max-w limits the width of a no-scroll popover', async ({ page }) => {
  await page.locator('#narrow-trigger').click();
  // The popover scales in once it is placed, so a box read before the end is narrower.
  await expect(page.locator('#narrow [data-slot=popover]')).toHaveCSS('scale', 'none');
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
