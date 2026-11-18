import { expect, test } from '@playwright/test';
import { gotoFixture, settle } from './helpers.js';

// Widths away from the lg (1024px) and xl (1280px) edges: 1400 is xl, 1100
// sits between lg and xl, 900 is below lg, where only the center lists show.
const toast = (page) => page.locator('[data-slot=notification]');

async function center(locator) {
  const box = await locator.boundingBox();
  return box.x + box.width / 2;
}

async function resize(page, width) {
  await page.setViewportSize({ width, height: 800 });
  await settle(page);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 800 });
  await gotoFixture(page, 'notifications');
});

test('a notification shown at the right stays visible when the window narrows below lg', async ({ page }) => {
  await page.locator('#add-right').click();
  await settle(page, 400); // the 300ms entrance
  await expect(toast(page)).toBeVisible();
  expect(await center(toast(page))).toBeGreaterThan(1000);
  await resize(page, 900);
  await expect(toast(page)).toBeVisible();
  expect(Math.abs((await center(toast(page))) - 450)).toBeLessThan(2);
});

test('a center notification added between lg and xl follows the window both ways', async ({ page }) => {
  await resize(page, 1100);
  await page.locator('#add-center').click();
  await settle(page, 400);
  await expect(toast(page)).toBeVisible();
  expect(await center(toast(page))).toBeGreaterThan(800);
  await resize(page, 900);
  await expect(toast(page)).toBeVisible();
  expect(Math.abs((await center(toast(page))) - 450)).toBeLessThan(2);
  await resize(page, 1400);
  await expect(toast(page)).toBeVisible();
  // The middle of three columns.
  expect(Math.abs((await center(toast(page))) - 700)).toBeLessThan(2);
});

test('a moved notification keeps its binding and its close button', async ({ page }) => {
  await page.locator('#add-right').click();
  await settle(page, 400);
  await resize(page, 900);
  await page.locator('#rename').click();
  await expect(toast(page).locator('[data-slot=notification-title]')).toHaveText('Still here');
  await toast(page).getByRole('button', { name: 'Dismiss' }).click();
  await settle(page);
  await expect(toast(page)).toHaveCount(0);
});

// Moving a node in the DOM drops its focus, so the overlay puts it back.
test('a control focused inside a notification keeps focus when the window narrows below lg', async ({ page }) => {
  await page.locator('#add-right').click();
  await settle(page, 400);
  const dismiss = toast(page).getByRole('button', { name: 'Dismiss' });
  await dismiss.focus();
  await resize(page, 900);
  await expect(dismiss).toBeFocused();
});

test('adding a notification again under a shown id replaces it, and the old timeout leaves the new one', async ({ page }) => {
  await page.locator('#add-saved').click();
  await settle(page, 300);
  await page.locator('#add-saved-again').click();
  // The first one's 600ms timeout passes during this wait.
  await settle(page, 800);
  await expect(toast(page)).toHaveCount(1);
  await expect(toast(page).locator('[data-slot=notification-title]')).toHaveText('Saved again');
  await expect(page.locator('[id="saved"]')).toHaveCount(1);
});

test('a notification added under a number id leaves through its close button', async ({ page }) => {
  await page.locator('#add-number').click();
  await settle(page, 400);
  await toast(page).getByRole('button', { name: 'Dismiss' }).click();
  await settle(page);
  await expect(toast(page)).toHaveCount(0);
});
