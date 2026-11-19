import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

// How text runs and inline elements share a line is real layout.
test('a bold value keeps a description sentence on the lines of plain text', async ({ page }) => {
  await gotoFixture(page, 'alert');
  const mixed = await page.locator('#mixed-description').boundingBox();
  const plain = await page.locator('#plain-description').boundingBox();

  // Before the fix the text before the value, the value and the text after it took a row each.
  expect(mixed.height).toBe(plain.height);
});
