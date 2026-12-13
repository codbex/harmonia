import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture } from './helpers.js';

const colors = (page, selector) =>
  page.locator(selector).evaluate((el) => {
    const style = getComputedStyle(el);
    return { background: style.backgroundColor, border: style.borderColor };
  });

const negativeColor = (page) =>
  page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--negative)';
    document.body.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });

// A required checkbox is :invalid from the start. Its border comes from
// utility classes, but its fill lives in checkbox.css, so only real CSS shows
// whether both wait for :user-invalid.
test('a required checkbox shows its error after a submit attempt, not on load', async ({ page }) => {
  await gotoFixture(page, 'checkbox');
  const negative = await negativeColor(page);
  // The colors transition in once the directive has styled the checkbox.
  await animationsDone(page.locator('#policy'));

  let { background, border } = await colors(page, '#policy');
  expect(background).not.toBe(negative);
  expect(border).not.toBe(negative);

  await page.locator('#policy-submit').click();
  // The colors fade in, which can outlast a fixed wait, so they are polled.
  await expect.poll(() => colors(page, '#policy')).toEqual({ background: negative, border: negative });
});

test('a required checkbox under data-validate="immediate" shows its error on load', async ({ page }) => {
  await gotoFixture(page, 'checkbox');
  const negative = await negativeColor(page);

  await expect.poll(() => colors(page, '#immediate')).toEqual({ background: negative, border: negative });
});
