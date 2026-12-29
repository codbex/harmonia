import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

const activeId = (page) => page.evaluate(() => document.activeElement.id);
const style = (page, id, prop) => page.locator(`#${id}`).evaluate((el, p) => getComputedStyle(el)[p], prop);
const scrollY = (page) => page.evaluate(() => window.scrollY);
const rootOverflow = (page) => page.evaluate(() => getComputedStyle(document.documentElement).overflow);

async function openDialog(page) {
  await page.locator('#opener').click();
  await expect(page.locator('#overlay')).toBeVisible();
  await expect(page.locator('#name-1')).toBeFocused();
}

// Waits out the fade and the scale-in, so a box read next is the final one.
async function shown(page, overlay) {
  await expect(page.locator(overlay)).toHaveCSS('opacity', '1');
  await expect(page.locator(`${overlay} [data-slot=dialog]`)).toHaveCSS('scale', 'none');
}

// Sends `input` and tells whether the page scrolled. Resolves once the page has
// received the input and drawn two more frames, by when a scroll it caused has
// fired its scroll event.
async function pageScrolledBy(page, type, input) {
  await page.evaluate((type) => {
    window.received = false;
    window.scrolled = false;
    window.addEventListener(type, () => (window.received = true), { capture: true, passive: true, once: true });
    window.addEventListener('scroll', () => (window.scrolled = true), { once: true });
  }, type);
  await input();
  await expect.poll(() => page.evaluate(() => window.received)).toBe(true);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  return page.evaluate(() => window.scrolled);
}

test('opening moves focus into the dialog through the real transition', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await openDialog(page);
  expect(await activeId(page)).toBe('name-1');
});

test('Tab cycles forward inside the dialog and never escapes it', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await openDialog(page);
  const seen = [];
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    seen.push(await activeId(page));
  }
  // 4 focusables (2 inputs, 2 buttons): 8 tabs is two full cycles.
  expect(seen.slice(0, 4)).toEqual(['username-1', 'cancel', 'save', 'name-1']);
  expect(seen.slice(4)).toEqual(seen.slice(0, 4));
  const insideOverlay = await page.evaluate(() => document.getElementById('overlay').contains(document.activeElement));
  expect(insideOverlay).toBe(true);
});

// A click on the dialog's own surface focuses the dialog through its
// tabindex="-1", which is inside the trap but not a stop.
test('Shift+Tab after a click on the dialog surface stays inside', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await openDialog(page);
  await page.locator('#overlay [data-slot=dialog-title]').click();
  expect(await page.evaluate(() => document.activeElement.getAttribute('data-slot'))).toBe('dialog');
  await page.keyboard.press('Shift+Tab');
  expect(await activeId(page)).toBe('save');
});

test('Shift+Tab from the first control wraps to the last', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await openDialog(page);
  await page.keyboard.press('Shift+Tab');
  expect(await activeId(page)).toBe('save');
});

test('closing returns focus to the opener', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await openDialog(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('#overlay')).toBeHidden();
  await expect(page.locator('#opener')).toBeFocused();
});

test('a dialog with nothing focusable takes focus itself, so Enter and Space no longer reach the opener', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#pay').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#busy-overlay')).toBeVisible();
  await expect(page.locator('#busy-dialog')).toBeFocused();

  // Before the fix these two reached the Pay button behind the scrim.
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(page.locator('#payments')).toHaveText('1');

  // Tab has nowhere to go inside, so it stays on the dialog rather than the page.
  await page.keyboard.press('Tab');
  expect(await activeId(page)).toBe('busy-dialog');

  await page.keyboard.press('Escape');
  await expect(page.locator('#busy-overlay')).toBeHidden();
  await expect(page.locator('#pay')).toBeFocused();
});

test('a dialog whose only focusable content is a link starts on that link', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#terms-opener').click();
  await expect(page.locator('#terms-overlay')).toBeVisible();
  await expect(page.locator('#terms-link')).toBeFocused();
});

