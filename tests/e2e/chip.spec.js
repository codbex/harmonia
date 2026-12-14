import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

// A popover inside a chip, followed by a sticky block with a z-index of its own
// (#158). Playwright's visibility checks ignore paint order, so only a hit test
// inside the overlap tells which of the two is drawn on top.
test('a popover inside a chip is painted over a later positioned sibling', async ({ page }) => {
  await gotoFixture(page, 'chip');
  await page.locator('#trigger').click();
  // The popover is placed as it scales in, so its box is final once the scale is.
  await expect(page.locator('[data-slot=popover]').first()).toHaveCSS('scale', 'none');
  const result = await page.evaluate(() => {
    const popover = document.querySelector('[data-slot=popover]');
    const p = popover.getBoundingClientRect();
    const t = document.querySelector('#trigger').getBoundingClientRect();
    const s = document.querySelector('#sticky').getBoundingClientRect();
    const x = Math.max(p.left, s.left) + 10;
    const y = Math.max(p.top, s.top) + 10;
    return {
      hitInPopover: popover.contains(document.elementFromPoint(x, y)),
      popover: { top: p.top, left: p.left },
      trigger: { bottom: t.bottom, left: t.left },
    };
  });
  expect(result.hitInPopover).toBe(true);
  // bottom-start: the panel hangs below the trigger, aligned to its start edge.
  expect(result.popover.top).toBeGreaterThanOrEqual(result.trigger.bottom);
  expect(Math.abs(result.popover.left - result.trigger.left)).toBeLessThanOrEqual(1);
});

// A popover after the button must not keep the button from rounding the end of
// the pill, or its hover color and open ring stick out past the chip's curve.
test('a chip button rounds the end of the pill unless a control follows it', async ({ page }) => {
  await gotoFixture(page, 'chip');
  const radius = (selector) => page.locator(selector).evaluate((el) => getComputedStyle(el).borderTopRightRadius);
  expect(await radius('#trigger')).not.toBe('0px');
  expect(await radius('#dismissible [data-slot=chip-button]')).toBe('0px');
  expect(await radius('#dismissible [data-slot=chip-close]')).not.toBe('0px');
});
