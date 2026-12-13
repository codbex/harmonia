import { expect, test } from '@playwright/test';
import { animationsDone, FIXED_TIME, gotoFixture, seedColorScheme } from './helpers.js';

// WCAG 2: text needs 4.5:1 against what is behind it, an outline 3:1 against the surface around it.
const TEXT_MIN = 4.5;
const BORDER_MIN = 3;

// Runs in the page. Measures every colored slot, tile, day pill and calendar event under `root`.
// Colors are composited on a 1px canvas, so a translucent layer or an `opacity` counts.
// A `fill` row is the filled item's background against the surface around it.
function measure(rootSelector) {
  const COLOR_NAME = /^(blue|red|green|yellow|purple|pink|indigo|orange|gray|teal) (confirmed|unconfirmed|rejected)/;
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const paint = (layers) => {
    ctx.clearRect(0, 0, 1, 1);
    layers.forEach(({ color, alpha = 1 }) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
    });
    ctx.globalAlpha = 1;
    return ctx.getImageData(0, 0, 1, 1).data;
  };
  const isOpaque = (color) => paint([{ color }])[3] === 255;
  // The backgrounds from the first opaque one up to `el`, bottom first.
  const backdrop = (el) => {
    const layers = [];
    for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
      const color = getComputedStyle(node).backgroundColor;
      if (paint([{ color }])[3] === 0) continue;
      layers.unshift({ color });
      if (isOpaque(color)) return layers;
    }
    layers.unshift({ color: 'white' });
    return layers;
  };
  const luminance = ([r, g, b]) => {
    const lin = (v) => {
      const c = v / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  };
  const ratio = (a, b) => {
    const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
    return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100;
  };

  const rows = [];
  const add = (where, label, kind, fg, behind) => rows.push({ where, label, kind, ratio: ratio(paint([...behind, fg]), paint(behind)) });

  const items = [];
  document.querySelectorAll(`${rootSelector} [data-colored="true"]`).forEach((el) => items.push({ el, label: el.querySelector('[data-slot="slot-picker-desc"]')?.textContent }));
  document.querySelectorAll(`${rootSelector} [data-slot="slot-picker-day-desc"]`).forEach((el) => items.push({ el, label: el.textContent }));
  document.querySelectorAll(`${rootSelector} button[aria-label]`).forEach((el) => {
    const match = el.getAttribute('aria-label').match(COLOR_NAME);
    if (match) items.push({ el, label: match[0] });
  });

  items.forEach(({ el, label }) => {
    const where = el.closest('[id]').id;
    const style = getComputedStyle(el);
    const inside = backdrop(el);
    add(where, label, 'text', { color: style.color }, inside);
    // The calendar's time line under an event's title.
    const timeLine = el.children[1];
    if (timeLine && timeLine.tagName === 'DIV') {
      add(where, label, 'time', { color: getComputedStyle(timeLine).color, alpha: Number(getComputedStyle(timeLine).opacity) }, inside);
    }
    const around = backdrop(el.parentElement);
    const outlined = /unconfirmed|rejected/.test(label);
    if (outlined && style.borderTopStyle !== 'none' && parseFloat(style.borderTopWidth) > 0) add(where, label, 'border', { color: style.borderTopColor }, around);
    if (!outlined) add(where, label, 'fill', { color: style.backgroundColor }, around);
  });
  return rows;
}

const failures = (rows) =>
  rows.filter((row) => (row.kind === 'text' || row.kind === 'time' ? row.ratio < TEXT_MIN : row.kind === 'border' ? row.ratio < BORDER_MIN : false)).map((row) => `${row.where} ${row.label} ${row.kind} ${row.ratio}`);

for (const scheme of ['light', 'dark']) {
  test.describe(`${scheme} theme`, () => {
    test.beforeEach(async ({ page, context }) => {
      await seedColorScheme(context, scheme);
      await page.clock.setFixedTime(FIXED_TIME);
      await gotoFixture(page, 'event-colors');
      await page.waitForSelector('#week-card button[aria-label^="teal rejected"]', { state: 'attached' });
      // The colors of the slots and buttons transition in once their directives have styled them.
      await animationsDone(page);
    });

    test('slots, selected slots and day pills reach the contrast minimum', async ({ page }) => {
      const rows = await page.evaluate(measure, '[x-h-slot-picker]');
      // 10 colors in 3 statuses, unselected and selected, and as day pills.
      expect(rows.filter((row) => row.kind === 'text')).toHaveLength(90);
      expect(failures(rows)).toEqual([]);
    });

    test('calendar events reach the contrast minimum on the page and in a card', async ({ page }) => {
      const rows = await page.evaluate(measure, '[x-h-calendar]');
      expect(rows.filter((row) => row.kind === 'time').length).toBe(60);
      expect(failures(rows)).toEqual([]);
    });

    test('a calendar in a card paints the page background under its views and the card under its toolbar', async ({ page }) => {
      const colors = await page.evaluate(() => {
        const calendar = document.querySelector('#month-card');
        const bg = (node) => getComputedStyle(node).backgroundColor;
        return { body: bg(document.body), card: bg(document.querySelector('#surface-card')), host: bg(calendar), toolbar: bg(calendar.firstElementChild), view: bg(calendar.querySelector(':scope > [data-slot="calendar-view"]')) };
      });
      expect(colors.view).toBe(colors.body);
      // The light theme's card and page are both white.
      if (scheme === 'dark') expect(colors.card).not.toBe(colors.body);
      expect(colors.host).toBe('rgba(0, 0, 0, 0)');
      expect(colors.toolbar).toBe('rgba(0, 0, 0, 0)');
    });

    test('events listed in the "+N more" popover reach the contrast minimum', async ({ page }) => {
      for (const surface of ['page', 'card']) {
        await page.locator(`#month-${surface} [data-slot="overflow-more-btn"]`).first().click();
        const popover = page.locator(`#month-${surface} [role="dialog"]`);
        await expect(popover).toBeVisible();
        const rows = await page.evaluate(measure, `#month-${surface} [role="dialog"]`);
        expect(rows.filter((row) => row.kind === 'text').length).toBeGreaterThan(0);
        expect(failures(rows)).toEqual([]);
        await page.keyboard.press('Escape');
        await expect(popover).toBeHidden();
      }
    });
  });
}
