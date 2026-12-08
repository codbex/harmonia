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

test('a vertical field and a responsive field below its breakpoint keep a vertical range at its own width', async ({ page }) => {
  await gotoFixture(page, 'fieldset');

  for (const [fieldSelector, rangeSelector] of [
    ['#vertical-range', '#upright'],
    ['#responsive-range [data-slot=field]', '#responsive-upright'],
  ]) {
    const field = await box(page, fieldSelector);
    const range = await box(page, rangeSelector);
    const label = await box(page, `${fieldSelector} label`);
    // Stacked, so the field really is in its vertical state.
    expect(range.y, rangeSelector).toBeGreaterThanOrEqual(label.y + label.height);
    expect(range.width, rangeSelector).toBeLessThan(field.width / 10);
    expect(range.x, rangeSelector).toBeCloseTo(field.x, 0);
  }
});

// A field error is hidden or shown by selectors on its field, so only real CSS shows it.
test('a field error shows only next to an invalid control, a fieldset error always', async ({ page }) => {
  await gotoFixture(page, 'fieldset');

  await expect(page.locator('#error-outside')).toBeHidden();
  await expect(page.locator('#error-valid')).toBeHidden();
  await expect(page.locator('#error-invalid')).toBeVisible();
  await expect(page.locator('#fieldset-error')).toBeVisible();
});

// :user-invalid, the CSS that shows a part and real Alpine bindings decide the links.
async function emptyAndLeave(page, selector) {
  await page.locator(selector).focus();
  await page.keyboard.type('x');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Tab');
}

const color = (page, selector) => page.locator(selector).evaluate((el) => getComputedStyle(el).color);

test('a field links its description, then its error once the control fails, and back', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const name = page.locator('#name');
  await expect(name).toHaveAttribute('aria-describedby', 'name-hint');

  await emptyAndLeave(page, '#name');
  // The description hides while the error shows, so it leaves the description too.
  await expect(name).toHaveAttribute('aria-describedby', 'name-error');
  // The browser reports the failed constraint, the field writes no state of its own.
  await expect(name).not.toHaveAttribute('aria-invalid');

  await name.fill('Ada');
  await expect(name).toHaveAttribute('aria-describedby', 'name-hint');
});

test('a form reset links the description again', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const name = page.locator('#name');
  await emptyAndLeave(page, '#name');
  await expect(name).toHaveAttribute('aria-describedby', 'name-error');
  await page.locator('#reset').click();
  await expect(name).toHaveAttribute('aria-describedby', 'name-hint');
});

test('a submit attempt links the error of an untouched required field', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  await page.locator('#submit').click();
  await expect(page.locator('#name')).toHaveAttribute('aria-describedby', 'name-error');
});

test('the error is already linked when a failed submit moves focus to the control', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  await expect(page.locator('#name')).toHaveAttribute('aria-describedby', 'name-hint');
  // Read as focus lands, which is when a screen reader reads the control, not once the page has settled.
  await page.evaluate(() => {
    document.addEventListener('focusin', (event) => {
      if (event.target.id === 'name') window.linkedAtFocus = event.target.getAttribute('aria-describedby');
    });
  });
  await page.locator('#submit').click();
  await expect.poll(() => page.evaluate(() => window.linkedAtFocus)).toBe('name-error');
});

test('immediate validation links the error on load', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const instant = page.locator('#instant');
  await expect(instant).toHaveAttribute('aria-describedby', 'instant-error');
  await instant.fill('now');
  await expect(instant).toHaveAttribute('aria-describedby', 'instant-hint');
});

test('an aria-invalid set by script stays and shows its error', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const zip = page.locator('#zip');
  // Past the first pass of the fields.
  await expect(page.locator('#name')).toHaveAttribute('aria-describedby', 'name-hint');
  await page.locator('#reject-zip').click();
  // The error is linked by a later pass of the field, which the attribute has to outlive.
  await expect(zip).toHaveAttribute('aria-describedby', 'zip-error');
  await expect(zip).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#zip-error')).toBeVisible();
});

