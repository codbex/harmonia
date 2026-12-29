import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

const activeId = (page) => page.evaluate(() => document.activeElement.id);

test.beforeEach(async ({ page }) => {
  await gotoFixture(page, 'scroll-area');
});

// Whether an area scrolls is a matter of real layout, and which element takes Tab is the browser's call.
test('an area that overflows is a tab stop, and the arrow keys scroll it', async ({ page }) => {
  const tall = page.locator('#tall');
  await expect(tall).toHaveAttribute('tabindex', '0');

  await page.locator('#before-tall').focus();
  await page.keyboard.press('Tab');
  await expect(tall).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => tall.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
});

test('an area that overflows sideways is a tab stop, and the arrow keys scroll it', async ({ page }) => {
  const wide = page.locator('#wide');
  await expect(wide).toHaveAttribute('tabindex', '0');

  await page.locator('#more').focus();
  await page.keyboard.press('Tab');
  await expect(wide).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => wide.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
});

test('an area whose content fits is not a tab stop', async ({ page }) => {
  // The area above this one is a tab stop by then, so this one was looked at too.
  await expect(page.locator('#tall')).toHaveAttribute('tabindex', '0');
  await expect(page.locator('#fits')).not.toHaveAttribute('tabindex');

  await page.locator('#before-fits').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#after-fits')).toBeFocused();
});

test('the tab stop follows lines that come and go while the area keeps its size', async ({ page }) => {
  const tall = page.locator('#tall');
  await expect(tall).toHaveAttribute('tabindex', '0');
  const size = () => tall.evaluate((el) => [el.offsetWidth, el.offsetHeight]);
  const before = await size();

  await page.locator('#fewer').click();
  await expect(tall).not.toHaveAttribute('tabindex');
  expect(await size()).toEqual(before);

  await page.locator('#more').click();
  await expect(tall).toHaveAttribute('tabindex', '0');
});

// What the child holds changes no box the area watches, so every area is looked at again when Tab is pressed.
// Chromium and WebKit skip such an area on their own, and Firefox stops on it without giving it a `tabindex`.
test('Tab reaches an area whose content arrived inside a child of a fixed height, and passes it once the content left', async ({ page }) => {
  const area = page.locator('#outlet-area');
  await page.locator('#load-page').click();
  await expect(area.locator('p')).toHaveCount(30);

  await page.locator('#before-outlet').focus();
  await page.keyboard.press('Tab');
  await expect(area).toBeFocused();
  await expect(area).toHaveAttribute('tabindex', '0');

  await page.locator('#leave-page').click();
  await expect(area.locator('p')).toHaveCount(0);
  await page.locator('#before-outlet').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#outlet-link')).toBeFocused();
  await expect(area).not.toHaveAttribute('tabindex');
});

// WebKit reports one pixel of scroll room for content that fits while the page is zoomed.
test('on a zoomed page an area whose content fits is no tab stop, and one that scrolls still is', async ({ page }) => {
  await expect(page.locator('#tall')).toHaveAttribute('tabindex', '0');
  await page.evaluate(() => {
    document.documentElement.style.zoom = '1.1';
  });

  // The Tab press looks at every area again, so the zoomed sizes are the ones that count.
  await page.locator('#before-fits').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#after-fits')).toBeFocused();
  await expect(page.locator('#fits')).not.toHaveAttribute('tabindex');
  await expect(page.locator('#tall')).toHaveAttribute('tabindex', '0');
});

// Chromium leaves an area that holds a control out of the tab order on its own.
test('Tab goes to an area that holds a control, then to the control, then on', async ({ page }) => {
  await expect(page.locator('#controls')).toHaveAttribute('tabindex', '0');

  await page.locator('#after-fits').focus();
  const seen = [];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab');
    seen.push(await activeId(page));
  }
  expect(seen).toEqual(['controls', 'inner', 'after-controls']);
});

