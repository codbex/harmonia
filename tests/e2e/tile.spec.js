import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture } from './helpers.js';

// A button shows the default cursor and centers its text, where a link shows
// the pointer and starts its text by itself. The centering shows only in a tile
// that is wider than its text, as in a column group. Only a real browser applies
// either default, so the two tiles are compared here.
test('a tile written on a button looks and reacts like one written on a link', async ({ page }) => {
  await gotoFixture(page, 'tile');
  const link = page.locator('#link');
  const button = page.locator('#button');

  const textStarts = await page.evaluate(() =>
    ['link', 'button'].map((id) => {
      const tile = document.getElementById(id);
      return Math.round(tile.querySelector('[data-slot=tile-description] span').getBoundingClientRect().left - tile.getBoundingClientRect().left);
    })
  );
  expect(textStarts[1]).toBe(textStarts[0]);

  // The link's own cursor is left to the browser, and WebKit reports it as `auto`.
  await expect(button).toHaveCSS('cursor', 'pointer');

  const lit = await page.locator('#hover-color').evaluate((el) => getComputedStyle(el).backgroundColor);
  await link.hover();
  await expect(link).toHaveCSS('background-color', lit);
  await button.hover();
  await expect(button).toHaveCSS('background-color', lit);
});

// A tile that cannot be used must not light up like one that can. Only a real
// browser tells whether the pointer still reaches it.
for (const [kind, id] of [
  ['a disabled button', 'button-disabled'],
  ['a link with aria-disabled', 'link-disabled'],
]) {
  test(`a tile written on ${kind} is dimmed and does not light up under the pointer`, async ({ page }) => {
    await gotoFixture(page, 'tile');
    const tile = page.locator(`#${id}`);
    const background = () => tile.evaluate((el) => getComputedStyle(el).backgroundColor);
    await expect(tile).toHaveCSS('pointer-events', 'none');
    expect(Number(await tile.evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(1);
    const resting = await background();

    // The tile lets the pointer through, so the element around it takes the `pointerover`.
    await page.locator('#disabled').evaluate((el) => el.addEventListener('pointerover', () => (window.overDisabled = true), { once: true }));
    await tile.hover({ force: true });
    await expect.poll(() => page.evaluate(() => window.overDisabled)).toBe(true);
    // A tile that did light up would still be on its way to the hover color.
    await animationsDone(tile);
    expect(await background()).toBe(resting);
  });
}

// The description and muted text set a muted color of their own, which is too
// faint on the hover color. Only a real browser resolves which of their classes
// wins while the tile they are in is hovered.
test('the description and muted text of a tile written on a link or a button take the color of the title while the tile is hovered', async ({ page }) => {
  await gotoFixture(page, 'tile');
  const color = (locator) => locator.evaluate((el) => getComputedStyle(el).color);
  const muted = await color(page.locator('#muted-text'));
  const text = await color(page.locator('#tile-text'));
  expect(text).not.toBe(muted);
  const description = (id) => page.locator(`#${id} [data-slot=tile-description]`);

  for (const id of ['link', 'button']) {
    await expect(description(id)).toHaveCSS('color', muted);
    await page.locator(`#${id}`).hover();
    await expect(description(id)).toHaveCSS('color', text);
    await page.mouse.move(0, 0);
    await expect(description(id)).toHaveCSS('color', muted);
  }

  const mutedText = page.locator('#link-text [data-slot=text]');
  await expect(mutedText).toHaveCSS('color', muted);
  await page.locator('#link-text').hover();
  await expect(mutedText).toHaveCSS('color', text);
  await page.mouse.move(0, 0);
  await expect(mutedText).toHaveCSS('color', muted);

  // A plain tile is no control, so its description stays as it is under the pointer.
  const plain = page.locator('#plain');
  await plain.evaluate((el) => el.addEventListener('pointerover', () => (window.overPlain = true), { once: true }));
  await plain.hover();
  await expect.poll(() => page.evaluate(() => window.overPlain)).toBe(true);
  expect(await color(description('plain'))).toBe(muted);
});