test("a field's invalid look and its links follow the browser when nothing in the field reports the change", async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const valid = await color(page, '#follow label[for=zip]');
  await page.locator('#submit-follow').click();
  await expect(page.locator('#alias')).toHaveAttribute('aria-describedby', 'alias-error');
  await expect.poll(() => color(page, '#follow label[for=tier-max]')).not.toBe(valid);

  // One pick makes the whole group valid, and only the picked radio's field hears of it.
  await page.locator('#follow label[for=tier-plus]').click();
  await expect.poll(() => color(page, '#follow label[for=tier-max]')).toBe(valid);

  // The model writes the value, so no event reaches the field.
  await page.locator('#fill-alias').click();
  await expect(page.locator('#alias-error')).toBeHidden();
  await expect(page.locator('#alias')).not.toHaveAttribute('aria-describedby');
});

test('a description hidden by a class or by its wrapper leaves the description, and returns', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  for (const [control, toggle] of [
    ['wrapped', 'toggle-open'],
    ['classed', 'toggle-compact'],
  ]) {
    const input = page.locator(`#${control}`);
    await expect(input).toHaveAttribute('aria-describedby', `${control}-hint`);
    await page.locator(`#${toggle}`).click();
    await expect(input).not.toHaveAttribute('aria-describedby');
    await page.locator(`#${toggle}`).click();
    await expect(input).toHaveAttribute('aria-describedby', `${control}-hint`);
  }
});

test("a bound aria-describedby keeps the field's ids", async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const noted = page.locator('#noted');
  await expect(noted).toHaveAttribute('aria-describedby', 'note-a noted-hint');
  await page.locator('#swap-note').click();
  await expect(noted).toHaveAttribute('aria-describedby', 'note-b noted-hint');
});

test("a field keeps the page's own aria-invalid and aria-describedby ids", async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const code = page.locator('#code');
  await expect(code).toHaveAttribute('aria-describedby', 'code-note code-error');
  await code.fill('ABC');
  await code.press('Tab');
  await expect(code).toHaveAttribute('aria-invalid', 'true');
  await expect(code).toHaveAttribute('aria-describedby', 'code-note code-error');
});

test('an error added by x-if and a description hidden by the hidden attribute swap places', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const city = page.locator('#city');
  await expect(city).toHaveAttribute('aria-describedby', 'city-hint');
  await page.locator('#toggle-city').click();
  await expect(city).toHaveAttribute('aria-describedby', 'city-error');
  await page.locator('#toggle-city').click();
  await expect(city).toHaveAttribute('aria-describedby', 'city-hint');
});

test('a select field describes its trigger, not its hidden input', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  await expect(page.locator('#fruit')).toHaveAttribute('aria-describedby', 'fruit-hint');
  await expect(page.locator('#validation [data-slot=select-native-input]')).not.toHaveAttribute('aria-describedby');
});

test('a field links a control whose bound id arrives after load, and follows the id', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const street = page.locator('#validation input[name=street]');
  // The fields have linked what they can by now, and the label points nowhere yet.
  await expect(page.locator('#name')).toHaveAttribute('aria-describedby', 'name-hint');
  await expect(street).not.toHaveAttribute('aria-describedby');

  // The button is outside the field, so no event in the field reports the change.
  await page.locator('#set-street-id').click();
  await expect(street).toHaveAttribute('id', 'street-a');
  await expect(street).toHaveAttribute('aria-describedby', 'street-hint');

  await page.locator('#set-street-id').click();
  await expect(street).toHaveAttribute('id', 'street-b');
  await expect(street).toHaveAttribute('aria-describedby', 'street-hint');
});

test('the accessible description follows the field', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'reads the accessibility tree through CDP');
  await gotoFixture(page, 'fieldset');
  const cdp = await page.context().newCDPSession(page);
  const description = async () => {
    const { root } = await cdp.send('DOM.getDocument');
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#name' });
    const [node] = (await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false })).nodes;
    return node.description?.value;
  };

  await expect(page.locator('#name')).toHaveAttribute('aria-describedby', 'name-hint');
  expect(await description()).toBe('As on the passport');
  await emptyAndLeave(page, '#name');
  await expect(page.locator('#name')).toHaveAttribute('aria-describedby', 'name-error');
  expect(await description()).toBe('Enter a name');
});

// A select, an OTP and a range hide their native input, so what the user focuses
// is an element no label can point to. They also sit in settings pages, with no
// form around them and often no field, which is where #preferences holds them.

// The name the attributes give an element, which is the accessible name in each of these cases, in every engine.
const nameOf = (page, selector) =>
  page.locator(selector).evaluate((el) => {
    const ids = el.getAttribute('aria-labelledby');
    if (ids)
      return ids
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent.trim())
        .join(' ');
    return el.getAttribute('aria-label') ?? el.labels?.[0]?.textContent.trim() ?? '';
  });

