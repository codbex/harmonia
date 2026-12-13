import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture } from './helpers.js';

const PHONE = { width: 390, height: 720 };
const DESKTOP = { width: 1280, height: 720 };

// What a screen reader gets for the element, read from Chromium's accessibility tree.
async function accessibleNode(page, selector) {
  const cdp = await page.context().newCDPSession(page);
  const { root } = await cdp.send('DOM.getDocument');
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  const [node] = (await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false })).nodes;
  return { role: node.role?.value, name: node.name?.value };
}

function computed(page, selector, property) {
  return page.locator(selector).evaluate((el, property) => getComputedStyle(el)[property], property);
}

// Alpine throws on an empty expression, so a link written without a value must never evaluate one.
test('a page link written without a value loads without an error', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await gotoFixture(page, 'pagination');
  await expect(page.locator('#second')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#bare')).toHaveAttribute('aria-current', 'false');
  expect(errors).toEqual([]);
});

// A bound attribute is written before the directive runs, which is what lets the directive keep it.
test('a bound aria-label names the pagination, and a missing one leaves the default', async ({ page }) => {
  await gotoFixture(page, 'pagination');
  await expect(page.locator('#translated')).toHaveAttribute('aria-label', 'Страници');
  await expect(page.locator('#unnamed')).toHaveAttribute('aria-label', 'pagination');
});

test('a link label is hidden from view on a small screen, not removed', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await gotoFixture(page, 'pagination');
  // The links take their size through a transition once the directive has styled them.
  await animationsDone(page);

  // Only the icon shows, so the link is a square.
  const link = await page.locator('#previous').boundingBox();
  expect(link.width).toBe(link.height);
  expect(await computed(page, '#previous-label', 'display')).not.toBe('none');
  const hidden = await page.locator('#previous-label').boundingBox();
  expect(hidden.width).toBeLessThanOrEqual(1);
  // The hidden label must not make the page scroll.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

  await page.setViewportSize(DESKTOP);
  await expect(page.locator('#previous-label')).toBeVisible();
  await expect(async () => expect((await page.locator('#previous-label').boundingBox()).width).toBeGreaterThan(1)).toPass();
});

test('a link label names its link on a small screen', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'reads the accessibility tree through CDP');
  await page.setViewportSize(PHONE);
  await gotoFixture(page, 'pagination');
  expect(await accessibleNode(page, '#previous')).toEqual({ role: 'link', name: 'Previous' });
  expect(await accessibleNode(page, '#next-button')).toEqual({ role: 'button', name: 'Next' });
});

test('the ellipsis is exposed as a named image', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'reads the accessibility tree through CDP');
  await gotoFixture(page, 'pagination');
  expect(await accessibleNode(page, '#ellipsis')).toEqual({ role: 'image', name: 'More pages' });
});

test('a link with aria-disabled is dimmed like a disabled button and takes no click', async ({ page }) => {
  await gotoFixture(page, 'pagination');
  // The links dim through a transition once the directive has styled them.
  await animationsDone(page);
  const dimmed = await computed(page, '#disabled-button', 'opacity');
  expect(Number(dimmed)).toBeLessThan(1);
  expect(await computed(page, '#disabled-anchor', 'opacity')).toBe(dimmed);
  expect(await computed(page, '#disabled-anchor', 'pointerEvents')).toBe('none');
});

test('a link written as a button shows the pointer, as an anchor does', async ({ page }) => {
  await gotoFixture(page, 'pagination');
  expect(await computed(page, '#previous', 'cursor')).toBe('pointer');
  expect(await computed(page, '#next-button', 'cursor')).toBe('pointer');
});

test('a previous link has the same padding on both sides at every width', async ({ page }) => {
  for (const viewport of [PHONE, DESKTOP]) {
    await page.setViewportSize(viewport);
    await gotoFixture(page, 'pagination');
    await animationsDone(page);
    const left = await computed(page, '#previous', 'paddingLeft');
    expect(left).not.toBe('0px');
    expect(await computed(page, '#previous', 'paddingRight')).toBe(left);
  }
});