test('an area with data-orientation="horizontal" scrolls only sideways, is a tab stop, and the arrow keys scroll it', async ({ page }) => {
  const row = page.locator('#row');
  await expect(row).toHaveCSS('overflow-x', 'auto');
  await expect(row).toHaveCSS('overflow-y', 'hidden');
  await expect(row).toHaveAttribute('tabindex', '0');

  await page.locator('#before-row').focus();
  await page.keyboard.press('Tab');
  await expect(row).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
});

// No browser scrolls a hidden direction from the keyboard, so a stop there would have nothing to scroll.
test('an area whose only overflow is in the direction it does not scroll in is not a tab stop', async ({ page }) => {
  // The row above these areas is a tab stop by then, so these were looked at too.
  await expect(page.locator('#row')).toHaveAttribute('tabindex', '0');
  const rowCut = page.locator('#row-cut');
  const columnCut = page.locator('#column-cut');
  await expect(rowCut).toHaveCSS('overflow-y', 'hidden');
  await expect(columnCut).toHaveCSS('overflow-x', 'hidden');
  expect(await rowCut.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(1);
  expect(await columnCut.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(1);
  await expect(rowCut).not.toHaveAttribute('tabindex');
  await expect(columnCut).not.toHaveAttribute('tabindex');

  await page.locator('#before-row-cut').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#after-row-cut')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#after-column-cut')).toBeFocused();
});

test('an area follows a bound data-orientation that changes', async ({ page }) => {
  const area = page.locator('#switch');
  await expect(area).toHaveCSS('overflow-y', 'hidden');
  // The row above this area is a tab stop by then, so this one was looked at too.
  await expect(page.locator('#row')).toHaveAttribute('tabindex', '0');
  await expect(area).not.toHaveAttribute('tabindex');

  await page.locator('#scroll-both').click();
  await expect(area).not.toHaveAttribute('data-orientation');
  await expect(area).toHaveCSS('overflow-y', 'auto');

  await page.locator('#before-switch').focus();
  await page.keyboard.press('Tab');
  await expect(area).toBeFocused();
  await expect(area).toHaveAttribute('tabindex', '0');
});

test('a div is a group, a list keeps its own meaning and a role the user set is kept', async ({ page }) => {
  await expect(page.locator('#tall')).toHaveAttribute('role', 'group');
  await expect(page.locator('#list')).toHaveAttribute('tabindex', '0');
  await expect(page.locator('#list')).not.toHaveAttribute('role');
  await expect(page.locator('#log')).toHaveAttribute('tabindex', '0');
  await expect(page.locator('#log')).toHaveAttribute('role', 'log');
});

// Alpine runs the directives of an element in the order the page wrote them, and here the area comes first.
// The tile group sets its role only on an element that has none, so an area that had already made the element a group would take the list away from it and its tiles.
test('an area written ahead of a tile group on the same element leaves the group a list', async ({ page }) => {
  const tiles = page.locator('#tiles');
  await expect(tiles).toHaveAttribute('tabindex', '0');
  await expect(tiles).toHaveAttribute('role', 'list');
  await expect(tiles.locator('[data-slot=tile]').first()).toHaveAttribute('role', 'listitem');
});

test('a focused area draws its ring along its inside edge', async ({ page }) => {
  const tall = page.locator('#tall');
  await expect(tall).toHaveAttribute('tabindex', '0');
  await expect(tall).toHaveCSS('outline-style', 'none');

  await page.locator('#before-tall').focus();
  await page.keyboard.press('Tab');
  await expect(tall).toBeFocused();
  await expect(tall).toHaveCSS('outline-style', 'solid');
  await expect(tall).toHaveCSS('outline-width', '3px');
  await expect(tall).toHaveCSS('outline-offset', '-3px');
});

// The area sets no slot, so the content keeps its own, and the card's spacing, which reads the slot, holds.
test('a card content that is also a scroll area keeps its slot in either order, and the footer keeps its padding', async ({ page }) => {
  const padding = (id) => page.locator(`#${id} [data-slot=card-footer]`).evaluate((el) => getComputedStyle(el).paddingTop);
  const plain = await padding('card-plain');
  for (const order of ['after', 'before']) {
    await expect(page.locator(`#content-area-${order}`)).toHaveAttribute('data-slot', 'card-content');
    await expect(page.locator(`#content-area-${order}`)).toHaveAttribute('role', 'group');
    expect(await padding(`card-area-${order}`), order).toBe(plain);
  }
});

test('Tab reaches a card content that scrolls, the arrow keys scroll it, and Tab then goes on to the footer', async ({ page }) => {
  const content = page.locator('#content-area-after');
  await expect(content).toHaveAttribute('tabindex', '0');

  await page.locator('#before-card-area').focus();
  await page.keyboard.press('Tab');
  await expect(content).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => content.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await page.keyboard.press('Tab');
  await expect(page.locator('#card-area-footer')).toBeFocused();
});

// The focus ring is drawn along the content's inside edge, so it follows the corners the content takes from the card.
test('a card content that is also a scroll area takes the corners the page gave the card', async ({ page }) => {
  for (const [card, content] of [
    ['card-round', 'content-round'],
    ['card-square', 'content-square'],
  ]) {
    const radius = await page.locator(`#${card}`).evaluate((el) => getComputedStyle(el).borderBottomLeftRadius);
    await expect(page.locator(`#${content}`), card).toHaveCSS('border-bottom-left-radius', radius);
    await expect(page.locator(`#${content}`), card).toHaveCSS('border-bottom-right-radius', radius);
  }
  await expect(page.locator('#content-square')).toHaveCSS('border-bottom-left-radius', '0px');
  await expect(page.locator('#content-round')).not.toHaveCSS('border-bottom-left-radius', '0px');
});

// An element that scrolls through a class of its own gets a stop from the browser that the focus trap
// of the dialog does not know, so Tab would go back to the close button and never reach the footer.
test('Tab passes through an area inside a dialog, from the close button to the footer', async ({ page }) => {
  await page.locator('#dialog-opener').click();
  // The dialog opens on its first button, never on the area.
  await expect(page.locator('#dialog-close')).toBeFocused();
  await expect(page.locator('#dialog-area')).toHaveAttribute('tabindex', '0');

  const seen = [];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab');
    seen.push(await activeId(page));
  }
  expect(seen).toEqual(['dialog-area', 'dialog-accept', 'dialog-close']);

  await page.keyboard.press('Shift+Tab');
  expect(await activeId(page)).toBe('dialog-accept');
});

// The area gets its stop only once it has been laid out, so it is no stop yet when the dialog opens the first time.
// It still is one when the dialog opens again before the area lost its box.
test('a dialog that holds only an area opens on the dialog, also when it is reopened while it fades out, and Tab reaches the area', async ({ page }) => {
  await page.locator('#read-opener').click();
  await expect(page.locator('#read-dialog')).toBeFocused();
  const area = page.locator('#read-area');
  await expect(area).toHaveAttribute('tabindex', '0');

  await page.keyboard.press('Escape');
  // Reopen immediately, before the fade-out transition finishes.
  await page.locator('#read-opener').click();
  await expect(page.locator('#read-overlay')).toHaveCSS('opacity', '1');
  await expect(area).toHaveAttribute('tabindex', '0');
  await expect(page.locator('#read-dialog')).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(area).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => area.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

  // It is the only stop, so Tab stays on it.
  await page.keyboard.press('Tab');
  await expect(area).toBeFocused();
});

// The area gets its stop only once it has been laid out. By the tab order alone a sheet would open on its
// button the first time, and on the area before it when it opens again before the area lost its box.
test('a sheet never opens on an area, also when it is reopened while it fades out, and Tab passes through the area', async ({ page }) => {
  await page.locator('#sheet-opener').click();
  await expect(page.locator('#sheet-done')).toBeFocused();
  await expect(page.locator('#sheet-area')).toHaveAttribute('tabindex', '0');

  await page.keyboard.press('Escape');
  // Reopen immediately, before the fade-out transition finishes.
  await page.locator('#sheet-opener').click();
  await expect(page.locator('#sheet-overlay')).toHaveCSS('opacity', '1');
  await expect(page.locator('#sheet-area')).toHaveAttribute('tabindex', '0');
  await expect(page.locator('#sheet-done')).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(page.locator('#sheet-area')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#sheet-done')).toBeFocused();
});