const focused = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    return { slot: el.getAttribute('data-slot'), index: el.getAttribute('data-index') };
  });

const focusedSlot = async (page) => (await focused(page)).slot;

// With the keyboard, so an error that appears under the control cannot move the button away from a click.
async function submit(page, form) {
  await page.locator(`#${form}-submit`).focus();
  await page.keyboard.press('Enter');
}

// What each control was named before a field knew about it.
const KEPT_NAMES = [
  ['#p-language [data-slot=select-input]', 'Language'],
  ['#p-quiet-from [data-slot=select-input]', 'Quiet hours'],
  ['#p-quiet-to [data-slot=select-input]', 'Quiet hours'],
  ['#p-region-trigger', 'Region'],
  ['#p-currency-trigger', 'Currency'],
  ['#p-row-trigger', 'Date format'],
  ['#p-zone [data-slot=select-input]', 'Time zone'],
  ['#p-digest [data-slot=select-input]', 'Digest'],
  ['#p-nested [data-slot=select-input]', 'Inner'],
  ['#p-device [data-slot=otp]', 'Device code'],
  ['#p-sound [data-slot=range-handle]', 'Volume'],
  ['#p-phone [data-slot=select-input]', 'Phone'],
  ['#p-price [data-slot=range-handle][data-index="0"]', 'Minimum'],
  ['#p-price [data-slot=range-handle][data-index="1"]', 'Maximum'],
  // A label around the slider holds the slider's own text, so it is not used.
  ['#p-gain [data-slot=range-handle]', 'Value'],
];

const GAINED_NAMES = [
  ['#p-theme [data-slot=select-input]', 'Theme'],
  ['#p-units [data-slot=select-input]', 'Units'],
  ['#p-brightness [data-slot=range-handle]', 'Brightness'],
  ['#p-unlock [data-slot=otp]', 'Unlock code'],
  ['#p-price [data-slot=range]', 'Price'],
  // No field around these, only a label whose for points at the hidden input.
  ['#p-contrast [data-slot=range-handle]', 'Contrast'],
  ['#p-hours [data-slot=range]', 'Hours'],
  ['#p-backup [data-slot=otp]', 'Backup code'],
  ['#p-font [data-slot=select-input]', 'Font'],
  // Its label arrives later.
  ['#p-zoom [data-slot=range-handle]', 'Zoom'],
];

// The for of the label, or the id of the input, is bound and arrives later.
const BOUND_NAMES = [
  ['#p-tint [data-slot=range-handle]', 'Value', 'Tint'],
  ['#p-pairing [data-slot=otp]', 'One-time password', 'Pairing code'],
  ['#p-accent [data-slot=select-input]', '', 'Accent'],
];

const DESCRIBED = [
  ['#p-language [data-slot=select-input]', 'p-language-hint', 'Used across the app'],
  ['#p-quiet-from [data-slot=select-input]', 'p-quiet-hint', 'No sounds between the two'],
  ['#p-quiet-to [data-slot=select-input]', 'p-quiet-hint', 'No sounds between the two'],
  ['#p-digest [data-slot=select-input]', 'p-digest-hint', 'Sent on Mondays'],
  ['#p-brightness [data-slot=range-handle]', 'p-brightness-hint', 'Follows the room'],
  ['#p-price [data-slot=range-handle][data-index="0"]', 'p-price-hint', 'Pick a band'],
  ['#p-price [data-slot=range-handle][data-index="1"]', 'p-price-hint', 'Pick a band'],
  ['#p-unlock [data-slot=otp-cell][data-index="0"]', 'p-unlock-hint', 'Four digits'],
  ['#p-phone-input', 'p-phone-hint', 'With the country code'],
];

test('outside a form, a select, an OTP and a range keep the name they had', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  for (const [selector, name] of KEPT_NAMES) {
    await expect.poll(() => nameOf(page, selector), selector).toBe(name);
  }
});

test('a label names a select, an OTP and a range through their field, or through a for with no field', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  await page.locator('#show-units').click();
  for (const [selector, name] of GAINED_NAMES) {
    await expect.poll(() => nameOf(page, selector), selector).toBe(name);
  }
});

