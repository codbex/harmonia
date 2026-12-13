import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

const bg = (page, id) => page.locator(`#${id}`).evaluate((el) => getComputedStyle(el).backgroundColor);
const activeId = (page) => page.evaluate(() => document.activeElement.id);

test('the list keeps its list items, so the ul is still announced as a list', async ({ page }) => {
  await gotoFixture(page, 'list');
  await expect(page.locator('#rows')).toHaveAttribute('role', 'list');
  const roles = await page.locator('#rows > li').evaluateAll((items) => items.map((item) => item.getAttribute('role')));
  expect(roles).toEqual([null, null, null, null, null]);
});

test('hovering the row control paints the row, hovering the action beside it does not', async ({ page }) => {
  await gotoFixture(page, 'list');
  const resting = await bg(page, 'with-action');

  await page.locator('#row-control').hover();
  await expect.poll(() => bg(page, 'with-action')).not.toBe(resting);

  await page.locator('#row-action').hover();
  await expect.poll(() => bg(page, 'with-action')).toBe(resting);
});

test('the row control fills the row, leaving only the action beside it', async ({ page }) => {
  await gotoFixture(page, 'list');
  const row = await page.locator('#with-action').boundingBox();
  const control = await page.locator('#row-control').boundingBox();
  const action = await page.locator('#row-action').boundingBox();

  // Inside the row's border, which on every row but the first is the divider
  // the list draws between items.
  const rowInner = await page.locator('#with-action').evaluate((el) => el.clientHeight);
  expect(control.height).toBe(rowInner);
  // Everything the action and the end inset do not take.
  expect(control.width).toBeGreaterThan(row.width - action.width - 20);
});

// Alpine leaves the x-if template in the row as a sibling after the control.
// It draws nothing, so it must not earn the row the inset an action gets, or
// the row ends in a strip that lights up but cannot be clicked.
test('a row gets its end inset only while the action behind an x-if is rendered', async ({ page }) => {
  await gotoFixture(page, 'list');
  const endPadding = () => page.locator('#conditional-row').evaluate((el) => getComputedStyle(el).paddingRight);
  const width = (id) => page.locator(`#${id}`).evaluate((el) => el.getBoundingClientRect().width);

  expect(await endPadding()).toBe('0px');
  expect(await width('conditional-control')).toBe(await width('conditional-row'));

  await page.evaluate(() => (window.Alpine.$data(document.querySelector('#conditional')).show = true));
  await expect.poll(endPadding).toBe('8px');
  expect(await width('conditional-control')).toBeLessThan(await width('conditional-row'));
});

test('Tab reaches the row control and then the action, and the row paints while the control has focus', async ({ page }) => {
  await gotoFixture(page, 'list');
  const resting = await bg(page, 'with-action');

  await page.keyboard.press('Tab');
  expect(await activeId(page)).toBe('row-control');
  await expect.poll(() => bg(page, 'with-action')).not.toBe(resting);

  await page.keyboard.press('Tab');
  expect(await activeId(page)).toBe('row-action');
});

test('aria-current paints the row, and the literal string false does not', async ({ page }) => {
  await gotoFixture(page, 'list');
  expect(await bg(page, 'current')).not.toBe(await bg(page, 'plain'));
  expect(await bg(page, 'not-current')).toBe(await bg(page, 'plain'));
});

test('a disabled row control is out of the tab order and never paints its row', async ({ page }) => {
  await gotoFixture(page, 'list');
  const resting = await bg(page, 'disabled');

  // The disabled control lets the pointer through, so the row takes the `pointerover`.
  // The row has no transition, so one read after it is final.
  await page.locator('#disabled').evaluate((el) => el.addEventListener('pointerover', () => (window.hovered = true), { once: true }));
  await page.locator('#disabled-control').hover({ force: true });
  await expect.poll(() => page.evaluate(() => window.hovered)).toBe(true);
  expect(await bg(page, 'disabled')).toBe(resting);

  await page.locator('#not-current-control').focus();
  await page.keyboard.press('Tab');
  expect(await activeId(page)).not.toBe('disabled-control');
});

test('the dividers stop at the last rendered row, even with an empty-state template after it', async ({ page }) => {
  await gotoFixture(page, 'list');
  const borders = (selector) => page.locator(selector).evaluateAll((items) => items.map((item) => getComputedStyle(item).borderBottomWidth));
  expect(await borders('#rendered > li')).toEqual(['1px', '1px', '0px']);

  await page.evaluate(() => {
    window.Alpine.$data(document.querySelector('#rendered')).items = [];
  });
  await expect.poll(() => borders('#rendered-empty')).toEqual(['0px']);
});
