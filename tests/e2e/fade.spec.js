import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture, nextTick } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await gotoFixture(page, 'fade');
});

// The overlays are pseudo-elements, so their state is read from the computed style.
const fades = (locator) =>
  locator.evaluate((el) => ({
    start: getComputedStyle(el, '::before').opacity,
    end: getComputedStyle(el, '::after').opacity,
  }));

// Hit-tests the centre of the first part matching `selector` inside `block`
// that lies outside the box of `host`, where a mask on the host used to hide it.
// Playwright's visibility checks ignore masks, so only elementFromPoint tells.
const hitOutside = (page, block, host, selector) =>
  page.locator(block).evaluate(
    (root, [hostSelector, partSelector]) => {
      const box = root.querySelector(hostSelector).getBoundingClientRect();
      const part = [...root.querySelectorAll(partSelector)].find((el) => {
        const b = el.getBoundingClientRect();
        const y = b.y + b.height / 2;
        return y > box.bottom || y < box.top;
      });
      const b = part.getBoundingClientRect();
      return part.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
    },
    [host, selector]
  );

test('a popover opened from a tab of an overflowing list is shown in full', async ({ page }) => {
  const list = page.locator('#tabs [data-slot=tab-list]');
  await expect.poll(() => fades(list)).toEqual({ start: '0', end: '1' });
  await page.locator('#tab-menu').click();
  await expect(async () => expect(await hitOutside(page, '#tabs', '[data-slot=tab-list]', '[data-slot=popover]')).toBe(true)).toPass();
});

test('a click on a faded edge reaches the tab under it', async ({ page }) => {
  const list = page.locator('#tabs [data-slot=tab-list]');
  await expect.poll(() => fades(list)).toEqual({ start: '0', end: '1' });
  // Where the tabs end depends on the font, and a fixed point can fall in the gap between two.
  // So the point is the middle of the widest part of a tab that lies under the end overlay.
  const reached = await list.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const overlayStart = box.right - parseFloat(getComputedStyle(el, '::after').width);
    const parts = [...el.querySelectorAll('[data-slot=tab-item]')].map((item) => {
      const rect = item.getBoundingClientRect();
      return { item, left: Math.max(rect.left, overlayStart), right: Math.min(rect.right, box.right) };
    });
    const { item, left, right } = parts.reduce((widest, part) => (part.right - part.left > widest.right - widest.left ? part : widest));
    return item.contains(document.elementFromPoint((left + right) / 2, box.y + box.height / 2));
  });
  expect(reached).toBe(true);
});

test('the fade takes no room in the tab list', async ({ page }) => {
  const list = page.locator('#tabs [data-slot=tab-list]');
  const layout = () => list.evaluate((el) => ({ offsets: [...el.children].map((item) => item.offsetLeft), scrollWidth: el.scrollWidth }));
  await expect.poll(() => fades(list)).toEqual({ start: '0', end: '1' });
  const withFade = await layout();
  await page.addStyleTag({ content: '#tabs [data-slot=tab-list]::before, #tabs [data-slot=tab-list]::after { display: none !important; }' });
  expect(await layout()).toEqual(withFade);
});

test('the fade stays at the edges of a scrolled tab list', async ({ page }) => {
  const list = page.locator('#tabs [data-slot=tab-list]');
  await list.evaluate((el) => (el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2));
  await expect.poll(() => fades(list)).toEqual({ start: '1', end: '1' });
  await list.evaluate((el) => (el.scrollLeft = el.scrollWidth));
  await expect.poll(() => fades(list)).toEqual({ start: '1', end: '0' });
});

test('a menu opened from a breadcrumb is shown in full', async ({ page }) => {
  await page.locator('#crumb-menu').click();
  await expect(async () => expect(await hitOutside(page, '#breadcrumb', '[data-slot=breadcrumb]', '[data-slot=menu-item]')).toBe(true)).toPass();
});

test('a breadcrumb that does not wrap clips the items past its edge and fades that edge', async ({ page }) => {
  const nav = page.locator('#breadcrumb [data-slot=breadcrumb]');
  await expect.poll(() => fades(nav)).toEqual({ start: '0', end: '1' });
  const clipped = await nav.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const hit = document.elementFromPoint(box.right + 8, box.y + box.height / 2);
    return !el.contains(hit);
  });
  expect(clipped).toBe(true);
});

