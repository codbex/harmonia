import { expect, test } from '@playwright/test';
import { gotoFixture, nextTick } from './helpers.js';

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

test('an effect that switches the language is not run again by a later language change', async ({ page }) => {
  await gotoFixture(page, 'i18next-store');
  // The effect switches to the language the page is in. i18next reports that while the effect runs.
  await page.evaluate(() => {
    window.runs = 0;
    window.Alpine.effect(() => {
      window.runs++;
      window.Harmonia.plugins.i18next.i18n.changeLanguage('en');
    });
  });
  expect(await page.evaluate(() => window.runs)).toBe(1);

  await page.locator('#german').click();
  await expect(page.locator('#component')).toHaveText('2 Aufgaben warten');
  // A second run of the effect would have been queued with the render of the German text.
  await nextTick(page);
  expect(await page.evaluate(() => window.runs)).toBe(1);
  await expect(page.locator('#language')).toHaveText('de');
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

// A second tab of the same origin, which saves each language it switches to. The first tab learns of it through a real `storage` event.
async function openStoreTab(context) {
  const other = await context.newPage();
  await gotoFixture(other, 'i18next-store');
  return other;
}

const STORAGE_KEY = 'codbex.harmonia.language';

test('a tab follows a language switched in another tab', async ({ page, context }) => {
  await gotoFixture(page, 'i18next-store');
  await expect(page.locator('#component')).toHaveText('2 tasks are waiting');

  const other = await openStoreTab(context);
  await other.locator('#german').click();
  await expect(page.locator('#component')).toHaveText('2 Aufgaben warten');
  await expect(page.locator('#language')).toHaveText('de');
});

// The i18next-guard fixture reads Bulgarian. Its guard records what it is asked in `window.asked` and refuses it unless `window.follow` is set,
// and its listener records each language change in `window.changed`. #english switches the page itself with `$i18n`.

test('a guard that answers false keeps the language of the page when another tab switches', async ({ page, context }) => {
  await gotoFixture(page, 'i18next-guard');
  await expect(page.locator('#title')).toHaveText('Поръчки');
  expect(await page.evaluate(() => window.asked)).toEqual([]);

  const other = await openStoreTab(context);
  await other.locator('#german').click();
  // The guard is asked before the plugin would switch, which it does at once.
  await expect.poll(() => page.evaluate(() => window.asked)).toEqual([['de', 'storage']]);
  await nextTick(page);
  await expect(page.locator('#title')).toHaveText('Поръчки');
  await expect(page.locator('#language')).toHaveText('bg');
  expect(await page.evaluate(() => window.changed)).toEqual([]);
});

test('a guard is asked about the stored language when the page loads, and keeps the language the page was given', async ({ page }) => {
  await page.addInitScript((key) => localStorage.setItem(key, 'de'), STORAGE_KEY);
  await gotoFixture(page, 'i18next-guard');
  await expect.poll(() => page.evaluate(() => window.asked)).toEqual([['de', 'init']]);
  await nextTick(page);
  await expect(page.locator('#title')).toHaveText('Поръчки');
  await expect(page.locator('#language')).toHaveText('bg');
});

test('a guard that does not refuse lets the page follow, and the listener is told the new language', async ({ page, context }) => {
  await gotoFixture(page, 'i18next-guard');
  await expect(page.locator('#title')).toHaveText('Поръчки');
  await page.evaluate(() => (window.follow = true));

  const other = await openStoreTab(context);
  await other.locator('#english').click();
  await expect(page.locator('#title')).toHaveText('Orders');
  await expect(page.locator('#language')).toHaveText('en');
  expect(await page.evaluate(() => window.asked)).toEqual([['en', 'storage']]);
  expect(await page.evaluate(() => window.changed)).toEqual(['en']);
});

test('a switch the page makes itself is told to the listener and saved, and the guard is not asked', async ({ page }) => {
  await gotoFixture(page, 'i18next-guard');
  await expect(page.locator('#title')).toHaveText('Поръчки');

  await page.locator('#english').click();
  await expect(page.locator('#title')).toHaveText('Orders');
  await expect(page.locator('#language')).toHaveText('en');
  await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe('en');
  expect(await page.evaluate(() => window.changed)).toEqual(['en']);
  expect(await page.evaluate(() => window.asked)).toEqual([]);
});

test('a listener is told the first language when i18next initializes after Alpine has started', async ({ page }) => {
  await gotoFixture(page, 'i18next');
  await page.evaluate(() => {
    window.changed = [];
    window.Harmonia.plugins.i18next.addLanguageListener((lng) => window.changed.push([lng, window.i18next.isInitialized === true]));
  });

  await page.locator('#load').click();
  await expect(page.locator('#greeting')).toHaveText('Hallo, Ada!');
  // i18next reports its first language before it counts as initialized, which is how a listener tells it from a change.
  expect(await page.evaluate(() => window.changed)).toEqual([['de', false]]);

  await page.evaluate(() => window.i18next.changeLanguage('en'));
  expect(await page.evaluate(() => window.changed)).toEqual([
    ['de', false],
    ['en', true],
  ]);
});

// The i18next-supported fixture reads German and gives i18next `supportedLngs: ['en', 'de']` with English as its fallback language. It has no guard.

// The warnings the plugin logs for a language the page does not offer.
function unsupportedWarnings(page) {
  const warnings = [];
  page.on('console', (message) => {
    if (message.type() === 'warning' && message.text().includes('supportedLngs')) warnings.push(message.text());
  });
  return warnings;
}

const switchTo = (tab, lng) => tab.evaluate((code) => window.Harmonia.plugins.i18next.i18n.changeLanguage(code), lng);

test('a language the page does not offer takes it to its fallback language, with one warning', async ({ page, context }) => {
  const warnings = unsupportedWarnings(page);
  await gotoFixture(page, 'i18next-supported');
  await expect(page.locator('#title')).toHaveText('Bestellungen');

  const other = await openStoreTab(context);
  await switchTo(other, 'bg');
  await expect(page.locator('#language')).toHaveText('en');
  await expect(page.locator('#title')).toHaveText('Orders');
  expect(warnings).toHaveLength(1);
  expect(warnings[0]).toContain('"bg"');

  // A regional form of a language the page offers is that language, and is not reported.
  await switchTo(other, 'de-AT');
  await expect(page.locator('#language')).toHaveText('de');
  await expect(page.locator('#title')).toHaveText('Bestellungen');

  // The same language is reported once.
  await switchTo(other, 'bg');
  await expect(page.locator('#language')).toHaveText('en');
  expect(warnings).toHaveLength(1);
});

test('a stored language the page does not offer is reported when the page loads', async ({ page }) => {
  const warnings = unsupportedWarnings(page);
  await page.addInitScript((key) => localStorage.setItem(key, 'bg'), STORAGE_KEY);
  await gotoFixture(page, 'i18next-supported');
  await expect(page.locator('#language')).toHaveText('en');
  await expect(page.locator('#title')).toHaveText('Orders');
  expect(warnings).toHaveLength(1);
  expect(warnings[0]).toContain('"bg"');
});

test('a page without a fallback language keeps its language when one it does not offer arrives', async ({ page, context }) => {
  const warnings = unsupportedWarnings(page);
  let stripped = false;
  await page.route('**/i18next-supported.html', async (route) => {
    const response = await route.fetch();
    const html = await response.text();
    const body = html.replace('fallbackLng: "en",', '');
    stripped = body !== html;
    await route.fulfill({ response, body });
  });
  await gotoFixture(page, 'i18next-supported');
  expect(stripped).toBe(true);
  await expect(page.locator('#title')).toHaveText('Bestellungen');

  const other = await openStoreTab(context);
  await switchTo(other, 'bg');
  // The warning is logged before i18next is handed the language, which it resolves at once.
  await expect.poll(() => warnings).toHaveLength(1);
  await nextTick(page);
  await expect(page.locator('#language')).toHaveText('de');
  await expect(page.locator('#title')).toHaveText('Bestellungen');
});

// The i18next-lang fixture is written with `lang="en-GB"` and starts i18next in `en`. Its date and its time picker have no locale.
// It turns the document language on, unless `window.keepLang` is set before it loads.

test('with the document language on, <html lang> and the dates and times follow the language of i18next', async ({ page }) => {
  await gotoFixture(page, 'i18next-lang');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#label')).toHaveText('Due');
  await expect(page.locator('#date')).toHaveText('6/19/2026');
  await expect(page.locator('#time')).toHaveValue('01:30 PM');

  await page.locator('#german').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.locator('#label')).toHaveText('Fällig');
  await expect(page.locator('#date')).toHaveText('19.6.2026');
  await expect(page.locator('#time')).toHaveValue('13:30');
});

// The plugin writes `<html lang>` before the translations run again, and Alpine writes the bound labels before a configuration runs again.
// Only real Alpine and the real plugin have this order, in which each change is reported on its own.
test('with the document language on, a language switch draws a calendar and a slot picker once', async ({ page }) => {
  await gotoFixture(page, 'i18next-lang');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#calendar')).toContainText('All day');
  // A drawing empties its view once, so the removals from each view are counted.
  await page.evaluate(() => {
    window.drawings = { calendar: 0, locale: 0, slots: 0 };
    const count = (name, view) =>
      new MutationObserver((records) => {
        window.drawings[name] += records.filter((record) => record.removedNodes.length).length;
      }).observe(view, { childList: true });
    count('calendar', document.querySelector('#calendar [data-slot=calendar-view]'));
    count('locale', document.querySelector('#calendar-locale [data-slot=calendar-view]'));
    count('slots', document.querySelector('#slots [data-slot=slot-picker-day-grid]').firstElementChild);
  });

  await page.locator('#german').click();
  for (const calendar of ['#calendar', '#calendar-locale']) {
    await expect(page.locator(calendar)).toContainText('Heute');
    await expect(page.locator(calendar)).toContainText('Ganztags');
    await expect(page.locator(calendar)).toContainText('Juni 2026');
  }
  await expect(page.locator('#slots')).toContainText('Freitag');
  await expect(page.locator('#slots [data-slot=slot-picker-cell]').first()).toHaveAttribute('aria-label', / bis /);
  expect(await page.evaluate(() => window.drawings)).toEqual({ calendar: 1, locale: 1, slots: 1 });
});

test('with the document language on, a page that loads with a stored language comes up in it', async ({ page }) => {
  await page.addInitScript((key) => localStorage.setItem(key, 'de'), STORAGE_KEY);
  await gotoFixture(page, 'i18next-lang');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.locator('#label')).toHaveText('Fällig');
  await expect(page.locator('#date')).toHaveText('19.6.2026');
  await expect(page.locator('#time')).toHaveValue('13:30');
});

test('a page that has not turned the document language on keeps its <html lang> and its formats', async ({ page }) => {
  await page.addInitScript(() => (window.keepLang = true));
  await gotoFixture(page, 'i18next-lang');
  await expect(page.locator('#label')).toHaveText('Due');
  await expect(page.locator('#date')).toHaveText('19/06/2026');

  await page.locator('#german').click();
  // The label changes with the language, which is when <html lang> would have been written.
  await expect(page.locator('#label')).toHaveText('Fällig');
  await nextTick(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
  await expect(page.locator('#date')).toHaveText('19/06/2026');
  await expect(page.locator('#time')).toHaveValue('13:30');
});
