import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

// A series is painted with a `fill-chart-N` class that reads the
// `--chart-color-N` theme variable. Whether the rendered color really follows
// the variable is real CSS, which the unit suite cannot see.
const barFill = (page, seriesIndex) =>
  page.evaluate((i) => {
    const bars = document.querySelectorAll('#bar [data-slot=chart-bar]');
    return getComputedStyle(bars[i]).fill;
  }, seriesIndex);

// The computed fill of an SVG probe painted straight from the variable, so it
// serializes exactly like a bar's computed fill.
const variableFill = (page, name) =>
  page.evaluate((n) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.style.fill = `var(${n})`;
    svg.appendChild(rect);
    document.body.appendChild(svg);
    const fill = getComputedStyle(rect).fill;
    svg.remove();
    return fill;
  }, name);

test.beforeEach(async ({ page }) => {
  await gotoFixture(page, 'chart');
  await page.waitForSelector('#bar [data-slot=chart-bar]', { state: 'attached' });
});

test('series without a color paint with the chart color variables', async ({ page }) => {
  const first = await variableFill(page, '--chart-color-1');
  const second = await variableFill(page, '--chart-color-2');
  await expect.poll(() => barFill(page, 0)).toBe(first);
  await expect.poll(() => barFill(page, 1)).toBe(second);
});

test('overriding a chart color variable recolors the chart without a re-render', async ({ page }) => {
  // The bars have no color transition, so the fill of a drawn bar is final.
  const green = await barFill(page, 2);
  await page.evaluate(() => document.documentElement.style.setProperty('--chart-color-1', 'rgb(1, 2, 3)'));
  await expect.poll(() => barFill(page, 0)).toBe('rgb(1, 2, 3)');
  // A deprecated standard color name keeps its fixed color.
  expect(await barFill(page, 2)).toBe(green);
});

// Whether a frame is painted with the drawing of its own size is a matter of
// when the browser lays out and paints, which the unit suite cannot see.
// A `ResizeObserver` made after the chart's own runs after it, right before the
// frame is painted, so what it reads is what that frame shows.
const watchPaintedFrames = (page, id) =>
  page.evaluate((chartId) => {
    const chart = document.getElementById(chartId);
    window.paintedFrames = [];
    window.loopErrors = 0;
    window.addEventListener('error', (event) => {
      if (/ResizeObserver loop/.test(event.message)) window.loopErrors++;
    });
    new ResizeObserver(() => {
      const svg = chart.querySelector('[data-slot=chart-svg]');
      window.paintedFrames.push({ box: chart.getBoundingClientRect().width, drawing: Number(svg.getAttribute('width')) });
    }).observe(chart);
  }, id);

const paintedFrames = (page) => page.evaluate(() => window.paintedFrames);

// A loop error is reported in the frame of the report that caused it.
const loopErrors = async (page) => {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  return page.evaluate(() => window.loopErrors);
};

test('a resized chart is drawn at its new size in the frame that paints it', async ({ page }) => {
  await watchPaintedFrames(page, 'resized');
  // The observer's first report, of the size the chart already has.
  await expect.poll(async () => (await paintedFrames(page)).length).toBe(1);

  await page.evaluate(() => {
    document.getElementById('resize-box').style.width = '20rem';
  });
  await expect.poll(async () => (await paintedFrames(page)).length).toBeGreaterThan(1);

  const frames = await paintedFrames(page);
  expect(frames.at(-1).box).toBe(320);
  expect(frames.map((frame) => frame.drawing)).toEqual(frames.map((frame) => frame.box));
  expect(await loopErrors(page)).toBe(0);
});

test('a chart that was hidden is drawn in the first frame that shows it', async ({ page }) => {
  await watchPaintedFrames(page, 'shown-later');
  await page.evaluate(() => {
    document.getElementById('hidden-box').style.display = '';
  });
  // Some engines report the hidden chart once before, with an empty box.
  await expect.poll(async () => (await paintedFrames(page)).at(-1)?.box).toBe(480);

  const frames = await paintedFrames(page);
  expect(frames.map((frame) => frame.drawing)).toEqual(frames.map((frame) => frame.box));
  expect(await loopErrors(page)).toBe(0);
});