// Nothing is added or removed here. Firefox then keeps the list of an input's labels it had before,
// and WebKit does when it is the id that arrived, so only a control that asks each label for its control sees the change.
test('a bound for or id that arrives later names a select, an OTP and a range', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  // A label is added first, after which every control has read its labels as they are.
  await page.locator('#show-units').click();
  await expect.poll(() => nameOf(page, '#p-zoom [data-slot=range-handle]')).toBe('Zoom');
  for (const [selector, before] of BOUND_NAMES) {
    expect(await nameOf(page, selector), selector).toBe(before);
  }
  await page.locator('#bind-names').click();
  for (const [selector, , after] of BOUND_NAMES) {
    await expect.poll(() => nameOf(page, selector), selector).toBe(after);
  }
});

test('outside a form, a field links its description to a select, an OTP and a range', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  for (const [selector, id] of DESCRIBED) {
    await expect(page.locator(selector), selector).toHaveAttribute('aria-describedby', id);
  }
  // Only the cell where the code is entered, so the description is not read again at every cell.
  await expect(page.locator('#p-unlock [data-slot=otp-cell][data-index="1"]')).not.toHaveAttribute('aria-describedby');
  // The label points at the input, so the select beside it is named but not described.
  await expect(page.locator('#p-phone [data-slot=select-input]')).not.toHaveAttribute('aria-describedby');
});

test('the accessibility tree names and describes a select, an OTP and a range from their field', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'reads the accessibility tree through CDP');
  await gotoFixture(page, 'fieldset');
  await page.locator('#show-units').click();
  await expect(page.locator('#p-price [data-slot=range-handle][data-index="1"]')).toHaveAttribute('aria-describedby', 'p-price-hint');
  const cdp = await page.context().newCDPSession(page);
  const accessible = async (selector) => {
    const { root } = await cdp.send('DOM.getDocument');
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
    const [node] = (await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false })).nodes;
    return { name: node.name?.value, description: node.description?.value };
  };

  for (const [selector, name] of [...KEPT_NAMES, ...GAINED_NAMES]) {
    expect((await accessible(selector)).name, selector).toBe(name);
  }
  for (const [selector, , description] of DESCRIBED) {
    expect((await accessible(selector)).description, selector).toBe(description);
  }
});

test('a field with nothing around it links its description, then its error once the control fails', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const solo = page.locator('#p-solo-input');
  await expect(solo).toHaveAttribute('aria-describedby', 'p-solo-hint');
  // No form, so no submit attempt: the edit and the blur alone make the control :user-invalid.
  await emptyAndLeave(page, '#p-solo-input');
  await expect(page.locator('#p-solo-error')).toBeVisible();
  await expect(solo).toHaveAttribute('aria-describedby', 'p-solo-hint p-solo-error');
});

test('immediate validation set on the field itself colors its label', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  await expect(page.locator('#p-instant-error')).toBeVisible();
  const negative = await color(page, '#p-instant-error');
  await expect.poll(() => color(page, '#p-instant label')).toBe(negative);
});

test('a horizontal field balances the lines of its description, a field holding a range does not', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const wrap = (selector) =>
    page.locator(selector).evaluate((el) => {
      const style = getComputedStyle(el);
      return style.getPropertyValue('text-wrap-style') || style.getPropertyValue('text-wrap');
    });
  expect(await wrap('#p-digest-hint')).toContain('balance');
  expect(await wrap('#p-brightness-hint')).not.toContain('balance');
});

test('a label in a list row, with no field around it, opens the select it points to', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const trigger = page.locator('#p-row-trigger');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await page.locator('#p-row-label').click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
});

// The form, the slot that takes focus, and what is linked to it as focus lands.
const FAILING = [
  ['pin', 'otp-cell', 'pin-error'],
  ['level', 'range-handle', 'level-hint level-error'],
  ['taste', 'select-input', 'taste-hint taste-error'],
];

test('a failed submit moves focus to the visible control, with its error already linked', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  // Read as focus lands, which is when a screen reader reads the control.
  await page.evaluate(() => {
    window.linkedAtFocus = {};
    document.addEventListener('focusin', (event) => {
      const slot = event.target.getAttribute('data-slot');
      if (slot && !(slot in window.linkedAtFocus)) window.linkedAtFocus[slot] = event.target.getAttribute('aria-describedby');
    });
  });
  for (const [form, slot, linked] of FAILING) {
    await submit(page, form);
    await expect.poll(() => focusedSlot(page), form).toBe(slot);
    expect(await page.evaluate((key) => window.linkedAtFocus[key], slot), form).toBe(linked);
  }
});