test('a breadcrumb that wraps fades the edge of an item wider than itself', async ({ page }) => {
  const nav = page.locator('#breadcrumb-wrap [data-slot=breadcrumb]');
  await expect.poll(() => fades(nav)).toEqual({ start: '0', end: '1' });
  // The overlay spans the list, so the fade is drawn.
  const heights = await nav.evaluate((el) => ({
    overlay: getComputedStyle(el, '::after').height,
    list: `${el.querySelector('[data-slot=breadcrumb-list]').getBoundingClientRect().height}px`,
  }));
  expect(heights.overlay).toBe(heights.list);
});

test('a scrolling breadcrumb keeps its left-to-right layout inside a right-to-left block', async ({ page }) => {
  const nav = page.locator('#rtl-scroll [data-slot=breadcrumb]');
  await expect.poll(() => fades(nav)).toEqual({ start: '1', end: '0' });
  // The overlay lets the pointer through, so it is made hit-testable to find where it is drawn.
  // Each point lies inside the 2rem overlay but past the padding, which would hit the breadcrumb anyway.
  await page.addStyleTag({ content: '#rtl-scroll [data-slot=breadcrumb]::before { pointer-events: auto !important; }' });
  const layout = await nav.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const home = el.querySelector('[data-slot=breadcrumb-link]').getBoundingClientRect();
    const current = el.querySelector('[data-slot=breadcrumb-page]').getBoundingClientRect();
    const y = box.y + box.height / 2;
    return {
      homeBeforeCurrent: home.left < current.left,
      currentShown: current.left >= box.left && current.right <= box.right,
      startOverlayOnTheLeft: document.elementFromPoint(box.left + 12, y) === el,
      rightEdgeUncovered: document.elementFromPoint(box.right - 12, y) !== el,
    };
  });
  expect(layout).toEqual({ homeBeforeCurrent: true, currentShown: true, startOverlayOnTheLeft: true, rightEdgeUncovered: true });
});

