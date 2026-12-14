import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture } from './helpers.js';

const slides = (page, id) => page.locator(`#${id} [data-slot=carousel-item]`);
const dots = (page, id) => page.locator(`#${id} [data-slot=carousel-indicators] button`);
const activeSlides = (page, id) => page.locator(`#${id} [data-slot=carousel-item][data-active=true]`);
const runningSlides = (page, id) => page.locator(`#${id} [data-slot=carousel-content]`).evaluate((el) => el.getAnimations().length);

// The active slide lies inside the carousel's box, so it is the one on screen.
function activeIsOnScreen(page, id) {
  return page.evaluate((id) => {
    const host = document.getElementById(id).getBoundingClientRect();
    const slide = document.querySelector(`#${id} [data-slot=carousel-item][data-active=true]`).getBoundingClientRect();
    return slide.left >= host.left - 1 && slide.right <= host.right + 1;
  }, id);
}

test('replacing every slide renumbers the carousel and keeps one slide on screen', async ({ page }) => {
  await gotoFixture(page, 'carousel');
  await expect(dots(page, 'replaced')).toHaveCount(3);

  await page.locator('#replace').click();
  await expect(slides(page, 'replaced')).toHaveCount(2);
  await expect(dots(page, 'replaced')).toHaveCount(2);
  await expect(slides(page, 'replaced').nth(0)).toHaveAttribute('aria-label', '1 of 2');
  await expect(slides(page, 'replaced').nth(1)).toHaveAttribute('aria-label', '2 of 2');
  await expect(activeSlides(page, 'replaced')).toHaveText('b');

  const next = page.locator('#replaced').getByRole('button', { name: 'Next slide' });
  for (const name of ['a', 'b', 'a', 'b']) {
    await next.click();
    await expect(activeSlides(page, 'replaced')).toHaveCount(1);
    await expect(activeSlides(page, 'replaced')).toHaveText(name);
    await expect.poll(() => runningSlides(page, 'replaced')).toBe(0);
    expect(await activeIsOnScreen(page, 'replaced')).toBe(true);
  }
});

test('removing a slide before the shown one keeps it on screen without sliding', async ({ page }) => {
  await gotoFixture(page, 'carousel');
  await dots(page, 'keyed').nth(2).click();
  // A navigation slides, so an empty animation list below means the move was instant.
  expect(await runningSlides(page, 'keyed')).toBe(1);
  await expect(page.locator('#current')).toHaveText('2');
  await expect.poll(() => runningSlides(page, 'keyed')).toBe(0);

  await page.locator('#remove-first').click();
  expect(await runningSlides(page, 'keyed')).toBe(0);
  expect(await activeIsOnScreen(page, 'keyed')).toBe(true);
  await expect(page.locator('#slide-A')).toHaveCount(0);
  await expect(page.locator('#slide-C')).toHaveAttribute('data-active', 'true');
  await expect(page.locator('#slide-C')).toHaveAttribute('aria-label', '2 of 3');
  await expect(dots(page, 'keyed')).toHaveCount(3);
  await expect(page.locator('#current')).toHaveText('1');
});

test('reordering the slides renumbers them and stays on the shown slide', async ({ page }) => {
  await gotoFixture(page, 'carousel');
  await dots(page, 'keyed').nth(2).click();
  await expect(page.locator('#current')).toHaveText('2');
  await expect.poll(() => runningSlides(page, 'keyed')).toBe(0);

  await page.locator('#reverse').click();
  await expect(page.locator('#slide-C')).toHaveAttribute('data-active', 'true');
  for (const [name, label] of [
    ['D', '1 of 4'],
    ['C', '2 of 4'],
    ['B', '3 of 4'],
    ['A', '4 of 4'],
  ]) {
    await expect(page.locator(`#slide-${name}`)).toHaveAttribute('aria-label', label);
  }
  await expect(page.locator('#current')).toHaveText('1');
  expect(await activeIsOnScreen(page, 'keyed')).toBe(true);
});

test('removing the shown slide shows the one that took its place, or the new last one', async ({ page }) => {
  await gotoFixture(page, 'carousel');
  await dots(page, 'keyed').nth(1).click();
  await expect(page.locator('#current')).toHaveText('1');
  await expect.poll(() => runningSlides(page, 'keyed')).toBe(0);

  await page.locator('#remove-shown').click();
  await expect(page.locator('#slide-B')).toHaveCount(0);
  await expect(page.locator('#slide-C')).toHaveAttribute('data-active', 'true');
  await expect(page.locator('#current')).toHaveText('1');

  await dots(page, 'keyed').nth(2).click();
  await expect(page.locator('#current')).toHaveText('2');
  await expect.poll(() => runningSlides(page, 'keyed')).toBe(0);

  await page.locator('#remove-shown').click();
  await expect(page.locator('#slide-D')).toHaveCount(0);
  await expect(page.locator('#slide-C')).toHaveAttribute('data-active', 'true');
  await expect(page.locator('#current')).toHaveText('1');
  await expect.poll(() => runningSlides(page, 'keyed')).toBe(0);
  expect(await activeIsOnScreen(page, 'keyed')).toBe(true);
});

