import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture } from './helpers.js';

// How text runs and inline elements share a line is real layout.
test('a bold value keeps a description sentence on the lines of plain text', async ({ page }) => {
  await gotoFixture(page, 'alert');
  const mixed = await page.locator('#mixed-description').boundingBox();
  const plain = await page.locator('#plain-description').boundingBox();

  // Before the fix the text before the value, the value and the text after it took a row each.
  expect(mixed.height).toBe(plain.height);
});

// Grid placement is real layout.
test.describe('actions position', () => {
  async function parts(page, id, actions = '[data-slot=alert-actions]') {
    const alert = page.locator(`#${id}`);
    const box = (selector) => alert.locator(selector).boundingBox();
    return { title: await box('[data-slot=alert-title]'), description: await box('[data-slot=alert-description]'), actions: await box(actions) };
  }

  function expectBeside({ title, description, actions }) {
    expect(actions.y).toBeLessThan(description.y);
    expect(actions.x).toBeGreaterThanOrEqual(title.x + title.width);
  }

  function expectBottom({ title, description, actions }) {
    expect(actions.y).toBeGreaterThanOrEqual(description.y + description.height);
    expect(actions.x).toBeCloseTo(title.x, 1);
  }

  // The buttons grow into their size through a transition, and the columns follow them.
  test.beforeEach(async ({ page }) => {
    await gotoFixture(page, 'alert');
    await animationsDone(page);
  });

  test('the actions sit beside the title by default', async ({ page }) => {
    expectBeside(await parts(page, 'beside'));
  });

  test('data-position="bottom" places the actions under the text, which takes the freed width', async ({ page }) => {
    const bottom = await parts(page, 'bottom');
    expectBottom(bottom);
    expect(bottom.title.width).toBeGreaterThan((await parts(page, 'beside')).title.width);
  });

  test('a bound data-position moves the actions', async ({ page }) => {
    const actions = page.locator('#bound [data-slot=alert-actions]');
    const setPosition = (position) => page.evaluate((p) => (window.Alpine.$data(document.getElementById('bound')).position = p), position);
    expectBeside(await parts(page, 'bound'));
    await setPosition('bottom');
    await expect(actions).toHaveAttribute('data-position', 'bottom');
    expectBottom(await parts(page, 'bound'));
    await setPosition(null);
    await expect(actions).not.toHaveAttribute('data-position');
    expectBeside(await parts(page, 'bound'));
  });

  test('two action groups sit beside the title and under the text', async ({ page }) => {
    expectBeside(await parts(page, 'both', '[data-slot=alert-actions]:not([data-position])'));
    expectBottom(await parts(page, 'both', '[data-slot=alert-actions][data-position=bottom]'));
  });
});

// Which width class wins is the real cascade.
test.describe('width', () => {
  test.beforeEach(async ({ page }) => {
    await gotoFixture(page, 'alert');
  });

  test('an alert fills its column by default', async ({ page }) => {
    const column = await page.locator('#width').boundingBox();
    const alert = await page.locator('#width-default').boundingBox();
    expect(alert.x).toBeCloseTo(column.x, 1);
    expect(alert.width).toBeCloseTo(column.width, 1);
  });

  test('a w- class replaces the full width, so a margin insets the alert', async ({ page }) => {
    const column = await page.locator('#width').boundingBox();
    const inset = page.locator('#width-auto');
    const box = await inset.boundingBox();
    const margin = await inset.evaluate((el) => {
      const style = getComputedStyle(el);
      return { left: parseFloat(style.marginLeft), right: parseFloat(style.marginRight) };
    });
    expect(margin.left).toBeGreaterThan(0);
    expect(box.x).toBeCloseTo(column.x + margin.left, 1);
    // Before the fix the alert kept the full width and ran past the column by the left margin.
    expect(box.x + box.width).toBeCloseTo(column.x + column.width - margin.right, 1);

    const half = await page.locator('#width-half').boundingBox();
    expect(half.width).toBeCloseTo(column.width / 2, 1);
  });
});