test('a breadcrumb that wraps inside a right-to-left block takes no room for its fade and shows none', async ({ page }) => {
  const nav = page.locator('#rtl-wrap [data-slot=breadcrumb]');
  const lines = await nav.evaluate((el) => el.querySelector('[data-slot=breadcrumb-list]').getBoundingClientRect().height / el.querySelector('[data-slot=breadcrumb-link]').getBoundingClientRect().height);
  expect(lines).toBeGreaterThan(1.5);
  expect(await nav.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  // Both overlays are hidden before the first update too, so the test waits for the inset it writes.
  await expect.poll(() => nav.evaluate((el) => el.style.getPropertyValue('--h-fade-inset-start'))).not.toBe('');
  expect(await fades(nav)).toEqual({ start: '0', end: '0' });
});

test('a breadcrumb keeps the whole focus ring of a link inside its clip', async ({ page }) => {
  // Reached from the keyboard, so the ring of :focus-visible is drawn.
  await page.locator('#crumb-menu').focus();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#crumb-home')).toBeFocused();
  const ring = await page.locator('#crumb-home').evaluate((link) => {
    const nav = link.closest('[data-slot=breadcrumb]').getBoundingClientRect();
    const box = link.getBoundingClientRect();
    const width = parseFloat(getComputedStyle(link).outlineWidth);
    return {
      focusVisible: link.matches(':focus-visible'),
      width,
      inside: box.left - width >= nav.left && box.right + width <= nav.right && box.top - width >= nav.top && box.bottom + width <= nav.bottom,
    };
  });
  expect(ring.focusVisible).toBe(true);
  expect(ring.width).toBeGreaterThan(0);
  expect(ring.inside).toBe(true);
});

test('x-h-fade fades the edges that hide content into its --fade-color', async ({ page }) => {
  const area = page.locator('#area [x-h-fade]');
  await expect.poll(() => fades(area)).toEqual({ start: '0', end: '1' });
  expect(await area.evaluate((el) => getComputedStyle(el, '::after').backgroundColor)).toBe('rgb(255, 0, 0)');
  await area.evaluate((el) => (el.scrollTop = el.scrollHeight));
  await expect.poll(() => fades(area)).toEqual({ start: '1', end: '0' });
});

test('a select list opened from an x-h-fade area is shown in full', async ({ page }) => {
  await page.locator('#area [data-slot=select-input]').click();
  await expect(async () => expect(await hitOutside(page, '#area', '[x-h-fade]', '[data-slot=select-option]')).toBe(true)).toPass();
});

// Scrolls an item of the area under its start or end edge and hit-tests the point just inside that edge.
// The overlays are made hit-testable first, so the area itself is hit only where an overlay covers the item.
// The area is brought into the viewport, since elementFromPoint finds nothing outside it.
// `depth` is how far inside the edge the point lies, in pixels.
const overlayCoversEdge = (area, edge, horizontal, depth = 3) =>
  area.evaluate(
    (el, [edge, horizontal, depth]) => {
      el.scrollIntoView({ block: 'center' });
      const item = el.children[Math.floor(el.children.length / 2)];
      const rect = item.getBoundingClientRect();
      const before = el.getBoundingClientRect();
      if (horizontal) el.scrollLeft += edge === 'start' ? rect.left - before.left + 8 : rect.right - before.right - 8;
      else el.scrollTop += edge === 'start' ? rect.top - before.top + 8 : rect.bottom - before.bottom - 8;
      const box = el.getBoundingClientRect();
      const x = horizontal ? (edge === 'start' ? box.left + depth : box.right - depth) : box.left + box.width / 2;
      const y = horizontal ? box.top + box.height / 2 : edge === 'start' ? box.top + depth : box.bottom - depth;
      return document.elementFromPoint(x, y) === el;
    },
    [edge, horizontal, depth]
  );

for (const [layout, id, horizontal] of [
  ['a padded block', 'layout-block', false],
  ['a padded flex column with a gap', 'layout-column', false],
  ['a padded flex row with a gap', 'layout-row', true],
]) {
  test(`x-h-fade on ${layout} pins a fade at each edge that hides content and takes no room`, async ({ page }) => {
    const area = page.locator(`#${id}`);
    const scrollTo = async (fraction) => {
      await area.evaluate(
        (el, [fraction, horizontal]) => {
          if (horizontal) el.scrollLeft = (el.scrollWidth - el.clientWidth) * fraction;
          else el.scrollTop = (el.scrollHeight - el.clientHeight) * fraction;
        },
        [fraction, horizontal]
      );
    };
    await expect.poll(() => fades(area)).toEqual({ start: '0', end: '1' });
    // Items still transitioning into their style change the scroll size, and a scroll to the end taken before they settle falls short of it.
    await animationsDone(area);
    await scrollTo(0.5);
    await expect.poll(() => fades(area)).toEqual({ start: '1', end: '1' });
    await scrollTo(1);
    await expect.poll(() => fades(area)).toEqual({ start: '1', end: '0' });

    // Without the overlay, the point just inside an edge hits the item scrolled under it.
    expect(await overlayCoversEdge(area, 'start', horizontal)).toBe(false);
    const hitTestable = await page.addStyleTag({ content: `#${id}::before, #${id}::after { pointer-events: auto !important; }` });
    expect(await overlayCoversEdge(area, 'start', horizontal)).toBe(true);
    expect(await overlayCoversEdge(area, 'end', horizontal)).toBe(true);
    await hitTestable.evaluate((style) => style.remove());

    await scrollTo(0);
    await expect.poll(() => fades(area)).toEqual({ start: '0', end: '1' });
    const layoutOf = () => area.evaluate((el) => ({ offsets: [...el.children].map((item) => [item.offsetLeft, item.offsetTop]), scrollWidth: el.scrollWidth, scrollHeight: el.scrollHeight }));
    const withFade = await layoutOf();
    await page.addStyleTag({ content: `#${id}::before, #${id}::after { display: none !important; }` });
    expect(await layoutOf()).toEqual(withFade);
  });
}

test('the fade takes no room after its gap changed at a breakpoint', async ({ page }) => {
  const area = page.locator('#breakpoint');
  const gap = () => area.evaluate((el) => getComputedStyle(el).rowGap);
  const layoutOf = () => area.evaluate((el) => ({ offsets: [...el.children].map((item) => item.offsetTop), scrollHeight: el.scrollHeight }));
  expect(await gap()).toBe('24px');
  // The area has a fixed size, so neither it nor an item resizes with the viewport.
  await page.setViewportSize({ width: 800, height: 720 });
  // The fade reads the new gap in the frame after the resize.
  await expect.poll(() => area.evaluate((el) => el.style.getPropertyValue('--h-fade-gap'))).toBe('0.5rem');
  expect(await gap()).toBe('8px');
  const withFade = await layoutOf();
  await page.addStyleTag({ content: '#breakpoint::before, #breakpoint::after { display: none !important; }' });
  expect(await layoutOf()).toEqual(withFade);
});

// A sticky overlay is painted above the outline of the element it is in, so a fade that reached the edge
// would paint over a focus ring drawn along the inside of that edge. The ring is 3 pixels wide.
for (const [layout, id, horizontal] of [
  ['a block', 'ring-block', false],
  ['a padded flex column with a gap', 'ring-padded', false],
  ['a flex row with a gap', 'ring-row', true],
]) {
  test(`x-h-fade on a scroll area that is ${layout} keeps its edges inside the focus ring while the area shows it`, async ({ page }) => {
    const area = page.locator(`#${id}`);
    await expect(area).toHaveAttribute('tabindex', '0');
    await page.addStyleTag({ content: `#${id}::before, #${id}::after { pointer-events: auto !important; }` });

    // Without focus the fade reaches the edge.
    expect(await overlayCoversEdge(area, 'start', horizontal, 1)).toBe(true);
    expect(await overlayCoversEdge(area, 'end', horizontal, 1)).toBe(true);

    await page.locator(`#before-${id}`).focus();
    await page.keyboard.press('Tab');
    await expect(area).toBeFocused();
    await expect(area).toHaveCSS('outline-style', 'solid');
    expect(await overlayCoversEdge(area, 'start', horizontal, 1)).toBe(false);
    expect(await overlayCoversEdge(area, 'end', horizontal, 1)).toBe(false);
    // It still fades what lies just inside the ring.
    expect(await overlayCoversEdge(area, 'start', horizontal, 6)).toBe(true);
    expect(await overlayCoversEdge(area, 'end', horizontal, 6)).toBe(true);

    // Across the scroll direction it keeps off the ring only where the padding of the area does not already.
    const across = await area.evaluate((el, horizontal) => {
      const style = getComputedStyle(el, '::before');
      return horizontal ? [style.marginTop, style.marginBottom] : [style.marginLeft, style.marginRight];
    }, horizontal);
    expect(across).toEqual(id === 'ring-padded' ? ['0px', '0px'] : ['3px', '3px']);

    await page.keyboard.press('Tab');
    await expect(area).not.toBeFocused();
    expect(await overlayCoversEdge(area, 'start', horizontal, 1)).toBe(true);
    expect(await overlayCoversEdge(area, 'end', horizontal, 1)).toBe(true);
  });
}

test('x-h-fade on a dialog content keeps its edges inside the focus ring while the content shows it', async ({ page }) => {
  await page.locator('#dialog-opener').click();
  // Nothing in the dialog is a control, so the dialog takes focus itself.
  await expect(page.locator('#dialog')).toBeFocused();
  await expect(page.locator('#dialog-overlay')).toHaveCSS('opacity', '1');
  await animationsDone(page);
  const content = page.locator('#dialog-content');
  await expect(content).toHaveAttribute('tabindex', '0');
  await page.addStyleTag({ content: '#dialog-content::before, #dialog-content::after { pointer-events: auto !important; }' });
  expect(await overlayCoversEdge(content, 'start', false, 1)).toBe(true);
  expect(await overlayCoversEdge(content, 'end', false, 1)).toBe(true);

  await page.keyboard.press('Tab');
  await expect(content).toBeFocused();
  await expect(content).toHaveCSS('outline-style', 'solid');
  expect(await overlayCoversEdge(content, 'start', false, 1)).toBe(false);
  expect(await overlayCoversEdge(content, 'end', false, 1)).toBe(false);
  expect(await overlayCoversEdge(content, 'start', false, 6)).toBe(true);
  expect(await overlayCoversEdge(content, 'end', false, 6)).toBe(true);
});

// The width of the ring reaches the fade through a custom property, which the area sets on its own overlays.
// Set on the area itself it would be inherited. A fade inside would take the ring of the focused area for its own,
// and the browser would work out the styles of everything in the area again each time focus arrives or leaves.
test('x-h-fade on an element inside a focused scroll area stays at its own edges, and nothing in the area carries the width of its ring', async ({ page }) => {
  const outer = page.locator('#ring-outer');
  const inner = page.locator('#ring-inner');
  await expect(outer).toHaveAttribute('tabindex', '0');
  const insets = () =>
    inner.evaluate((el) => {
      const before = getComputedStyle(el, '::before');
      return [before.top, getComputedStyle(el, '::after').bottom, before.marginLeft];
    });
  expect(await insets()).toEqual(['0px', '0px', '0px']);

  await page.locator('#before-ring-outer').focus();
  await page.keyboard.press('Tab');
  await expect(outer).toBeFocused();
  await expect(outer).toHaveCSS('outline-style', 'solid');
  expect(await insets()).toEqual(['0px', '0px', '0px']);
  const carried = await outer.evaluate((el) => [...el.querySelectorAll('*')].map((inside) => getComputedStyle(inside).getPropertyValue('--h-fade-ring')).filter(Boolean));
  expect(carried).toEqual([]);
});

// A fade reads the computed style, writes, reads the scroll box and writes again.
// Done for one fade after the other, every fade makes the browser work out the styles of the page twice and its layout once.
// All fades share a frame that runs each step for all of them, so the counts stay the same however many mount.
test('fades that mount together are worked out together', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'counts the style passes and layouts through CDP');
  // The fades the page starts with are set up, and nothing of the load is still running.
  await expect.poll(() => fades(page.locator('#layout-block'))).toEqual({ start: '0', end: '1' });
  await nextTick(page);
  await animationsDone(page);

  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const counts = async () => {
    const { metrics } = await cdp.send('Performance.getMetrics');
    const count = (name) => metrics.find((metric) => metric.name === name).value;
    return { styles: count('RecalcStyleCount'), layouts: count('LayoutCount') };
  };

  const before = await counts();
  await page.evaluate(async () => {
    window.Alpine.$data(document.getElementById('many')).count = 40;
    // The fades are set up in the first frame and checked once more in the second.
    for (let frame = 0; frame < 3; frame++) await new Promise((resolve) => requestAnimationFrame(resolve));
  });
  const after = await counts();

  const rows = page.locator('#many .many-faded');
  await expect(rows).toHaveCount(40);
  expect(await rows.evaluateAll((all) => all.every((row) => getComputedStyle(row, '::after').opacity === '1'))).toBe(true);
  // One fade after the other would be 80 style passes and 40 layouts.
  expect(after.styles - before.styles).toBeLessThan(20);
  expect(after.layouts - before.layouts).toBeLessThan(10);
});

