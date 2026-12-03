import { expect, test } from '@playwright/test';
import { gotoFixture, settle } from './helpers.js';

const activeId = (page) => page.evaluate(() => document.activeElement.id);
const scrollY = (page) => page.evaluate(() => window.scrollY);
const rootOverflow = (page) => page.evaluate(() => getComputedStyle(document.documentElement).overflow);

async function openSheet(page) {
  await page.locator('#opener').click();
  await expect(page.locator('#overlay')).toBeVisible();
  await settle(page);
}

test('opening moves focus into the sheet through the real slide', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  await openSheet(page);
  expect(await activeId(page)).toBe('search');
  // The focus move did not drag the panel: it sits inside the viewport once
  // the slide is over.
  const viewport = page.viewportSize();
  const box = await page.locator('#sheet').boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
});

test('Tab cycles inside the sheet and never reaches the page behind', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  await openSheet(page);
  const seen = [];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab');
    seen.push(await activeId(page));
  }
  // 2 focusables (the input and the close button): the third Tab has wrapped once.
  expect(seen).toEqual(['close', 'search', 'close']);
  await page.keyboard.press('Shift+Tab');
  expect(await activeId(page)).toBe('search');
});

// A click on the sheet's own surface focuses the sheet through its
// tabindex="-1", which is inside the trap but not a stop.
test('Shift+Tab after a click on the sheet surface stays inside', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  await openSheet(page);
  await page.locator('#sheet p').click();
  expect(await activeId(page)).toBe('sheet');
  await page.keyboard.press('Shift+Tab');
  expect(await activeId(page)).toBe('close');
});

test('closing returns focus to the opener', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  await openSheet(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('#overlay')).toBeHidden();
  await settle(page);
  expect(await activeId(page)).toBe('opener');
});

test('a sheet with nothing focusable takes focus itself', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  await page.locator('#note-opener').click();
  await expect(page.locator('#note-overlay')).toBeVisible();
  await settle(page);
  expect(await activeId(page)).toBe('note-sheet');

  // Tab has nowhere to go inside, so it stays on the sheet rather than the page.
  await page.keyboard.press('Tab');
  expect(await activeId(page)).toBe('note-sheet');

  await page.keyboard.press('Escape');
  await expect(page.locator('#note-overlay')).toBeHidden();
  await settle(page);
  expect(await activeId(page)).toBe('note-opener');
});

test("a sheet holding a sidebar starts on the sidebar's current item", async ({ page }) => {
  await gotoFixture(page, 'sheet');
  await page.locator('#nav-opener').click();
  await expect(page.locator('#nav-overlay')).toBeVisible();
  await settle(page);
  expect(await activeId(page)).toBe('nav-docs');

  await page.keyboard.press('Escape');
  await expect(page.locator('#nav-overlay')).toBeHidden();
  await settle(page);
  expect(await activeId(page)).toBe('nav-opener');
});

// A closed sheet waits off screen on its side, so a side changed while it is
// closed has to move it, or the next open slides it along the old side.
test('a side changed while the sheet is closed opens flush to the new edge', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  const viewport = page.viewportSize();
  const sheet = page.locator('#aligned-sheet');
  await page.locator('#aligned-opener').click();
  await expect(sheet).toBeVisible();
  await settle(page);
  expect((await sheet.boundingBox()).x).toBe(0);

  await page.locator('#aligned-close').click();
  await expect(sheet).toBeHidden();
  await page.locator('#align-right').click();
  await page.locator('#aligned-opener').click();
  await expect(sheet).toBeVisible();
  await settle(page);
  const box = await sheet.boundingBox();
  expect(Math.round(box.x + box.width)).toBe(viewport.width);
  expect(box.x).toBeGreaterThan(0);
});

test('the page behind an open sheet does not scroll', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  // Or a scroll that stayed put would prove nothing.
  expect(await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight)).toBe(true);
  await page.locator('#opener').click();
  await expect(page.locator('#overlay')).toBeVisible();
  await settle(page);
  expect(await rootOverflow(page)).toBe('hidden');

  // Over the scrim, away from the sheet on the right.
  await page.mouse.move(20, 400);
  await page.mouse.wheel(0, 600);
  await settle(page);
  expect(await scrollY(page)).toBe(0);

  await page.locator('#close').click();
  await expect(page.locator('#overlay')).toBeHidden();
  await settle(page);
  expect(await rootOverflow(page)).toBe('visible');
  await page.mouse.move(20, 400);
  await page.mouse.wheel(0, 600);
  await settle(page);
  expect(await scrollY(page)).toBeGreaterThan(0);
});

// The default limit and the author's max-w- class meet in the cascade, which
// only a real browser resolves.
test('a max-w- class on a side sheet replaces its default limit', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  const sheet = page.locator('#wide-sheet');
  await page.locator('#wide-opener').click();
  await expect(sheet).toBeVisible();
  await settle(page);
  const box = await sheet.boundingBox();
  expect(box.width).toBe(512);
  expect(Math.round(box.x + box.width)).toBe(page.viewportSize().width);

  // w-full with it fills a phone's screen instead of running past its edge.
  await page.setViewportSize({ width: 375, height: 720 });
  await settle(page);
  const narrow = await sheet.boundingBox();
  expect(narrow.x).toBe(0);
  expect(narrow.width).toBe(375);
});
