import { expect, test } from '@playwright/test';
import { gotoFixture, settle } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await gotoFixture(page, 'tooltip');
});

// The tooltip is the trigger's next sibling in every fixture block.
const tooltipOf = (page, id) => page.locator(`#${id} + [data-slot=tooltip]`);

async function hoverShows(page, id) {
  await page.locator(`#${id}`).hover();
  await settle(page);
  return tooltipOf(page, id).isVisible();
}

test('a truncated table value shows its tooltip and a value that fits does not', async ({ page }) => {
  expect(await hoverShows(page, 'name-long')).toBe(true);
  expect(await hoverShows(page, 'name-short')).toBe(false);
  await expect(tooltipOf(page, 'name-long')).toBeHidden();
});

test('the widest value of a column fits exactly and shows no tooltip', async ({ page }) => {
  expect(await hoverShows(page, 'owner-widest')).toBe(false);
  expect(await hoverShows(page, 'padded-fit')).toBe(false);
});

test('a label cut inside the trigger counts as truncated', async ({ page }) => {
  expect(await hoverShows(page, 'button-narrow')).toBe(true);
  expect(await hoverShows(page, 'button-wide')).toBe(false);
});

// Four pixels of the label are cut, fewer than the icon after it is wide, so
// the cut text still ends inside the button's own box.
test('a label cut inside the trigger counts when an icon follows it', async ({ page }) => {
  expect(await hoverShows(page, 'button-trailing')).toBe(false);
  await page.locator('#after').hover();
  await page.locator('#button-trailing span').evaluate((label) => {
    label.style.maxWidth = `${label.getBoundingClientRect().width - 4}px`;
  });
  expect(await hoverShows(page, 'button-trailing')).toBe(true);
});

test('text that fits shows no tooltip beside visually hidden text or in an unevenly padded box', async ({ page }) => {
  expect(await hoverShows(page, 'button-sr')).toBe(false);
  expect(await hoverShows(page, 'padded-uneven')).toBe(false);
});

// clamp-one is clamped to one line, which wraps its text, so its cut text is not wider than its box.
// clamp-tight has a line height of 1, where the letters of a last line that fits reach below the box.
test('text cut by a line clamp shows its tooltip and clamped text that fits does not', async ({ page }) => {
  expect(await hoverShows(page, 'clamp-long')).toBe(true);
  expect(await hoverShows(page, 'clamp-one')).toBe(true);
  expect(await hoverShows(page, 'row-clamp')).toBe(true);
  expect(await hoverShows(page, 'clamp-short')).toBe(false);
  expect(await hoverShows(page, 'clamp-tight')).toBe(false);
});

test('visually hidden text inside the element that cuts does not count as cut text', async ({ page }) => {
  expect(await hoverShows(page, 'sr-inside')).toBe(false);
});

// Width just under the text's own width, but rounded to the same whole pixel,
// so scrollWidth and clientWidth read the cut text as fitting.
test('text cut by less than a pixel shows its tooltip', async ({ page }) => {
  await page.locator('#subpixel').evaluate((el) => {
    el.style.width = 'max-content';
    const range = document.createRange();
    range.selectNodeContents(el);
    const natural = range.getBoundingClientRect().width;
    el.style.width = `${(Math.round(natural) - 0.5 + natural) / 2}px`;
  });
  expect(await hoverShows(page, 'subpixel')).toBe(true);
});

test('focus shows the tooltip of a truncated value only', async ({ page }) => {
  await page.keyboard.press('Tab');
  await expect(page.locator('#name-long')).toBeFocused();
  await settle(page);
  await expect(tooltipOf(page, 'name-long')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.locator('#owner-widest')).toBeFocused();
  await settle(page);
  await expect(tooltipOf(page, 'name-long')).toBeHidden();
  await expect(tooltipOf(page, 'owner-widest')).toBeHidden();
});

test('a truncated trigger is not described by its tooltip', async ({ page }) => {
  await expect(page.locator('#name-long')).not.toHaveAttribute('aria-describedby');
  await expect(page.locator('#button-narrow')).not.toHaveAttribute('aria-describedby');
});

