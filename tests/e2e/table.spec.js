import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture, seedColorScheme } from './helpers.js';

test('the header row is sticky while the body scrolls under it', async ({ page }) => {
  await gotoFixture(page, 'table');
  const container = await page.locator('#scroller').boundingBox();
  const headBefore = await page.locator('#head').boundingBox();
  const rowBefore = await page.locator('#row-10').boundingBox();

  await page.locator('#scroller').evaluate((el) => (el.scrollTop = 300));

  const headAfter = await page.locator('#head').boundingBox();
  const rowAfter = await page.locator('#row-10').boundingBox();
  expect(rowAfter.y).toBeLessThan(rowBefore.y - 250);
  expect(Math.abs(headAfter.y - headBefore.y)).toBeLessThan(2);
  expect(Math.abs(headAfter.y - container.y)).toBeLessThan(8);
});

test('the row header column is sticky during horizontal scroll, with the header cell above it and the footer row header', async ({ page }) => {
  await gotoFixture(page, 'table');
  const container = await page.locator('#scroller').boundingBox();
  const pinnedCells = [page.locator('#row-1 th'), page.locator('#head th').first(), page.locator('#scroller-total')];
  const scrolledCells = [page.locator('#row-1 td').first(), page.locator('#head th').nth(1)];
  const pinnedBefore = await Promise.all(pinnedCells.map((cell) => cell.boundingBox()));
  const scrolledBefore = await Promise.all(scrolledCells.map((cell) => cell.boundingBox()));

  await page.locator('#scroller').evaluate((el) => (el.scrollLeft = 200));

  for (const [i, cell] of pinnedCells.entries()) {
    const after = await cell.boundingBox();
    expect(Math.abs(after.x - pinnedBefore[i].x)).toBeLessThan(2);
    expect(Math.abs(after.x - container.x)).toBeLessThan(8);
    // Opaque, so the scrolled cells do not show through it.
    expect(await background(cell)).not.toBe('rgba(0, 0, 0, 0)');
  }
  for (const [i, cell] of scrolledCells.entries()) {
    expect(scrolledBefore[i].x - (await cell.boundingBox()).x).toBeGreaterThan(150);
  }
});

test('collapsing a group really hides its member rows', async ({ page }) => {
  await gotoFixture(page, 'table');
  await expect(page.locator('#member-1')).toBeVisible();
  await expect(page.locator('#member-2')).toBeVisible();

  await page.locator('#group-button').click();
  await expect(page.locator('#group')).toHaveAttribute('data-collapsed', 'true');
  await expect(page.locator('#member-1')).toBeHidden();
  await expect(page.locator('#member-2')).toBeHidden();

  await page.locator('#group-button').click();
  await expect(page.locator('#member-1')).toBeVisible();
  await expect(page.locator('#member-2')).toBeVisible();
});

test('a collapsed last group draws no line along the bottom border of its container', async ({ page }) => {
  await gotoFixture(page, 'table');
  const groupCell = page.locator('#group [data-slot=table-group-row] td');
  await expect(groupCell).toHaveCSS('border-bottom-width', '1px');
  await expect(page.locator('#member-2 td').first()).toHaveCSS('border-bottom-width', '0px');

  await page.locator('#group-button').click();
  await expect(page.locator('#group')).toHaveAttribute('data-collapsed', 'true');
  await expect(groupCell).toHaveCSS('border-bottom-width', '0px');

  await page.locator('#group-button').click();
  await expect(groupCell).toHaveCSS('border-bottom-width', '1px');
});

test('hovering a data-hoverable row changes its rendered background', async ({ page }) => {
  await gotoFixture(page, 'table');
  const row = page.locator('#row-2');
  const background = () => row.evaluate((el) => getComputedStyle(el).backgroundColor);

  const resting = await background();
  await row.hover();
  // Assert the computed style, as el.matches(':hover') stays false under
  // automation even when the hover styles really apply.
  await expect.poll(background).not.toBe(resting);
});

// The rendered background of an element, and of the surface behind the table.
const background = (locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor);

