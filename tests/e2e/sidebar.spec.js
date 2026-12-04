import { expect, test } from '@playwright/test';
import { gotoFixture, settle } from './helpers.js';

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
  await settle(page);
  const m = await measure(page);
  expect(m.withAction.paddingRight).toBeGreaterThan(m.withoutAction.paddingRight);
  expect(m.withAction.labelRight).toBeLessThanOrEqual(m.withAction.actionLeft);
  expect(m.navWithAction.paddingRight).toBeGreaterThan(m.withoutAction.paddingRight);
  expect(m.navWithAction.labelRight).toBeLessThanOrEqual(m.navWithAction.actionLeft);
});

test('a collapsed sidebar reserves no room for the hidden menu action', async ({ page }) => {
  await gotoFixture(page, 'sidebar');
  await page.evaluate(() => document.getElementById('sidebar').setAttribute('data-collapsed', 'true'));
  await settle(page);
  const collapsed = await measure(page);
  expect(collapsed.withAction.width).toBe(collapsed.withoutAction.width);
  expect(collapsed.withAction.paddingRight).toBe(collapsed.withoutAction.paddingRight);

  await page.evaluate(() => document.getElementById('sidebar').setAttribute('data-collapsed', 'false'));
  await settle(page);
  const expanded = await measure(page);
  expect(expanded.withAction.paddingRight).toBeGreaterThan(expanded.withoutAction.paddingRight);
  expect(expanded.withAction.labelRight).toBeLessThanOrEqual(expanded.withAction.actionLeft);
});
