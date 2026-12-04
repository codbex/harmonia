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

test('a long tooltip inside a table cell wraps within the viewport', async ({ page }) => {
  expect(await hoverShows(page, 'note-long')).toBe(true);
  const box = await tooltipOf(page, 'note-long').evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return { whiteSpace: getComputedStyle(el).whiteSpace, left: rect.left, right: rect.right, viewport: innerWidth };
  });
  expect(box.whiteSpace).toBe('normal');
  expect(box.left).toBeGreaterThanOrEqual(0);
  expect(box.right).toBeLessThanOrEqual(box.viewport);
});