test('reopening during the close transition still ends up open', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await openDialog(page);
  await page.locator('#cancel').click();
  // Reopen immediately, before the fade-out transition finishes.
  await page.locator('#opener').click();
  await expect(page.locator('#overlay')).toHaveCSS('opacity', '1');
  // The close armed a 250ms fallback that hides the overlay (`transitionClose`
  // in common/transition-close.js). A timer of the same length set after it
  // fires after it, so the overlay is still shown past the fallback.
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 250)));
  await expect(page.locator('#overlay')).toBeVisible();
});

test('long content scrolls inside the dialog while the header stays put', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#long-opener').click();
  await expect(page.locator('#long-overlay')).toBeVisible();
  await shown(page, '#long-overlay');

  const content = page.locator('#long-content');
  const overflows = await content.evaluate((el) => el.scrollHeight > el.clientHeight);
  expect(overflows).toBe(true);

  const headerBefore = await page.locator('#long-header').boundingBox();
  await content.hover();
  await page.mouse.wheel(0, 500);
  await expect.poll(() => content.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  const headerAfter = await page.locator('#long-header').boundingBox();
  expect(headerAfter.y).toBe(headerBefore.y);
});

test('a windowed dialog taller than the viewport is capped to it, so its content scrolls between the header and the footer', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#tall-opener').click();
  await expect(page.locator('#tall-overlay')).toBeVisible();
  await shown(page, '#tall-overlay');

  const viewportHeight = await page.evaluate(() => window.innerHeight);
  const dialog = await page.locator('#tall-overlay [data-slot=dialog]').boundingBox();
  const header = await page.locator('#tall-header').boundingBox();
  const footer = await page.locator('#tall-footer').boundingBox();
  expect(dialog.height).toBeLessThanOrEqual(viewportHeight);
  expect(header.y).toBeGreaterThanOrEqual(0);
  expect(footer.y + footer.height).toBeLessThanOrEqual(viewportHeight);

  const content = page.locator('#tall-content');
  expect(await content.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);

  await content.hover();
  await page.mouse.wheel(0, 500);
  await expect.poll(() => content.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  expect((await page.locator('#tall-header').boundingBox()).y).toBe(header.y);
  expect(await scrollY(page)).toBe(0);
});

// The border and the padding it tightens are both plain CSS, and the footer's
// rule reads its siblings, so only a real browser resolves either of them.
test('a bordered header and footer draw a rule and tighten their padding to it', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#long-opener').click();
  await expect(page.locator('#long-overlay')).toBeVisible();

  expect(await style(page, 'long-header', 'borderBottomWidth')).toBe('1px');
  expect(await style(page, 'long-header', 'paddingTop')).toBe('16px');
  expect(await style(page, 'long-header', 'paddingBottom')).toBe('8px');

  expect(await style(page, 'long-footer', 'borderTopWidth')).toBe('1px');
  expect(await style(page, 'long-footer', 'paddingTop')).toBe('8px');
  expect(await style(page, 'long-footer', 'paddingBottom')).toBe('8px');
});

test('a bordered footer keeps its own padding in a dialog with no content slot', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#plain-opener').click();
  await expect(page.locator('#plain-overlay')).toBeVisible();

  // Without a body slot the footer normally pays the 16 under the header, which
  // outranks the border padding on specificity unless it is excluded from it.
  expect(await style(page, 'plain-footer', 'paddingTop')).toBe('8px');

  // Dropping the border puts the same footer back on 16, so the exclusion above
  // is what the border padding depends on rather than a rule that never matched.
  await page.locator('#plain-footer').evaluate((el) => el.classList.remove('border-t'));
  expect(await style(page, 'plain-footer', 'paddingTop')).toBe('16px');
});

// The row and its wrapping are plain CSS, resolved against real button widths.
test('footer actions that do not fit in one row wrap inside the dialog', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#wide-opener').click();
  await expect(page.locator('#wide-overlay')).toBeVisible();
  await shown(page, '#wide-overlay');

  const footer = await page.locator('#wide-footer').boundingBox();
  const buttons = await page.locator('#wide-footer > button').evaluateAll((els) =>
    els.map((el) => {
      const rect = el.getBoundingClientRect();
      return { left: rect.left, right: rect.right, top: rect.top };
    })
  );
  const [first, second, last] = buttons;

  // Or a row that fits would prove nothing.
  expect(last.top).toBeGreaterThan(first.top);
  expect(second.top).toBe(first.top);

  // Before the fix the first button started past the dialog's start edge.
  for (const button of buttons) {
    expect(button.left).toBeGreaterThanOrEqual(footer.x);
    expect(button.right).toBeLessThanOrEqual(footer.x + footer.width);
  }

  // Each row keeps the end alignment of the single row.
  expect(last.right).toBeCloseTo(second.right, 1);
});

