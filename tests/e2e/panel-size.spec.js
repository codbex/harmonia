import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture, nextTick } from './helpers.js';

// Every trigger of the fixture is at 752px, so a panel of 100 rows has the most
// room above it and a panel of one row fits below it.
test.use({ viewport: { width: 1500, height: 900 } });

const trigger = (page) => page.locator('#select [data-slot=select-input]');
const search = (page) => page.locator('#select [data-slot=select-search-input]');

// The panel is placed asynchronously, so its side and its height are polled
// together with the number of rows, which tells the new content from the old.
function placed(page, id, field) {
  return page.evaluate(
    ([panelId, fieldSelector]) => {
      const panel = document.getElementById(panelId);
      const reference = document.querySelector(fieldSelector).getBoundingClientRect();
      return {
        rows: [...panel.querySelectorAll('[role=option], [role=menuitem], p')].filter((row) => row.checkVisibility()).length,
        side: panel.getBoundingClientRect().top < reference.top ? 'above' : 'below',
        height: panel.offsetHeight,
      };
    },
    [id, field]
  );
}

const panels = {
  select: {
    field: '#select [data-slot=select-input]',
    open: (page) => trigger(page).click(),
    all: (page) => search(page).fill(''),
    one: (page) => search(page).fill('Sofia'),
  },
  combobox: {
    field: '#combobox-field',
    open: (page) => page.locator('#combobox-field').fill('i'),
    all: (page) => page.locator('#combobox-field').fill('i'),
    one: (page) => page.locator('#combobox-field').fill('so'),
  },
  popover: {
    field: '#popover-trigger',
    open: (page) => page.locator('#popover-trigger').click(),
    all: (page) => page.evaluate(() => window.dispatchEvent(new CustomEvent('rows', { detail: 100 }))),
    one: (page) => page.evaluate(() => window.dispatchEvent(new CustomEvent('rows', { detail: 1 }))),
  },
  menu: {
    field: '#menu-trigger',
    open: (page) => page.locator('#menu-trigger').click(),
    all: (page) => page.evaluate(() => window.dispatchEvent(new CustomEvent('rows', { detail: 100 }))),
    one: (page) => page.evaluate(() => window.dispatchEvent(new CustomEvent('rows', { detail: 1 }))),
  },
};

for (const [name, { field, open, all, one }] of Object.entries(panels)) {
  test(`a ${name} panel goes back above its field when its content is back, without a loop error or a misplaced frame`, async ({ page }) => {
    await gotoFixture(page, 'panel-size');
    const panel = () => placed(page, `${name}-content`, field);
    await open(page);
    await expect.poll(panel).toMatchObject({ rows: 100, side: 'above' });
    await animationsDone(page);
    const first = await panel();
    expect(first.height).toBeGreaterThan(700);

    await page.evaluate((id) => {
      window.loopErrors = [];
      window.addEventListener('error', (event) => window.loopErrors.push(event.message));
      // A message posted from a frame is handled once the frame is painted, so
      // this reads what was painted, unless the rows changed in between, which
      // the next frame shows. 105px is the room below the field.
      window.clipped = 0;
      let changed = false;
      const { port1, port2 } = new MessageChannel();
      const target = document.getElementById(id);
      new MutationObserver((records) => {
        if (records.some((record) => record.type === 'childList' || record.target !== target)) changed = true;
      }).observe(target, { childList: true, attributes: true, attributeFilter: ['class'], subtree: true });
      port1.onmessage = () => {
        if (changed) return;
        const rows = [...target.querySelectorAll('[role=option], [role=menuitem], p')].filter((row) => row.checkVisibility()).length;
        if (rows === 100 && target.offsetHeight < 200) window.clipped++;
      };
      const frame = () => {
        changed = false;
        port2.postMessage(null);
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }, `${name}-content`);

    await one(page);
    await expect.poll(panel).toMatchObject({ rows: 1, side: 'below' });
    await all(page);
    await expect.poll(panel).toEqual(first);

    // A loop error is reported at the end of the frame that caused it.
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    expect(await page.evaluate(() => ({ errors: window.loopErrors, clipped: window.clipped }))).toEqual({ errors: [], clipped: 0 });
  });
}

test('a select opens above its field again after a search and a pick, as wide as the field', async ({ page }) => {
  await gotoFixture(page, 'panel-size');
  const panel = () => placed(page, 'select-content', panels.select.field);
  await trigger(page).click();
  await expect.poll(panel).toMatchObject({ rows: 100, side: 'above' });
  const first = await panel();
  const width = (selector) => page.locator(selector).evaluate((el) => el.offsetWidth);
  expect(await width('#select-content')).toBe(await width(panels.select.field));

  await search(page).fill('Sofia');
  await expect.poll(panel).toMatchObject({ rows: 1, side: 'below' });
  await nextTick(page);
  await page.locator('#select [role=option]', { hasText: 'Sofia' }).click();
  await expect(page.locator('#select-content')).toBeHidden();

  await trigger(page).click();
  await search(page).fill('');
  await expect.poll(panel).toEqual(first);
  await page.keyboard.press('Escape');
  await expect(page.locator('#select-content')).toBeHidden();
  await trigger(page).click();
  await expect.poll(panel).toEqual(first);
});

test('a select list keeps its scroll position when it is placed again', async ({ page }) => {
  await gotoFixture(page, 'panel-size');
  const panel = () => placed(page, 'select-content', panels.select.field);
  await trigger(page).click();
  await expect.poll(panel).toMatchObject({ rows: 100, side: 'above' });
  await animationsDone(page.locator('#select-content'));
  const first = await panel();
  const list = page.locator('#select-list');
  await list.evaluate((el) => {
    el.scrollTop = 700;
  });
  // The page moves the field up by 60px, which leaves that much less above it.
  await page.evaluate(() => {
    document.body.style.height = '2000px';
    window.scrollBy(0, 60);
  });
  await expect.poll(panel).toEqual({ ...first, height: first.height - 60 });
  // Firefox can round a scroll position to a fraction of a pixel.
  expect(Math.abs((await list.evaluate((el) => el.scrollTop)) - 700)).toBeLessThan(1);
});
