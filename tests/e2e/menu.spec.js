import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture, nextTick } from './helpers.js';

const activeId = (page) => page.evaluate(() => document.activeElement.id);

// The menu takes focus in the step that opens it, and listens for picks and
// outside clicks a nextTick later.
async function openMenu(page, trigger = '#trigger', menu = '#menu') {
  await page.locator(trigger).click();
  await expect(page.locator(menu)).toBeVisible();
  await expect(page.locator(`${menu}:focus-within`)).toHaveCount(1);
  await nextTick(page);
}

// A close is synchronous, so a menu read as open right after the action stayed open.
async function expectOpen(page, opener, menu) {
  await expect(page.locator(opener)).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator(menu)).not.toHaveClass(/opacity-0/);
}

test('the menu opens below its trigger, positioned by real floating-ui', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await openMenu(page);
  await expect(page.locator('#trigger')).toHaveAttribute('aria-expanded', 'true');
  await animationsDone(page.locator('#menu'));
  const trigger = await page.locator('#trigger').boundingBox();
  const menu = await page.locator('#menu').boundingBox();
  expect(menu.y).toBeGreaterThanOrEqual(trigger.y + trigger.height);
  expect(menu.y).toBeLessThan(trigger.y + trigger.height + 16);
});

test('a menu near the bottom edge flips above its trigger and stays in the viewport', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await openMenu(page, '#pinned-trigger', '#pinned-menu');
  await animationsDone(page.locator('#pinned-menu'));
  const trigger = await page.locator('#pinned-trigger').boundingBox();
  const menu = await page.locator('#pinned-menu').boundingBox();
  const viewport = page.viewportSize();
  expect(menu.y + menu.height).toBeLessThanOrEqual(trigger.y + 1);
  expect(menu.y).toBeGreaterThanOrEqual(0);
  expect(menu.x).toBeGreaterThanOrEqual(0);
  expect(menu.x + menu.width).toBeLessThanOrEqual(viewport.width + 1);
});

test('arrow keys walk real focus through the items and wrap around', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await openMenu(page);
  const order = ['item-away', 'item-sub', 'item-invite', 'item-logout'];
  for (const id of order) {
    await page.keyboard.press('ArrowDown');
    expect(await activeId(page)).toBe(id);
  }
  await page.keyboard.press('ArrowDown');
  expect(await activeId(page)).toBe(order[0]);
  await page.keyboard.press('ArrowUp');
  expect(await activeId(page)).toBe(order[order.length - 1]);
});

// The Escape stops at the menu, so a dialog or sheet listening for Escape on
// the window stays open. Once the menu is closed, Escape is the page's again.
test('Escape closes the menu and returns focus to the trigger', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await page.evaluate(() => {
    window.escapesOnWindow = 0;
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') window.escapesOnWindow++;
    });
  });
  const escapesOnWindow = () => page.evaluate(() => window.escapesOnWindow);

  await openMenu(page);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu')).toBeHidden();
  expect(await activeId(page)).toBe('trigger');
  expect(await escapesOnWindow()).toBe(0);

  await page.keyboard.press('Escape');
  expect(await escapesOnWindow()).toBe(1);
});

test('clicking outside dismisses the menu', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await openMenu(page);
  await page.mouse.click(400, 400);
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#trigger')).toHaveAttribute('aria-expanded', 'false');
});

test('ArrowRight opens the submenu beside its item and ArrowLeft closes it back', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await openMenu(page);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown'); // item-sub
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#submenu')).toBeVisible();
  await expect(page.locator('#sub-15')).toBeFocused();
  // The keys arrive while the menu is still scaling in, so the submenu is first placed inside
  // the menu's box and has to move beside its item once the menu settles. The item scales with
  // the menu too, so both boxes are read after the menu's own transition.
  await animationsDone(page.locator('#menu'));
  const item = await page.locator('#item-sub').boundingBox();
  const submenu = await page.locator('#submenu').boundingBox();
  expect(submenu.x).toBeGreaterThanOrEqual(item.x + item.width - 8);

  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#submenu')).toBeHidden();
  expect(await activeId(page)).toBe('item-sub');
});

// Focus left on a picked item is lost once the menu hides, so a pick hands it back to the trigger.
test('picking an item with the mouse hands focus back to the trigger', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await openMenu(page, '#pick-trigger', '#pick-menu');
  await page.locator('#pick-copy').click();
  await expect(page.locator('#pick-menu')).toBeHidden();
  expect(await activeId(page)).toBe('pick-trigger');
});

test('picking an item with Enter hands focus back to the trigger', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await page.locator('#pick-trigger').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#pick-menu')).toBeVisible();
  await expect(page.locator('#pick-menu:focus-within')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('#pick-menu')).toBeHidden();
  expect(await activeId(page)).toBe('pick-trigger');
});

test('picking an item of a submenu hands focus back to the trigger', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await openMenu(page, '#pick-trigger', '#pick-menu');
  await page.locator('#pick-sub').hover();
  await expect(page.locator('#pick-submenu')).toBeVisible();
  await page.locator('#pick-archive').click();
  await expect(page.locator('#pick-menu')).toBeHidden();
  await expect(page.locator('#pick-trigger')).toBeFocused();
});

