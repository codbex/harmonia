import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture } from './helpers.js';

// Alpine keeps the x-if <template> in the card and inserts the rendered branch
// after it, so :last-child, :first-child and '+' all see a sibling that draws
// nothing. Only a real browser resolves those selectors, which is why the
// padding contract is checked here rather than in the unit suite.
const padding = (page, id, side) => page.locator(`#${id}`).evaluate((el, s) => getComputedStyle(el)[s], side);

const toggle = (page) => page.locator('#toggle').click();

test('a header keeps its bottom padding while its content is behind a false x-if', async ({ page }) => {
  await gotoFixture(page, 'card');
  expect(await padding(page, 'header-only-header', 'paddingBottom')).toBe('24px');

  await toggle(page);
  await expect.poll(() => padding(page, 'header-only-header', 'paddingBottom')).toBe('0px');
  expect(await padding(page, 'header-only-content', 'paddingTop')).toBe('16px');
  expect(await padding(page, 'header-only-content', 'paddingBottom')).toBe('24px');
});

test('a footer pays the gap under a header the x-if template sits between', async ({ page }) => {
  await gotoFixture(page, 'card');
  expect(await padding(page, 'with-footer-header', 'paddingBottom')).toBe('0px');
  expect(await padding(page, 'with-footer-footer', 'paddingTop')).toBe('16px');

  // The content now pays that 16 from both sides, so the footer stops paying it.
  await toggle(page);
  await expect.poll(() => padding(page, 'with-footer-footer', 'paddingTop')).toBe('0px');
});

test('content pays the top edge while the header before it is behind a false x-if', async ({ page }) => {
  await gotoFixture(page, 'card');
  expect(await padding(page, 'conditional-header-content', 'paddingTop')).toBe('24px');

  await toggle(page);
  await expect.poll(() => padding(page, 'conditional-header-content', 'paddingTop')).toBe('16px');
});

test('a dialog header keeps its bottom padding while its content is behind a false x-if', async ({ page }) => {
  await gotoFixture(page, 'card');
  expect(await padding(page, 'dialog-header', 'paddingBottom')).toBe('16px');

  await toggle(page);
  await expect.poll(() => padding(page, 'dialog-header', 'paddingBottom')).toBe('0px');
});

// A header or a content written on a link or a button must change no box and no
// text position of its card. A button is the one to watch, since it is as wide
// as its content and centers its text unless something says otherwise.
// Both cards are read in one step, so nothing can change between the two reads.
const layouts = (page, ids) =>
  page.evaluate((cardIds) => {
    return cardIds.map((id) => {
      const card = document.getElementById(id);
      const origin = card.getBoundingClientRect();
      const part = (slot) => card.querySelector(`[data-slot=${slot}]`);
      const box = (el) => {
        const rect = el.getBoundingClientRect();
        return [rect.left - origin.left, rect.top - origin.top, rect.width, rect.height].map(Math.round);
      };
      return {
        card: [origin.width, origin.height].map(Math.round),
        header: box(part('card-header')),
        title: box(part('card-title').firstElementChild),
        content: box(part('card-content')),
        text: box(part('card-content').firstElementChild),
        footer: box(part('card-footer')),
        padding: [getComputedStyle(part('card-header')).paddingBottom, getComputedStyle(part('card-content')).paddingTop, getComputedStyle(part('card-content')).paddingBottom, getComputedStyle(part('card-footer')).paddingTop],
      };
    });
  }, ids);

for (const parts of ['link', 'button']) {
  test(`a card with ${parts} parts is laid out like the same card with plain parts`, async ({ page }) => {
    await gotoFixture(page, 'card');
    const [plain, control] = await layouts(page, ['parts-plain', `parts-${parts}`]);
    expect(control).toEqual(plain);
  });
}

const background = (locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor);

test('a part written on a link lights up alone under the pointer', async ({ page }) => {
  await gotoFixture(page, 'card');
  const lit = await background(page.locator('#hover-color'));
  const header = page.locator('#parts-link [data-slot=card-header]');
  const content = page.locator('#parts-link [data-slot=card-content]');
  const resting = await background(content);

  await header.hover();
  await expect(header).toHaveCSS('background-color', lit);
  await expect(content).toHaveCSS('background-color', resting);

  await content.hover();
  await expect(content).toHaveCSS('background-color', lit);
  await expect(header).toHaveCSS('background-color', resting);
});

test('a part written on a button takes the pressed color while the pointer is down', async ({ page }) => {
  await gotoFixture(page, 'card');
  const lit = await background(page.locator('#hover-color'));
  const pressed = await background(page.locator('#pressed-color'));
  const content = page.locator('#parts-button [data-slot=card-content]');

  await content.hover();
  await expect(content).toHaveCSS('background-color', lit);
  await page.mouse.down();
  await expect(content).toHaveCSS('background-color', pressed);
  await page.mouse.up();
  await expect(content).toHaveCSS('background-color', lit);
});

// The value a custom property has on an element, and the value of a theme token.
const variable = (locator, name) => locator.evaluate((el, property) => getComputedStyle(el).getPropertyValue(property).trim(), name);
const token = (page, name) => variable(page.locator('html'), name);

