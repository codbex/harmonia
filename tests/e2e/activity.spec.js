import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture } from './helpers.js';

const style = (page, selector, property) =>
  page
    .locator(selector)
    .first()
    .evaluate((el, property) => getComputedStyle(el).getPropertyValue(property), property);
const height = (page, selector) => page.locator(selector).evaluate((el) => el.getBoundingClientRect().height);
const left = (page, selector) => page.locator(selector).evaluate((el) => el.getBoundingClientRect().left);

test('a line reads in the foreground color, and a link line is a control without the link look', async ({ page }) => {
  await gotoFixture(page, 'activity');
  // The lines fade to the colors their classes give them.
  await animationsDone(page);
  const foreground = await page.locator('body').evaluate((el) => getComputedStyle(el).color);
  expect(await style(page, '#plain', 'color')).toBe(foreground);
  expect(await style(page, '#plain', 'cursor')).toBe('auto');
  expect(await style(page, '#link', 'color')).toBe(foreground);
  expect(await style(page, '#link', 'cursor')).toBe('pointer');
  expect(await style(page, '#link', 'display')).toBe('flex');
  // A link shows the pointer by itself, a button only as a line.
  expect(await style(page, '#trigger', 'cursor')).toBe('pointer');

  await page.locator('#link').hover();
  await expect(page.locator('#link-title')).toHaveCSS('text-decoration-line', 'underline');
  expect(await style(page, '#link', 'text-decoration-line')).toBe('none');
});

test('a hovered control underlines its title, and plain text does not', async ({ page }) => {
  await gotoFixture(page, 'activity');
  expect(await style(page, '#link-title', 'text-decoration-line')).toBe('none');
  await page.locator('#link').hover();
  await expect(page.locator('#link-title')).toHaveCSS('text-decoration-line', 'underline');

  expect(await style(page, '#trigger-title', 'text-decoration-line')).toBe('none');
  await page.locator('#trigger').hover();
  await expect(page.locator('#trigger-title')).toHaveCSS('text-decoration-line', 'underline');
  expect(await style(page, '#link-title', 'text-decoration-line')).toBe('none');

  await page.locator('#plain').hover();
  // The hover has left the trigger.
  await expect(page.locator('#trigger-title')).toHaveCSS('text-decoration-line', 'none');
  expect(await style(page, '#plain-title', 'text-decoration-line')).toBe('none');
});

test('the trigger opens the content, a nested row grows it, and it closes again', async ({ page }) => {
  await gotoFixture(page, 'activity');
  const content = page.locator('#content');
  await expect(content).toBeHidden();

  await page.locator('#trigger').click();
  await expect(page.locator('#trigger')).toHaveAttribute('aria-expanded', 'true');
  await expect(content).toBeVisible();
  // The measured bound is lifted once the fade has run, so what opens inside
  // is not clipped by it. The bound is set by the step that removes
  // `opacity-0`, so a `none` read before that step is the closed state.
  await expect(content).not.toHaveClass(/opacity-0/);
  await expect(content).toHaveCSS('max-height', 'none');

  const before = await height(page, '#content');
  await page.locator('#nested-trigger').click();
  await expect(page.locator('#nested-content')).toBeVisible();
  await expect.poll(() => height(page, '#content')).toBeGreaterThan(before);

  await page.locator('#trigger').click();
  await expect(content).toBeHidden();
});

test('the trigger is the line itself and points at its content', async ({ page }) => {
  await gotoFixture(page, 'activity');
  const trigger = page.locator('#trigger');
  await expect(trigger).toHaveAttribute('data-slot', 'activity-line');
  await expect(trigger).toHaveAttribute('aria-controls', await page.locator('#content').getAttribute('id'));
  await expect(trigger.locator('> [data-slot=activity-chevron]')).toHaveCount(1);
  await expect(page.locator('#content')).not.toHaveAttribute('aria-labelledby');
});

