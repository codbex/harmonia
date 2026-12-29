import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

const activeId = (page) => page.evaluate(() => document.activeElement.id);
const scrollY = (page) => page.evaluate(() => window.scrollY);
const rootOverflow = (page) => page.evaluate(() => getComputedStyle(document.documentElement).overflow);

async function openSheet(page) {
  await page.locator('#opener').click();
  await expect(page.locator('#overlay')).toBeVisible();
  await expect(page.locator('#search')).toBeFocused();
  await expect(page.locator('#sheet')).toHaveCSS('translate', 'none');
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
  await expect(page.locator('#opener')).toBeFocused();
});

test('a sheet with nothing focusable takes focus itself', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  await page.locator('#note-opener').click();
  await expect(page.locator('#note-overlay')).toBeVisible();
  await expect(page.locator('#note-sheet')).toBeFocused();

  // Tab has nowhere to go inside, so it stays on the sheet rather than the page.
  await page.keyboard.press('Tab');
  expect(await activeId(page)).toBe('note-sheet');

  await page.keyboard.press('Escape');
  await expect(page.locator('#note-overlay')).toBeHidden();
  await expect(page.locator('#note-opener')).toBeFocused();
});

test("a sheet holding a sidebar starts on the sidebar's current item", async ({ page }) => {
  await gotoFixture(page, 'sheet');
  await page.locator('#nav-opener').click();
  await expect(page.locator('#nav-overlay')).toBeVisible();
  await expect(page.locator('#nav-docs')).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(page.locator('#nav-overlay')).toBeHidden();
  await expect(page.locator('#nav-opener')).toBeFocused();
});

// Alpine does not initialise a moved element again, so only a real page shows
// whether the sheet knows a sidebar that arrived after both were initialised.
test('a sidebar moved into the sheet after load starts on its current item', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  await page.locator('#move-in').click();
  await page.locator('#moved-opener').click();
  await expect(page.locator('#moved-overlay')).toBeVisible();
  await expect(page.locator('#moved-docs')).toBeFocused();
});

// The sidebar is behind the overlay once it has left the sheet, so focus sent
// to it would leave the open sheet.
test('a sidebar moved out of the sheet no longer takes focus', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  await page.locator('#nav-move-out').click();
  await page.locator('#nav-opener').click();
  await expect(page.locator('#nav-overlay')).toBeVisible();
  await expect(page.locator('#nav-sheet')).toBeFocused();
});

// Chromium sends the click of a press and release on two elements to their
// common ancestor, which for the sheet and the overlay is the overlay.
test('a press inside the sheet that is released over the overlay keeps it open', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  await openSheet(page);
  const box = await page.locator('#search').boundingBox();
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(40, y, { steps: 5 });
  await page.mouse.up();
  // A close happens inside the click that comes with the release, so the overlay
  // would already have stopped taking pointer events and handed focus back.
  await expect(page.locator('#overlay')).not.toHaveClass(/pointer-events-none/);
  await expect(page.locator('#search')).toBeFocused();

  // A press on the overlay itself still closes it.
  await page.mouse.click(40, y);
  await expect(page.locator('#overlay')).toBeHidden();
});

// The dialog's opener is a button in the sheet, which is closing with it.
test('a dialog that closes together with the sheet it was opened from returns focus to the page', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  await page.locator('#details-opener').click();
  await expect(page.locator('#details-overlay')).toBeVisible();
  await expect(page.locator('#details-delete')).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(page.locator('#confirm-overlay')).toBeVisible();
  await expect(page.locator('#confirm-cancel')).toBeFocused();

  // Closed on its own, the dialog hands focus back into the sheet.
  await page.keyboard.press('Enter');
  await expect(page.locator('#confirm-overlay')).toBeHidden();
  await expect(page.locator('#details-delete')).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(page.locator('#confirm-overlay')).toBeVisible();
  await page.locator('#confirm-delete').click();
  await expect(page.locator('#confirm-overlay')).toBeHidden();
  await expect(page.locator('#details-overlay')).toBeHidden();
  await expect(page.locator('#details-opener')).toBeFocused();
  expect(await rootOverflow(page)).toBe('visible');
});

