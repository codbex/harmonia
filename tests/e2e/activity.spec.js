import { expect, test } from '@playwright/test';
import { gotoFixture, settle } from './helpers.js';

const style = (page, id, property) => page.locator(`#${id}`).evaluate((el, property) => getComputedStyle(el).getPropertyValue(property), property);
const height = (page, id) => page.locator(`#${id}`).evaluate((el) => el.getBoundingClientRect().height);

test('a line reads in the foreground color and a link around it is a row control, without the link look', async ({ page }) => {
  await gotoFixture(page, 'activity');
  await settle(page);
  const foreground = await page.locator('body').evaluate((el) => getComputedStyle(el).color);
  expect(await style(page, 'plain', 'color')).toBe(foreground);
  expect(await style(page, 'link-line', 'color')).toBe(foreground);

  await page.locator('#link').hover();
  await settle(page);
  expect(await style(page, 'link', 'text-decoration-line')).toBe('none');
  expect(await style(page, 'link', 'cursor')).toBe('pointer');
  expect(await style(page, 'link', 'display')).toBe('flex');
});

test('a hovered row underlines its title', async ({ page }) => {
  await gotoFixture(page, 'activity');
  expect(await style(page, 'link-title', 'text-decoration-line')).toBe('none');
  await page.locator('#link').hover();
  await settle(page);
  expect(await style(page, 'link-title', 'text-decoration-line')).toBe('underline');

  expect(await style(page, 'trigger-title', 'text-decoration-line')).toBe('none');
  await page.locator('#trigger').hover();
  await settle(page);
  expect(await style(page, 'trigger-title', 'text-decoration-line')).toBe('underline');
  expect(await style(page, 'link-title', 'text-decoration-line')).toBe('none');
});

test('the trigger opens the content, a nested row grows it, and it closes again', async ({ page }) => {
  await gotoFixture(page, 'activity');
  const content = page.locator('#content');
  await expect(content).toBeHidden();

  await page.locator('#trigger').click();
  await expect(page.locator('#trigger')).toHaveAttribute('aria-expanded', 'true');
  await settle(page);
  await expect(content).toBeVisible();
  // The measured bound is lifted once the fade has run, so what opens inside
  // is not clipped by it.
  expect(await style(page, 'content', 'max-height')).toBe('none');

  const before = await height(page, 'content');
  await page.locator('#nested-trigger').click();
  await settle(page);
  await expect(page.locator('#nested-content')).toBeVisible();
  expect(await height(page, 'content')).toBeGreaterThan(before);

  await page.locator('#trigger').click();
  await settle(page);
  await expect(content).toBeHidden();
});

test('a running title shimmers', async ({ page }) => {
  await gotoFixture(page, 'activity');
  expect(await style(page, 'running-title', 'background-clip')).toBe('text');
  expect(await style(page, 'running-title', 'animation-name')).toBe('activity-shimmer');
});

test('under reduced motion the running title stays plain text', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoFixture(page, 'activity');
  expect(await style(page, 'running-title', 'animation-name')).toBe('none');
  expect(await style(page, 'running-title', '-webkit-text-fill-color')).toBe(await style(page, 'running-title', 'color'));
});
