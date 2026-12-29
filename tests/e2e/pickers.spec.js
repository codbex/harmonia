import { expect, test } from '@playwright/test';
import { animationsDone, FIXED_TIME, gotoFixture, nextTick } from './helpers.js';

// Every picker popover is a modal dialog: Tab and Shift+Tab stay inside it
// while it is open, and Esc hands focus back to the control that opened it.
const PICKERS = [
  { name: 'date', opener: '#date-open', popup: '[data-slot=date-picker-calendar]' },
  { name: 'date time', opener: '#datetime-open', popup: '[data-slot=datetime-picker-calendar]' },
  { name: 'month', opener: '#month-open', popup: '[data-slot=month-picker-calendar]' },
  { name: 'week', opener: '#week-open', popup: '[data-slot=week-picker-calendar]' },
  { name: 'time', opener: '[data-slot=time-picker-input]', popup: '[data-slot=time-picker-popup]' },
  { name: 'slot', opener: '#slot-open', popup: '[data-slot=slot-picker-calendar]' },
];

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(FIXED_TIME);
  await gotoFixture(page, 'pickers');
});

// The focused element's position inside the popup, or null when focus is outside.
function focusInside(page, popup) {
  return page.evaluate((selector) => {
    const root = document.querySelector(selector);
    const active = document.activeElement;
    return root.contains(active) ? active.outerHTML.slice(0, 80) : null;
  }, popup);
}

for (const { name, opener, popup } of PICKERS) {
  test(`Tab and Shift+Tab stay inside the open ${name} picker, and Esc returns focus`, async ({ page }) => {
    await page.locator(opener).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator(popup)).toBeVisible();
    await expect.poll(() => focusInside(page, popup)).not.toBeNull();

    const stops = new Set();
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press(key);
        const inside = await focusInside(page, popup);
        expect(inside, `${key} ${i + 1} left the popup`).not.toBeNull();
        stops.add(inside);
      }
    }
    // It cycles through the controls rather than sitting on one.
    expect(stops.size).toBeGreaterThan(1);

    await page.keyboard.press('Escape');
    await expect(page.locator(popup)).toBeHidden();
    await expect(page.locator(opener)).toBeFocused();
  });
}

// Focus moves into the popup in the step that opens it. Moved a step later, a
// key pressed right after the one that opened the popup would still find focus
// on the opener: an Esc would be lost, and a second Enter would close the
// popup before focus moved into it and then went nowhere.
for (const { name, opener, popup } of PICKERS) {
  test(`a key pressed right after the ${name} picker opens reaches its popup`, async ({ page }) => {
    await page.locator(opener).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    // A step later, where a late focus move would have happened.
    await nextTick(page);
    await expect(page.locator(popup)).toBeHidden();
    await expect(page.locator(opener)).toBeFocused();

    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await nextTick(page);
    await animationsDone(page);
    // The second Enter picks in the popup, which closes some pickers and leaves others open.
    const kept = await page.evaluate(
      ([openerSelector, popupSelector]) => {
        const active = document.activeElement;
        return active === document.querySelector(openerSelector) || document.querySelector(popupSelector).contains(active);
      },
      [opener, popup]
    );
    expect(kept, 'focus is on the opener or in the popup').toBe(true);
  });
}

// The month and week popups open on their value each time, or on today without
// one, like the date picker's calendar. A view left on another month or year
// would show no selection and put focus on its first cell.
const REOPEN = [
  { name: 'week', input: '#week-input', opener: '#week-open', popup: '[data-slot=week-picker-calendar]', next: 'next month', today: 'June 2025', typed: '2025-W07', heading: 'February 2025', selected: 'tr[aria-selected=true]' },
  { name: 'month', input: '#month-input', opener: '#month-open', popup: '[data-slot=month-picker-calendar]', next: 'next year', today: '2025', typed: '2023-03', heading: '2023', selected: '[aria-selected=true]' },
];

for (const { name, input, opener, popup, next, today, typed, heading, selected } of REOPEN) {
  test(`the ${name} picker reopens on its value, or on today without one`, async ({ page }) => {
    const dialog = page.locator(popup);
    // A click on a button does not focus it in every browser, so Esc reaches the
    // popup through the focus it moves in after opening.
    const open = async () => {
      await page.locator(opener).click();
      await expect(dialog).toBeVisible();
      await expect.poll(() => focusInside(page, popup)).not.toBeNull();
    };
    const leave = async () => {
      await dialog.getByRole('button', { name: next }).click();
      await dialog.getByRole('button', { name: next }).click();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    };

    await open();
    await expect(dialog.locator('h2')).toHaveText(today);
    await leave();
    await open();
    await expect(dialog.locator('h2')).toHaveText(today);
    await expect(dialog.locator('[aria-current]')).toBeFocused();
    await page.keyboard.press('Escape');

    await page.locator(input).fill(typed);
    await page.locator(input).press('Tab');
    await open();
    await expect(dialog.locator('h2')).toHaveText(heading);
    await leave();
    await open();
    await expect(dialog.locator('h2')).toHaveText(heading);
    await expect(dialog.locator(selected)).toBeFocused();
  });
}

test('a day picked with the mouse returns focus to the trigger', async ({ page }) => {
  await page.locator('#date-open').click();
  const popup = page.locator('[data-slot=date-picker-calendar]');
  await expect(popup).toBeVisible();
  // The picker moves focus in a step after it opens, which would take it back from the trigger after an earlier pick.
  await expect.poll(() => focusInside(page, '[data-slot=date-picker-calendar]')).not.toBeNull();
  await popup.getByText('20', { exact: true }).click();
  await expect(popup).toBeHidden();
  await expect(page.locator('#date-open')).toBeFocused();
});

test('a click outside an open picker keeps the focus it moved', async ({ page }) => {
  await page.locator('#date-open').click();
  await expect(page.locator('[data-slot=date-picker-calendar]')).toBeVisible();
  // The picker listens for a click outside from a step after it opens, and moves focus in after that.
  await expect.poll(() => focusInside(page, '[data-slot=date-picker-calendar]')).not.toBeNull();
  await page.locator('#after').click();
  await expect(page.locator('[data-slot=date-picker-calendar]')).toBeHidden();
  await expect(page.locator('#after')).toBeFocused();
});