test('the first header cell of a scrolling table without row headers scrolls with its column', async ({ page }) => {
  await gotoFixture(page, 'table');
  const scroller = page.locator('#pinned');
  const head = scroller.locator('thead th').first();
  await expect(head).toHaveCSS('position', 'static');
  const before = await head.boundingBox();
  await scroller.evaluate((el) => (el.scrollLeft = 200));
  expect(before.x - (await head.boundingBox()).x).toBeGreaterThan(150);
});

test('the first header cell stays with the row headers when the header cells come from a template', async ({ page }) => {
  await gotoFixture(page, 'table');
  const scroller = page.locator('#corner-for');
  const corner = scroller.locator('thead th').first();
  const next = scroller.locator('thead th').nth(1);
  await expect(corner).toHaveCSS('position', 'sticky');
  const cornerBefore = await corner.boundingBox();
  const nextBefore = await next.boundingBox();
  await scroller.evaluate((el) => (el.scrollLeft = 200));
  expect(Math.abs((await corner.boundingBox()).x - cornerBefore.x)).toBeLessThan(2);
  expect(nextBefore.x - (await next.boundingBox()).x).toBeGreaterThan(150);
});

test('a data-sticky=end cell stays at the end edge while the other cells scroll under it', async ({ page }) => {
  await gotoFixture(page, 'table');
  // Measure once the buttons have their final size, or the column is still settling under load.
  await animationsDone(page);
  const scroller = page.locator('#pinned');
  const pinned = page.locator('#pinned tbody tr').first().locator('td[data-sticky]');
  const note = page.locator('#pinned tbody tr').first().locator('td').nth(2);
  const container = await scroller.boundingBox();
  const before = await pinned.boundingBox();
  const noteBefore = await note.boundingBox();

  await scroller.evaluate((el) => (el.scrollLeft = 200));

  const after = await pinned.boundingBox();
  const noteAfter = await note.boundingBox();
  expect(noteBefore.x - noteAfter.x).toBeGreaterThan(150);
  expect(Math.abs(after.x - before.x)).toBeLessThan(2);
  expect(Math.abs(after.x + after.width - (container.x + container.width))).toBeLessThan(24);
  // Opaque, so the scrolled cells do not show through it.
  expect(await background(pinned)).toBe(await background(page.locator('body')));
});

test('a data-sticky=end cell sits at the left edge of a right-to-left table', async ({ page }) => {
  await gotoFixture(page, 'table');
  const container = await page.locator('#pinned-rtl').boundingBox();
  const pinned = await page.locator('#pinned-rtl tbody tr').first().locator('td[data-sticky]').boundingBox();
  expect(Math.abs(pinned.x - container.x)).toBeLessThan(24);
});

test('a pinned cell takes its row hover and selected colors', async ({ page }) => {
  await gotoFixture(page, 'table');
  const hoverable = page.locator('#pinned tbody tr').first();
  const selected = page.locator('#pinned tbody tr').nth(1);

  expect(await background(selected.locator('td[data-sticky]'))).toBe(await background(selected));

  await hoverable.locator('td').first().hover();
  const body = await background(page.locator('body'));
  await expect.poll(() => background(hoverable)).not.toBe(body);
  const rowColor = await background(hoverable);
  expect(await background(hoverable.locator('td[data-sticky]'))).toBe(rowColor);
});

test('a pinned cell inside a card is painted with the card surface', async ({ page, context }) => {
  // Light mode paints the card and the page alike, so dark mode tells them apart.
  await seedColorScheme(context, 'dark');
  await gotoFixture(page, 'table');
  await animationsDone(page);
  const card = await background(page.locator('#pinned-card'));
  expect(card).not.toBe(await background(page.locator('body')));
  expect(await background(page.locator('#pinned-in-card tbody tr').first().locator('td[data-sticky]'))).toBe(card);
  expect(await background(page.locator('#pinned-in-card thead th[data-sticky]'))).toBe(await background(page.locator('#pinned-in-card thead')));
});

