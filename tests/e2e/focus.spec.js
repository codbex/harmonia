import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

// Alpine shows an `x-show` element in an animation frame, and `x-h-focus` moves
// focus in a frame of its own. Which of the two real frames runs first is what
// decides whether the field takes focus, and the unit suite cannot see it.

test.beforeEach(async ({ page }) => {
  await gotoFixture(page, 'focus');
});

test('a field shown by x-show takes focus as it appears', async ({ page }) => {
  await page.locator('#plain-toggle').click();
  await expect(page.locator('#plain-field')).toBeFocused();
});

test('a field takes focus after another value of its x-show expression changed alone', async ({ page }) => {
  const field = page.locator('#two-field');
  await page.locator('#two-toggle').click();
  await expect(field).toBeFocused();
  await page.locator('#two-toggle').click();
  await expect(field).toBeHidden();

  // `ready` is read by `x-show` only, so these two changes run its effect alone.
  // From here on Alpine runs it after the effect of `x-h-focus` when `searching` changes.
  await page.locator('#two-ready').click();
  await page.locator('#two-ready').click();

  await page.locator('#two-toggle').click();
  await expect(field).toBeFocused();
});

// The directive reads `true` once before `init()` sets the value back, and only
// real Alpine has this order of initialization, effects and frames.
test('a field whose value initialization sets back takes no focus', async ({ page }) => {
  // Focus would move in the first frame after Alpine started, so these two come after it.
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await expect(page.locator('#init-field')).not.toBeFocused();
});

// A key's text and its submit go to the element that has focus once its `keydown`
// handlers have run. The frame comes after all of that, also for a field that is
// already shown, and only real key events show it.
test('a key that sets the value is not typed into the field', async ({ page }) => {
  const field = page.locator('#key-field');
  await page.locator('#key-other').focus();
  await page.keyboard.press('/');
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('');
});

test('a key that makes a form does not submit it', async ({ page }) => {
  await page.locator('#row').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#row-field')).toBeFocused();
  await expect(page.locator('#row-sent')).toHaveText('not sent');
});