// The default width and the author's max-w- class meet in the cascade, which
// only a real browser resolves.
test('a max-w- class replaces the default width and keeps the margin on a narrow screen', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  // A dialog scales in from the moment it is visible, which can outlast a fixed wait, so its width is polled.
  const width = async (selector) => (await page.locator(selector).boundingBox()).width;
  // Or a wider dialog would prove nothing.
  await openDialog(page);
  await expect.poll(() => width('#overlay [data-slot=dialog]')).toBe(512);
  await page.keyboard.press('Escape');
  await expect(page.locator('#overlay')).toBeHidden();

  await page.locator('#sized-opener').click();
  await expect(page.locator('#sized-overlay')).toBeVisible();
  await expect.poll(() => width('#sized-dialog')).toBe(768);

  await page.setViewportSize({ width: 375, height: 720 });
  await expect(async () => {
    const narrow = await page.locator('#sized-dialog').boundingBox();
    expect(narrow.x).toBe(16);
    expect(narrow.width).toBe(343);
  }).toPass();
});

test('a fullscreen dialog fills the viewport whatever its max-w- class', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#sized-dialog').evaluate((el) => el.setAttribute('data-fullscreen', 'true'));
  await page.locator('#sized-opener').click();
  await expect(page.locator('#sized-overlay')).toBeVisible();
  await expect(async () => {
    const box = await page.locator('#sized-dialog').boundingBox();
    expect(box.x).toBe(0);
    expect(box.width).toBe(page.viewportSize().width);
  }).toPass();
});

test('the page behind an open dialog does not scroll', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  // Or a scroll that stayed put would prove nothing.
  expect(await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight)).toBe(true);
  await openDialog(page);
  expect(await rootOverflow(page)).toBe('hidden');

  // Over the scrim beside the centred dialog, not over the dialog itself.
  await page.mouse.move(20, 400);
  expect(await pageScrolledBy(page, 'wheel', () => page.mouse.wheel(0, 600))).toBe(false);
  expect(await scrollY(page)).toBe(0);

  // From a button: in a text input End only moves the caret.
  await page.locator('#cancel').focus();
  expect(await pageScrolledBy(page, 'keydown', () => page.keyboard.press('End'))).toBe(false);
  expect(await scrollY(page)).toBe(0);

  await page.keyboard.press('Escape');
  await expect(page.locator('#overlay')).toBeHidden();
  expect(await rootOverflow(page)).toBe('visible');
  await page.mouse.move(20, 400);
  await page.mouse.wheel(0, 600);
  await expect.poll(() => scrollY(page)).toBeGreaterThan(0);
});

test('a wheel that runs past the end of the dialog content leaves the page where it was', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#long-opener').click();
  await expect(page.locator('#long-overlay')).toBeVisible();

  // Set rather than wheeled there: Firefox moves a scroller one page per wheel
  // event at most, and keeps the wheels that follow on it for a while, so they
  // would never reach the page whether it is held or not.
  const content = page.locator('#long-content');
  const atBottom = await content.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
    return el.scrollTop > 0 && Math.ceil(el.scrollTop + el.clientHeight) >= el.scrollHeight;
  });
  expect(atBottom).toBe(true);

  // A gesture with the content at its end would otherwise go to the page.
  await content.hover();
  await page.mouse.wheel(0, 600);
  // Wheels are handled in order, so once one that scrolls the content back has
  // moved it, the gesture before it has had its effect on the page.
  const bottom = await content.evaluate((el) => el.scrollTop);
  await page.mouse.wheel(0, -300);
  await expect.poll(() => content.evaluate((el) => el.scrollTop)).toBeLessThan(bottom);
  expect(await scrollY(page)).toBe(0);
});

