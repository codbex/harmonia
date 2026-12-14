import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await gotoFixture(page, 'combobox');
});

// The gap between the field and the panel, measured on the side the panel
// opened on. The dropdown variant leaves 4px between them.
const GAP = 4;

test('a dropdown panel in a dialog floats over the footer instead of growing the content', async ({ page }) => {
  await page.locator('#dialog-open').click();
  // The dialog focuses the field in the same step that shows it.
  await expect(page.locator('#dialog-field')).toBeFocused();
  const before = await page.locator('#dialog-content').evaluate((content) => content.scrollHeight);
  await page.locator('#dialog-field').fill('b');
  const measure = () =>
    page.locator('#dialog').evaluate((block) => {
      const content = block.querySelector('#dialog-content');
      const panel = block.querySelector('#dialog-panel');
      const field = block.querySelector('#dialog-field');
      const options = panel.querySelectorAll('[role=option]');
      const last = options[options.length - 1].getBoundingClientRect();
      const hit = document.elementFromPoint(last.x + last.width / 2, last.y + last.height / 2);
      return {
        scrollHeight: content.scrollHeight,
        clientHeight: content.clientHeight,
        options: options.length,
        pastContent: panel.getBoundingClientRect().bottom - content.getBoundingClientRect().bottom,
        gap: panel.getBoundingClientRect().top - field.getBoundingClientRect().bottom,
        panelWidth: panel.getBoundingClientRect().width,
        fieldWidth: field.getBoundingClientRect().width,
        lastHit: panel.contains(hit),
      };
    });
  // The panel is placed asynchronously, which can outlast a fixed wait, so its place under the field is polled.
  await expect.poll(async () => Math.abs((await measure()).gap - GAP)).toBeLessThan(1);
  const result = await measure();
  expect(result.options).toBe(4);
  expect(result.scrollHeight).toBe(before);
  expect(result.scrollHeight).toBe(result.clientHeight);
  expect(result.pastContent).toBeGreaterThan(0);
  expect(Math.abs(result.gap - GAP)).toBeLessThan(1);
  // The field gives its children `w-full`, which on a panel placed against the
  // dialog would make it as wide as the dialog.
  expect(Math.abs(result.panelWidth - result.fieldWidth)).toBeLessThan(0.5);
  expect(result.lastHit).toBe(true);
});

test('a pick with the mouse keeps focus in the field, so typing goes on there', async ({ page }) => {
  // The option's click handler hides the panel. Had the click focused the
  // option, focus would drop to the page with it.
  await page.locator('#dialog-open').click();
  const field = page.locator('#dialog-field');
  await field.fill('b');
  await page.locator('#dialog-panel [role=option]').first().click();
  await expect(page.locator('#dialog-panel')).toBeHidden();
  await expect(field).toBeFocused();
  await page.keyboard.type('d');
  await expect(field).toHaveValue('d');
  await expect(page.locator('#dialog [data-slot=dialog-overlay]')).toHaveAttribute('data-open', 'true');
});

test('a dropdown panel follows its field when the area around it scrolls', async ({ page }) => {
  const box = page.locator('#scroll-box');
  const before = await box.evaluate((el) => el.scrollHeight);
  await page.locator('#scroll-field').fill('b');
  const measure = () =>
    page.locator('#scroll').evaluate((block) => ({
      scrollHeight: block.querySelector('#scroll-box').scrollHeight,
      gap: block.querySelector('#scroll-panel').getBoundingClientRect().top - block.querySelector('#scroll-field').getBoundingClientRect().bottom,
    }));
  // The panel is placed and moved asynchronously, which can outlast a fixed wait, so its gap to the field is polled.
  const gapOff = async () => Math.abs((await measure()).gap - GAP);
  await expect.poll(gapOff).toBeLessThan(1);
  expect((await measure()).scrollHeight).toBe(before);
  await box.evaluate((el) => {
    el.scrollTop = 40;
  });
  // Until the panel follows, the gap is off by the 40px the field moved.
  await expect.poll(gapOff).toBeLessThan(1);
});

test('a dropdown panel opens above a field near the bottom of the viewport and stays there as the results change', async ({ page }) => {
  const field = page.locator('#flip-field');
  // Brings the field to 16px above the bottom edge, with far more room above.
  await field.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().bottom - innerHeight + 16));
  const measure = () =>
    page.locator('#flip').evaluate((block) => ({
      options: block.querySelectorAll('[role=option]').length,
      gap: block.querySelector('#flip-field').getBoundingClientRect().top - block.querySelector('#flip-panel').getBoundingClientRect().bottom,
    }));
  // The panel is placed asynchronously, which can outlast a fixed wait. The count is polled with the
  // place, so the poll cannot pass on the old results before the filter has run.
  const placed = async () => {
    const { options, gap } = await measure();
    return { options, placed: Math.abs(gap - GAP) < 1 };
  };
  await field.fill('b');
  await expect.poll(placed).toEqual({ options: 4, placed: true });
  await field.fill('bo');
  await expect.poll(placed).toEqual({ options: 3, placed: true });
});

test('a dropdown panel opens without a ResizeObserver loop error and is never shown before it is placed', async ({ page }) => {
  await page.evaluate((gap) => {
    // Every browser reports the loop as an error event on the window, which
    // not every one also raises as a page error.
    window.loopErrors = [];
    window.addEventListener('error', (event) => window.loopErrors.push(event.message));
    // Read at the start of each frame, so what the frame before painted. A
    // panel that could be seen anywhere but under its field is recorded.
    window.misplaced = [];
    const pairs = [
      ['scroll-panel', 'scroll-field'],
      ['dialog-panel', 'dialog-field'],
    ].map((ids) => ids.map((id) => document.getElementById(id)));
    const check = () => {
      for (const [panel, field] of pairs) {
        const style = getComputedStyle(panel);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        const off = panel.getBoundingClientRect().top - field.getBoundingClientRect().bottom - gap;
        if (Math.abs(off) >= 1) window.misplaced.push(`${panel.id} ${off}px`);
      }
      requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  }, GAP);
  const openNarrowAndClear = async (fieldId, panelId) => {
    const field = page.locator(`#${fieldId}`);
    const gapOff = async () => Math.abs((await page.evaluate(([f, p]) => document.getElementById(p).getBoundingClientRect().top - document.getElementById(f).getBoundingClientRect().bottom, [fieldId, panelId])) - GAP);
    await field.fill('b');
    // The panel is placed asynchronously, which can outlast a fixed wait, so its gap to the field is polled.
    await expect.poll(gapOff).toBeLessThan(1);
    await field.fill('bo');
    await expect(page.locator(`#${panelId} [role=option]`)).toHaveCount(3);
    await field.fill('');
    await expect(page.locator(`#${panelId}`)).toBeHidden();
  };
  // On the page first, since the open dialog would keep focus inside it.
  await openNarrowAndClear('scroll-field', 'scroll-panel');
  await page.locator('#dialog-open').click();
  await expect(page.locator('#dialog-field')).toBeFocused();
  await animationsDone(page);
  await openNarrowAndClear('dialog-field', 'dialog-panel');
  // A loop error is reported at the end of the frame that caused it.
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(await page.evaluate(() => ({ errors: window.loopErrors, misplaced: window.misplaced }))).toEqual({ errors: [], misplaced: [] });
});
