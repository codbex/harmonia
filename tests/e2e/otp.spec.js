import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

// A phone's keyboard writes text into a cell without a key a script can read, as
// page.keyboard.insertText() does. keyboard.type() sends real keys, which the OTP
// writes itself, so it never takes this path.

test('a code inserted one character at a time reaches the model and submits', async ({ page }) => {
  await gotoFixture(page, 'otp');
  const cells = page.locator('#code [data-slot=otp-cell]');
  await page.evaluate(() => {
    window.completed = [];
    document.getElementById('code').addEventListener('complete', (event) => window.completed.push(event.detail.value));
  });

  await cells.first().click();
  // Focus moves on by itself, so no cell is tapped in between.
  for (const char of '123456') await page.keyboard.insertText(char);
  await expect(page.locator('#code-input')).toHaveValue('123456');
  await expect(page.locator('#code-model')).toHaveText('123456');
  expect(await page.evaluate(() => window.completed)).toEqual(['123456']);

  await page.locator('#code-submit').click();
  expect(await page.evaluate(() => window.submitted)).toBe('123456');
  await expect(cells.first()).not.toHaveAttribute('aria-invalid');
});

// As a keyboard's clipboard suggestion writes it.
test('a whole code inserted into one cell fills every cell', async ({ page }) => {
  await gotoFixture(page, 'otp');
  const cells = page.locator('#code [data-slot=otp-cell]');
  await cells.first().click();
  await page.keyboard.insertText('482-913');
  await expect(page.locator('#code-model')).toHaveText('482913');
  expect(await cells.evaluateAll((list) => list.map((cell) => cell.value))).toEqual(['4', '8', '2', '9', '1', '3']);
  await expect(cells.last()).toBeFocused();
});

test('a whole code inserted beside the character a cell holds replaces it', async ({ page }) => {
  await gotoFixture(page, 'otp');
  const cells = page.locator('#code [data-slot=otp-cell]');
  await cells.first().click();
  await page.keyboard.type('1');
  await cells.first().click();
  await cells.first().evaluate((cell) => cell.setSelectionRange(1, 1));
  await page.keyboard.insertText('482913');
  await expect(page.locator('#code-model')).toHaveText('482913');
  await expect(cells.last()).toBeFocused();
});

test('text the code does not accept leaves the cells and focus as they were', async ({ page }) => {
  await gotoFixture(page, 'otp');
  const cells = page.locator('#code [data-slot=otp-cell]');
  await cells.first().click();
  await page.keyboard.type('123');
  await cells.nth(1).click();
  for (const text of ['a', 'ab']) {
    await page.keyboard.insertText(text);
    expect(await cells.evaluateAll((list) => list.map((cell) => cell.value))).toEqual(['1', '2', '3', '', '', '']);
    await expect(page.locator('#code-model')).toHaveText('123');
    await expect(cells.nth(1)).toBeFocused();
  }
});

test('a character inserted beside the one a cell holds replaces it', async ({ page }) => {
  await gotoFixture(page, 'otp');
  const cells = page.locator('#code [data-slot=otp-cell]');
  await cells.first().click();
  await page.keyboard.type('123');
  await cells.nth(1).click();
  await cells.nth(1).evaluate((cell) => cell.setSelectionRange(1, 1));
  await page.keyboard.insertText('7');
  await expect(page.locator('#code-model')).toHaveText('173');
});
