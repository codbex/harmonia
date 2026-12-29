import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture } from './helpers.js';

// A part hidden with x-show (an inline 'display: none') or with the hidden
// attribute is still in the DOM, so a component that looks for its first or
// last part has to skip it. The first-rendered / last-rendered variants do
// that, and the card header gets its second column from the action itself.
// The card footer asks for a rendered header and content in src/styles/card.css.
// Only a real browser resolves any of them, so each case measures one style three
// ways and expects a hidden part to leave the same layout as a removed one.
//
// [what is measured, the measured element, the optional part, the computed property]
const CASES = [
  ['a card header above content', '#card-header-padding-target', '#card-header-padding-part', 'paddingBottom'],
  ['card content below a header', '#card-content-top-target', '#card-content-top-part', 'paddingTop'],
  ['card content above a footer', '#card-content-bottom-target', '#card-content-bottom-part', 'paddingBottom'],
  ['flush card content below a header', '#card-flush-corner-target', '#card-flush-corner-part', 'borderTopLeftRadius'],
  ['a card title beside an action', '#card-title-width-target', '#card-title-width-part', 'width'],
  ['a card footer below content', '#card-footer-content-target', '#card-footer-content-part', 'paddingTop'],
  ['a card footer below a header', '#card-footer-header-target', '#card-footer-header-part', 'paddingTop'],
  ['a dialog header above content', '#dialog-header-padding-target', '#dialog-header-padding-part', 'paddingBottom'],
  ['a list row before the last row', '#list-divider-target', '#list-divider-part', 'borderBottomWidth'],
  ['a notification before the last one of a list', '#notification-divider-target', '#notification-divider-part', 'borderBottomWidth'],
];

const read = (page, target, property) => page.locator(target).evaluate((el, p) => getComputedStyle(el)[p], property);

for (const [name, target, part, property] of CASES) {
  test(`${name} is laid out without the part while the part is hidden`, async ({ page }) => {
    await gotoFixture(page, 'hidden-parts');
    // Buttons size in through a transition when the page starts.
    await animationsDone(page);
    const shown = await read(page, target, property);

    await page.locator(part).evaluate((el) => el.setAttribute('hidden', ''));
    await expect(page.locator(part)).toBeHidden();
    const hiddenByAttribute = await read(page, target, property);
    await page.locator(part).evaluate((el) => el.removeAttribute('hidden'));

    // Every part in the fixture is bound to the same flag.
    await page.evaluate(() => (window.Alpine.$data(document.body).show = false));
    await expect(page.locator(part)).toHaveAttribute('style', /display: none/);
    const hiddenByShow = await read(page, target, property);

    await page.locator(part).evaluate((el) => el.remove());
    await expect(page.locator(part)).toHaveCount(0);
    const absent = await read(page, target, property);

    // A case whose style does not depend on the part would pass the two
    // comparisons below emptily, so the part has to make a difference first.
    expect(shown).not.toBe(absent);
    expect(hiddenByAttribute).toBe(absent);
    expect(hiddenByShow).toBe(absent);
  });
}