test('a menu opened from a pinned cell is above the pinned cells of the rows below', async ({ page }) => {
  await gotoFixture(page, 'table');
  await page.locator('#pinned-menu-trigger-1').click();
  const menu = page.locator('#pinned-menu-1');
  await menu.waitFor({ state: 'visible' });
  // The menu sits at the top left of the page until it is placed, and fades in after.
  await expect(menu).toHaveCSS('opacity', '1');

  // The menu's end overlaps the pinned column of rows 2-4: each item must be the element hit there.
  const hits = await menu.evaluate((list) =>
    [...list.querySelectorAll('[data-slot=menu-item]')].map((item) => {
      const box = item.getBoundingClientRect();
      const hit = document.elementFromPoint(box.right - 5, box.top + box.height / 2);
      return item.contains(hit);
    })
  );
  expect(hits).toEqual([true, true, true]);

  // Page chrome above the pinned cell's own level, such as a sticky app bar at z-10, must not cover the menu either.
  const underBar = await menu.evaluate((list) => {
    const box = list.getBoundingClientRect();
    const bar = document.createElement('div');
    Object.assign(bar.style, { position: 'fixed', zIndex: '10', left: box.left + 'px', top: box.top + 'px', width: box.width / 2 + 'px', height: box.height + 'px' });
    document.body.appendChild(bar);
    const item = list.querySelector('[data-slot=menu-item]').getBoundingClientRect();
    const hit = document.elementFromPoint(item.left + 5, item.top + item.height / 2);
    bar.remove();
    return list.contains(hit);
  });
  expect(underBar).toBe(true);
});

// What is painted at the centre of a pinned header cell once the body has scrolled under it,
// and the z-index of the first pinned body cell.
const pinnedHeaderHit = (container) =>
  container.evaluate((el) => {
    // elementFromPoint sees only the viewport, and the table may sit below the fold.
    el.scrollIntoView({ block: 'center' });
    const th = el.querySelector('thead th[data-sticky]');
    const box = th.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return { headerHit: th.contains(hit), bodyCellZ: getComputedStyle(el.querySelector('tbody td[data-sticky]')).zIndex };
  });

test('a pinned cell holding an expanded control that is not a popup stays under the sticky header', async ({ page }) => {
  await gotoFixture(page, 'table');
  const scroller = page.locator('#pinned-expanders');
  await scroller.evaluate((el) => (el.scrollTop = 60));
  await expect.poll(() => pinnedHeaderHit(scroller)).toEqual({ headerHit: true, bodyCellZ: '1' });
});

test('a pinned end cell in a table with column borders draws a single line', async ({ page }) => {
  await gotoFixture(page, 'table');
  const widths = await page
    .locator('#pinned-borders tbody tr')
    .first()
    .evaluate((row) => {
      const cells = [...row.children];
      return {
        before: getComputedStyle(cells[cells.length - 2]).borderInlineEndWidth,
        pinned: getComputedStyle(cells[cells.length - 1]).borderInlineStartWidth,
      };
    });
  expect(widths).toEqual({ before: '0px', pinned: '1px' });
});

