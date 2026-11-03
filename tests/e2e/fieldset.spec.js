import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

const box = (page, selector) => page.locator(selector).boundingBox();

// A vertical field gives its children their full width through a child
// selector, so only real CSS shows which controls it leaves at their own size.
test('a vertical field keeps a checkbox, radio and switch at their own size', async ({ page }) => {
  await gotoFixture(page, 'fieldset');

  for (const id of ['checkbox', 'radio']) {
    const field = await box(page, `#vertical-${id}`);
    const control = await box(page, `#${id}`);
    expect(control.width).toBeCloseTo(control.height, 0);
    expect(control.width).toBeLessThan(field.width);
    expect(control.x).toBeCloseTo(field.x, 0);
  }
  const native = await box(page, '#checkbox input');
  expect(native.width).toBeCloseTo(native.height, 0);

  const switchField = await box(page, '#vertical-switch');
  const toggle = await box(page, '#switch');
  expect(toggle.width).toBeLessThan(switchField.width / 2);

  const inputField = await box(page, '#vertical-input');
  const input = await box(page, '#text');
  expect(input.width).toBeCloseTo(inputField.width, 0);
});

test('a responsive field below its breakpoint keeps a checkbox at its own size', async ({ page }) => {
  await gotoFixture(page, 'fieldset');

  const field = await box(page, '#responsive [data-slot=field]');
  const control = await box(page, '#responsive-checkbox');
  const label = await box(page, '#responsive label');
  // Stacked, so the field really is in its vertical state.
  expect(label.y).toBeGreaterThanOrEqual(control.y + control.height);
  expect(control.width).toBeCloseTo(control.height, 0);
  expect(control.width).toBeLessThan(field.width);
});