// Firefox stops focusing a control that lost focus while it was still being focused.
test('every failed submit moves focus, not only the first', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  for (const [form, slot] of FAILING) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      await submit(page, form);
      await expect.poll(() => focusedSlot(page), `${form}, attempt ${attempt}`).toBe(slot);
    }
  }
});

test('a key typed after a failed submit reaches the visible control, not the hidden input', async ({ page }) => {
  await gotoFixture(page, 'fieldset');

  await submit(page, 'taste');
  await expect.poll(() => focusedSlot(page)).toBe('select-input');
  await page.keyboard.type('7');
  await expect(page.locator('#taste-input')).toHaveValue('');

  await submit(page, 'level');
  await expect.poll(() => focusedSlot(page)).toBe('range-handle');
  await page.keyboard.type('7');
  await expect(page.locator('#level-input')).toHaveValue('80');

  await submit(page, 'pin');
  await expect.poll(() => focusedSlot(page)).toBe('otp-cell');
  await page.keyboard.type('7');
  await expect(page.locator('#pin [data-slot=otp-cell]').first()).toHaveValue('7');
  await expect(page.locator('#pin-input')).toHaveValue('7');
});

test('an OTP carries its error on every cell while it is invalid, and its description on one cell once valid', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const cells = page.locator('#pin [data-slot=otp-cell]');
  await expect(cells.first()).toHaveAttribute('aria-describedby', 'pin-hint');

  await submit(page, 'pin');
  await expect.poll(() => focusedSlot(page)).toBe('otp-cell');
  for (let index = 0; index < 4; index++) await expect(cells.nth(index)).toHaveAttribute('aria-describedby', 'pin-error');

  // The failed submit put focus on the first cell, which is where the code was entered.
  await page.keyboard.type('1234');
  await expect(cells.first()).toHaveAttribute('aria-describedby', 'pin-hint');
  for (let index = 1; index < 4; index++) await expect(cells.nth(index)).not.toHaveAttribute('aria-describedby');
});

// Tab enters a code where typing continues and a click enters it at any filled cell,
// so the description has to be on whichever cell that is when focus lands.
test('an OTP is described at the cell focus enters at, and not again at the next one', async ({ page, browserName }) => {
  await gotoFixture(page, 'fieldset');
  const cells = page.locator('#pin [data-slot=otp-cell]');
  // Read as focus lands, which is when a screen reader reads the cell.
  await page.evaluate(() => {
    window.landed = [];
    document.addEventListener('focusin', (event) => {
      if (event.target.matches('#pin [data-slot=otp-cell]')) window.landed.push([event.target.getAttribute('data-index'), event.target.getAttribute('aria-describedby')]);
    });
  });
  const landed = () => page.evaluate(() => window.landed.splice(0));

  await cells.first().click();
  await page.keyboard.type('12');
  await page.keyboard.press('Tab');
  await landed();

  await page.keyboard.press('Shift+Tab');
  expect(await landed()).toEqual([['2', 'pin-hint']]);
  await expect(cells.first()).not.toHaveAttribute('aria-describedby');

  await page.keyboard.press('Tab');
  await cells.first().click();
  expect(await landed()).toEqual([['0', 'pin-hint']]);
  await expect(cells.nth(2)).not.toHaveAttribute('aria-describedby');
  if (browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    const { root } = await cdp.send('DOM.getDocument');
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#pin [data-slot=otp-cell][data-index="0"]' });
    const [node] = (await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false })).nodes;
    expect(node.description?.value).toBe('Sent to your phone');
  }

  // Moving on inside the code reads no description again.
  await page.keyboard.press('ArrowRight');
  expect(await landed()).toEqual([['1', null]]);

  await page.keyboard.press('Tab');
  await page.locator('#pin-label').click();
  await expect.poll(() => focused(page)).toEqual({ slot: 'otp-cell', index: '2' });
  expect(await landed()).toEqual([['2', 'pin-hint']]);
});

