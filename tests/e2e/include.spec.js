import { expect, test } from '@playwright/test';
import { FIXTURES, settle } from './helpers.js';

// The include sets no data-slot, so the fixture is ready once its request goes out.
async function gotoInclude(page, pattern) {
  const pending = page.waitForRequest(pattern);
  await page.goto(`${FIXTURES}/include.html`);
  return pending;
}

function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) errors.push(message.text());
  });
  return errors;
}

async function stop(page, request) {
  const failed = page.waitForEvent('requestfailed', (failedRequest) => failedRequest === request);
  await page.evaluate(() => window.stop());
  await failed;
  await settle(page);
}

test('a fragment load cut short by leaving or stopping the page is not logged', async ({ page }) => {
  const errors = collectErrors(page);
  // Never answers, so the load is still pending when the page is left or stopped.
  await page.route('**/include-fragment.html', () => {});

  await gotoInclude(page, '**/include-fragment.html');
  // Leaving the page cuts its load short (Firefox and WebKit reject it before pagehide).
  const request = await gotoInclude(page, '**/include-fragment.html');
  await stop(page, request);

  expect(errors).toEqual([]);
  expect(await page.evaluate(() => window.fragmentErrors)).toBe(1);
});

test('a fragment script cut short by stopping the page is not logged', async ({ page }) => {
  const errors = collectErrors(page);
  await page.route('**/include-fragment.html', (route) => route.fulfill({ contentType: 'text/html', body: '<p>Fragment</p><script src="/tests/e2e/fixtures/include-pending.js"></script>' }));
  // Never answers, so the script is still loading when the page is stopped.
  await page.route('**/include-pending.js', () => {});

  const pending = page.waitForRequest('**/include-pending.js');
  await page.goto(`${FIXTURES}/include.html`);
  const request = await pending;
  await stop(page, request);

  expect(errors).toEqual([]);
  expect(await page.evaluate(() => window.fragmentErrors)).toBe(1);
});