for (const [id, pinnedCell] of [
  ['pinned-from', 'a data-sticky cell'],
  ['row-header-from', 'the row header of a scrolling container'],
]) {
  test(`${pinnedCell} with data-sticky-from scrolls with the other cells in a container narrower than that size, whatever the screen`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await gotoFixture(page, 'table');
    const scroller = page.locator(`#${id}`);
    const head = scroller.locator('thead th').first();
    const pinned = scroller.locator('tbody tr > :first-child');
    const cell = scroller.locator('tbody tr > :nth-child(2)');

    // 20rem, below `md`.
    await expect(pinned).toHaveCSS('position', 'static');
    await expect(head).toHaveCSS('position', 'static');
    const before = await pinned.boundingBox();
    await scroller.evaluate((el) => (el.scrollLeft = 200));
    expect(before.x - (await pinned.boundingBox()).x).toBeGreaterThan(150);

    await scroller.evaluate((el) => (el.style.width = '30rem'));
    await expect(pinned).toHaveCSS('position', 'sticky');
    await expect(head).toHaveCSS('position', 'sticky');
    await scroller.evaluate((el) => (el.scrollLeft = 0));
    const container = await scroller.boundingBox();
    const pinnedBefore = await pinned.boundingBox();
    const cellBefore = await cell.boundingBox();
    await scroller.evaluate((el) => (el.scrollLeft = 200));
    const pinnedAfter = await pinned.boundingBox();
    expect(cellBefore.x - (await cell.boundingBox()).x).toBeGreaterThan(150);
    expect(Math.abs(pinnedAfter.x - pinnedBefore.x)).toBeLessThan(2);
    expect(Math.abs(pinnedAfter.x - container.x)).toBeLessThan(8);

    await scroller.evaluate((el) => (el.style.width = '20rem'));
    await expect(pinned).toHaveCSS('position', 'static');
    await expect(head).toHaveCSS('position', 'static');

    // The size follows the root font size while the container keeps its size: 400px is below 28rem at 16px, above it at 12px.
    await scroller.evaluate((el) => {
      el.style.width = '400px';
      el.style.height = '150px';
    });
    await expect(pinned).toHaveCSS('position', 'static');
    await page.evaluate(() => (document.documentElement.style.fontSize = '12px'));
    await expect(pinned).toHaveCSS('position', 'sticky');
    await expect(head).toHaveCSS('position', 'sticky');
  });
}

test('a pinned column works inside a dialog', async ({ page }) => {
  await gotoFixture(page, 'table');
  await page.locator('#pinned-dialog-open').click();
  await page.locator('[data-slot=dialog]').waitFor({ state: 'visible' });

  const scroller = page.locator('#pinned-dialog-expanders');
  await scroller.evaluate((el) => (el.scrollTop = 60));
  await expect.poll(() => pinnedHeaderHit(scroller)).toEqual({ headerHit: true, bodyCellZ: '1' });

  // The trigger row at the bottom of the dialog body, so the menu opens over the dialog footer.
  const trigger = page.locator('#pinned-dialog-trigger-1');
  await trigger.evaluate((el) => el.scrollIntoView({ block: 'end' }));
  await trigger.click();
  const menu = page.locator('#pinned-dialog-menu-1');
  await menu.waitFor({ state: 'visible' });
  await expect(menu).toHaveCSS('opacity', '1');
  const hits = await menu.evaluate((list) => {
    const inMenu = (x, y) => list.contains(document.elementFromPoint(x, y));
    const items = [...list.querySelectorAll('[data-slot=menu-item]')].map((item) => item.getBoundingClientRect());
    const menuBox = list.getBoundingClientRect();
    const footerBox = document.getElementById('pinned-dialog-close').getBoundingClientRect();
    const left = Math.max(menuBox.left, footerBox.left);
    const right = Math.min(menuBox.right, footerBox.right);
    const top = Math.max(menuBox.top, footerBox.top);
    const bottom = Math.min(menuBox.bottom, footerBox.bottom);
    return {
      // Above the pinned cells of the rows below.
      centres: items.map((box) => inMenu(box.left + box.width / 2, box.top + box.height / 2)),
      ends: items.map((box) => inMenu(box.right - 5, box.top + box.height / 2)),
      // Above the dialog footer it overlaps.
      overlapsFooter: right > left && bottom > top,
      aboveFooter: right > left && bottom > top && inMenu((left + right) / 2, (top + bottom) / 2),
    };
  });
  expect(hits).toEqual({ centres: [true, true, true], ends: [true, true, true], overlapsFooter: true, aboveFooter: true });
});

// Whether a shown panel is painted from corner to corner, so nothing is drawn over it and nothing clips it.
const paintedWhole = (panel) =>
  panel.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const xs = [box.left + 4, box.left + box.width / 2, box.right - 4];
    const ys = [box.top + 4, box.top + box.height / 2, box.bottom - 4];
    return xs.every((x) => ys.every((y) => el.contains(document.elementFromPoint(x, y))));
  });

// The table is centred first. `elementFromPoint` sees only the viewport, and a tooltip opens upwards only with room above its trigger.
async function hoverTooltip(page, container, id) {
  await page.locator(container).evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.locator(`#${id}-trigger`).hover();
  const tooltip = page.locator(`#${id}`);
  await expect(tooltip).toHaveCSS('opacity', '1');
  return tooltip;
}

