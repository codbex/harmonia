import { expect, test } from '@playwright/test';
import { gotoFixture, settle } from './helpers.js';

// How far `inner` reaches below the bottom edge of `outer`, which clips it.
const overflow = (page, outer, inner) => page.evaluate(([outer, inner]) => document.querySelector(inner).getBoundingClientRect().bottom - document.querySelector(outer).getBoundingClientRect().bottom, [outer, inner]);
const header = (page, id) => page.locator(`#${id} [data-slot=accordion-trigger]`);

test('content added to an open item is shown in full', async ({ page }) => {
  await gotoFixture(page, 'accordion');
  await header(page, 'outer-header').click();
  await settle(page);
  await expect(page.locator('#outer-content')).toBeVisible();

  await page.evaluate(() => (window.Alpine.$data(document.body).more = true));
  await expect(page.locator('#extra')).toBeVisible();
  await settle(page);
  expect(await overflow(page, '#outer-content', '#inner-header')).toBeLessThanOrEqual(0);
});

test('a nested accordion opened inside an open item is shown in full', async ({ page }) => {
  await gotoFixture(page, 'accordion');
  await header(page, 'outer-header').click();
  await settle(page);
  await header(page, 'inner-header').click();
  await settle(page);
  await expect(page.locator('#inner-content')).toBeVisible();
  expect(await overflow(page, '#outer-content', '#inner-content')).toBeLessThanOrEqual(0);
});

test('an item whose content grew still collapses to nothing', async ({ page }) => {
  await gotoFixture(page, 'accordion');
  await header(page, 'outer-header').click();
  await settle(page);
  await header(page, 'inner-header').click();
  await settle(page);

  await header(page, 'outer-header').click();
  // The collapse is a fade, not a jump: the content is still on screen right after the click.
  await expect(page.locator('#outer-content')).toBeVisible();
  await settle(page, 400);
  await expect(page.locator('#outer-content')).toBeHidden();
});

// The opening step runs in a timer. A state that is open for less than that
// must not fade the content in while it is closed.
test('content that is closed again before its opening step runs never shows', async ({ page }) => {
  await gotoFixture(page, 'accordion');
  const opacities = await page.evaluate(async () => {
    const button = document.querySelector('#outer-header [data-slot=accordion-trigger]');
    const content = document.querySelector('#outer-content');
    button.click();
    for (let i = 0; i < 3; i++) await Promise.resolve();
    button.click();
    const seen = [];
    for (let i = 0; i < 15; i++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      seen.push(Number(getComputedStyle(content).opacity));
    }
    return seen;
  });
  expect(Math.max(...opacities)).toBe(0);
  await expect(page.locator('#outer-content')).toBeHidden();
});

test('an open content is a region named after its header', async ({ page }) => {
  await gotoFixture(page, 'accordion');
  await header(page, 'outer-header').click();
  await settle(page);
  await expect(page.getByRole('region', { name: 'Shipping' })).toHaveAttribute('id', await page.locator('#outer-content').getAttribute('id'));
});