// The sheet reads its expression when it is created, so one that is already
// true opens it without any change to react to.
test('a sheet that is open when the page loads opens, and opens again later', async ({ page }) => {
  await gotoFixture(page, 'sheet-open-on-load');
  await expect(page.locator('#overlay')).toBeVisible();
  await expect(page.locator('#name')).toBeFocused();
  expect(await rootOverflow(page)).toBe('hidden');
  await expect(page.locator('#sheet')).toHaveCSS('translate', 'none');
  const box = await page.locator('#sheet').boundingBox();
  expect(Math.round(box.x + box.width)).toBe(page.viewportSize().width);

  await page.keyboard.press('Escape');
  await expect(page.locator('#overlay')).toBeHidden();
  expect(await rootOverflow(page)).toBe('visible');

  await page.locator('#opener').click();
  await expect(page.locator('#overlay')).toBeVisible();
  await expect(page.locator('#name')).toBeFocused();
});

// A closed sheet waits off screen on its side, so a side changed while it is
// closed has to move it, or the next open slides it along the old side.
test('a side changed while the sheet is closed opens flush to the new edge', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  const viewport = page.viewportSize();
  const sheet = page.locator('#aligned-sheet');
  await page.locator('#aligned-opener').click();
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveCSS('translate', 'none');
  expect((await sheet.boundingBox()).x).toBe(0);

  await page.locator('#aligned-close').click();
  await expect(sheet).toBeHidden();
  await page.locator('#align-right').click();
  await page.locator('#aligned-opener').click();
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveCSS('translate', 'none');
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
  expect(await rootOverflow(page)).toBe('hidden');

  // Over the scrim, away from the sheet on the right. Once the page has the
  // wheel and has drawn two more frames, a scroll it caused has fired its scroll
  // event.
  await page.evaluate(() => {
    window.wheeled = false;
    window.scrolled = false;
    window.addEventListener('wheel', () => (window.wheeled = true), { capture: true, passive: true, once: true });
    window.addEventListener('scroll', () => (window.scrolled = true), { once: true });
  });
  await page.mouse.move(20, 400);
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.evaluate(() => window.wheeled)).toBe(true);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(await page.evaluate(() => window.scrolled)).toBe(false);
  expect(await scrollY(page)).toBe(0);

  await page.locator('#close').click();
  await expect(page.locator('#overlay')).toBeHidden();
  expect(await rootOverflow(page)).toBe('visible');
  await page.mouse.move(20, 400);
  await page.mouse.wheel(0, 600);
  await expect.poll(() => scrollY(page)).toBeGreaterThan(0);
});

// The default limit and the user's max-w- class meet in the cascade, which
// only a real browser resolves.
test('a max-w- class on a side sheet replaces its default limit', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  const sheet = page.locator('#wide-sheet');
  await page.locator('#wide-opener').click();
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveCSS('translate', 'none');
  const box = await sheet.boundingBox();
  expect(box.width).toBe(512);
  expect(Math.round(box.x + box.width)).toBe(page.viewportSize().width);

  // w-full with it fills a phone's screen instead of running past its edge.
  await page.setViewportSize({ width: 375, height: 720 });
  await expect(async () => {
    const narrow = await sheet.boundingBox();
    expect(narrow.x).toBe(0);
    expect(narrow.width).toBe(375);
  }).toPass();
});

// Firefox stops on a scroll area by itself. A stop the focus trap does not
// know sends Tab back to the first control, the header button here, so the
// items were never reached. With a stop of its own the content is known.
test('Tab passes through sidebar content that scrolls, from the header button to the items', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  await page.locator('#tall-opener').click();
  await expect(page.locator('#tall-head')).toBeFocused();
  await expect(page.locator('#tall-content')).toHaveAttribute('tabindex', '0');

  const seen = [];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab');
    seen.push(await activeId(page));
  }
  expect(seen).toEqual(['tall-content', 'tall-item-1', 'tall-item-2']);

  await page.locator('#tall-head').focus();
  await page.keyboard.press('Shift+Tab');
  expect(await activeId(page)).toBe('tall-item-60');
});

// The content gets its stop only once it has been laid out. By the tab order
// alone a sheet would open on the first item the first time, and on the
// content when it opens again before the content lost its box.
test('a sheet opens on the first control of its sidebar and never on content that scrolls, also when it is reopened while it fades out', async ({ page }) => {
  await gotoFixture(page, 'sheet');
  await page.locator('#bare-opener').click();
  await expect(page.locator('#bare-item-1')).toBeFocused();
  await expect(page.locator('#bare-content')).toHaveAttribute('tabindex', '0');

  await page.keyboard.press('Escape');
  // Reopen immediately, before the fade-out transition finishes.
  await page.locator('#bare-opener').click();
  await expect(page.locator('#bare-overlay')).toHaveCSS('opacity', '1');
  await expect(page.locator('#bare-content')).toHaveAttribute('tabindex', '0');
  await expect(page.locator('#bare-item-1')).toBeFocused();
});
