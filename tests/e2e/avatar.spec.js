import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

const setPhoto = (page, ...sources) =>
  page.evaluate((sources) => {
    const data = window.Alpine.$data(document.body);
    const [first, second] = sources;
    data.photo = first;
    if (second !== undefined) window.Alpine.nextTick(() => (data.photo = second));
  }, sources);

const naturalHeight = (page, id) => page.evaluate((id) => document.querySelector(`#${id} [data-slot=avatar-image]`).naturalHeight, id);

test('a missing image shows the fallback', async ({ page }) => {
  await gotoFixture(page, 'avatar');
  await expect(page.locator('#missing [data-slot=avatar-fallback]')).toBeVisible();
  await expect(page.locator('#missing [data-slot=avatar-image]')).toBeHidden();
});

// #183: each src change started a 10 ms poll without stopping the last one, so a
// second change before the first image settled left a poll running for good.
test('changing the src twice in a row shows the last image and leaves no timer running', async ({ page }) => {
  await gotoFixture(page, 'avatar');
  await expect(page.locator('#photo [data-slot=avatar-fallback]')).toBeVisible();
  await setPhoto(page, '/docs/public/logo/harmonia-square.jpg', '/docs/public/logo/harmonia-circle.svg');
  await expect(page.locator('#photo [data-slot=avatar-image]')).toBeVisible();
  await expect(page.locator('#photo [data-slot=avatar-image]')).toHaveAttribute('src', '/docs/public/logo/harmonia-circle.svg');
  await expect.poll(() => naturalHeight(page, 'photo')).toBeGreaterThan(0);
  await expect(page.locator('#photo [data-slot=avatar-fallback]')).toBeHidden();
  expect(await page.evaluate(() => window.liveIntervals.size)).toBe(0);
});

// An image without a src fires neither load nor error.
test('removing the src shows the fallback', async ({ page }) => {
  await gotoFixture(page, 'avatar');
  await setPhoto(page, '/docs/public/logo/harmonia-square.jpg');
  await expect(page.locator('#photo [data-slot=avatar-image]')).toBeVisible();
  await setPhoto(page, null);
  await expect(page.locator('#photo [data-slot=avatar-fallback]')).toBeVisible();
  await expect(page.locator('#photo [data-slot=avatar-image]')).toBeHidden();
});

// An empty src fires error, not load.
test('emptying the src shows the fallback', async ({ page }) => {
  await gotoFixture(page, 'avatar');
  await setPhoto(page, '/docs/public/logo/harmonia-square.jpg');
  await expect(page.locator('#photo [data-slot=avatar-image]')).toBeVisible();
  await setPhoto(page, '');
  await expect(page.locator('#photo [data-slot=avatar-fallback]')).toBeVisible();
  await expect(page.locator('#photo [data-slot=avatar-image]')).toBeHidden();
});

test('a lazy image below the fold runs no timer and shows once scrolled into view', async ({ page }) => {
  await gotoFixture(page, 'avatar');
  expect(await naturalHeight(page, 'lazy')).toBe(0);
  expect(await page.evaluate(() => window.liveIntervals.size)).toBe(0);
  await page.locator('#lazy').scrollIntoViewIfNeeded();
  await expect.poll(() => naturalHeight(page, 'lazy')).toBeGreaterThan(0);
  await expect(page.locator('#lazy [data-slot=avatar-image]')).toBeVisible();
  await expect(page.locator('#lazy [data-slot=avatar-fallback]')).toBeHidden();
});