test('the chevron takes the color of its line, whatever the line holds', async ({ page }) => {
  await gotoFixture(page, 'activity');
  await animationsDone(page);
  const foreground = await page.locator('body').evaluate((el) => getComputedStyle(el).color);
  // A colored badge in the line is not the line's own variant.
  expect(await style(page, '#badge-trigger > [data-slot=activity-chevron]', 'color')).toBe(foreground);

  const pending = await style(page, '#pending-trigger', 'color');
  expect(pending).not.toBe(foreground);
  expect(await style(page, '#pending-trigger > [data-slot=activity-chevron]', 'color')).toBe(pending);
  expect(await style(page, '#pending-trigger', 'opacity')).toBe('1');
});

test('an item bound to a property follows it, and the trigger writes back', async ({ page }) => {
  await gotoFixture(page, 'activity');
  const content = page.locator('#bound-content');
  const isOpen = () => page.evaluate(() => window.Alpine.$data(document.body).open);
  await expect(content).toBeHidden();

  await page.locator('#bound-trigger').click();
  await expect.poll(isOpen).toBe(true);
  await expect(content).toBeVisible();

  await page.locator('#outside').click();
  await expect(page.locator('#bound-trigger')).toHaveAttribute('aria-expanded', 'false');
  await expect(content).toBeHidden();

  await page.locator('#outside').click();
  await expect(page.locator('#bound-trigger')).toHaveAttribute('aria-expanded', 'true');
  await expect(content).toBeVisible();
});

// The opening step runs in a timer. A state that is open for less than that
// must not fade the content in while it is closed.
test('content that is closed again before its opening step runs never shows', async ({ page }) => {
  await gotoFixture(page, 'activity');
  const opacities = await page.evaluate(async () => {
    const data = window.Alpine.$data(document.body);
    const content = document.querySelector('#bound-content');
    data.open = true;
    for (let i = 0; i < 3; i++) await Promise.resolve();
    data.open = false;
    // Sampled on every frame until the opening step has run and any fade it started has ended.
    const seen = [];
    const sample = () => seen.push(Number(getComputedStyle(content).opacity));
    let frame;
    const everyFrame = () => {
      sample();
      frame = requestAnimationFrame(everyFrame);
    };
    everyFrame();
    // The opening step is a nextTick queued before this one.
    await window.Alpine.nextTick();
    sample();
    for (let fades = content.getAnimations(); fades.length; fades = content.getAnimations()) {
      await Promise.all(fades.map((fade) => fade.finished.catch(() => {})));
    }
    cancelAnimationFrame(frame);
    sample();
    return seen;
  });
  expect(Math.max(...opacities)).toBe(0);
  await expect(page.locator('#bound-content')).toBeHidden();
});

test('a list written as ul and li lays out like one written with other elements', async ({ page }) => {
  await gotoFixture(page, 'activity');
  await animationsDone(page);
  const edge = await left(page, '#semantic');
  expect(await left(page, '#li-plain')).toBe(edge);
  expect(await left(page, '#li-trigger')).toBe(edge);
  expect(await left(page, '#li-link')).toBe(edge);
  expect(await style(page, '#li-plain', 'cursor')).toBe('auto');
  expect(await style(page, '#li-wrap', 'cursor')).toBe('auto');
  expect(await style(page, '#li-link', 'cursor')).toBe('pointer');
  expect(await style(page, '#li-link', 'display')).toBe('flex');

  await page.locator('#li-link').hover();
  await expect(page.locator('#li-link-title')).toHaveCSS('text-decoration-line', 'underline');
  expect(await style(page, '#li-link', 'text-decoration-line')).toBe('none');
});

test('a running title shimmers and keeps its own color', async ({ page }) => {
  await gotoFixture(page, 'activity');
  expect(await style(page, '#running-title', 'mask-image')).not.toBe('none');
  expect(await style(page, '#running-title', 'animation-name')).toBe('activity-shimmer');
  // A transparent fill over a clipped gradient loses the ellipsis of a cut-off title in Firefox.
  expect(await style(page, '#running-title', '-webkit-text-fill-color')).toBe(await style(page, '#running-title', 'color'));
});

test('under reduced motion the running title stays plain text', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoFixture(page, 'activity');
  expect(await style(page, '#running-title', 'animation-name')).toBe('none');
  expect(await style(page, '#running-title', 'mask-image')).toBe('none');
});
