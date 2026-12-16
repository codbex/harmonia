import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

// The fixture loads i18next without initializing it, and a click on #load initializes it with a German catalog.
// #search and #greeting are bound with `$t` and a default text, #welcome is an `x-h-translate` with fallback text,
// and #none is a `$t` whose key the catalog does not have.

test('a default text and a fallback are shown, with their placeholders filled, before i18next has initialized', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await gotoFixture(page, 'i18next');

  await expect(page.locator('#search')).toHaveAttribute('placeholder', 'Search orders');
  await expect(page.locator('#search')).toHaveAttribute('aria-label', 'Search orders');
  await expect(page.locator('#greeting')).toHaveText('Hello, Ada!');
  await expect(page.locator('#welcome')).toHaveText('Welcome, Ada!');
  await expect(page.locator('#none')).toHaveText('No orders for Ada');
  expect(await page.evaluate(() => !!window.i18next.isInitialized)).toBe(false);
  expect(errors).toEqual([]);
});

test('the translation replaces the default text once i18next has initialized, with the options after a default text', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await gotoFixture(page, 'i18next');
  await expect(page.locator('#greeting')).toHaveText('Hello, Ada!');

  await page.locator('#load').click();
  await expect(page.locator('#search')).toHaveAttribute('placeholder', 'Bestellungen suchen');
  await expect(page.locator('#search')).toHaveAttribute('aria-label', 'Bestellungen suchen');
  await expect(page.locator('#greeting')).toHaveText('Hallo, Ada!');
  await expect(page.locator('#welcome')).toHaveText('Willkommen, Ada!');
  // The catalog has no such key, so i18next itself returns the default text.
  await expect(page.locator('#none')).toHaveText('No orders for Ada');
  expect(errors).toEqual([]);
});

// The errors the plugin logs. A browser also logs one for a file it cannot load, such as a favicon.
function pluginErrors(page) {
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && /i18next|x-h-translate|\$t/.test(message.text())) errors.push(message.text());
  });
  return errors;
}

test('a default text and a fallback are shown, with their placeholders filled, when i18next is not on the page', async ({ page }) => {
  const errors = pluginErrors(page);
  // The library's script arrives empty, so the page has no `i18next` global.
  await page.route('**/i18next.min.js', (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));
  await gotoFixture(page, 'i18next');
  expect(await page.evaluate(() => 'i18next' in window)).toBe(false);

  await expect(page.locator('#search')).toHaveAttribute('placeholder', 'Search orders');
  await expect(page.locator('#search')).toHaveAttribute('aria-label', 'Search orders');
  await expect(page.locator('#greeting')).toHaveText('Hello, Ada!');
  await expect(page.locator('#welcome')).toHaveText('Welcome, Ada!');
  await expect(page.locator('#none')).toHaveText('No orders for Ada');
  // The page did not say that i18next is optional, so the missing library is reported: once for `$t` and once for the directive's element.
  expect(errors).toEqual([
    'Harmonia i18next plugin: the global "i18next" library is not available. Load i18next before using $t or $i18n.',
    'x-h-translate: the global "i18next" library is not available. Load i18next before using x-h-translate.',
  ]);
});

test('an i18next attached after the page has started translates what was rendered without it', async ({ page }) => {
  await page.route('**/i18next.min.js', (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));
  await gotoFixture(page, 'i18next');
  await expect(page.locator('#welcome')).toHaveText('Welcome, Ada!');

  await page.unroute('**/i18next.min.js');
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = '/node_modules/i18next/dist/umd/i18next.min.js?late';
        script.onload = () => {
          window.Harmonia.plugins.i18next.attach(window.i18next);
          resolve();
        };
        document.head.appendChild(script);
      })
  );
  // Attached but not initialized: the texts stay.
  await expect(page.locator('#welcome')).toHaveText('Welcome, Ada!');

  await page.locator('#load').click();
  await expect(page.locator('#search')).toHaveAttribute('placeholder', 'Bestellungen suchen');
  await expect(page.locator('#greeting')).toHaveText('Hallo, Ada!');
  await expect(page.locator('#welcome')).toHaveText('Willkommen, Ada!');
});

// The i18next-late fixture has no i18next and says that it is optional. A click on #load loads it, attaches it and initializes it in German.
// #title is an `x-h-translate` with fallback text, #search and #count are bound with `$t` and a default text, and #bare is an `x-h-translate` without a fallback.