test('a tooltip in a pinned cell of the first row is drawn above the sticky header', async ({ page }) => {
  await gotoFixture(page, 'table');
  const tooltip = await hoverTooltip(page, '#pinned-tooltips', 'pinned-tooltip');
  const overHeader = await tooltip.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const header = document.querySelector('#pinned-tooltips thead').getBoundingClientRect();
    return box.top < header.bottom && box.bottom > header.top;
  });
  expect(overHeader).toBe(true);
  expect(await paintedWhole(tooltip)).toBe(true);
});

test('a tooltip in a pinned cell that clips its content is not cut off by the cell', async ({ page }) => {
  await gotoFixture(page, 'table');
  const tooltip = await hoverTooltip(page, '#pinned-tooltips', 'clipped-tooltip');
  expect(await paintedWhole(tooltip)).toBe(true);
});

test('a pinned cell is back under the sticky header once its tooltip is hidden', async ({ page }) => {
  await gotoFixture(page, 'table');
  const tooltip = await hoverTooltip(page, '#pinned-tooltips', 'pinned-tooltip');
  const cell = page.locator('#pinned-tooltips tbody td[data-sticky]').first();
  await expect(cell).toHaveCSS('z-index', '50');

  await page.locator('#pinned-tooltips thead th').nth(1).hover();
  await expect(tooltip).toBeHidden();
  const scroller = page.locator('#pinned-tooltips');
  await scroller.evaluate((el) => (el.scrollTop = 20));
  await expect.poll(() => pinnedHeaderHit(scroller)).toEqual({ headerHit: true, bodyCellZ: '1' });
});

// The cell is the trigger, so its tooltip is added at the end of the page.
test('a pinned cell with the auto modifier shows its own text, and its tooltip is not cut off', async ({ page }) => {
  await gotoFixture(page, 'table');
  await page.locator('#pinned-tooltips').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.locator('#auto-tooltip-trigger').hover();
  const tooltip = page.locator('body > [data-slot=tooltip]');
  await expect(tooltip).toHaveCSS('opacity', '1');
  await expect(tooltip).toHaveText('Tide tables of the outer harbour, winter months.pdf');
  expect(await paintedWhole(tooltip)).toBe(true);
});

test('the tooltip of a focused value follows it while the table scrolls', async ({ page }) => {
  await gotoFixture(page, 'table');
  const scroller = page.locator('#pinned-tooltips');
  await scroller.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.locator('#plain-tooltip-trigger').focus();
  const tooltip = page.locator('#plain-tooltip');
  await expect(tooltip).toHaveCSS('opacity', '1');
  // The distance from the tooltip to its trigger.
  const gap = () => tooltip.evaluate((el) => document.getElementById('plain-tooltip-trigger').getBoundingClientRect().top - el.getBoundingClientRect().bottom);
  const before = await gap();

  expect(await scroller.evaluate((el) => (el.scrollTop += 20))).toBeGreaterThanOrEqual(20);
  await expect.poll(gap).toBeCloseTo(before, 0);
});

// The value is in the third row, so the end of the scroll takes it out past the top of the table.
test('the tooltip of a focused value is hidden while the value is scrolled out of the table', async ({ page }) => {
  await gotoFixture(page, 'table');
  const scroller = page.locator('#pinned-tooltips');
  await scroller.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.locator('#plain-tooltip-trigger').focus();
  const tooltip = page.locator('#plain-tooltip');
  await expect(tooltip).toHaveCSS('opacity', '1');
  await expect(tooltip).toHaveCSS('visibility', 'visible');

  await scroller.evaluate((el) => (el.scrollTop = el.scrollHeight));
  await expect(tooltip).toHaveCSS('visibility', 'hidden');
  await scroller.evaluate((el) => (el.scrollTop = 0));
  await expect(tooltip).toHaveCSS('visibility', 'visible');
});

test('a tooltip in a sticky row header is drawn above the sticky header', async ({ page }) => {
  await gotoFixture(page, 'table');
  const tooltip = await hoverTooltip(page, '#row-header-popups', 'row-header-tooltip');
  expect(await paintedWhole(tooltip)).toBe(true);
});

