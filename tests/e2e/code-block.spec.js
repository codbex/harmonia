import { expect, test } from '@playwright/test';
import { gotoFixture, settle } from './helpers.js';

const style = (page, selector, property, pseudo = null) => page.locator(selector).evaluate((el, [property, pseudo]) => getComputedStyle(el, pseudo).getPropertyValue(property), [property, pseudo]);

test('a block is a tab stop while it scrolls and draws the focus ring on itself', async ({ page }) => {
  await gotoFixture(page, 'code-block');
  await settle(page);
  await expect(page.locator('#short-content')).not.toHaveAttribute('tabindex');
  await expect(page.locator('#floating-content')).toHaveAttribute('tabindex', '0');

  expect(await style(page, '#floating', 'box-shadow')).toBe('none');
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  await settle(page);
  expect(await page.evaluate(() => document.activeElement.id)).toBe('floating-content');
  expect(await style(page, '#floating', 'box-shadow')).not.toBe('none');
});

test('actions without a header float and show on hover and on focus', async ({ page }) => {
  await gotoFixture(page, 'code-block');
  await settle(page);
  expect(await style(page, '#floating-actions', 'position')).toBe('absolute');
  expect(await style(page, '#floating-actions', 'opacity')).toBe('0');

  await page.locator('#floating').hover();
  await settle(page);
  expect(await style(page, '#floating-actions', 'opacity')).toBe('1');

  await page.mouse.move(0, 0);
  await settle(page);
  expect(await style(page, '#floating-actions', 'opacity')).toBe('0');

  await page.locator('#floating-copy').focus();
  await settle(page);
  expect(await style(page, '#floating-actions', 'opacity')).toBe('1');
});

test('a wrap toggle wraps the long line and drops the tab stop', async ({ page }) => {
  await gotoFixture(page, 'code-block');
  await settle(page);
  const content = page.locator('#wrap-content');
  expect(await style(page, '#wrap-content', 'white-space')).toBe('pre');
  await expect(content).toHaveAttribute('tabindex', '0');

  await page.locator('#wrap-toggle').click();
  await settle(page);
  await expect(page.locator('#wrap-toggle')).toHaveAttribute('aria-pressed', 'true');
  expect(await style(page, '#wrap-content', 'white-space')).toBe('pre-wrap');
  expect(await content.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await expect(content).not.toHaveAttribute('tabindex');
});

test('line numbers count from the start line in a shared gutter that is not text', async ({ page }) => {
  await gotoFixture(page, 'code-block');
  await settle(page);
  expect(await style(page, '#numbered-content > code', 'counter-reset')).toBe('line 41');

  const lines = page.locator('#numbered-content [data-slot=code-block-line]');
  await expect(lines).toHaveCount(3);
  expect(await lines.first().evaluate((el) => getComputedStyle(el).counterIncrement)).toBe('line 1');

  expect(await style(page, '#numbered-content > code', '--code-block-digits')).toBe('2');
  const numbers = page.locator('#numbered-content [data-slot=code-block-line-number]');
  await expect(numbers.first()).toHaveAttribute('aria-hidden', 'true');
  expect(await numbers.first().evaluate((el) => getComputedStyle(el).position)).toBe('sticky');
  expect(await numbers.first().evaluate((el) => getComputedStyle(el, '::before').content)).toBe('counter(line)');
  const widths = await numbers.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
  expect(widths[0]).toBeGreaterThan(0);
  expect(new Set(widths).size).toBe(1);
  expect(await numbers.evaluateAll((els) => els.every((el) => el.textContent === ''))).toBe(true);

  const unnumbered = page.locator('#unnumbered-line [data-slot=code-block-line-number]');
  expect(await unnumbered.evaluate((el) => getComputedStyle(el, '::before').content)).toBe('none');
  expect(await unnumbered.evaluate((el) => getComputedStyle(el).position)).toBe('relative');
});

test('line numbers and markers stay in view while the content scrolls', async ({ page }) => {
  await gotoFixture(page, 'code-block');
  await settle(page);
  const content = page.locator('#numbered-content');
  const cell = content.locator('[data-slot=code-block-line-number]').first();
  const text = content.locator('[data-slot=code-block-line-content]').first();
  const left = (locator) => locator.evaluate((el) => el.getBoundingClientRect().left);
  const cellBefore = await left(cell);
  const textBefore = await left(text);
  expect(cellBefore).toBeCloseTo(await left(content), 0);

  const scrolled = await content.evaluate((el) => {
    el.scrollLeft = 200;
    return el.scrollLeft;
  });
  expect(scrolled).toBeGreaterThan(0);
  await settle(page);
  expect(await left(cell)).toBeCloseTo(cellBefore, 0);
  expect(await left(text)).toBeCloseTo(textBefore - scrolled, 0);
  expect(await cell.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
});

test('diff lines carry a plus or minus marker in the gutter and a tint', async ({ page }) => {
  await gotoFixture(page, 'code-block');
  await settle(page);
  await expect(page.locator('#diff-content [data-slot=code-block-line]')).toHaveCount(3);
  const gutter = (id) => `#${id} [data-slot=code-block-line-number]`;
  expect(await style(page, gutter('added'), 'content', '::after')).toBe('"+"');
  expect(await style(page, gutter('removed'), 'content', '::after')).toBe('"-"');
  expect(await style(page, gutter('context'), 'content', '::after')).toBe('""');

  const plain = await style(page, '#numbered-content [data-slot=code-block-line]:first-child', 'background-color');
  expect(await style(page, '#added', 'background-color')).not.toBe(plain);
  expect(await style(page, '#removed', 'background-color')).not.toBe(plain);
  expect(await style(page, '#context', 'background-color')).not.toBe(plain);
  expect(await style(page, gutter('removed'), 'background-color')).toBe(await style(page, '#removed', 'background-color'));
});

// The muted line number color is too faint on a tint, so a highlighted, added
// or removed line shows its number and its marker in the content's text color.
test('the number and the marker of a tinted line take the text color', async ({ page }) => {
  await gotoFixture(page, 'code-block');
  await settle(page);
  const gutter = (id) => `#${id} [data-slot=code-block-line-number]`;
  const text = await style(page, '#diff-content', 'color');
  for (const id of ['context', 'removed', 'added']) {
    expect(await style(page, gutter(id), 'color')).toBe(text);
    expect(await style(page, gutter(id), 'color', '::before')).toBe(text);
    expect(await style(page, gutter(id), 'color', '::after')).toBe(text);
  }
  expect(await style(page, '#numbered-content [data-slot=code-block-line]:first-child [data-slot=code-block-line-number]', 'color')).not.toBe(text);
});

test('the copy button copies the text without the numbers and reports it', async ({ page }) => {
  await page.addInitScript(() => {
    window.__copied = null;
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: (text) => {
          window.__copied = text;
          return Promise.resolve();
        },
      },
      configurable: true,
    });
  });
  await gotoFixture(page, 'code-block');
  await settle(page);
  const button = page.locator('#copy-button');
  const live = page.locator('#copy [data-slot=code-block-copy-status]');
  await expect(live).toHaveAttribute('aria-live', 'polite');
  await expect(page.locator('#copied-state')).toHaveText('false');

  await button.click();
  await expect(button).toHaveAttribute('data-copied', 'true');
  expect(await page.evaluate(() => window.__copied)).toBe('REGION=eu-central\n\nREPLICAS=3');
  await expect(live).toHaveText('Copied');
  await expect(page.locator('#copied-state')).toHaveText('true');

  await expect(button).not.toHaveAttribute('data-copied', { timeout: 3000 });
  await expect(live).toHaveText('');
  await expect(page.locator('#copied-state')).toHaveText('false');
});