// A dialog hands focus back to whatever had it when it opened, so the trigger must have it before the item's own click handler opens the dialog.
test('a dialog that an item opens takes focus and hands it back to the trigger', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await openMenu(page, '#pick-trigger', '#pick-menu');
  await page.locator('#pick-rename').click();
  await expect(page.locator('#pick-dialog-close')).toBeFocused();
  await page.locator('#pick-dialog-close').click();
  await expect(page.locator('#pick-trigger')).toBeFocused();
});

test('a click on the opener of a submenu opens it and keeps the menu open', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await openMenu(page, '#pick-trigger', '#pick-menu');
  await page.locator('#pick-sub-label').click();
  await expectOpen(page, '#pick-trigger', '#pick-menu');
  await expect(page.locator('#pick-submenu')).toBeVisible();
});

// The area of a context menu often cannot take focus, so the menu hands it back to the element it was opened on.
test('a context menu opened from the keyboard hands focus back to the element it was opened on', async ({ page }) => {
  await gotoFixture(page, 'menu');
  const button = page.locator('#context-button');
  for (const key of ['Enter', 'Escape']) {
    await button.focus();
    // Shift+F10 and the context menu key send this event to the focused element.
    await button.dispatchEvent('contextmenu');
    await expect(page.locator('#context-menu')).toBeVisible();
    await expect(page.locator('#context-menu:focus-within')).toHaveCount(1);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press(key);
    await expect(page.locator('#context-menu')).toBeHidden();
    expect(await activeId(page), key).toBe('context-button');
  }
});

// Alpine's nextTick is a timer, and Chromium handles input queued before it.
// So a key pressed with no wait reaches a menu only if the menu takes focus and listens in the step that opens it.
test('a key pressed right after the menu opens reaches it', async ({ page }) => {
  await gotoFixture(page, 'menu');
  for (let round = 0; round < 5; round++) {
    await page.locator('#trigger').click();
    await page.keyboard.press('Escape');
    await expect(page.locator('#menu')).toBeHidden();
    await expect(page.locator('#trigger')).toBeFocused();
  }
  await page.locator('#trigger').click();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#item-away')).toBeFocused();
});

// Keys queued behind the key that opened the menu are the ones Chromium handles before a timer.
test('Enter pressed right after the menu opens picks the item and closes the menu', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await page.evaluate(() => document.getElementById('pick-copy').addEventListener('click', () => (window.copied = true)));
  await page.locator('#pick-trigger').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('#pick-menu')).toBeHidden();
  await expect(page.locator('#pick-trigger')).toBeFocused();
  expect(await page.evaluate(() => window.copied)).toBe(true);
});

test('a submenu answers a key pressed right after it opens or closes', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await openMenu(page);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#item-sub')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#sub-30')).toBeFocused();
  await page.keyboard.press('Escape');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#item-invite')).toBeFocused();
  await expect(page.locator('#submenu')).toBeHidden();
});

// The pick closes the menu above too, which has not yet listened for picks on its own.
test('a pick by key in a submenu right after the menu opens closes every menu', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await page.evaluate(() => {
    window.picks = 0;
    document.getElementById('sub-15').addEventListener('click', () => window.picks++);
  });
  for (let round = 1; round <= 5; round++) {
    await page.locator('#trigger').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(page.locator('#menu')).toBeHidden();
    await expect(page.locator('#trigger')).toBeFocused();
    expect(await page.evaluate(() => window.picks)).toBe(round);
  }
});

test('a context menu closes on an Escape pressed right after it opens', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium sends a contextmenu event for a scripted Shift+F10');
  await gotoFixture(page, 'menu');
  await page.locator('#context-button').focus();
  await page.keyboard.press('Shift+F10');
  await page.keyboard.press('Escape');
  await expect(page.locator('#context-menu')).toBeHidden();
  await expect(page.locator('#context-button')).toBeFocused();
});

// Enter and Space stand for a click, so they leave a menu with data-innerclicks open too.
test('a checkbox item in a menu with data-innerclicks can be toggled twice from the keyboard', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await page.locator('#view-trigger').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#view-menu')).toBeVisible();
  await expect(page.locator('#view-menu:focus-within')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press(' ');
  await expect(page.locator('#view-grid')).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Enter');
  await expect(page.locator('#view-grid')).toHaveAttribute('aria-checked', 'false');
  // The item sends its `change` event in a nextTick.
  await nextTick(page);
  await expectOpen(page, '#view-trigger', '#view-menu');
  expect(await activeId(page)).toBe('view-grid');
});

