import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

const activeSlot = (page) => page.evaluate(() => document.activeElement.getAttribute('data-slot'));
const activeId = (page) => page.evaluate(() => document.activeElement.id);

test('an x-for list mounts with the roles and a single roving stop shared with the actions', async ({ page }) => {
  await gotoFixture(page, 'tabs');
  await expect(page.locator('#closable [data-slot=tab-list]')).toHaveAttribute('role', 'tablist');
  await expect(page.locator('#ct-1i')).toHaveAttribute('role', 'presentation');
  await expect(page.locator('#ct-2')).toHaveAttribute('role', 'tab');

  await expect(page.locator('#ct-2')).toHaveAttribute('tabindex', '0');
  await expect(page.locator('#ct-2i [data-slot=tab-action]')).toHaveAttribute('tabindex', '0');
  await expect(page.locator('#ct-1')).toHaveAttribute('tabindex', '-1');
  await expect(page.locator('#ct-1i [data-slot=tab-action]')).toHaveAttribute('tabindex', '-1');
});

test('Tab enters at the selected tab, reaches only its action, and moves on into the panel', async ({ page }) => {
  await gotoFixture(page, 'tabs');
  await page.keyboard.press('Tab');
  expect(await activeId(page)).toBe('ct-2');

  await page.keyboard.press('Tab');
  expect(await activeSlot(page)).toBe('tab-action');
  expect(await page.evaluate(() => document.activeElement.closest('[data-slot=tab-item]').id)).toBe('ct-2i');

  // The other tabs' actions hold tabindex -1, so the next stop is the panel.
  await page.keyboard.press('Tab');
  expect(await activeId(page)).toBe('ct-2c');
});

test('arrow keys move focus between tabs, also while an action has focus', async ({ page }) => {
  await gotoFixture(page, 'tabs');
  await page.locator('#ct-2').focus();
  await page.keyboard.press('ArrowRight');
  expect(await activeId(page)).toBe('ct-3');

  // From the now focused tab, Tab reaches its action, and an arrow from there
  // still navigates the list, wrapping around the end.
  await page.keyboard.press('Tab');
  expect(await activeSlot(page)).toBe('tab-action');
  await page.keyboard.press('ArrowRight');
  expect(await activeId(page)).toBe('ct-1');
});

test('a close action removes its tab without selecting it, and closing the selected tab hands the stop on', async ({ page }) => {
  await gotoFixture(page, 'tabs');
  await page.locator('#ct-1i [data-slot=tab-action]').click();
  await expect(page.locator('#ct-1i')).toHaveCount(0);
  await expect(page.locator('#ct-2')).toHaveAttribute('aria-selected', 'true');

  await page.locator('#ct-2i [data-slot=tab-action]').click();
  await expect(page.locator('#ct-2i')).toHaveCount(0);
  await expect(page.locator('#ct-3')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#ct-3')).toHaveAttribute('tabindex', '0');
});

test('a click on the item padding beside the transparent button still selects the tab', async ({ page }) => {
  await gotoFixture(page, 'tabs');
  const box = await page.locator('#ct-1i').boundingBox();
  await page.mouse.click(box.x + 3, box.y + box.height / 2);
  await expect(page.locator('#ct-1')).toHaveAttribute('aria-selected', 'true');
});

test('selection really renders on the item through the inner button aria-selected', async ({ page }) => {
  await gotoFixture(page, 'tabs');
  const shadow = (id) => page.locator(id).evaluate((el) => getComputedStyle(el).boxShadow);

  // The docked underline is an inset shadow drawn by the item's has- selector.
  expect(await shadow('#ct-2i')).not.toBe('none');
  expect(await shadow('#ct-1i')).toBe('none');

  await page.locator('#ct-1').click();
  await expect.poll(() => shadow('#ct-1i')).not.toBe('none');
  await expect.poll(() => shadow('#ct-2i')).toBe('none');
});

test('hovering an action applies the item hover surface, so the whole tab lights up', async ({ page }) => {
  await gotoFixture(page, 'tabs');
  const item = page.locator('#fl-1i');
  const background = () => item.evaluate((el) => getComputedStyle(el).backgroundColor);

  const resting = await background();
  await page.locator('#fl-1i [data-slot=tab-action]').hover();
  // Assert the computed style; el.matches(':hover') stays false under
  // automation even when the hover styles really apply.
  await expect.poll(background).not.toBe(resting);
});

test('a mixed list gates actions with x-if, and a late action adopts the current stop', async ({ page }) => {
  await gotoFixture(page, 'tabs');
  await expect(page.locator('#mx-1i [data-slot=tab-action]')).toHaveCount(0);
  await expect(page.locator('#mx-2i [data-slot=tab-action]')).toHaveCount(1);

  // An item without actions renders exactly like one with them.
  const bare = await page.locator('#mx-1i').boundingBox();
  const closable = await page.locator('#mx-2i').boundingBox();
  expect(Math.abs(bare.height - closable.height)).toBeLessThan(1);

  // mx-1 is selected and holds the stop, so the action mounting into its item
  // long after the stop settled must pick it up on its own.
  await page.locator('#make-closable').click();
  const action = page.locator('#mx-1i [data-slot=tab-action]');
  await action.waitFor({ state: 'attached' });
  await expect(action).toHaveAttribute('tabindex', '0');
});

test('the transparent and clear variants replace the bar background whatever the stylesheet order', async ({ page }) => {
  await gotoFixture(page, 'tabs');
  const background = (selector) => page.locator(selector).evaluate((el) => getComputedStyle(el).backgroundColor);
  const surface = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);

  const standard = await background('#bar-default');
  expect(await background('#bar-transparent')).toBe('rgba(0, 0, 0, 0)');
  expect(await background('#bar-clear')).toBe(surface);
  expect(standard).not.toBe('rgba(0, 0, 0, 0)');
  expect(standard).not.toBe(surface);
});