test('a menu opened from a sticky row header is above the row headers below', async ({ page }) => {
  await gotoFixture(page, 'table');
  await page.locator('#row-header-popups').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.locator('#row-header-menu-trigger').click();
  const menu = page.locator('#row-header-menu');
  await menu.waitFor({ state: 'visible' });
  await expect(menu).toHaveCSS('opacity', '1');
  expect(await paintedWhole(menu)).toBe(true);
});

test('the row header column stays at the start edge of a right-to-left table during horizontal scroll', async ({ page }) => {
  await gotoFixture(page, 'table');
  const scroller = page.locator('#scroller-rtl');
  const header = page.locator('#row-rtl-1 th');
  const container = await scroller.boundingBox();
  const before = await header.boundingBox();

  // A right-to-left scroller counts leftwards from zero.
  const scrolled = await scroller.evaluate((el) => {
    el.scrollLeft = -200;
    return el.scrollLeft;
  });
  expect(Math.abs(scrolled + 200)).toBeLessThan(1);

  const after = await header.boundingBox();
  expect(Math.abs(after.x + after.width - (before.x + before.width))).toBeLessThan(2);
  expect(Math.abs(after.x + after.width - (container.x + container.width))).toBeLessThan(2);
});

test('a select list inside a table container opens in full', async ({ page }) => {
  await gotoFixture(page, 'table');
  await page.locator('#plain-select [data-slot=select-input]').click();
  const content = page.locator('#plain-select [data-slot=select-content]');
  await content.waitFor({ state: 'visible' });
  // The list sits at the top left of the page until it is placed, and fades in after.
  await expect(content).toHaveCSS('opacity', '1');

  const result = await content.evaluate((el) => {
    const container = el.closest('[data-slot=table-container]');
    container.scrollIntoView({ block: 'center' });
    const box = el.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.bottom - 12);
    return { tallerThanContainer: box.height > container.getBoundingClientRect().height, bottomPainted: el.contains(hit) };
  });
  expect(result).toEqual({ tallerThanContainer: true, bottomPainted: true });
});

test('a bound data-border takes effect after initialisation', async ({ page }) => {
  await gotoFixture(page, 'table');
  const container = page.locator('#toggled');
  const borderWidth = () => container.evaluate((el) => getComputedStyle(el).borderTopWidth);
  expect(await borderWidth()).toBe('0px');

  await page.locator('#toggle-border').click();
  await expect.poll(borderWidth).toBe('1px');

  await page.locator('#toggle-border').click();
  await expect.poll(borderWidth).toBe('0px');
});

test('a whitespace-normal cell wraps instead of widening the table', async ({ page }) => {
  await gotoFixture(page, 'table');
  const measure = (id) =>
    page.locator(`#${id}`).evaluate((el) => {
      const cell = el.querySelector('tbody [data-slot=table-cell]');
      return {
        whiteSpace: getComputedStyle(cell).whiteSpace,
        rowHeight: cell.closest('tr').getBoundingClientRect().height,
        overflows: el.scrollWidth > el.clientWidth,
      };
    });
  const nowrap = await measure('nowrap');
  const wrapping = await measure('wrapping');
  expect(nowrap.whiteSpace).toBe('nowrap');
  expect(nowrap.overflows).toBe(true);
  expect(wrapping.whiteSpace).toBe('normal');
  expect(wrapping.overflows).toBe(false);
  expect(wrapping.rowHeight).toBeGreaterThan(nowrap.rowHeight);
});

