import { expect, test } from '@playwright/test';
import { gotoFixture, nextTick } from './helpers.js';

const styles = (page, selector) =>
  page.locator(selector).evaluate((el) => {
    const style = getComputedStyle(el);
    return { background: style.backgroundColor, borderStyle: style.borderTopStyle, border: style.borderColor };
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

const activeId = (page) => page.evaluate(() => document.activeElement.id);

// The addon focuses its field on a click, and a click inside a menu in the addon reaches it on its way up.
test('a menu item picked in an addon hands focus back to its button, not to the field', async ({ page }) => {
  await gotoFixture(page, 'input-group');
  await page.locator('#composer-insert').click();
  await expect(page.locator('#composer-menu')).toBeVisible();
  // The menu takes focus in the step that opens it, and answers picks a nextTick later.
  await expect(page.locator('#composer-menu:focus-within')).toHaveCount(1);
  await nextTick(page);
  await page.locator('#composer-snippet').click();
  await expect(page.locator('#composer-menu')).toBeHidden();
  expect(await activeId(page)).toBe('composer-insert');
});

// The control's own readonly rule carries an attribute selector, so only real
// CSS shows whether it outranks the transparent background of the group variant.
test('a read-only control inside a group keeps the group surface and dashes the border', async ({ page }) => {
  await gotoFixture(page, 'input-group');

  const plain = await styles(page, '#plain');
  expect(plain.borderStyle).toBe('solid');

  for (const [group, control] of [
    ['#readonly', '#readonly-input'],
    ['#readonly-textarea', '#readonly-textarea-control'],
  ]) {
    await expect.poll(async () => (await styles(page, control)).background).toBe('rgba(0, 0, 0, 0)');
    await expect.poll(() => styles(page, group)).toMatchObject({ background: plain.background, borderStyle: 'dashed' });
  }
});

// The group strips the control's own border, so only real CSS shows whether
// the group border follows the control's :user-invalid state.
test('a required grouped input shows the error on the group after a submit attempt, not on load', async ({ page }) => {
  await gotoFixture(page, 'input-group');
  const negative = await negativeColor(page);

  // The group is styled by now, and its border color has no transition.
  await expect(page.locator('#required')).toHaveAttribute('data-slot', 'input-group');
  expect((await styles(page, '#required')).border).not.toBe(negative);

  await page.locator('#required-submit').click();
  await expect.poll(async () => (await styles(page, '#required')).border).toBe(negative);
});

test('a required grouped input under data-validate="immediate" shows the error on the group on load', async ({ page }) => {
  await gotoFixture(page, 'input-group');
  const negative = await negativeColor(page);

  await expect.poll(async () => (await styles(page, '#immediate')).border).toBe(negative);
});
