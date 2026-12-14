import { expect, test } from '@playwright/test';
import { drag, gotoFixture } from './helpers.js';

const gutter = (page) => page.locator('[data-slot=split-gutter]');
const width = (locator) => locator.boundingBox().then((box) => box.width);

// The split lays out in an animation frame, and the first layout gives the gutter its `aria-valuenow`.
const laidOut = (page) => expect(gutter(page)).toHaveAttribute('aria-valuenow', /^\d+$/);

// Drags the gutter to just inside the container's right edge. Far enough to
// hit the min clamp, but the pointer stays inside the viewport (Firefox
// handles out-of-viewport mouse targets unreliably).
async function dragToRightEdge(page) {
  const container = await page.locator('#split').boundingBox();
  const handle = await gutter(page).boundingBox();
  const dx = container.x + container.width - (handle.x + handle.width / 2) - 2;
  await drag(page, gutter(page), dx, 0);
}

test('panels share the container width evenly on first layout', async ({ page }) => {
  await gotoFixture(page, 'split');
  await expect(async () => {
    const a = await width(page.locator('#panel-a'));
    const b = await width(page.locator('#panel-b'));
    expect(Math.abs(a - b)).toBeLessThan(2);
    const container = await width(page.locator('#split'));
    const g = await width(gutter(page));
    expect(Math.abs(a + b + g - container)).toBeLessThan(2);
  }).toPass();
});

test('dragging the gutter resizes both panels', async ({ page }) => {
  await gotoFixture(page, 'split');
  await laidOut(page);
  const beforeA = await width(page.locator('#panel-a'));
  const beforeB = await width(page.locator('#panel-b'));
  await drag(page, gutter(page), 100, 0);
  // The drag moves in 10px steps, so only the layout of its last step is past 95px.
  await expect.poll(async () => (await width(page.locator('#panel-a'))) - beforeA).toBeGreaterThan(95);
  const afterA = await width(page.locator('#panel-a'));
  const afterB = await width(page.locator('#panel-b'));
  expect(afterA - beforeA).toBeGreaterThan(90);
  expect(afterA - beforeA).toBeLessThan(110);
  expect(beforeB - afterB).toBeGreaterThan(90);
});

test('a drag past the edge clamps at the shrinking panel data-min', async ({ page }) => {
  await gotoFixture(page, 'split');
  await dragToRightEdge(page);
  await expect.poll(async () => Math.round(await width(page.locator('#panel-b')))).toBe(100);
});

test('dragged sizes persist through localStorage across a reload', async ({ page }) => {
  await gotoFixture(page, 'split');
  await laidOut(page);
  const before = await width(page.locator('#panel-a'));
  await drag(page, gutter(page), 100, 0);
  await expect.poll(async () => (await width(page.locator('#panel-a'))) - before).toBeGreaterThan(95);
  const a = await width(page.locator('#panel-a'));
  // saveSizes debounces 200ms. The first layout saves an even split, and a
  // drag that stalls saves a step on the way, so the poll waits for the
  // fraction the panel ended on.
  const usable = (await width(page.locator('#split'))) - (await width(gutter(page)));
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('e2e.split.sizes')));
  await expect.poll(async () => Math.abs((await stored())?.[0] * usable - a)).toBeLessThan(2);
  expect(await stored()).toHaveLength(2);

  await page.reload();
  await gotoFixture(page, 'split');
  await expect.poll(async () => Math.abs((await width(page.locator('#panel-a'))) - a)).toBeLessThan(2);
});

test('the gutter is the first tab stop and the arrow keys resize the panels', async ({ page }) => {
  await gotoFixture(page, 'split');
  await laidOut(page);
  const before = await width(page.locator('#panel-a'));
  await page.keyboard.press('Tab');
  await expect(gutter(page)).toBeFocused();

  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => Math.round((await width(page.locator('#panel-a'))) - before)).toBe(30);

  await page.keyboard.press('Shift+ArrowRight');
  await expect.poll(async () => Math.round((await width(page.locator('#panel-a'))) - before)).toBe(130);

  await page.keyboard.press('Home');
  await expect.poll(async () => Math.round(await width(page.locator('#panel-a')))).toBe(100);
  await expect(gutter(page)).toHaveAttribute('aria-valuenow', /^\d+$/);
});

test('a nested vertical split does not inherit min-width from the outer horizontal split', async ({ page }) => {
  await gotoFixture(page, 'split-nested');
  await expect(page.locator('#outer > [data-slot=split-gutter]')).toHaveAttribute('aria-valuenow', /^\d+$/);
  await expect(page.locator('#inner > [data-slot=split-gutter]')).toHaveAttribute('aria-valuenow', /^\d+$/);
  const bottom = page.locator('#inner-bottom');
  const styles = await bottom.evaluate((el) => {
    const s = getComputedStyle(el);
    return { minWidth: s.minWidth, minHeight: s.minHeight };
  });
  expect(styles.minWidth).toBe('0px');
  expect(styles.minHeight).toBe('100px');
  // The inner panel fills its parent instead of being pinned wider than it.
  const outerB = await width(page.locator('#outer-b'));
  expect(Math.abs((await width(bottom)) - outerB)).toBeLessThan(2);
});

test('a container resize re-lays panels while honoring data-min', async ({ page }) => {
  await gotoFixture(page, 'split');
  await dragToRightEdge(page); // pin panel B at its min
  await page.setViewportSize({ width: 480, height: 720 });
  await expect(async () => {
    const a = await width(page.locator('#panel-a'));
    const b = await width(page.locator('#panel-b'));
    expect(a).toBeGreaterThanOrEqual(99);
    expect(b).toBeGreaterThanOrEqual(99);
    const container = await width(page.locator('#split'));
    const g = await width(gutter(page));
    expect(Math.abs(a + b + g - container)).toBeLessThan(2);
  }).toPass();
});

test('a panel dragged shut stops at its own border and leaves a fixed panel alone', async ({ page }) => {
  await gotoFixture(page, 'split-gutterless');
  await expect.poll(async () => Math.round(await width(page.locator('#fixed')))).toBe(200);
  const a = await width(page.locator('#panel-a'));
  // Well past the point where A has no content left.
  await drag(page, gutter(page), -(a + 40), 0);
  // The fixed panel is read from the same layout.
  await expect.poll(() => width(page.locator('#panel-a'))).toBeCloseTo(2, 1); // its two 1px borders
  expect(await width(page.locator('#fixed'))).toBeCloseTo(200, 1);
});

// Issue #164: a split that initialized under x-show="false" measured a 0x0 box, so
// data-size was consumed against nothing and both panels came out at 292px once revealed.
test('a split hidden by x-show applies data-size once revealed', async ({ page }) => {
  await gotoFixture(page, 'split-hidden');
  await page.locator('#reveal').click();
  await expect(async () => {
    expect(Math.round(await width(page.locator('#percent-a')))).toBe(150);
    expect(Math.round(await width(page.locator('#percent-b')))).toBe(434);
    expect(Math.round(await width(page.locator('#pixel-a')))).toBe(200);
    expect(Math.round(await width(page.locator('#pixel-b')))).toBe(384);
  }).toPass();
});