// The tooltip's box against the visible width, with 20rem in pixels.
function tooltipBox(page, id) {
  return tooltipOf(page, id).evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return {
      left: rect.left,
      right: rect.right,
      width: rect.width,
      viewport: document.documentElement.clientWidth,
      rem20: parseFloat(getComputedStyle(document.documentElement).fontSize) * 20,
      overflows: el.scrollWidth > el.clientWidth,
    };
  });
}

// name-long and note-long sit in nowrap table cells, wide-box in a positioned
// element wider than the screen, which the tooltip used to take its width from.
// The tooltip of long-word holds a single word that is wider than 20rem.
for (const id of ['name-long', 'note-long', 'right-edge', 'wide-box', 'long-word']) {
  test(`a long tooltip wraps at 20rem and keeps 4px inside the viewport (${id})`, async ({ page }) => {
    expect(await hoverShows(page, id)).toBe(true);
    const box = await tooltipBox(page, id);
    expect(box.overflows).toBe(false);
    expect(box.width).toBeLessThanOrEqual(box.rem20 + 0.5);
    expect(box.left).toBeGreaterThanOrEqual(4 - 0.5);
    expect(box.right).toBeLessThanOrEqual(box.viewport - 4 + 0.5);
  });
}

test('on a narrow screen the viewport sets the width of a long tooltip', async ({ page }) => {
  await page.setViewportSize({ width: 300, height: 600 });
  expect(await hoverShows(page, 'right-edge')).toBe(true);
  const box = await tooltipBox(page, 'right-edge');
  expect(box.left).toBeCloseTo(4, 0);
  expect(box.right).toBeCloseTo(box.viewport - 4, 0);
});

test('a max-w- class on the tooltip sets where its text wraps, up to the width in view', async ({ page }) => {
  expect(await hoverShows(page, 'own-limit')).toBe(true);
  const box = await tooltipBox(page, 'own-limit');
  const rem16 = (box.rem20 / 20) * 16;
  expect(box.overflows).toBe(false);
  expect(box.width).toBeLessThanOrEqual(rem16 + 0.5);
  expect(box.width).toBeGreaterThan(rem16 * 0.75);

  await page.locator('#after').hover();
  await page.setViewportSize({ width: 200, height: 600 });
  expect(await hoverShows(page, 'own-limit')).toBe(true);
  const narrow = await tooltipBox(page, 'own-limit');
  expect(narrow.left).toBeCloseTo(4, 0);
  expect(narrow.right).toBeCloseTo(narrow.viewport - 4, 0);
});

// The arrow's box, as drawn after its 45 degree turn, against the tooltip's
// sides and rounded corners.
function arrowBox(page, id) {
  return tooltipOf(page, id).evaluate((tip) => {
    const arrow = tip.lastElementChild;
    const box = tip.getBoundingClientRect();
    const drawn = arrow.getBoundingClientRect();
    return {
      hidden: arrow.hidden,
      fromLeft: drawn.left - box.left,
      fromRight: box.right - drawn.right,
      radius: parseFloat(getComputedStyle(tip).borderBottomLeftRadius),
    };
  });
}

for (const id of ['edge-left', 'edge-right']) {
  test(`the arrow stays clear of the rounded corners at the screen edge (${id})`, async ({ page }) => {
    expect(await hoverShows(page, id)).toBe(true);
    const arrow = await arrowBox(page, id);
    expect(arrow.hidden).toBe(false);
    expect(arrow.fromLeft).toBeGreaterThanOrEqual(arrow.radius - 0.5);
    expect(arrow.fromRight).toBeGreaterThanOrEqual(arrow.radius - 0.5);
  });
}

test('the arrow is hidden when it cannot point at its trigger', async ({ page }) => {
  expect(await hoverShows(page, 'edge-small')).toBe(true);
  expect((await arrowBox(page, 'edge-small')).hidden).toBe(true);

  // A pointer cannot reach a trigger scrolled out of view, so the event is dispatched.
  await page.locator('#scroller').evaluate((scroller) => {
    scroller.scrollLeft = scroller.scrollWidth;
  });
  await page.locator('#scrolled-out').dispatchEvent('pointerenter');
  await settle(page);
  await expect(tooltipOf(page, 'scrolled-out')).toBeVisible();
  expect((await arrowBox(page, 'scrolled-out')).hidden).toBe(true);
});
