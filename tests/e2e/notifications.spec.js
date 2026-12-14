import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture } from './helpers.js';

// Widths away from the lg (1024px) and xl (1280px) edges: 1400 is xl, 1100
// sits between lg and xl, 900 is below lg, where only the center lists show.
const toast = (page) => page.locator('[data-slot=notification]');

async function center(locator) {
  const box = await locator.boundingBox();
  return box.x + box.width / 2;
}

// The overlay moves its toasts on the `change` of a media query, which the
// browser sends before the animation frame callbacks of the frame that
// applies the new width.
async function resize(page, width) {
  await page.setViewportSize({ width, height: 800 });
  await page.waitForFunction((width) => innerWidth === width, width);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

// A toast slides and fades in for 300ms from the nextTick after it was added.
async function entered(page) {
  await expect(toast(page)).not.toHaveClass(/opacity-0/);
  await animationsDone(toast(page));
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 800 });
  await gotoFixture(page, 'notifications');
});

test('a notification shown at the right stays visible when the window narrows below lg', async ({ page }) => {
  await page.locator('#add-right').click();
  await entered(page);
  await expect(toast(page)).toBeVisible();
  expect(await center(toast(page))).toBeGreaterThan(1000);
  await resize(page, 900);
  await expect(toast(page)).toBeVisible();
  await expect.poll(async () => Math.abs((await center(toast(page))) - 450)).toBeLessThan(2);
});

test('a center notification added between lg and xl follows the window both ways', async ({ page }) => {
  await resize(page, 1100);
  await page.locator('#add-center').click();
  await entered(page);
  await expect(toast(page)).toBeVisible();
  expect(await center(toast(page))).toBeGreaterThan(800);
  await resize(page, 900);
  await expect(toast(page)).toBeVisible();
  await expect.poll(async () => Math.abs((await center(toast(page))) - 450)).toBeLessThan(2);
  await resize(page, 1400);
  await expect(toast(page)).toBeVisible();
  // The middle of three columns.
  await expect.poll(async () => Math.abs((await center(toast(page))) - 700)).toBeLessThan(2);
});

// The lg: variant that gives the overlay its left and right lists applies from
// exactly 1024px. Placed for the narrower layout there, a left notification
// would sit in the middle of the right half.
test('at a window exactly as wide as lg, a notification is placed for the lg layout', async ({ page }) => {
  await resize(page, 1024);
  await page.evaluate(() => window.Harmonia.notifications.add({ id: 'left', template: 'ask', position: 'top-left', timeout: 0, data: { title: 'Allow notifications?' } }));
  await entered(page);
  await expect(toast(page)).toBeVisible();
  expect(await center(toast(page))).toBeLessThan(512);
});

// The fade takes 300ms. Removed any sooner, the toast would vanish mid-fade.
test('a closed notification stays until its fade has ended', async ({ page }) => {
  await page.locator('#add-right').click();
  await entered(page);
  // Records how long after the close the overlay removed the toast. A busy
  // page can render the end of the fade after the fallback timer has run, so
  // whether the fade still counted as running then is not a stable reading.
  await page.evaluate(() => {
    const closed = document.querySelector('[data-slot=notification]');
    const remove = closed.remove;
    window.removedAfter = null;
    const closedAt = performance.now();
    closed.remove = function () {
      window.removedAfter = performance.now() - closedAt;
      return remove.call(this);
    };
    window.Harmonia.notifications.remove('right');
  });
  await expect(toast(page)).toHaveCount(0);
  expect(await page.evaluate(() => window.removedAfter)).toBeGreaterThanOrEqual(280);
});

test('a moved notification keeps its binding and its close button', async ({ page }) => {
  await page.locator('#add-right').click();
  await expect(toast(page)).toBeVisible();
  await resize(page, 900);
  await expect(page.locator('ol.items-center > [data-slot=notification]')).toHaveCount(1);
  await page.locator('#rename').click();
  await expect(toast(page).locator('[data-slot=notification-title]')).toHaveText('Still here');
  await toast(page).getByRole('button', { name: 'Dismiss' }).click();
  await expect(toast(page)).toHaveCount(0);
});