test('an OTP is one tab stop, entered where typing continues', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const cells = page.locator('#pin [data-slot=otp-cell]');
  await expect(page.locator('#pin [data-slot=otp-cell][tabindex="0"]')).toHaveCount(1);

  await cells.first().focus();
  await page.keyboard.press('Tab');
  expect(await focusedSlot(page)).not.toBe('otp-cell');
  await page.keyboard.press('Shift+Tab');
  expect(await focused(page)).toEqual({ slot: 'otp-cell', index: '0' });

  await page.keyboard.type('12');
  expect(await focused(page)).toEqual({ slot: 'otp-cell', index: '2' });
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  expect(await focused(page)).toEqual({ slot: 'otp-cell', index: '0' });
  // Left from the first cell, the control is entered again where the code goes on.
  await page.keyboard.press('Tab');
  expect(await focusedSlot(page)).not.toBe('otp-cell');
  await page.keyboard.press('Shift+Tab');
  expect(await focused(page)).toEqual({ slot: 'otp-cell', index: '2' });
});

test('focus in an OTP cannot pass the first empty cell', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const cells = page.locator('#pin [data-slot=otp-cell]');

  await cells.nth(3).click();
  expect(await focused(page)).toEqual({ slot: 'otp-cell', index: '0' });

  await page.keyboard.type('1');
  expect(await focused(page)).toEqual({ slot: 'otp-cell', index: '1' });
  await page.keyboard.press('ArrowRight');
  expect(await focused(page)).toEqual({ slot: 'otp-cell', index: '1' });
  await page.keyboard.press('End');
  expect(await focused(page)).toEqual({ slot: 'otp-cell', index: '1' });
  await cells.nth(3).click();
  expect(await focused(page)).toEqual({ slot: 'otp-cell', index: '1' });
  // Not only a pointer. A script or assistive technology can focus a later cell too.
  await cells.first().focus();
  await cells.nth(3).focus();
  expect(await focused(page)).toEqual({ slot: 'otp-cell', index: '1' });

  // Every filled cell stays within reach.
  await page.keyboard.type('234');
  expect(await focused(page)).toEqual({ slot: 'otp-cell', index: '3' });
  await cells.nth(1).click();
  expect(await focused(page)).toEqual({ slot: 'otp-cell', index: '1' });
  await page.keyboard.press('End');
  expect(await focused(page)).toEqual({ slot: 'otp-cell', index: '3' });
});

test('removing a character in the middle of an OTP closes the gap', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const cells = page.locator('#pin [data-slot=otp-cell]');
  const shown = () => cells.evaluateAll((list) => list.map((cell) => cell.value));
  // A cell holds one character, so the next one typed has to overwrite a selected one.
  const selected = () => page.evaluate(() => document.activeElement.selectionEnd - document.activeElement.selectionStart);

  await cells.first().click();
  await page.keyboard.type('1234');
  await cells.nth(1).click();
  await page.keyboard.press('Delete');
  expect(await shown()).toEqual(['1', '3', '4', '']);
  await expect(page.locator('#pin-input')).toHaveValue('134');
  expect(await focused(page)).toEqual({ slot: 'otp-cell', index: '1' });
  expect(await selected()).toBe(1);

  await page.keyboard.press('Backspace');
  expect(await shown()).toEqual(['1', '4', '', '']);
  await expect(page.locator('#pin-input')).toHaveValue('14');
  expect(await focused(page)).toEqual({ slot: 'otp-cell', index: '1' });
  expect(await selected()).toBe(1);
});

// A page that rejects a code empties it while focus is still on the last cell.
test('an OTP emptied while focus is on a later cell takes focus back to its first cell', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const cells = page.locator('#pin [data-slot=otp-cell]');
  await cells.first().click();
  await page.keyboard.type('1234');
  expect(await focused(page)).toEqual({ slot: 'otp-cell', index: '3' });

  await page.evaluate(() => document.getElementById('pin-form').reset());
  await expect.poll(() => focused(page)).toEqual({ slot: 'otp-cell', index: '0' });
});

