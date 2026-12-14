import { expect, test } from '@playwright/test';
import { FIXTURES } from './helpers.js';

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
  // The include reports the cut load with `fragment:error` in the same step that would log it.
  await expect.poll(() => page.evaluate(() => window.fragmentErrors)).toBe(1);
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

test('a fragment whose path changes while its script file is loading is dropped', async ({ page }) => {
  const errors = collectErrors(page);
  await page.route('**/include-fragment.html', (route) => route.fulfill({ contentType: 'text/html', body: '<p>Old</p><script src="/tests/e2e/fixtures/include-pending.js"></script><script>window.oldInline = true</script>' }));
  await page.route('**/include-next.html', (route) => route.fulfill({ contentType: 'text/html', body: '<p>New</p>' }));
  // Answers only once the path has changed, so the old fragment is still loading its script file then.
  // The file marks that it ran. The include goes on with the old fragment in the same task.
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route('**/include-pending.js', async (route) => {
    await held;
    await route.fulfill({ contentType: 'text/javascript', body: 'window.pendingRan = true;' });
  });

  const pending = page.waitForRequest('**/include-pending.js');
  await page.goto(`${FIXTURES}/include.html`);
  const request = await pending;
  await page.evaluate(() => (window.Alpine.$data(document.body).url = '/tests/e2e/fixtures/include-next.html'));
  await expect(page.locator('#include')).toHaveText('New');
  const finished = page.waitForEvent('requestfinished', (finishedRequest) => finishedRequest === request);
  release();
  await finished;
  await expect.poll(() => page.evaluate(() => window.pendingRan)).toBe(true);

  // The old fragment's inline script comes after its script file, so it must not run in the new fragment.
  expect(await page.locator('#include').evaluate((el) => el.innerHTML)).toBe('<p>New</p>');
  expect(await page.evaluate(() => ({ loads: window.fragmentLoads, oldInline: window.oldInline === true, errors: window.fragmentErrors || 0 }))).toEqual({
    loads: ['/tests/e2e/fixtures/include-next.html'],
    oldInline: false,
    errors: 0,
  });
  expect(errors).toEqual([]);
});