test('opening keeps the page scroll position', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.evaluate(() => window.scrollTo(0, 300));
  // dispatchEvent rather than click(): click() scrolls the opener into view first.
  await page.locator('#opener').dispatchEvent('click');
  await expect(page.locator('#overlay')).toBeVisible();
  await expect(page.locator('#name-1')).toBeFocused();
  expect(await scrollY(page)).toBe(300);
});

// Alpine applies a bound :data-open before the overlay directive runs, so a
// dialog that is open from the start never sees the attribute change.
test('a dialog that is open when the page loads opens, and opens again later', async ({ page }) => {
  await gotoFixture(page, 'dialog-open-on-load');
  await expect(page.locator('#overlay')).toBeVisible();
  await expect(page.locator('#name')).toBeFocused();
  expect(await rootOverflow(page)).toBe('hidden');

  await page.keyboard.press('Escape');
  await expect(page.locator('#overlay')).toBeHidden();
  expect(await rootOverflow(page)).toBe('visible');

  // The attribute change path still works after the init path.
  await page.locator('#opener').click();
  await expect(page.locator('#overlay')).toBeVisible();
  await expect(page.locator('#name')).toBeFocused();
});

// The select keeps its host input out of the tab order, so the trap must not
// count it as a stop: only a real browser runs the select and the key moves.
test('Tab wraps around the hidden field of a select instead of leaving through it', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#pick-opener').click();
  await expect(page.locator('#pick-overlay')).toBeVisible();
  const active = () => page.evaluate(() => ({ id: document.activeElement.id, role: document.activeElement.getAttribute('role'), hidden: document.activeElement.getAttribute('aria-hidden') }));
  await expect.poll(active).toMatchObject({ role: 'combobox' });

  // Before the fix this left the dialog for the opener behind the scrim.
  await page.keyboard.press('Shift+Tab');
  expect(await active()).toMatchObject({ id: 'pick-save' });

  // And this landed on the hidden host input.
  await page.keyboard.press('Tab');
  expect(await active()).toMatchObject({ role: 'combobox', hidden: null });
});

// The list of a select fades out after Tab closed it, and the trigger comes
// after the list in the DOM. The closing list must be neither a place for focus
// to land nor a stop the trap counts.
test('Tab and Shift+Tab from the open list of a select stay in the dialog', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#pick-opener').click();
  await expect(page.locator('#pick-overlay')).toBeVisible();
  const list = page.locator('#pick-overlay [data-slot=select-content]');
  const openList = async () => {
    await page.locator('#pick-overlay [data-slot=select-input]').focus();
    await page.keyboard.press('Enter');
    await expect(list).toBeVisible();
  };

  await openList();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Tab');
  await expect(page.locator('#pick-cancel')).toBeFocused();
  await expect(list).toBeHidden();

  // The option keeps the tab stop of the list, in front of the trigger.
  await openList();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#pick-save')).toBeFocused();
  await expect(list).toBeHidden();
  await expect(page.locator('#pick-overlay')).toBeVisible();
});

// An off-screen carousel slide is inert, so its field cannot take focus.
// Counted as the last stop of the dialog, it would keep Tab on the real last
// stop from wrapping, and the browser would move focus on to the page behind.
test('Tab does not leave a dialog whose last control is in an inert area', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#slides-opener').click();
  await expect(page.locator('#slides-overlay')).toBeVisible();

  await page.locator('#slide-one-field').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#slides')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#slide-one-field')).toBeFocused();
});

// An OTP keeps its native input out of the tab order too, and moves its one tab
// stop between its cells, so the first stop of the dialog changes as the code is typed.
test('Tab wraps around an OTP instead of leaving through it', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#code-opener').click();
  await expect(page.locator('#code-overlay')).toBeVisible();
  const active = () => page.evaluate(() => ({ id: document.activeElement.id, slot: document.activeElement.getAttribute('data-slot'), index: document.activeElement.getAttribute('data-index') }));
  await expect.poll(active).toMatchObject({ slot: 'otp-cell', index: '0' });

  // Counted as the first stop, the hidden input let this leave for the opener behind the scrim.
  await page.keyboard.press('Shift+Tab');
  expect(await active()).toMatchObject({ id: 'code-save' });

  // And this landed on the hidden input.
  await page.keyboard.press('Tab');
  expect(await active()).toMatchObject({ slot: 'otp-cell', index: '0' });

  // The stop follows focus, so a cell in the middle of the code is the first stop of the dialog too.
  await page.keyboard.type('12');
  await page.keyboard.press('ArrowLeft');
  expect(await active()).toMatchObject({ slot: 'otp-cell', index: '1' });
  await page.keyboard.press('Shift+Tab');
  expect(await active()).toMatchObject({ id: 'code-save' });

  // Focus comes back in where typing continues.
  await page.keyboard.press('Tab');
  expect(await active()).toMatchObject({ slot: 'otp-cell', index: '2' });
});