// A paste or an autofill fills every cell at once, with no half-filled code in between.
test('a code that arrives in one piece after a form reset completes again', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const cells = page.locator('#pin [data-slot=otp-cell]');
  await page.evaluate(() => {
    window.completed = [];
    document.getElementById('pin').addEventListener('complete', (event) => window.completed.push(event.detail.value));
  });
  await cells.first().click();
  await page.keyboard.type('1234');
  await page.evaluate(() => document.getElementById('pin-form').reset());
  // Focus returns to the first cell once the control has followed the reset.
  await expect.poll(() => focused(page)).toEqual({ slot: 'otp-cell', index: '0' });

  // As an autofill writes it, the whole code into the first cell.
  await cells.first().evaluate((cell) => {
    cell.value = '5678';
    cell.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(page.locator('#pin-input')).toHaveValue('5678');
  expect(await page.evaluate(() => window.completed)).toEqual(['1234', '5678']);
});

test('a form reset takes back the invalid state a failed submit left on an OTP and a range', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  for (const [form, control, error] of [
    ['pin', '#pin [data-slot=otp-cell]', '#pin-error'],
    ['level', '#level [data-slot=range-handle]', '#level-error'],
  ]) {
    await submit(page, form);
    await expect(page.locator(control).first(), form).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator(error), form).toBeVisible();

    await page.evaluate((id) => document.getElementById(`${id}-form`).reset(), form);
    await expect(page.locator(control).first(), form).not.toHaveAttribute('aria-invalid');
    await expect(page.locator(error), form).toBeHidden();
  }
  // The error was linked to every cell while the code was invalid.
  const cells = page.locator('#pin [data-slot=otp-cell]');
  await expect(cells.first()).toHaveAttribute('aria-describedby', 'pin-hint');
  await expect(cells.nth(1)).not.toHaveAttribute('aria-describedby');
});

// Its cells share one tab stop, so the arrows, Home and End are the only way to the rest of the code.
test('a read-only OTP is one tab stop whose cells the keyboard still reaches', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const cells = page.locator('#p-receipt [data-slot=otp-cell]');
  await expect(page.locator('#p-receipt [data-slot=otp-cell][tabindex="0"]')).toHaveCount(1);

  await page.locator('#p-instant-input').focus();
  await page.keyboard.press('Tab');
  await expect(cells.nth(3)).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(cells.nth(2)).toBeFocused();
  await page.keyboard.press('Home');
  await expect(cells.first()).toBeFocused();
  await page.keyboard.press('End');
  await expect(cells.nth(3)).toBeFocused();

  await page.keyboard.type('9');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Delete');
  expect(await cells.evaluateAll((list) => list.map((cell) => cell.value))).toEqual(['4', '8', '2', '1']);

  await page.keyboard.press('Tab');
  await expect(page.locator('#p-alias [data-slot=select-input]')).toBeFocused();
});

// Firefox takes an input whose value a script wrote as edited by the user once it loses
// focus, so a label that focused the hidden input on the way would show the error.
test('a click on a label that points at the hidden input moves focus to the control and shows no error', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const userInvalid = (selector) => page.locator(selector).evaluate((input) => input.matches(':user-invalid'));

  await page.locator('#pin-label').click();
  await expect.poll(() => focusedSlot(page)).toBe('otp-cell');
  expect(await userInvalid('#pin-input')).toBe(false);
  await expect(page.locator('#pin-error')).toBeHidden();

  await page.locator('#level-label').click();
  await expect.poll(() => focusedSlot(page)).toBe('range-handle');
  expect(await userInvalid('#level-input')).toBe(false);
  await expect(page.locator('#level-error')).toBeHidden();

  await page.locator('#p-alias-label').click();
  await expect.poll(() => focusedSlot(page)).toBe('select-input');
  await expect(page.locator('#p-alias [data-slot=select-input]')).toHaveAttribute('aria-expanded', 'false');
});

// Every click on a slider inside its label is also a click on the label, which answers by focusing the first handle.
test('a press on a dual range inside its label leaves focus on the handle it moved', async ({ page }) => {
  await gotoFixture(page, 'fieldset');
  const range = page.locator('#band');
  const values = () => range.locator('[data-slot=range-handle]').evaluateAll((handles) => handles.map((handle) => handle.getAttribute('aria-valuenow')));

  // Nearer the upper handle, which the press moves.
  const { width, height } = await range.boundingBox();
  await range.click({ position: { x: width * 0.7, y: height / 2 } });
  expect(await values()).toEqual(['20', '70']);
  expect(await focused(page)).toEqual({ slot: 'range-handle', index: '1' });
  await page.keyboard.press('ArrowRight');
  expect(await values()).toEqual(['20', '71']);

  // On the handle itself.
  await range.locator('[data-slot=range-handle][data-index="1"]').click();
  expect(await focused(page)).toEqual({ slot: 'range-handle', index: '1' });

  // The text of the label still answers as a label does.
  await page.locator('#band-label').click({ position: { x: 4, y: 4 } });
  await expect.poll(() => focused(page)).toEqual({ slot: 'range-handle', index: '0' });
});
