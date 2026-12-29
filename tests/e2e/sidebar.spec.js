import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture } from './helpers.js';

// The menu action is positioned over the end of its menu button or nav, so the
// control has to keep its label clear of it. Only real CSS and layout show that.
function measure(page) {
  return page.evaluate(() => {
    const read = (id) => {
      const control = document.getElementById(id);
      const label = control.querySelector('span').getBoundingClientRect();
      const action = control.parentElement.querySelector('[data-slot=sidebar-menu-action]');
      return {
        paddingRight: parseFloat(getComputedStyle(control).paddingRight),
        width: control.getBoundingClientRect().width,
        labelRight: label.right,
        actionLeft: action?.getBoundingClientRect().left,
      };
    };
    return {
      withAction: read('with-action'),
      withoutAction: read('without-action'),
      navWithAction: read('nav-with-action'),
    };
  });
}

test('a menu button and a menu nav keep their label clear of the menu action', async ({ page }) => {
  await gotoFixture(page, 'sidebar');
  // The menu buttons move their padding from its default to their own, so both sides change at load.
  await animationsDone(page);
  const m = await measure(page);
  expect(m.withAction.paddingRight).toBeGreaterThan(m.withoutAction.paddingRight);
  expect(m.withAction.labelRight).toBeLessThanOrEqual(m.withAction.actionLeft);
  expect(m.navWithAction.paddingRight).toBeGreaterThan(m.withoutAction.paddingRight);
  expect(m.navWithAction.labelRight).toBeLessThanOrEqual(m.navWithAction.actionLeft);
});

test('a collapsed sidebar reserves no room for the hidden menu action', async ({ page }) => {
  await gotoFixture(page, 'sidebar');
  await page.evaluate(() => document.getElementById('sidebar').setAttribute('data-collapsed', 'true'));
  await animationsDone(page);
  const collapsed = await measure(page);
  expect(collapsed.withAction.width).toBe(collapsed.withoutAction.width);
  expect(collapsed.withAction.paddingRight).toBe(collapsed.withoutAction.paddingRight);

  await page.evaluate(() => document.getElementById('sidebar').setAttribute('data-collapsed', 'false'));
  await animationsDone(page);
  const expanded = await measure(page);
  expect(expanded.withAction.paddingRight).toBeGreaterThan(expanded.withoutAction.paddingRight);
  expect(expanded.withAction.labelRight).toBeLessThanOrEqual(expanded.withAction.actionLeft);
});

// A control and the menu action that follows it inside the same item.
function readRow(page, id) {
  return page.evaluate((id) => {
    const control = document.getElementById(id);
    const box = control.getBoundingClientRect();
    const action = [...control.parentElement.children].find((child) => child.matches('[data-slot=sidebar-menu-action]'));
    const actionBox = action?.getBoundingClientRect();
    return {
      paddingRight: parseFloat(getComputedStyle(control).paddingRight),
      heightRem: box.height / parseFloat(getComputedStyle(document.documentElement).fontSize),
      centerY: (box.top + box.bottom) / 2,
      labelRight: control.querySelector('span').getBoundingClientRect().right,
      color: getComputedStyle(control).color,
      action: action && {
        left: actionBox.left,
        centerY: (actionBox.top + actionBox.bottom) / 2,
        color: getComputedStyle(action).color,
        opacity: getComputedStyle(action).opacity,
      },
    };
  }, id);
}

test('a button in a sub menu keeps its label clear of its menu action, and the button above the sub menu reserves nothing', async ({ page }) => {
  await gotoFixture(page, 'sidebar');
  await animationsDone(page);
  const sub = await readRow(page, 'sub-with-action');
  const plainSub = await readRow(page, 'sub-plain');
  expect(sub.paddingRight).toBeGreaterThan(plainSub.paddingRight);
  expect(sub.labelRight).toBeLessThanOrEqual(sub.action.left);

  const above = await readRow(page, 'above-sub-actions');
  const plain = await readRow(page, 'without-action');
  expect(above.paddingRight).toBe(plain.paddingRight);
});

// The item is taller than its button once a sub menu is shown below it, so an
// action centered in the item would leave the button's row.
test('a menu action stays on the row of its button', async ({ page }) => {
  await gotoFixture(page, 'sidebar');
  await animationsDone(page);
  for (const id of ['with-action', 'with-sub', 'lg-with-sub', 'sub-with-action']) {
    const row = await readRow(page, id);
    expect(Math.abs(row.action.centerY - row.centerY), id).toBeLessThanOrEqual(0.5);
  }
});

test('a menu action in a sub menu takes the color of its active button', async ({ page }) => {
  await gotoFixture(page, 'sidebar');
  const active = await readRow(page, 'sub-with-action');
  const idle = await readRow(page, 'sub-autohide');
  expect(active.action.color).toBe(active.color);
  expect(active.action.color).not.toBe(idle.action.color);
});