// A bound string style replaces the pre's whole style attribute, which must not
// take the line counter or the gutter width with it.
test('a bound string style on the content keeps the numbering and the gutter', async ({ page }) => {
  await gotoFixture(page, 'code-block');
  await settle(page);
  const numbers = page.locator('#capped-content [data-slot=code-block-line-number]');
  const widths = () => numbers.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
  const before = await widths();
  expect(await style(page, '#capped-content > code', 'counter-reset')).toBe('line 97');

  await page.locator('#capped-toggle').click();
  await settle(page);
  expect(await page.locator('#capped-content').getAttribute('style')).toBe('');
  expect(await style(page, '#capped-content > code', 'counter-reset')).toBe('line 97');
  expect(await style(page, '#capped-content > code', '--code-block-digits')).toBe('3');
  expect(await widths()).toEqual(before);
});

// x-for renders the bound text after the line initializes, so the line has to
// keep the element that will hold it.
test('lines rendered with x-for show their bound text and follow it', async ({ page }) => {
  await gotoFixture(page, 'code-block');
  await settle(page);
  const lines = page.locator('#bound-content [data-slot=code-block-line]');
  const texts = () => lines.evaluateAll((els) => els.map((el) => el.querySelector('[data-slot=code-block-line-content]').textContent));
  await expect(lines).toHaveCount(3);
  // Each line ends with a newline, so a copied selection keeps the empty one.
  expect(await texts()).toEqual(['first\n', '\n', 'third\n']);
  for (const line of await lines.all()) {
    await expect(line.locator('[data-slot=code-block-line-number]')).toHaveCount(1);
  }
  // The newline adds no row. Every line is as tall as the first.
  const heights = await lines.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
  expect(new Set(heights).size).toBe(1);

  await page.locator('#bound-change').click();
  await expect(lines).toHaveCount(4);
  expect(await texts()).toEqual(['changed\n', '\n', 'third\n', 'fourth\n']);
  expect(await style(page, '#bound-content > code', '--code-block-digits')).toBe('1');
});

