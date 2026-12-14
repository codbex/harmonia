import { expect, test } from '@playwright/test';
import { animationsDone, nextTick } from './helpers.js';

// The example templates under docs/public/templates/ double as end-to-end
// references, so each one has to load, route and render without a single
// console error or warning: a directive used against its contract throws or
// warns while it initializes, which is exactly what this catches. The e2e
// server maps the templates' /harmonia/ URLs onto dist/, node_modules/ and
// docs/public/ (see scripts/e2e-server.cjs).
const TEMPLATES = '/harmonia/templates';

// Placeholders for the routes whose id comes from the template's own store.
const INVOICE = Symbol('invoice');
const CHANNEL = Symbol('channel');
const DM = Symbol('dm');

const ROUTED = [
  {
    name: 'granite-erp',
    url: `${TEMPLATES}/granite-erp/index.html`,
    routes: ['/', '/inbox', '/approvals', '/invoices', INVOICE, '/bills', '/customers', '/vendors', '/inventory', '/documents', '/reports', '/settings', '/does-not-exist'],
  },
  {
    name: 'onyx-chat',
    url: `${TEMPLATES}/onyx-chat/index.html`,
    routes: ['/', '/channels', CHANNEL, DM, '/activity', '/people', '/settings', '/does-not-exist'],
  },
  {
    name: 'quartz-docs',
    url: `${TEMPLATES}/quartz-docs/index.html`,
    routes: ['/', '/guide/what-is-quartz', '/guide/getting-started', '/guide/queries', '/guide/caching', '/api', '/blog', '/blog/quartz-1-1', '/blog/announcing-quartz-1-0', '/does-not-exist'],
  },
];

// Records everything that would make a template a bad reference: console
// errors and warnings, uncaught exceptions, and requests that failed or 404ed.
// Each entry is prefixed with the route that was showing at the time.
function watch(page) {
  const problems = [];
  const state = { route: 'load' };
  const report = (text) => problems.push(`[${state.route}] ${text}`);
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') report(`console.${message.type()}: ${message.text()}`);
  });
  page.on('pageerror', (error) => report(`pageerror: ${error.message}`));
  page.on('requestfailed', (request) => report(`request failed: ${request.url()}`));
  page.on('response', (response) => {
    if (response.status() >= 400) report(`http ${response.status()}: ${response.url()}`);
  });
  return { problems, state };
}

// An id reference that points at nothing and an id used twice are silent in
// the console, so they are read from the DOM of whatever the page shows.
function idProblems(page) {
  return page.evaluate(() => {
    const found = [];
    const counts = {};
    for (const el of document.querySelectorAll('[id]')) counts[el.id] = (counts[el.id] || 0) + 1;
    for (const id in counts) if (counts[id] > 1) found.push(`duplicate id: ${id}`);
    for (const attribute of ['for', 'aria-labelledby', 'aria-describedby']) {
      for (const el of document.querySelectorAll(`[${attribute}]`)) {
        for (const id of el.getAttribute(attribute).split(/\s+/).filter(Boolean)) {
          if (!document.getElementById(id)) found.push(`${attribute} points at a missing id: ${id}`);
        }
      }
    }
    return found;
  });
}