// The key bubbles from the item through the submenu's opener, which must not take it as its own and reopen the submenu on its first item.
test('an item of a submenu with data-innerclicks keeps focus and its submenu open from the keyboard', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await page.locator('#view-trigger').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#view-menu')).toBeVisible();
  await expect(page.locator('#view-menu:focus-within')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#view-panels-menu')).toBeVisible();
  await expect(page.locator('#view-panels-menu:focus-within')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  for (const checked of ['true', 'false']) {
    await page.keyboard.press('Enter');
    await expect(page.locator('#view-history')).toHaveAttribute('aria-checked', checked);
    await nextTick(page);
    expect(await activeId(page)).toBe('view-history');
    await expectOpen(page, '#view-panels', '#view-panels-menu');
  }
});

// Each menu keeps its own data-innerclicks, so the View menu stays open while its Zoom submenu, which has none, closes on a pick.
test('a pick in a submenu without data-innerclicks closes only that submenu', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await page.locator('#view-trigger').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#view-menu')).toBeVisible();
  await expect(page.locator('#view-menu:focus-within')).toHaveCount(1);
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#view-zoom-menu')).toBeVisible();
  await expect(page.locator('#view-zoom-menu:focus-within')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(page.locator('#view-zoom-menu')).toBeHidden();
  await expect(page.locator('#view-menu')).toBeVisible();
  // Focus goes to the item that opens the closed submenu, as Left does.
  expect(await activeId(page)).toBe('view-zoom');
  await expect(page.locator('#view-zoom')).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#view-zoom-menu')).toBeVisible();

  await page.locator('#view-fit').click();
  await expect(page.locator('#view-zoom-menu')).toBeHidden();
  await expect(page.locator('#view-menu')).toBeVisible();
});

// A submenu with data-innerclicks lives inside the menu above it, so that menu stays open too, whatever its own setting.
test('a submenu with data-innerclicks stays open inside a menu without it', async ({ page }) => {
  await gotoFixture(page, 'menu');
  await openMenu(page, '#format-trigger', '#format-menu');
  await page.locator('#format-text').hover();
  await expect(page.locator('#format-text-menu')).toBeVisible();
  await page.locator('#format-bold').click();
  await expect(page.locator('#format-bold')).toHaveAttribute('aria-checked', 'true');
  await nextTick(page);
  await expectOpen(page, '#format-text', '#format-text-menu');
  await expectOpen(page, '#format-trigger', '#format-menu');

  await page.locator('#format-italic').hover();
  for (const checked of ['true', 'false']) {
    await page.keyboard.press('Enter');
    await expect(page.locator('#format-italic')).toHaveAttribute('aria-checked', checked);
    await nextTick(page);
    expect(await activeId(page)).toBe('format-italic');
    await expectOpen(page, '#format-text', '#format-text-menu');
    await expectOpen(page, '#format-trigger', '#format-menu');
  }
});

test('a menu bound to a point opens at the right-click point, positioned by real floating-ui', async ({ page }) => {
  await gotoFixture(page, 'menu');
  const region = await page.locator('#point-region').boundingBox();
  const x = region.x + 40;
  const y = region.y + 30;
  await page.mouse.click(x, y, { button: 'right' });
  const menu = page.locator('#point-menu');
  await expect(menu).toBeVisible();
  await expect(menu).toBeFocused();
  await animationsDone(menu);
  const box = await menu.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(x);
  expect(box.x).toBeLessThan(x + 16);
  expect(box.y).toBeGreaterThanOrEqual(y - 1);
  expect(box.y).toBeLessThan(y + 16);
  expect(await activeId(page)).toBe('point-menu');
});

test('a second right-click in the region moves the open point menu instead of closing it', async ({ page }) => {
  await gotoFixture(page, 'menu');
  const region = await page.locator('#point-region').boundingBox();
  await page.mouse.click(region.x + 40, region.y + 30, { button: 'right' });
  const menu = page.locator('#point-menu');
  await expect(menu).toBeVisible();
  await expect(menu).toBeFocused();
  // The open menu answers a click elsewhere a nextTick after it has taken focus.
  await nextTick(page);
  // Far to the right, clear of the open menu.
  const x = region.x + region.width - 240;
  const y = region.y + 60;
  await page.mouse.click(x, y, { button: 'right' });
  // The menu is placed asynchronously. A close would have been synchronous, inside the right-click.
  await expect(async () => {
    const box = await menu.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(x);
    expect(box.x).toBeLessThan(x + 16);
    expect(box.y).toBeGreaterThanOrEqual(y - 1);
    expect(box.y).toBeLessThan(y + 16);
  }).toPass();
  await expect(menu).not.toHaveClass(/opacity-0/);
});

test('a point menu closes on Escape and on an outside click', async ({ page }) => {
  await gotoFixture(page, 'menu');
  const region = await page.locator('#point-region').boundingBox();
  await page.mouse.click(region.x + 40, region.y + 30, { button: 'right' });
  const menu = page.locator('#point-menu');
  await expect(menu).toBeVisible();
  await expect(menu).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await page.mouse.click(region.x + 40, region.y + 30, { button: 'right' });
  await expect(menu).toBeVisible();
  await expect(menu).toBeFocused();
  // The open menu answers a click elsewhere a nextTick after it has taken focus.
  await nextTick(page);
  await page.mouse.click(region.x + region.width - 40, region.y + region.height - 10);
  await expect(menu).toBeHidden();
});
