import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture } from './helpers.js';

const activeId = (page) => page.evaluate(() => document.activeElement.id);
// The variable the short panel is bound to, read from the data and not from an element that shows it.
const done = (page) => page.evaluate(() => window.Alpine.$data(document.getElementById('short')).done);

// A collapsed panel clips its content away but still renders it, so only a real
// browser shows whether Tab gets into it.
test('Tab skips the content of a collapsed panel and the controls in it', async ({ page }) => {
  await gotoFixture(page, 'expansion-panel');
  await expect(page.locator('#long-content')).toHaveAttribute('tabindex', '0');
  const closed = page.locator('#closed-content');
  await expect(closed).toHaveAttribute('inert', '');
  await expect(closed).not.toHaveAttribute('tabindex');

  await page.locator('#before').focus();
  const seen = [];
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    seen.push(await activeId(page));
  }
  expect(seen).toEqual(['long-trigger', 'long-content', 'closed-trigger', 'short-trigger', 'short-done', 'page-toggle']);
});

test('expanded content that scrolls is a tab stop after the button of its panel, and the arrow keys scroll it', async ({ page }) => {
  await gotoFixture(page, 'expansion-panel');
  const content = page.locator('#long-content');
  await expect(content).toHaveAttribute('tabindex', '0');
  await expect(content).toHaveAttribute('role', 'region');

  await page.locator('#long-trigger').focus();
  await page.keyboard.press('Tab');
  await expect(content).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => content.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
});

test('expanded content that fits is not a tab stop', async ({ page }) => {
  await gotoFixture(page, 'expansion-panel');
  // The content above this one is a tab stop by then, so this one was looked at too.
  await expect(page.locator('#long-content')).toHaveAttribute('tabindex', '0');
  const content = page.locator('#short-content');
  await expect(content).not.toHaveAttribute('tabindex');
  await expect(content).not.toHaveAttribute('inert');

  await page.locator('#short-trigger').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#short-done')).toBeFocused();
});

test('a panel that expands lets Tab into its content, which is a tab stop once it scrolls', async ({ page }) => {
  await gotoFixture(page, 'expansion-panel');
  const trigger = page.locator('#closed-trigger');
  const content = page.locator('#closed-content');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(content).not.toHaveAttribute('inert');
  await expect(content).toHaveAttribute('tabindex', '0');

  await expect(trigger).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(content).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#closed-button')).toBeFocused();

  // Collapsed again from its button, the content leaves the tab order at once.
  await trigger.click();
  await expect(content).toHaveAttribute('inert', '');
  await animationsDone(page);
  await expect(content).not.toHaveAttribute('tabindex');
});

// Focus left in content that goes inert would drop to the page.
test("a control that collapses its own panel leaves focus on the panel's button", async ({ page }) => {
  await gotoFixture(page, 'expansion-panel');
  const trigger = page.locator('#short-trigger');
  await page.locator('#short-done').focus();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
  await expect(page.locator('#short-content')).toHaveAttribute('inert', '');
});

// The item used to write a value the page had set straight back, which left the
// button, the content and the variable itself out of step with what was shown.
test('a panel follows the variable it is bound to, and its button and content follow with it', async ({ page }) => {
  await gotoFixture(page, 'expansion-panel');
  const item = page.locator('#short');
  const trigger = page.locator('#short-trigger');
  const content = page.locator('#short-content');
  const height = () => item.evaluate((el) => el.offsetHeight);
  await animationsDone(page);
  const expanded = await height();

  await page.locator('#page-toggle').click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(content).toHaveAttribute('inert', '');
  expect(await done(page)).toBe(false);
  await animationsDone(page);
  expect(await height()).toBeLessThan(expanded);

  await page.locator('#page-toggle').click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(content).not.toHaveAttribute('inert');
  expect(await done(page)).toBe(true);
  await animationsDone(page);
  expect(await height()).toBe(expanded);

  // The button still works on the first click after the page changed the variable, and writes the variable.
  await page.locator('#page-toggle').click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  expect(await done(page)).toBe(true);
  await animationsDone(page);
  expect(await height()).toBe(expanded);
});

test('focused content draws its ring along its inside edge', async ({ page }) => {
  await gotoFixture(page, 'expansion-panel');
  const content = page.locator('#long-content');
  await expect(content).toHaveAttribute('tabindex', '0');
  await expect(content).toHaveCSS('outline-style', 'none');

  await page.locator('#long-trigger').focus();
  await page.keyboard.press('Tab');
  await expect(content).toBeFocused();
  await expect(content).toHaveCSS('outline-style', 'solid');
  await expect(content).toHaveCSS('outline-width', '3px');
  await expect(content).toHaveCSS('outline-offset', '-3px');
});