// A scroll area the browser makes focusable on its own is unknown to the focus
// trap, which then sends Tab back to the first control. With a stop of its own
// the content is one of the stops the trap cycles through.
test('Tab passes through a content that scrolls, from the close button to the footer', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#scroll-opener').click();
  await expect(page.locator('#scroll-close')).toBeFocused();
  await expect(page.locator('#scroll-content')).toHaveAttribute('tabindex', '0');

  const seen = [];
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab');
    seen.push(await activeId(page));
  }
  expect(seen).toEqual(['scroll-content', 'scroll-fewer', 'scroll-more', 'scroll-accept', 'scroll-close']);

  await page.keyboard.press('Shift+Tab');
  expect(await activeId(page)).toBe('scroll-accept');
});

test('a dialog that holds only a long text can be scrolled from the keyboard', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#read-opener').click();
  // Nothing in it is a control, so the dialog takes focus itself.
  await expect(page.locator('#read-dialog')).toBeFocused();
  const content = page.locator('#read-content');
  await expect(content).toHaveAttribute('tabindex', '0');

  await page.keyboard.press('Tab');
  await expect(content).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => content.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

  // It is the only stop, so Tab stays on it.
  await page.keyboard.press('Tab');
  await expect(content).toBeFocused();
});

// The content gets its stop only once it has been laid out. By the tab order
// alone a dialog would open on its first button the first time, and on the
// content when it opens again before the content lost its box.
test('a dialog never opens on its scrolling content, also when it is reopened while it fades out', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#scroll-opener').click();
  await expect(page.locator('#scroll-close')).toBeFocused();
  await expect(page.locator('#scroll-content')).toHaveAttribute('tabindex', '0');

  await page.keyboard.press('Escape');
  // Reopen immediately, before the fade-out transition finishes.
  await page.locator('#scroll-opener').click();
  await expect(page.locator('#scroll-overlay')).toHaveCSS('opacity', '1');
  await expect(page.locator('#scroll-content')).toHaveAttribute('tabindex', '0');
  await expect(page.locator('#scroll-close')).toBeFocused();
});

test('a content is a tab stop only while it scrolls, as paragraphs come and go in a dialog that keeps its size', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#scroll-opener').click();
  await shown(page, '#scroll-overlay');
  const content = page.locator('#scroll-content');
  await expect(content).toHaveAttribute('tabindex', '0');
  const size = () => page.locator('#scroll-dialog').evaluate((el) => [el.offsetWidth, el.offsetHeight]);
  const before = await size();

  await page.locator('#scroll-fewer').click();
  await expect(content).not.toHaveAttribute('tabindex');
  expect(await size()).toEqual(before);
  // A content that fits is no stop between the close button and the footer.
  await page.locator('#scroll-close').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#scroll-fewer')).toBeFocused();

  await page.locator('#scroll-more').click();
  await expect(content).toHaveAttribute('tabindex', '0');
});

test('a focused content draws its ring along its inside edge and is a group', async ({ page }) => {
  await gotoFixture(page, 'dialog');
  await page.locator('#scroll-opener').click();
  const content = page.locator('#scroll-content');
  await expect(content).toHaveAttribute('tabindex', '0');
  await expect(content).toHaveAttribute('role', 'group');
  await expect(content).toHaveCSS('outline-style', 'none');

  await expect(page.locator('#scroll-close')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(content).toBeFocused();
  await expect(content).toHaveCSS('outline-style', 'solid');
  await expect(content).toHaveCSS('outline-width', '3px');
  await expect(content).toHaveCSS('outline-offset', '-3px');
});