test('a small count badge keeps a floating tab at its height and renders one digit as a circle', async ({ page }) => {
  await gotoFixture(page, 'tabs');
  // The items of one bar stretch to the tallest, so the comparison is between
  // two bars, one whose tab holds a count and one whose tab does not.
  await expect(async () => {
    const plain = await page.locator('#bar-plain').boundingBox();
    const counted = await page.locator('#bar-count').boundingBox();
    expect(Math.abs(plain.height - counted.height)).toBeLessThan(1);
  }).toPass();

  await expect(async () => {
    const badge = await page.locator('#bar-count [data-slot=badge]').boundingBox();
    expect(Math.abs(badge.width - badge.height)).toBeLessThan(1);
  }).toPass();
});

test('a small count badge fits inside a tab of the small docked bar', async ({ page }) => {
  await gotoFixture(page, 'tabs');
  const fit = () =>
    page.locator('#bar-count-sm').evaluate((bar) => {
      const item = bar.querySelector('[data-slot=tab-item]').getBoundingClientRect();
      const badge = bar.querySelector('[data-slot=badge]').getBoundingClientRect();
      const list = bar.querySelector('[data-slot=tab-list]');
      return { inside: badge.top >= item.top && badge.bottom <= item.bottom, scrolls: list.scrollHeight > list.clientHeight };
    });
  await expect.poll(fit).toEqual({ inside: true, scrolls: false });
});

// The docked bar draws its line under the list, so the fade would paint over it.
// The overlay repeats the line and a mask on the overlay fades both together.
test('the fade of an overflowing docked list repeats the line of its bar, and a floating list has no line', async ({ page }) => {
  await gotoFixture(page, 'tabs');
  const docked = await page.locator('#overflow').evaluate((root) => {
    const overlay = getComputedStyle(root.querySelector('[data-slot=tab-list]'), '::before');
    return { line: overlay.boxShadow, bar: getComputedStyle(root.querySelector('[data-slot=tab-bar]')).boxShadow, mask: overlay.maskImage };
  });
  expect(docked.line).toContain('inset');
  expect(docked.line).toBe(docked.bar);
  expect(docked.mask).toContain('linear-gradient');

  const floating = await page.locator('#floating [data-slot=tab-list]').evaluate((list) => getComputedStyle(list, '::before').boxShadow);
  expect(floating).not.toContain('inset');
});

test('a vertical list that overflows keeps its tabs at full height and the selected tab in view', async ({ page }) => {
  await gotoFixture(page, 'tabs');
  await expect(async () => {
    const fitting = (await page.locator('#vertical-fit [data-slot=tab-item]').first().boundingBox()).height;
    const state = await page.locator('#vertical-overflow [data-slot=tab-list]').evaluate((list) => {
      const box = list.getBoundingClientRect();
      const selected = list.querySelector('[aria-selected=true]').closest('[data-slot=tab-item]').getBoundingClientRect();
      return {
        overflows: list.scrollHeight > list.clientHeight,
        heights: [...list.querySelectorAll('[data-slot=tab-item]')].map((item) => item.getBoundingClientRect().height),
        inView: selected.top >= box.top - 1 && selected.bottom <= box.bottom + 1,
      };
    });
    expect(state.overflows).toBe(true);
    expect(state.heights).toHaveLength(10);
    for (const height of state.heights) expect(Math.abs(height - fitting)).toBeLessThan(1);
    expect(state.inView).toBe(true);
  }).toPass();
});

test('a tab list keeps its left-to-right layout inside a right-to-left block', async ({ page }) => {
  await gotoFixture(page, 'tabs');
  const list = page.locator('#rtl [data-slot=tab-list]');
  const fades = () => list.evaluate((el) => ({ start: getComputedStyle(el, '::before').opacity, end: getComputedStyle(el, '::after').opacity }));
  // The overlays let the pointer through, so they are made hit-testable to find where each is drawn.
  await page.addStyleTag({ content: '#rtl [data-slot=tab-list]::before, #rtl [data-slot=tab-list]::after { pointer-events: auto !important; }' });
  const overlays = () =>
    list.evaluate((el) => {
      // elementFromPoint only answers inside the viewport, and this block lies below it.
      el.scrollIntoView();
      const box = el.getBoundingClientRect();
      const y = box.y + box.height / 2;
      return { left: document.elementFromPoint(box.left + 3, y) === el, right: document.elementFromPoint(box.right - 3, y) === el };
    });

  const lefts = await list.evaluate((el) => [...el.querySelectorAll('[data-slot=tab-item]')].slice(0, 2).map((item) => item.getBoundingClientRect().left));
  expect(lefts[0]).toBeLessThan(lefts[1]);
  // The first tab is selected, so the list opens at its start, on the left.
  expect(await list.evaluate((el) => el.scrollLeft)).toBe(0);
  await expect.poll(fades).toEqual({ start: '0', end: '1' });
  expect((await overlays()).right).toBe(true);

  await list.evaluate((el) => (el.scrollLeft = el.scrollWidth - el.clientWidth));
  await expect.poll(fades).toEqual({ start: '1', end: '0' });
  expect((await overlays()).left).toBe(true);
});

test('an overflowing list fades its hidden edge and opens scrolled to the selected tab', async ({ page }) => {
  await gotoFixture(page, 'tabs');
  const list = page.locator('#overflow [data-slot=tab-list]');
  await expect.poll(() => list.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  // Scrolled away from the start, so the start edge fades.
  await expect.poll(() => list.evaluate((el) => getComputedStyle(el, '::before').opacity)).toBe('1');
});