test('x-model opens the carousel on its slide and follows the controls', async ({ page }) => {
  await gotoFixture(page, 'carousel');
  await expect(page.locator('#slide-P2')).toHaveAttribute('data-active', 'true');
  // The track starts on its slide rather than sliding there on load.
  expect(await runningSlides(page, 'modeled')).toBe(0);
  expect(await activeIsOnScreen(page, 'modeled')).toBe(true);

  await page.locator('#modeled').getByRole('button', { name: 'Next slide' }).click();
  await expect(page.locator('#slide-P3')).toHaveAttribute('data-active', 'true');
  await expect(page.locator('#model-index')).toHaveText('3');
  await expect(page.locator('#model-changes')).toHaveText('1');
  await expect.poll(() => runningSlides(page, 'modeled')).toBe(0);

  // Written by the page, the model jumps straight there and fires no change.
  await page.locator('#model-first').click();
  expect(await runningSlides(page, 'modeled')).toBe(0);
  await expect(page.locator('#slide-P0')).toHaveAttribute('data-active', 'true');
  expect(await activeIsOnScreen(page, 'modeled')).toBe(true);
  await expect(page.locator('#model-changes')).toHaveText('1');
});

test('a dialog opened with the model set shows that slide without sliding to it', async ({ page }) => {
  await gotoFixture(page, 'carousel');
  await page.locator('#open-viewer').click();
  expect(await runningSlides(page, 'viewer')).toBe(0);
  await expect(page.locator('#slide-V3')).toHaveAttribute('data-active', 'true');
  // Measured once the dialog has finished opening.
  await expect(page.locator('#viewer')).toBeVisible();
  await animationsDone(page);
  expect(await activeIsOnScreen(page, 'viewer')).toBe(true);
});

// Every slide unregisters as the carousel is torn down, which must not read
// as the slides being removed and clamp the page's index to 0.
test('removing the whole carousel leaves its model alone', async ({ page }) => {
  await gotoFixture(page, 'carousel');
  await expect(page.locator('#unmounted [data-slot=carousel-item]').nth(2)).toHaveAttribute('data-active', 'true');
  await page.locator('#unmount').click();
  await expect(page.locator('#unmounted')).toHaveCount(0);
  await expect(page.locator('#unmounted-index')).toHaveText('2');
});

// Alpine's x-model listener on the host takes the input event of a field in a
// slide for a new value, unless the carousel puts its index back.
test('typing in a field inside a slide keeps the bound index', async ({ page }) => {
  await gotoFixture(page, 'carousel');
  await page.locator('#form-name').fill('Ada');
  await expect(page.locator('#form-name')).toHaveValue('Ada');
  await expect(page.locator('#form-step')).toHaveText('1');
  await expect(page.locator('#form [data-slot=carousel-item]').nth(1)).toHaveAttribute('data-active', 'true');
});

// Focus on a slide that is off screen would scroll the carousel to it, away
// from the slide it reports as shown.
test('Tab skips a field on a slide that is off screen', async ({ page }) => {
  await gotoFixture(page, 'carousel');
  await page.locator('#form-start').click();
  await expect(page.locator('#form [data-slot=carousel-item]').nth(0)).toHaveAttribute('data-active', 'true');
  await expect.poll(() => runningSlides(page, 'form')).toBe(0);

  await page.keyboard.press('Tab');
  await expect(page.locator('#form')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#form-next')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#form-after')).toBeFocused();
  expect(await page.locator('#form').evaluate((el) => el.scrollLeft)).toBe(0);
});

// The slide that held focus turns inert, which would drop focus to the page.
test('a step button inside the shown slide hands focus to the carousel', async ({ page }) => {
  await gotoFixture(page, 'carousel');
  await page.locator('#form-start').click();
  await expect(page.locator('#form [data-slot=carousel-item]').nth(0)).toHaveAttribute('data-active', 'true');
  await expect.poll(() => runningSlides(page, 'form')).toBe(0);

  await page.locator('#form-next').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#form-step')).toHaveText('1');
  await expect(page.locator('#form')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#form-name')).toBeFocused();
  expect(await page.locator('#form').evaluate((el) => el.scrollLeft)).toBe(0);
});