test('a part the page marks as selected keeps the pressed color', async ({ page }) => {
  await gotoFixture(page, 'card');
  const lit = await background(page.locator('#hover-color'));
  const pressed = await background(page.locator('#pressed-color'));
  const first = page.locator('#state-a');
  const second = page.locator('#state-b');
  const resting = await background(first);

  await expect(second).toHaveCSS('background-color', pressed);
  expect(await variable(second, '--badge-ring')).toBe(await token(page, '--secondary-active'));
  expect(await variable(first, '--badge-ring')).toBe(await token(page, '--card'));

  // The click leaves the pointer on the part, so the selected color has to win over the hover color.
  await first.click();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await expect(second).toHaveCSS('background-color', resting);
  await animationsDone(first);
  expect(await background(first)).toBe(pressed);

  // A part the page no longer marks reacts to the pointer again, and the selected one stays as it is with the pointer away.
  await second.hover();
  await expect(second).toHaveCSS('background-color', lit);
  expect(await background(first)).toBe(pressed);
});

test('aria-current marks a part as selected, except with the value false', async ({ page }) => {
  await gotoFixture(page, 'card');
  const pressed = await background(page.locator('#pressed-color'));
  const current = page.locator('#state-page');
  const notCurrent = page.locator('#state-false');

  await expect(current).toHaveCSS('background-color', pressed);
  expect(await background(notCurrent)).toBe(await background(page.locator('#state-a')));

  // A part that lost its color to the hover color would still be on its way there.
  await current.evaluate((el) => el.addEventListener('pointerover', () => (window.overCurrent = true), { once: true }));
  await current.hover();
  await expect.poll(() => page.evaluate(() => window.overCurrent)).toBe(true);
  await animationsDone(current);
  expect(await background(current)).toBe(pressed);
});

const color = (locator) => locator.evaluate((el) => getComputedStyle(el).color);

// The description sets a muted color of its own, which is too faint on the hover
// and the pressed color. Only a real browser resolves which of its classes wins
// in each state of the part it is in.
test('the description of a clickable part takes the color of the title while the part is hovered, pressed or selected', async ({ page }) => {
  await gotoFixture(page, 'card');
  const muted = await color(page.locator('#muted-text'));
  const text = await color(page.locator('#part-text'));
  expect(text).not.toBe(muted);

  const first = page.locator('#state-a');
  const second = page.locator('#state-b');
  const description = (part) => part.locator('[data-slot=card-description]');

  // Selected with `aria-pressed` and with `aria-current`, the pointer away from both.
  await expect(description(second)).toHaveCSS('color', text);
  await expect(description(page.locator('#state-page'))).toHaveCSS('color', text);

  await expect(description(first)).toHaveCSS('color', muted);
  await first.hover();
  await expect(description(first)).toHaveCSS('color', text);
  await page.mouse.down();
  await expect(description(first)).toHaveCSS('color', text);
  await page.mouse.up();

  // The click selected the first part, so it keeps the color with the pointer away, and the second one lost it.
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await page.mouse.move(0, 0);
  await expect(description(second)).toHaveCSS('color', muted);
  await expect(description(first)).toHaveCSS('color', text);

  // A plain header is no control, so its description stays as it is under the pointer.
  const plain = page.locator('#parts-plain [data-slot=card-header]');
  await plain.evaluate((el) => el.addEventListener('pointerover', () => (window.overPlain = true), { once: true }));
  await plain.hover();
  await expect.poll(() => page.evaluate(() => window.overPlain)).toBe(true);
  expect(await color(description(plain))).toBe(muted);
});

test('muted text in a clickable part takes the color of the title while the part is hovered or pressed, and lead text keeps its own', async ({ page }) => {
  await gotoFixture(page, 'card');
  const muted = await color(page.locator('#muted-text'));
  const text = await color(page.locator('#part-text'));
  const part = page.locator('#text-part');
  const mutedText = page.locator('#part-muted');
  const lead = page.locator('#part-lead');

  await expect(mutedText).toHaveCSS('color', muted);
  expect(await color(lead)).toBe(muted);

  // The muted text shows that the part is hovered, so the lead text beside it is read in that state.
  await part.hover();
  await expect(mutedText).toHaveCSS('color', text);
  expect(await color(lead)).toBe(muted);

  await page.mouse.down();
  await expect(mutedText).toHaveCSS('color', text);
  expect(await color(lead)).toBe(muted);
  await page.mouse.up();

  await page.mouse.move(0, 0);
  await expect(mutedText).toHaveCSS('color', muted);
});

test('Tab reaches a part written on a button, which draws its ring along its inside edge', async ({ page }) => {
  await gotoFixture(page, 'card');
  await page.locator('#parts-link [data-slot=card-footer] button').focus();

  for (const slot of ['card-header', 'card-content']) {
    await page.keyboard.press('Tab');
    const part = page.locator(`#parts-button [data-slot=${slot}]`);
    await expect(part).toBeFocused();
    await expect(part).toHaveCSS('outline-style', 'solid');
    await expect(part).toHaveCSS('outline-offset', '-3px');
  }
});

test('a disabled part written on a button does not light up under the pointer', async ({ page }) => {
  await gotoFixture(page, 'card');
  const part = page.locator('#parts-disabled [data-slot=card-content]');
  await expect(part).toHaveCSS('pointer-events', 'none');
  const resting = await background(part);

  // The disabled part lets the pointer through, so its card takes the `pointerover`.
  await page.locator('#parts-disabled').evaluate((el) => el.addEventListener('pointerover', () => (window.hovered = true), { once: true }));
  await part.hover({ force: true });
  await expect.poll(() => page.evaluate(() => window.hovered)).toBe(true);
  // A part that did light up would still be on its way to the hover color.
  await animationsDone(part);
  expect(await background(part)).toBe(resting);
});