// A fade is set up in the frame after its element is mounted, and until then the element has to be laid out as without one.
// With an overlay in the row and nothing yet to cancel the gap beside it, the items would start one gap further in.
test('an area keeps its layout while it waits for its fade', async ({ page }) => {
  // Where the items of the first faded row and of the row without a fade sit, and how far each row scrolls.
  await page.evaluate(() => {
    const layoutOf = (row) => ({ items: [...row.children].map((item) => item.offsetLeft - row.offsetLeft), scrollWidth: row.scrollWidth });
    window.rowLayouts = () => ({ faded: layoutOf(document.querySelector('#many .many-faded')), plain: layoutOf(document.getElementById('many-plain')) });
  });
  // Read in the script that mounts the rows, so no frame has run for them yet.
  const waiting = await page.evaluate(async () => {
    window.Alpine.$data(document.getElementById('many')).count = 40;
    // Alpine renders the rows in a microtask of this script.
    for (let turn = 0; turn < 100 && !document.querySelector('#many .many-faded'); turn++) await null;
    return window.rowLayouts();
  });
  expect(waiting.faded.items).toHaveLength(6);
  expect(waiting.faded).toEqual(waiting.plain);

  const row = page.locator('#many .many-faded').first();
  await expect.poll(() => fades(row)).toEqual({ start: '0', end: '1' });
  const shown = await page.evaluate(() => window.rowLayouts());
  expect(shown.faded).toEqual(shown.plain);
  expect(shown.faded).toEqual(waiting.faded);
});