test('a whitespace class bound after initialisation wraps the cell, and removing it restores one line', async ({ page }) => {
  await gotoFixture(page, 'table');
  const container = page.locator('#late-wrap');
  const setWrap = (wrap) => container.evaluate((el, value) => (window.Alpine.$data(el).wrap = value), wrap);
  const measure = () =>
    container.evaluate((el) => ({
      cell: getComputedStyle(el.querySelector('tbody [data-slot=table-cell]')).whiteSpace,
      head: getComputedStyle(el.querySelector('thead [data-slot=table-head]')).whiteSpace,
      overflows: el.scrollWidth > el.clientWidth,
    }));
  expect(await measure()).toEqual({ cell: 'nowrap', head: 'nowrap', overflows: true });

  await setWrap(true);
  await expect.poll(measure).toEqual({ cell: 'normal', head: 'normal', overflows: false });

  await setWrap(false);
  await expect.poll(measure).toEqual({ cell: 'nowrap', head: 'nowrap', overflows: true });
});

test('bound data-borders and data-fixed take effect after initialisation', async ({ page }) => {
  await gotoFixture(page, 'table');
  const container = page.locator('#late-borders');
  const set = (state) => container.evaluate((el, values) => Object.assign(window.Alpine.$data(el), values), state);
  const measure = () =>
    container.evaluate((el) => {
      const cells = [...el.querySelector('tbody tr').children].map((cell) => getComputedStyle(cell));
      return {
        rowLine: cells[0].borderBottomWidth,
        columnLine: cells[0].borderInlineEndWidth,
        // The pinned end cell draws the seam, so the cell before it has no line of its own.
        beforePinned: cells[1].borderInlineEndWidth,
        pinnedEdge: cells[2].borderInlineStartWidth,
        layout: getComputedStyle(el.querySelector('table')).tableLayout,
      };
    });
  const none = { rowLine: '0px', columnLine: '0px', beforePinned: '0px', pinnedEdge: '0px', layout: 'auto' };
  expect(await measure()).toEqual(none);

  await set({ lines: 'rows' });
  await expect.poll(measure).toEqual({ ...none, rowLine: '1px' });

  await set({ lines: 'columns', fixed: true });
  await expect.poll(measure).toEqual({ rowLine: '0px', columnLine: '1px', beforePinned: '0px', pinnedEdge: '1px', layout: 'fixed' });

  await set({ lines: 'both' });
  await expect.poll(measure).toEqual({ rowLine: '1px', columnLine: '1px', beforePinned: '0px', pinnedEdge: '1px', layout: 'fixed' });

  await set({ lines: null, fixed: false });
  await expect.poll(measure).toEqual(none);
});

// How a header cell button sits in its cell.
const headButton = (page, id) =>
  page.locator(`#${id}`).evaluate((button) => {
    const cell = button.parentElement;
    const style = getComputedStyle(cell);
    const b = button.getBoundingClientRect();
    const c = cell.getBoundingClientRect();
    const border = (side) => parseFloat(style[`border${side}Width`]);
    return {
      padding: [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft],
      // The button fills the cell's padding box.
      gaps: [b.top - c.top - border('Top'), c.right - border('Right') - b.right, c.bottom - border('Bottom') - b.bottom, b.left - c.left - border('Left')],
      cellHeight: c.height,
      labelFits: button.scrollHeight <= button.clientHeight,
    };
  });

test('a header cell button fills its cell, also in a header row taller than one line', async ({ page }) => {
  await gotoFixture(page, 'table');
  for (const id of ['sort-name', 'sort-stock']) {
    const { padding, gaps, cellHeight } = await headButton(page, id);
    expect(padding).toEqual(['0px', '0px', '0px', '0px']);
    // The wrapping header beside it makes the row taller than the 2.5rem default.
    expect(cellHeight).toBeGreaterThan(48);
    for (const gap of gaps) expect(Math.abs(gap)).toBeLessThan(1);
  }
});

test('a header cell button whose own label wraps grows its row and keeps the label inside', async ({ page }) => {
  await gotoFixture(page, 'table');
  // Firefox is the engine that shows it: against a fixed cell height it sizes
  // the button to that height and the label runs out of the cell.
  for (const id of ['sort-short', 'sort-wrapping']) {
    const { gaps, cellHeight, labelFits } = await headButton(page, id);
    expect(cellHeight).toBeGreaterThan(48);
    expect(labelFits).toBe(true);
    for (const gap of gaps) expect(Math.abs(gap)).toBeLessThan(1);
  }
});