// Moving a node in the DOM drops its focus, so the overlay puts it back.
test('a control focused inside a notification keeps focus when the window narrows below lg', async ({ page }) => {
  await page.locator('#add-right').click();
  const dismiss = toast(page).getByRole('button', { name: 'Dismiss' });
  await dismiss.focus();
  await resize(page, 900);
  // Focus is only lost once the toast has moved to the center list.
  await expect(page.locator('ol.items-center > [data-slot=notification]')).toHaveCount(1);
  await expect(dismiss).toBeFocused();
});

test('adding a notification again under a shown id replaces it, and the old timeout leaves the new one', async ({ page }) => {
  // Both in one task, so the second comes before the first one's 600ms timeout
  // (`timeout: 600` in the fixture) however slow the page is. The flag's timer
  // is set after that timeout, so it fires after it.
  await page.evaluate(() => {
    document.querySelector('#add-saved').click();
    document.querySelector('#add-saved-again').click();
    setTimeout(() => (window.savedTimeoutPassed = true), 600);
  });
  await expect.poll(() => page.evaluate(() => window.savedTimeoutPassed)).toBe(true);
  await expect(toast(page)).toHaveCount(1);
  await expect(toast(page).locator('[data-slot=notification-title]')).toHaveText('Saved again');
  await expect(page.locator('[id="saved"]')).toHaveCount(1);
});

test('a notification added under a number id leaves through its close button', async ({ page }) => {
  await page.locator('#add-number').click();
  await toast(page).getByRole('button', { name: 'Dismiss' }).click();
  await expect(toast(page)).toHaveCount(0);
});

// Under reduced motion the overlay removes the toast without a fade. Removed
// inside the click, the toast's tree would lose the action's own listener,
// which comes after the close listener, before the browser reached it.
test('under reduced motion, an action that closes its notification still runs its own click handler', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#add-report').click();
  await toast(page).getByRole('button', { name: 'Open' }).click();
  await expect(page.locator('#opened')).toHaveText('Report.pdf');
  await expect(toast(page)).toHaveCount(0);
});

// The support check constructs a notification while permission is not
// granted, which a real engine answers with an `error` event, not a throw.
test('native notifications are reported as supported wherever the engine has the API, without changing the permission', async ({ page }) => {
  const messages = [];
  page.on('console', (message) => messages.push(message.text()));
  const result = await page.evaluate(async () => {
    const api = typeof Notification === 'function';
    const before = api ? Notification.permission : null;
    // Catches the notification the check constructs, so the test waits for the engine's answer to it.
    let probe;
    if (api) window.Notification = new Proxy(Notification, { get: (target, key) => target[key], construct: (target, args) => (probe = new target(...args)) });
    const supported = window.Harmonia.isNativeNotificationSupported();
    if (probe) await new Promise((resolve) => ['error', 'show'].forEach((type) => probe.addEventListener(type, resolve)));
    return { api, before, supported, after: api ? Notification.permission : null };
  });
  expect(result.supported).toBe(result.api);
  expect(result.after).toBe(result.before);
  expect(messages).toEqual([]);
});

// The Notification that Chromium on Android has, which pages there can only
// use through a service worker.
test('native notifications are reported as supported where the constructor throws once a service worker controls the page', async ({ page }) => {
  await page.addInitScript(() => {
    function Notification() {
      throw new TypeError("Failed to construct 'Notification': Illegal constructor. Use ServiceWorkerRegistration.showNotification() instead.");
    }
    Notification.permission = 'default';
    Notification.requestPermission = () => Promise.resolve('default');
    window.Notification = Notification;
  });
  await gotoFixture(page, 'notifications');
  expect(await page.evaluate(() => window.Harmonia.isNativeNotificationSupported())).toBe(false);
  await page.evaluate(() => navigator.serviceWorker.register('/tests/e2e/fixtures/notification-worker.js'));
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  expect(await page.evaluate(() => [window.Harmonia.isNativeNotificationSupported(), window.Harmonia.getNativeNotificationPermission()])).toEqual([true, 'default']);
});