// A highlighter that finishes after the block initialized hands over lines
// with a newline between them, which must not become blank rows.
test('lines inserted after the block initialized get no blank rows between them', async ({ page }) => {
  await gotoFixture(page, 'code-block');
  await settle(page);
  await page.locator('#late-fill').click();
  const lines = page.locator('#late-content [data-slot=code-block-line]');
  await expect(lines).toHaveCount(3);
  await settle(page);
  const boxes = await lines.evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map((box) => ({ top: box.top, height: box.height })));
  expect(boxes[1].top - boxes[0].top).toBeCloseTo(boxes[0].height, 0);
  expect(boxes[2].top - boxes[1].top).toBeCloseTo(boxes[0].height, 0);
  expect(await page.locator('#late-content > code').evaluate((el) => el.childNodes.length)).toBe(3);
});

// A page may swap the copy button for a label while the copy is reported.
// The state still has to return, or the button never comes back.
test('the copied state returns after two seconds when the button was removed', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.resolve() }, configurable: true });
  });
  await gotoFixture(page, 'code-block');
  await settle(page);
  await page.locator('#swap-copy').click();
  await expect(page.locator('#swap-done')).toBeVisible();
  await expect(page.locator('#swap-copy')).toHaveCount(0);

  await expect(page.locator('#swap-copy')).toBeVisible({ timeout: 3000 });
  await expect(page.locator('#swap-done')).toHaveCount(0);
});

test('a header without a button is as tall as a header or a footer with one', async ({ page }) => {
  await gotoFixture(page, 'code-block');
  await settle(page);
  const height = (selector) => page.locator(selector).evaluate((el) => el.getBoundingClientRect().height);
  const withButton = await height('#copy [data-slot=code-block-header]');
  expect(await height('#negative-header')).toBe(withButton);
  expect(await height('#negative-footer')).toBe(withButton);
  expect(await height('#capped [data-slot=code-block-footer]')).toBe(withButton);
});

// Right-to-left is not supported yet, so the block keeps its layout on such a page.
test('a block on a right-to-left page lays out left to right', async ({ page }) => {
  await gotoFixture(page, 'code-block');
  await settle(page);
  await expect(page.locator('#rtl')).toHaveAttribute('dir', 'ltr');
  const box = (selector) => page.locator(selector).evaluate((el) => el.getBoundingClientRect().toJSON());
  const block = await box('#rtl');
  const title = await box('#rtl-title');
  const actions = await box('#rtl-actions');
  expect(title.left - block.left).toBeLessThan(block.right - title.right);
  expect(block.right - actions.right).toBeLessThan(actions.left - block.left);
});

// The block does not clip, so a list opened from the header reaches past it.
test('a select in the header opens past the block with every option reachable', async ({ page }) => {
  await gotoFixture(page, 'code-block');
  await settle(page);
  await page.locator('#picker-select [data-slot=select-input]').click();
  await expect(page.locator('#picker-list')).toBeVisible();
  await settle(page);
  const options = page.locator('#picker-select [role=option]');
  await expect(options).toHaveCount(4);
  const reachable = await options.evaluateAll((els) =>
    els.map((el) => {
      el.scrollIntoView({ block: 'nearest' });
      const box = el.getBoundingClientRect();
      const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return !!hit && (hit === el || el.contains(hit));
    })
  );
  expect(reachable).toEqual([true, true, true, true]);
});

test('the content rounds the corners no header or footer covers', async ({ page }) => {
  await gotoFixture(page, 'code-block');
  await settle(page);
  // Alone in the block, all four corners follow the block.
  expect(await style(page, '#short-content', 'border-top-left-radius')).toBe(await style(page, '#short', 'border-top-left-radius'));
  expect(await style(page, '#short-content', 'border-bottom-right-radius')).toBe(await style(page, '#short', 'border-bottom-right-radius'));
  expect(await style(page, '#short-content', 'border-top-left-radius')).not.toBe('0px');
  // Between a header and a footer, none of them do.
  expect(await style(page, '#picker-content', 'border-top-left-radius')).toBe('0px');
  expect(await style(page, '#picker-content', 'border-bottom-left-radius')).toBe('0px');
  // Under a header only, the bottom corners do.
  expect(await style(page, '#wrap-content', 'border-top-right-radius')).toBe('0px');
  expect(await style(page, '#wrap-content', 'border-bottom-right-radius')).not.toBe('0px');
});

test('the small size and the negative variant change the block', async ({ page }) => {
  await gotoFixture(page, 'code-block');
  await settle(page);
  expect(await style(page, '#small', 'font-size')).toBe('12px');
  expect(await style(page, '#short', 'font-size')).toBe('14px');
  expect(await style(page, '#negative', 'border-color')).not.toBe(await style(page, '#short', 'border-color'));
});