test('Tab reaches a header cell button and draws its focus ring', async ({ page }) => {
  await gotoFixture(page, 'table');
  const button = page.locator('#sort-name');
  const ring = () => button.evaluate((el) => getComputedStyle(el).boxShadow);
  const resting = await ring();

  await page.locator('#before-sortable').focus();
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  await expect.poll(ring).toContain('inset');
  expect(await ring()).not.toBe(resting);

  await page.keyboard.press('Tab');
  await expect(page.locator('#sort-stock')).toBeFocused();
});

test('hovering a header cell button paints the table hover background', async ({ page }) => {
  await gotoFixture(page, 'table');
  const button = page.locator('#sort-stock');
  const resting = await background(button);
  await button.hover();
  await expect.poll(() => background(button)).not.toBe(resting);
});

test('a container that scrolls is a tab stop and the arrow keys scroll it', async ({ page }) => {
  await gotoFixture(page, 'table');
  const container = page.locator('#tab-scroll');
  await page.locator('#tab-more-rows').click();
  await expect(container).toHaveAttribute('tabindex', '0');
  await expect(container).toHaveAttribute('role', 'group');

  await page.locator('#tab-before-scroll').focus();
  await page.keyboard.press('Tab');
  await expect(container).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await expect.poll(() => container.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
});

test('a container whose table fits is not a tab stop', async ({ page }) => {
  await gotoFixture(page, 'table');
  // The container above this one is a tab stop by then, so this one was looked at too.
  await expect(page.locator('#tab-controls')).toHaveAttribute('tabindex', '0');
  await expect(page.locator('#tab-fits')).not.toHaveAttribute('tabindex');

  await page.locator('#tab-fewer-rows').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#tab-after-fits')).toBeFocused();
});

test('the tab stop follows rows that come and go while the container keeps its size', async ({ page }) => {
  await gotoFixture(page, 'table');
  const container = page.locator('#tab-scroll');
  await expect(page.locator('#tab-controls')).toHaveAttribute('tabindex', '0');
  await expect(container).not.toHaveAttribute('tabindex');
  const size = () => container.evaluate((el) => [el.offsetWidth, el.offsetHeight]);
  const before = await size();

  await page.locator('#tab-more-rows').click();
  await expect(container).toHaveAttribute('tabindex', '0');
  expect(await size()).toEqual(before);

  await page.locator('#tab-fewer-rows').click();
  await expect(container).not.toHaveAttribute('tabindex');
});

test('a container without the scroll modifier is a tab stop while its table is wider than it', async ({ page }) => {
  await gotoFixture(page, 'table');
  const container = page.locator('#tab-plain');
  await expect(container).toHaveAttribute('tabindex', '0');

  await page.locator('#tab-after-fits').focus();
  await page.keyboard.press('Tab');
  await expect(container).toBeFocused();

  await page.keyboard.press('ArrowRight');
  await expect.poll(() => container.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
});

test('a container that scrolls is a tab stop ahead of the controls in its table', async ({ page }) => {
  await gotoFixture(page, 'table');
  await page.locator('#tab-after-plain').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#tab-controls')).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(page.locator('#tab-controls-sort')).toBeFocused();
});

test('a focused container draws its ring around a border, and along its inside edge without one', async ({ page }) => {
  await gotoFixture(page, 'table');
  const bordered = page.locator('#tab-plain');
  await expect(bordered).toHaveCSS('box-shadow', 'none');
  await page.locator('#tab-after-fits').focus();
  await page.keyboard.press('Tab');
  await expect(bordered).toBeFocused();
  await expect(bordered).not.toHaveCSS('box-shadow', 'none');
  await expect(bordered).toHaveCSS('outline-style', 'none');

  const flush = page.locator('#tab-controls');
  await page.locator('#tab-after-plain').focus();
  await page.keyboard.press('Tab');
  await expect(flush).toBeFocused();
  await expect(flush).toHaveCSS('outline-style', 'solid');
  await expect(flush).toHaveCSS('outline-width', '3px');
  await expect(flush).toHaveCSS('outline-offset', '-3px');
  await expect(flush).toHaveCSS('box-shadow', 'none');
});