// Counts the requests the page made with `fetch` that are not answered yet. The
// count drops before the code that made the request sees the answer.
function countFetches(page) {
  return page.addInitScript(() => {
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
}

// Waits until Alpine has run its pending ticks, every request is answered and every
// transition has ended, so the console output they cause is reported before the test moves on.
async function quiet(page) {
  await nextTick(page);
  await expect.poll(() => page.evaluate(() => window.pendingFetches)).toBe(0);
  await animationsDone(page);
}

async function load(page, url) {
  await page.goto(url);
  await page.waitForFunction(() => window.Alpine && window.Harmonia);
  await page.waitForSelector('[data-slot]', { state: 'attached' });
}

function resolveRoute(page, route) {
  if (route === INVOICE) return page.evaluate(() => '/invoices/' + window.Alpine.store('erp').invoices[0].id);
  if (route === CHANNEL) return page.evaluate(() => '/channels/' + window.Alpine.store('chat').channels[0].id);
  if (route === DM) return page.evaluate(() => '/dms/' + window.Alpine.store('chat').dms[0].id);
  return route;
}

// The routed templates use hash routing, so a route change is a hash change.
// Pinecone Router fetches the fragment and Alpine initializes it, after which
// the outlet holds a fresh tree of directives.
async function visit(page, route) {
  // A fresh load has no hash yet and shows the "/" route.
  const current = (await page.evaluate(() => location.hash)) || '#/';
  if (current !== '#' + route) {
    const outletBefore = await page.locator('#page-outlet').innerHTML();
    await page.evaluate((hash) => {
      location.hash = '#' + hash;
    }, route);
    await expect.poll(() => page.locator('#page-outlet').innerHTML()).not.toBe(outletBefore);
  }
  await expect.poll(() => page.locator('#page-outlet [data-slot]').count()).toBeGreaterThan(0);
  // Fragment transitions and icons loaded from a link finish before the next
  // route, so their console output is attributed to this one.
  await quiet(page);
}

test.describe('single-page templates', () => {
  test('slate-dashboard renders without console errors', async ({ page }) => {
    const { problems } = watch(page);
    await countFetches(page);
    await load(page, `${TEMPLATES}/slate/slate-dashboard.html`);
    await expect.poll(() => page.locator('[data-slot]').count()).toBeGreaterThan(100);
    await quiet(page);
    problems.push(...(await idProblems(page)));
    expect(problems).toEqual([]);
  });

  test.describe('ember-habits', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('renders without console errors on a phone viewport', async ({ page }) => {
      const { problems } = watch(page);
      await countFetches(page);
      await load(page, `${TEMPLATES}/ember/ember-habits.html`);
      await expect.poll(() => page.locator('[data-slot]').count()).toBeGreaterThan(100);
      await quiet(page);
      problems.push(...(await idProblems(page)));
      expect(problems).toEqual([]);
    });
  });
});

test.describe('routed templates', () => {
  for (const template of ROUTED) {
    test(`${template.name} renders every route without console errors`, async ({ page }) => {
      const { problems, state } = watch(page);
      await countFetches(page);
      await load(page, template.url);
      await expect.poll(() => page.locator('#page-outlet [data-slot]').count()).toBeGreaterThan(0);
      for (const entry of template.routes) {
        const route = await resolveRoute(page, entry);
        state.route = route;
        await visit(page, route);
        for (const problem of await idProblems(page)) problems.push(`[${route}] ${problem}`);
      }
      expect(problems).toEqual([]);
    });
  }
});

// A sheet keeps focus inside itself, so the navigation drawer of a template
// has to close on Escape or a keyboard user can only leave it by navigating.
test.describe('navigation drawer', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  const DRAWERS = [
    { name: 'slate-dashboard', url: `${TEMPLATES}/slate/slate-dashboard.html` },
    { name: 'granite-erp', url: `${TEMPLATES}/granite-erp/index.html` },
    { name: 'onyx-chat', url: `${TEMPLATES}/onyx-chat/index.html` },
    // The home page of the docs template has no sidebar, so open a guide.
    { name: 'quartz-docs', url: `${TEMPLATES}/quartz-docs/index.html#/guide/what-is-quartz` },
  ];

  for (const template of DRAWERS) {
    test(`${template.name} closes its navigation drawer on Escape`, async ({ page }) => {
      await load(page, template.url);
      await page.getByRole('button', { name: 'Open navigation' }).click();
      const drawer = page.getByRole('dialog', { name: 'Navigation' });
      await expect(drawer).toBeVisible();
      await expect.poll(() => drawer.evaluate((el) => el.contains(document.activeElement))).toBe(true);
      await page.keyboard.press('Escape');
      await expect(drawer).toBeHidden();
    });
  }

  test('quartz-docs moves focus to the page after a pick in the drawer', async ({ page }) => {
    await load(page, `${TEMPLATES}/quartz-docs/index.html#/guide/what-is-quartz`);
    await page.getByRole('button', { name: 'Open navigation' }).click();
    const drawer = page.getByRole('dialog', { name: 'Navigation' });
    await drawer.getByRole('link', { name: 'Caching' }).click();
    await expect(drawer).toBeHidden();
    await expect(page).toHaveURL(/#\/guide\/caching$/);
    // The closing drawer hands focus back to the button that opened it, so the
    // page has to take focus after that.
    await expect.poll(() => page.evaluate(() => document.getElementById('page-outlet').contains(document.activeElement))).toBe(true);
  });
});

test('granite-erp opens the new invoice sheet on its first field', async ({ page }) => {
  await load(page, `${TEMPLATES}/granite-erp/index.html#/invoices`);
  await page.getByRole('button', { name: 'New invoice' }).click();
  await expect(page.getByRole('dialog', { name: 'New invoice' })).toBeVisible();
  await expect(page.locator('#ni-customer')).toBeFocused();
});

// The library applies a mode picked in another tab or frame of the same
// origin, and the template's own theme control has to follow it.
test.describe('theme control', () => {
  const store = (name, read) => `(() => { const store = window.Alpine.store('${name}'); return ${read}; })()`;
  const THEMED = [
    { name: 'slate-dashboard', url: `${TEMPLATES}/slate/slate-dashboard.html`, mode: `window.Alpine.$data(document.body).settings.theme` },
    { name: 'ember-habits', url: `${TEMPLATES}/ember/ember-habits.html`, mode: `window.Alpine.$data(document.querySelector('[x-data]')).settings.theme` },
    { name: 'granite-erp', url: `${TEMPLATES}/granite-erp/index.html`, mode: store('erp', 'store.settings.theme') },
    { name: 'onyx-chat', url: `${TEMPLATES}/onyx-chat/index.html`, mode: store('chat', 'store.settings.theme') },
    { name: 'quartz-docs', url: `${TEMPLATES}/quartz-docs/index.html`, mode: store('quartz', 'store.theme') },
  ];

  for (const template of THEMED) {
    test(`${template.name} follows a mode picked in another tab`, async ({ page, context }) => {
      await load(page, template.url);
      expect(await page.evaluate(template.mode)).toBe('auto');
      const other = await context.newPage();
      await load(other, template.url);
      await other.evaluate(() => window.Harmonia.setColorScheme('dark'));
      await expect.poll(() => page.evaluate(template.mode)).toBe('dark');
    });
  }
});
