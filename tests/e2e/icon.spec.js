import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

test('a load cut short by leaving or stopping the page is not reported', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) errors.push(message.text());
  });
  // Never answers, so the load is still pending when the page is left or stopped.
  await page.route('**/icon-pending.svg', () => {});
  // Counts the loads that are not answered yet. The count drops before the icon sees the answer,
  // and the icon reports a failure in the microtasks right after, before the count can be read.
  await page.addInitScript(() => {
    window.pendingFetches = 0;
    const original = window.fetch;
    window.fetch = function (...args) {
      window.pendingFetches++;
      const request = original.apply(this, args);
      const answered = () => window.pendingFetches--;
      request.then(answered, answered);
      return request;
    };
  });

  let pending = page.waitForRequest('**/icon-pending.svg');
  await gotoFixture(page, 'icon');
  await pending;
  // Leaving the page cuts its load short (Firefox and WebKit reject it before pagehide).
  pending = page.waitForRequest('**/icon-pending.svg');
  await gotoFixture(page, 'icon');
  const request = await pending;
  const failed = page.waitForEvent('requestfailed', (failedRequest) => failedRequest === request);
  await page.evaluate(() => window.stop());
  await failed;
  await expect.poll(() => page.evaluate(() => window.pendingFetches)).toBe(0);

  expect(errors).toEqual([]);
});
