import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

// Each part an author can give an id, the part that points at it, and the attribute it points with.
const parts = [
  { key: 'date', owner: '#date [data-slot=date-picker-calendar]', pointer: '#date [data-slot=date-picker-trigger]', attr: 'aria-controls' },
  { key: 'datetime', owner: '#datetime [data-slot=datetime-picker-calendar]', pointer: '#datetime [data-slot=datetime-picker-trigger]', attr: 'aria-controls' },
  { key: 'month', owner: '#month [data-slot=month-picker-calendar]', pointer: '#month [data-slot=month-picker-trigger]', attr: 'aria-controls' },
  { key: 'week', owner: '#week [data-slot=week-picker-calendar]', pointer: '#week [data-slot=week-picker-trigger]', attr: 'aria-controls' },
  { key: 'time', owner: '#time [data-slot=time-picker-popup]', pointer: '#time [data-slot=time-picker-input]', attr: 'aria-controls' },
  { key: 'popover', owner: '#popover [data-slot=popover]', pointer: '#popover [data-slot=button]', attr: 'aria-controls' },
  { key: 'tooltip', owner: '#tooltip [data-slot=tooltip]', pointer: '#tooltip [data-slot=button]', attr: 'aria-describedby' },
  { key: 'list', owner: '#select [data-slot=select-list]', pointer: '#select [data-slot=select-input]', attr: 'aria-controls' },
  { key: 'list', owner: '#select [data-slot=select-list]', pointer: '#select [data-slot=select-search-input]', attr: 'aria-controls' },
  { key: 'label', owner: '#select [data-slot=select-label]', pointer: '#select [data-slot=select-group]', attr: 'aria-labelledby' },
  { key: 'accordion', owner: '#accordion [data-slot=accordion-content]', pointer: '#accordion [data-slot=accordion-trigger]', attr: 'aria-controls' },
  { key: 'panel', owner: '#panel [data-slot=exp-panel-content]', pointer: '#panel [data-slot=exp-panel-trigger]', attr: 'aria-controls' },
  { key: 'activity', owner: '#activity [data-slot=activity-content]', pointer: '#activity [data-slot=activity-line]', attr: 'aria-controls' },
  { key: 'group', owner: '#sidebar [data-slot=sidebar-group-content]', pointer: '#sidebar [data-slot=sidebar-group-label]', attr: 'aria-controls' },
  { key: 'sub', owner: '#sidebar [data-slot=sidebar-menu-sub]', pointer: '#sidebar [data-slot=sidebar-menu-button]', attr: 'aria-controls' },
];

// The element the pointer's attribute names, looked up in the document, is the owner.
function pointsAtOwner(page, { owner, pointer, attr }) {
  return page.evaluate(
    ([owner, pointer, attr]) => {
      const id = document.querySelector(pointer).getAttribute(attr);
      return { id, resolves: !!id && document.getElementById(id) === document.querySelector(owner) };
    },
    [owner, pointer, attr]
  );
}

test.beforeEach(async ({ page }) => {
  await gotoFixture(page, 'author-ids');
});

for (const part of parts) {
  test(`${part.pointer} follows a bound id on ${part.owner}`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));

    // Without an id of the author's, the component's own id links the two.
    expect((await pointsAtOwner(page, part)).resolves).toBe(true);

    await page.locator('#name').click();
    await expect.poll(() => pointsAtOwner(page, part)).toEqual({ id: await page.evaluate((key) => window.Alpine.$data(document.body).ids[key], part.key), resolves: true });

    // Back to no id: the component's own id links them again.
    await page.locator('#unname').click();
    await expect.poll(async () => (await pointsAtOwner(page, part)).resolves).toBe(true);
    expect(errors).toEqual([]);
  });
}

// An id that is not a CSS identifier must not break the select, which reaches its list through it.
test('a select whose list carries an id that is not a CSS identifier opens and picks', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.locator('#name').click();
  await expect(page.locator('#select [data-slot=select-list]')).toHaveAttribute('id', '1st.list');
  await page.locator('#select [data-slot=select-input]').click();
  await expect(page.locator('#select [data-slot=select-search-input]')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => window.Alpine.$data(document.querySelector('#select')).v)).toBe('apple');
  expect(errors).toEqual([]);
});
