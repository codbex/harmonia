import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture } from './helpers.js';

const borders = (page, selector) =>
  page.locator(selector).evaluate((el) => {
    const style = getComputedStyle(el);
    return { side: style.borderRightColor, top: style.borderTopColor };
  });

// Which rule colors the ring is decided by the order and specificity of the
// compiled CSS, which only a real stylesheet shows.
test('data-variant="foreground" draws the spinner in the color of the text around it', async ({ page }) => {
  await gotoFixture(page, 'spinner');
  await animationsDone(page);

  const surface = await page.locator('#surface').evaluate((el) => {
    const style = getComputedStyle(el);
    return { color: style.color, background: style.backgroundColor };
  });
  const spinner = await borders(page, '#surface-spinner');
  expect(spinner.side).toBe(surface.color);
  expect(spinner.side).not.toBe(surface.background);
  expect(spinner.top).toBe('rgba(0, 0, 0, 0)');
});

test('inside a button the spinner keeps the color of the button with data-variant="foreground"', async ({ page }) => {
  await gotoFixture(page, 'spinner');
  // The button's colors transition in once the directive has styled it.
  await animationsDone(page);

  const text = await page.locator('#button').evaluate((el) => getComputedStyle(el).color);
  const plain = await borders(page, '#button-plain');
  const variant = await borders(page, '#button-variant');
  expect(variant.side).toBe(plain.side);
  expect(variant.side).not.toBe(text);
  expect(variant.top).toBe('rgba(0, 0, 0, 0)');
});