test('the content paints with its own theme variables and the header and footer like a toolbar', async ({ page }) => {
  await gotoFixture(page, 'code-block');
  await settle(page);
  // The color a theme variable resolves to inside the given element.
  const resolve = (token, parent = 'body') =>
    page.evaluate(
      ([token, parent]) => {
        const probe = document.createElement('span');
        probe.style.color = `var(${token})`;
        document.querySelector(parent).appendChild(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      },
      [token, parent]
    );
  const header = '#copy [data-slot=code-block-header]';
  const footer = '#copy [data-slot=code-block-footer]';
  const firstLine = '#copy-content [data-slot=code-block-line]:first-child';
  const firstNumber = `${firstLine} [data-slot=code-block-line-number]`;

  expect(await style(page, '#copy', 'border-top-color')).toBe(await resolve('--border'));
  for (const part of [header, footer]) {
    expect(await style(page, part, 'background-color')).toBe(await resolve('--object-header'));
    expect(await style(page, part, 'color')).toBe(await resolve('--object-header-foreground'));
    expect(await style(page, part, 'box-shadow')).toBe('none');
  }
  expect(await style(page, header, 'border-top-left-radius')).toBe(await style(page, '#copy', 'border-top-left-radius'));
  expect(await style(page, footer, 'border-bottom-left-radius')).toBe(await style(page, '#copy', 'border-bottom-left-radius'));
  expect(await style(page, '#copy-content', 'background-color')).toBe(await resolve('--background'));
  expect(await style(page, '#copy-content', 'color')).toBe(await resolve('--foreground'));
  expect(await style(page, firstNumber, 'color')).toBe(await resolve('--muted-foreground'));
  expect(await style(page, '#context', 'background-color')).toBe(await resolve('--muted'));
  expect(await style(page, '#added', 'background-color')).toBe(await resolve('--code-block-added'));
  expect(await style(page, '#removed', 'background-color')).toBe(await resolve('--code-block-removed'));
  expect(await style(page, '#added', 'background-color')).not.toBe(await style(page, '#context', 'background-color'));

  const negative = await resolve('--negative');
  expect(await style(page, '#negative', 'border-top-color')).toBe(negative);
  expect(await style(page, '#negative-header', 'border-bottom-color')).toBe(negative);
  expect(await style(page, '#negative-footer', 'border-top-color')).toBe(negative);
  // The title keeps the header's color.
  expect(await style(page, '#negative-title', 'color')).toBe(await resolve('--object-header-foreground'));
  expect(await style(page, '#negative-content', 'color')).toBe(negative);

  // A dark area inside a light page resolves the defaults with its own colors.
  const nested = await style(page, '#nested-dark-content', 'background-color');
  expect(nested).toBe(await resolve('--background', '#dark-area'));
  expect(nested).not.toBe(await style(page, '#short-content', 'background-color'));
  expect(await style(page, '#nested-added', 'background-color')).not.toBe(await style(page, '#added', 'background-color'));

  // A theme that sets the variables recolors the content and leaves the header alone.
  const headerBackground = await style(page, header, 'background-color');
  await page.evaluate(() => {
    const root = document.documentElement.style;
    root.setProperty('--code-block-background', 'rgb(10, 20, 30)');
    root.setProperty('--code-block-foreground', 'rgb(240, 241, 242)');
    root.setProperty('--code-block-line-number', 'rgb(150, 151, 152)');
    root.setProperty('--code-block-highlight', 'rgb(40, 50, 60)');
    root.setProperty('--code-block-added', 'rgb(20, 120, 40)');
    root.setProperty('--code-block-removed', 'rgb(130, 20, 30)');
  });
  await settle(page);
  expect(await style(page, '#copy-content', 'background-color')).toBe('rgb(10, 20, 30)');
  expect(await style(page, '#copy-content', 'color')).toBe('rgb(240, 241, 242)');
  expect(await style(page, firstLine, 'background-color')).toBe('rgb(10, 20, 30)');
  expect(await style(page, firstNumber, 'background-color')).toBe('rgb(10, 20, 30)');
  expect(await style(page, firstNumber, 'color')).toBe('rgb(150, 151, 152)');
  expect(await style(page, '#context', 'background-color')).toBe('rgb(40, 50, 60)');
  expect(await style(page, '#added', 'background-color')).toBe('rgb(20, 120, 40)');
  expect(await style(page, '#removed', 'background-color')).toBe('rgb(130, 20, 30)');
  expect(await style(page, '#removed [data-slot=code-block-line-number]', 'background-color')).toBe('rgb(130, 20, 30)');
  expect(await style(page, header, 'background-color')).toBe(headerBackground);
});