test('where i18next is optional, a page without it shows its texts and reports only the key it has no text for', async ({ page }) => {
  const errors = pluginErrors(page);
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await gotoFixture(page, 'i18next-late');
  expect(await page.evaluate(() => 'i18next' in window)).toBe(false);

  await expect(page.locator('#title')).toHaveText('Orders');
  await expect(page.locator('#search')).toHaveAttribute('placeholder', 'Search orders');
  // The plural form of the count is chosen and the format of its placeholder applied, for the page's language.
  await expect(page.locator('#count')).toHaveText('1,234 orders');
  await expect(page.locator('#bare')).toHaveText('orders.empty');
  expect(errors).toEqual(['x-h-translate: "orders.empty" has no fallback text, so its key is shown until i18next is loaded.']);
  expect(pageErrors).toEqual([]);

  await page.evaluate(() => (window.Alpine.$data(document.body).count = 1));
  await expect(page.locator('#count')).toHaveText('1 order');
});

test('where i18next is optional, an i18next loaded later translates what was rendered without it', async ({ page }) => {
  const errors = pluginErrors(page);
  await gotoFixture(page, 'i18next-late');
  await expect(page.locator('#count')).toHaveText('1,234 orders');

  await page.locator('#load').click();
  await expect(page.locator('#title')).toHaveText('Bestellungen');
  await expect(page.locator('#search')).toHaveAttribute('placeholder', 'Bestellungen suchen');
  await expect(page.locator('#count')).toHaveText('1.234 Bestellungen');
  await expect(page.locator('#bare')).toHaveText('Keine Bestellungen');
  // Only the key shown before the load was reported.
  expect(errors).toHaveLength(1);

  // The bindings from before the load follow a later language change too.
  await page.evaluate(() => {
    window.i18next.addResourceBundle('en', 'translation', { orders: { title: 'Orders in English' } });
    return window.i18next.changeLanguage('en');
  });
  await expect(page.locator('#title')).toHaveText('Orders in English');
});

// The i18next-store fixture keeps its texts in an Alpine store, which has no magics, so the store uses the `t` and `i18n` of `Harmonia.plugins.i18next`.
// #component is bound with `$t` and #store with a getter of the store, and #language shows `i18n.language` through the store.
// #german switches the language with `$i18n` and #english through the store.

test('a store getter that translates with t follows a language change, as $t does', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await gotoFixture(page, 'i18next-store');
  await expect(page.locator('#component')).toHaveText('2 tasks are waiting');
  await expect(page.locator('#store')).toHaveText('2 tasks are waiting');
  await expect(page.locator('#language')).toHaveText('en');

  await page.locator('#german').click();
  await expect(page.locator('#component')).toHaveText('2 Aufgaben warten');
  await expect(page.locator('#store')).toHaveText('2 Aufgaben warten');
  await expect(page.locator('#language')).toHaveText('de');

  // The getter still follows the store's own state.
  await page.evaluate(() => (window.Alpine.store('inbox').count = 1));
  await expect(page.locator('#store')).toHaveText('1 Aufgabe wartet');
  expect(errors).toEqual([]);
});

test('a language switched with i18n from a store is shown and saved, as with $i18n', async ({ page }) => {
  await gotoFixture(page, 'i18next-store');
  await page.locator('#german').click();
  await expect(page.locator('#store')).toHaveText('2 Aufgaben warten');

  await page.locator('#english').click();
  await expect(page.locator('#component')).toHaveText('2 tasks are waiting');
  await expect(page.locator('#store')).toHaveText('2 tasks are waiting');
  await expect(page.locator('#language')).toHaveText('en');
  await expect.poll(() => page.evaluate(() => localStorage.getItem(window.Harmonia.plugins.i18next.getLanguageStorageKey()))).toBe('en');
});

test('t called by a plain script before Alpine has started returns the text', async ({ page }) => {
  await gotoFixture(page, 'i18next-store');
  expect(await page.evaluate(() => window.early)).toBe('1 task is waiting');
});

// The i18next-after-start fixture has no plugin. A click on #load loads its bundle, defines a store that translates with `t` and shows it in #store.

test('a plugin loaded after Alpine has started gives a store a t that follows a language change', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await gotoFixture(page, 'i18next-after-start');
  expect(await page.evaluate(() => 'i18next' in (window.Harmonia.plugins || {}))).toBe(false);

  await page.locator('#load').click();
  await expect(page.locator('#store')).toHaveText('2 tasks are waiting');

  await page.evaluate(() => window.i18next.changeLanguage('de'));
  await expect(page.locator('#store')).toHaveText('2 Aufgaben warten');
  expect(errors).toEqual([]);
});