test('an autohidden menu action in a sub menu shows while its own item is hovered', async ({ page }) => {
  await gotoFixture(page, 'sidebar');
  // The action is only hidden for a fine pointer, which stays visible on touch.
  test.skip(!(await page.evaluate(() => matchMedia('(pointer: fine)').matches)), 'needs a fine pointer');

  // The page takes the pointer after `hover()` returns. Its hover styles apply with the
  // `pointerover` event, and the action's opacity has no transition, so one read after it is final.
  const above = page.locator('#above-sub-actions');
  await above.evaluate((el) => el.addEventListener('pointerover', () => (window.hovered = true), { once: true }));
  await above.hover();
  await expect.poll(() => page.evaluate(() => window.hovered)).toBe(true);
  expect((await readRow(page, 'sub-autohide')).action.opacity).toBe('0');

  await page.locator('#sub-autohide').hover();
  await expect.poll(async () => (await readRow(page, 'sub-autohide')).action.opacity).toBe('1');
});

// The space between a group's label and the content below it, next to the
// space between the menu's items.
function readGroup(page, id) {
  return page.evaluate((id) => {
    const group = document.getElementById(id);
    const label = group.querySelector('[data-slot=sidebar-group-label]').getBoundingClientRect();
    const content = group.querySelector('[data-slot=sidebar-group-content]').firstElementChild.getBoundingClientRect();
    const items = [...group.querySelectorAll('[data-slot=sidebar-menu-item]')].map((item) => item.getBoundingClientRect());
    return {
      labelGap: content.top - label.bottom,
      itemGap: items.length > 1 ? items[1].top - items[0].bottom : undefined,
      contentOffset: content.top - group.getBoundingClientRect().top - parseFloat(getComputedStyle(group).paddingTop),
    };
  }, id);
}

test('a group label sits one menu gap above a menu, and right on a tree', async ({ page }) => {
  await gotoFixture(page, 'sidebar');
  await animationsDone(page);
  for (const id of ['collapsable-group', 'plain-group']) {
    const group = await readGroup(page, id);
    expect(group.itemGap, id).toBeGreaterThan(0);
    expect(group.labelGap, id).toBeCloseTo(group.itemGap, 2);
  }
  expect((await readGroup(page, 'tree-group')).labelGap).toBeCloseTo(0, 2);

  // A collapsed sidebar hides the labels, so no gap is left above the menu.
  await page.evaluate(() => document.getElementById('labelled').setAttribute('data-collapsed', 'true'));
  await animationsDone(page);
  expect((await readGroup(page, 'plain-group')).contentOffset).toBeCloseTo(0, 2);
});

test('a button in a sub menu takes its height from its size', async ({ page }) => {
  await gotoFixture(page, 'sidebar');
  await expect.poll(async () => (await readRow(page, 'sub-plain')).heightRem).toBe(2);
  await expect.poll(async () => (await readRow(page, 'sub-sm')).heightRem).toBe(1.75);
  await expect.poll(async () => (await readRow(page, 'sub-lg')).heightRem).toBe(3);
});

// The menu items are tab stops of their own, and the content is one all the
// same. Firefox stops on such an area by itself, and a focus trap around the
// sidebar only passes Tab through a stop it knows.
test('a content that scrolls is a tab stop ahead of its menu, and the arrow keys scroll it', async ({ page }) => {
  await gotoFixture(page, 'sidebar');
  const content = page.locator('#scroll-content');
  await expect(content).toHaveAttribute('tabindex', '0');
  await expect(content).toHaveAttribute('role', 'group');

  await page.locator('#scroll-before').focus();
  await page.keyboard.press('Tab');
  await expect(content).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => content.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

  await page.keyboard.press('Tab');
  await expect(page.locator('#scroll-item-1')).toBeFocused();
});

test('a content that fits is not a tab stop, until a sub menu that opens makes it scroll', async ({ page }) => {
  await gotoFixture(page, 'sidebar');
  // The content above this one is a tab stop by then, so this one was looked at too.
  await expect(page.locator('#scroll-content')).toHaveAttribute('tabindex', '0');
  const content = page.locator('#fits-content');
  const parent = page.locator('#fits-parent');
  await expect(content).not.toHaveAttribute('tabindex');

  await page.locator('#scroll-after').focus();
  await page.keyboard.press('Tab');
  await expect(parent).toBeFocused();

  await parent.click();
  await expect(parent).toHaveAttribute('aria-expanded', 'true');
  await expect(content).toHaveAttribute('tabindex', '0');

  await parent.click();
  await expect(parent).toHaveAttribute('aria-expanded', 'false');
  await expect(content).not.toHaveAttribute('tabindex');
});

test("a focused content draws its ring along its inside edge, in the sidebar's ring color", async ({ page }) => {
  await gotoFixture(page, 'sidebar');
  const content = page.locator('#scroll-content');
  await expect(content).toHaveAttribute('tabindex', '0');
  await expect(content).toHaveCSS('outline-style', 'none');

  await page.locator('#scroll-before').focus();
  await page.keyboard.press('Tab');
  await expect(content).toBeFocused();
  await expect(content).toHaveCSS('outline-style', 'solid');
  await expect(content).toHaveCSS('outline-width', '3px');
  await expect(content).toHaveCSS('outline-offset', '-3px');
  // The color the sidebar's own controls draw their ring in.
  const ring = await page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--sidebar-ring)';
    document.body.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  await expect(content).toHaveCSS('outline-color', ring);
});
