import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await gotoFixture(page, 'tooltip');
});

// The tooltip is the trigger's next sibling in every fixture block.
const tooltipOf = (page, id) => page.locator(`#${id} + [data-slot=tooltip]`);

// The tooltip is placed before it fades in, and its box is at full size once the fade has ended.
async function hoverShows(page, id) {
  await page.locator(`#${id}`).hover();
  await expect(tooltipOf(page, id)).toHaveCSS('opacity', '1');
}

// The trigger's own `pointerenter` listener runs before the one added here, and a tooltip
// it shows is no longer hidden after the microtasks that follow the event.
async function hoverHides(page, id) {
  const trigger = page.locator(`#${id}`);
  await trigger.evaluate((el) => el.addEventListener('pointerenter', () => (window.entered = el.id), { once: true }));
  await trigger.hover();
  await expect.poll(() => page.evaluate(() => window.entered)).toBe(id);
  await expect(tooltipOf(page, id)).toBeHidden();
}

test('a truncated table value shows its tooltip and a value that fits does not', async ({ page }) => {
  await hoverShows(page, 'name-long');
  await hoverHides(page, 'name-short');
  await expect(tooltipOf(page, 'name-long')).toBeHidden();
});

test('the widest value of a column fits exactly and shows no tooltip', async ({ page }) => {
  await hoverHides(page, 'owner-widest');
  await hoverHides(page, 'padded-fit');
});

test('a label cut inside the trigger counts as truncated', async ({ page }) => {
  await hoverShows(page, 'button-narrow');
  await hoverHides(page, 'button-wide');
});

// Four pixels of the label are cut, fewer than the icon after it is wide, so
// the cut text still ends inside the button's own box.
test('a label cut inside the trigger counts when an icon follows it', async ({ page }) => {
  await hoverHides(page, 'button-trailing');
  await page.locator('#after').hover();
  await page.locator('#button-trailing span').evaluate((label) => {
    label.style.maxWidth = `${label.getBoundingClientRect().width - 4}px`;
  });
  await hoverShows(page, 'button-trailing');
});

test('text that fits shows no tooltip beside visually hidden text or in an unevenly padded box', async ({ page }) => {
  await hoverHides(page, 'button-sr');
  await hoverHides(page, 'padded-uneven');
});

// clamp-one is clamped to one line, which wraps its text, so its cut text is not wider than its box.
// clamp-tight has a line height of 1, where the letters of a last line that fits reach below the box.
test('text cut by a line clamp shows its tooltip and clamped text that fits does not', async ({ page }) => {
  await hoverShows(page, 'clamp-long');
  await hoverShows(page, 'clamp-one');
  await hoverShows(page, 'row-clamp');
  await hoverHides(page, 'clamp-short');
  await hoverHides(page, 'clamp-tight');
});

test('visually hidden text inside the element that cuts does not count as cut text', async ({ page }) => {
  await hoverHides(page, 'sr-inside');
});

// Width just under the text's own width, but rounded to the same whole pixel,
// so scrollWidth and clientWidth read the cut text as fitting.
test('text cut by less than a pixel shows its tooltip', async ({ page }) => {
  await page.locator('#subpixel').evaluate((el) => {
    el.style.width = 'max-content';
    const range = document.createRange();
    range.selectNodeContents(el);
    const natural = range.getBoundingClientRect().width;
    el.style.width = `${(Math.round(natural) - 0.5 + natural) / 2}px`;
  });
  await hoverShows(page, 'subpixel');
});

// A trigger measures its text at the rendering that follows a change, so two frames later it has.
const measured = (page) => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

// Sets the data the triggers of the `stops` block are bound to.
const setStops = (page, values) => page.evaluate((changed) => Object.assign(window.Alpine.$data(document.getElementById('stops')), changed), values);

// No trigger of the table has a `tabindex` in the page. owner-widest fits exactly, between two values that are cut.
test('Tab stops at the truncated values only and shows their tooltips', async ({ page }) => {
  await expect(page.locator('#name-long')).toHaveAttribute('tabindex', '0');
  await page.keyboard.press('Tab');
  await expect(page.locator('#name-long')).toBeFocused();
  await expect(tooltipOf(page, 'name-long')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.locator('#note-long')).toBeFocused();
  await expect(tooltipOf(page, 'note-long')).toBeVisible();
  await expect(tooltipOf(page, 'name-long')).toBeHidden();
  for (const id of ['owner-widest', 'name-short', 'owner-short', 'note-short']) {
    await expect(page.locator(`#${id}`)).not.toHaveAttribute('tabindex');
  }
});

test('a value that fits keeps the tabindex the page wrote and shows no tooltip on focus', async ({ page }) => {
  const trigger = page.locator('#padded-fit');
  await trigger.focus();
  // The trigger answers its `focus` event, and a tooltip it shows is no longer hidden after
  // the microtasks that follow the event, so before the focus can be read.
  await expect(trigger).toBeFocused();
  await expect(tooltipOf(page, 'padded-fit')).toBeHidden();
  await measured(page);
  await expect(trigger).toHaveAttribute('tabindex', '0');
});

test('a value becomes a tab stop when its text is cut and stops being one when it fits again', async ({ page }) => {
  const trigger = page.locator('#stop-text');
  await measured(page);
  await expect(trigger).not.toHaveAttribute('tabindex');

  // The text changes in a box that keeps its size.
  await setStops(page, { name: 'Quarterly revenue report for the northern region, second half.pdf' });
  await expect(trigger).toHaveAttribute('tabindex', '0');
  await setStops(page, { name: 'Budget.xlsx' });
  await expect(trigger).not.toHaveAttribute('tabindex');

  // The box changes around a text that stays.
  const box = page.locator('#stop-box');
  await box.evaluate((el) => (el.style.width = '3rem'));
  await expect(trigger).toHaveAttribute('tabindex', '0');
  await box.evaluate((el) => (el.style.width = '12rem'));
  await expect(trigger).not.toHaveAttribute('tabindex');
});

// Without its tab stop the trigger could not hold focus, and the browser would drop it to the page.
test('a focused value keeps focus when its text fits again, and is no tab stop once focus has left', async ({ page }) => {
  const trigger = page.locator('#stop-text');
  await setStops(page, { name: 'Quarterly revenue report for the northern region, second half.pdf' });
  await expect(trigger).toHaveAttribute('tabindex', '0');
  await trigger.focus();
  await expect(trigger).toBeFocused();

  await setStops(page, { name: 'Budget.xlsx' });
  await expect(trigger).toHaveText('Budget.xlsx');
  await measured(page);
  await expect(trigger).toBeFocused();

  // stop-row fits, so the next stop is the cut stop-bound.
  await page.keyboard.press('Tab');
  await expect(page.locator('#stop-bound')).toBeFocused();
  await expect(trigger).not.toHaveAttribute('tabindex');
});

// The trigger keeps its size. The badge that shows beside the label takes the room the label had.
test('a label squeezed inside its trigger makes the trigger a tab stop', async ({ page }) => {
  const trigger = page.locator('#stop-row');
  await measured(page);
  await expect(trigger).not.toHaveAttribute('tabindex');
  await setStops(page, { badge: true });
  await expect(trigger).toHaveAttribute('tabindex', '0');
  await setStops(page, { badge: false });
  await expect(trigger).not.toHaveAttribute('tabindex');
});

test('a bound tabindex is kept, and the trigger keeps its own tab stop while the page sets none', async ({ page }) => {
  const cut = page.locator('#stop-bound');
  const fits = page.locator('#stop-bound-fit');
  await expect(cut).toHaveAttribute('tabindex', '0');
  await expect(fits).not.toHaveAttribute('tabindex');

  for (const stop of [-1, 0]) {
    await setStops(page, { stop });
    await expect(cut).toHaveAttribute('tabindex', String(stop));
    await expect(fits).toHaveAttribute('tabindex', String(stop));
    await measured(page);
    await expect(cut).toHaveAttribute('tabindex', String(stop));
    await expect(fits).toHaveAttribute('tabindex', String(stop));
  }

  await setStops(page, { stop: null });
  await expect(fits).not.toHaveAttribute('tabindex');
  await expect(cut).toHaveAttribute('tabindex', '0');
});

// The tooltip of stop-text binds its text on a `<span>` inside it, which leaves the arrow the tooltip adds in place.
test('a tooltip with its text bound on an element inside keeps its arrow when the text changes', async ({ page }) => {
  const trigger = page.locator('#stop-text');
  const tooltip = tooltipOf(page, 'stop-text');
  const arrow = tooltip.locator(':scope > span[aria-hidden="true"]');
  for (const name of ['Quarterly revenue report for the northern region, second half.pdf', 'Minutes of the yearly meeting of all the regional offices.pdf']) {
    await setStops(page, { name });
    await expect(trigger).toHaveText(name);
    await hoverShows(page, 'stop-text');
    await expect(tooltip).toHaveText(name);
    await expect(arrow).toHaveCount(1);
    await expect(arrow).toBeVisible();
    // The arrow points at the trigger.
    const over = await arrow.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const target = el.parentElement.previousElementSibling.getBoundingClientRect();
      const centre = box.left + box.width / 2;
      return target.left <= centre && centre <= target.right;
    });
    expect(over).toBe(true);
    await page.locator('#after').hover();
    await expect(tooltip).toBeHidden();
  }
});

test('a truncated trigger is not described by its tooltip', async ({ page }) => {
  await expect(page.locator('#name-long')).not.toHaveAttribute('aria-describedby');
  await expect(page.locator('#button-narrow')).not.toHaveAttribute('aria-describedby');
});

// The tooltip's box against the visible width, with 20rem in pixels.
function tooltipBox(page, id) {
  return tooltipOf(page, id).evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return {
      left: rect.left,
      right: rect.right,
      width: rect.width,
      viewport: document.documentElement.clientWidth,
      rem20: parseFloat(getComputedStyle(document.documentElement).fontSize) * 20,
      overflows: el.scrollWidth > el.clientWidth,
    };
  });
}

// name-long and note-long sit in nowrap table cells, wide-box in a positioned
// element wider than the screen, which the tooltip used to take its width from.
// The tooltip of long-word holds a single word that is wider than 20rem.
for (const id of ['name-long', 'note-long', 'right-edge', 'wide-box', 'long-word']) {
  test(`a long tooltip wraps at 20rem and keeps 4px inside the viewport (${id})`, async ({ page }) => {
    await hoverShows(page, id);
    const box = await tooltipBox(page, id);
    expect(box.overflows).toBe(false);
    expect(box.width).toBeLessThanOrEqual(box.rem20 + 0.5);
    expect(box.left).toBeGreaterThanOrEqual(4 - 0.5);
    expect(box.right).toBeLessThanOrEqual(box.viewport - 4 + 0.5);
  });
}

test('on a narrow screen the viewport sets the width of a long tooltip', async ({ page }) => {
  await page.setViewportSize({ width: 300, height: 600 });
  await hoverShows(page, 'right-edge');
  const box = await tooltipBox(page, 'right-edge');
  expect(box.left).toBeCloseTo(4, 0);
  expect(box.right).toBeCloseTo(box.viewport - 4, 0);
});

test('a max-w- class on the tooltip sets where its text wraps, up to the width in view', async ({ page }) => {
  await hoverShows(page, 'own-limit');
  const box = await tooltipBox(page, 'own-limit');
  const rem16 = (box.rem20 / 20) * 16;
  expect(box.overflows).toBe(false);
  expect(box.width).toBeLessThanOrEqual(rem16 + 0.5);
  expect(box.width).toBeGreaterThan(rem16 * 0.75);

  await page.locator('#after').hover();
  await page.setViewportSize({ width: 200, height: 600 });
  await hoverShows(page, 'own-limit');
  const narrow = await tooltipBox(page, 'own-limit');
  expect(narrow.left).toBeCloseTo(4, 0);
  expect(narrow.right).toBeCloseTo(narrow.viewport - 4, 0);
});

// The arrow's box, as drawn after its 45 degree turn, against the tooltip's
// sides and rounded corners.
function arrowBox(page, id) {
  return tooltipOf(page, id).evaluate((tip) => {
    const arrow = tip.lastElementChild;
    const box = tip.getBoundingClientRect();
    const drawn = arrow.getBoundingClientRect();
    return {
      hidden: arrow.hidden,
      fromLeft: drawn.left - box.left,
      fromRight: box.right - drawn.right,
      radius: parseFloat(getComputedStyle(tip).borderBottomLeftRadius),
    };
  });
}

for (const id of ['edge-left', 'edge-right']) {
  test(`the arrow stays clear of the rounded corners at the screen edge (${id})`, async ({ page }) => {
    await hoverShows(page, id);
    const arrow = await arrowBox(page, id);
    expect(arrow.hidden).toBe(false);
    expect(arrow.fromLeft).toBeGreaterThanOrEqual(arrow.radius - 0.5);
    expect(arrow.fromRight).toBeGreaterThanOrEqual(arrow.radius - 0.5);
  });
}

test('the arrow is hidden when it cannot point at its trigger', async ({ page }) => {
  await hoverShows(page, 'edge-small');
  expect((await arrowBox(page, 'edge-small')).hidden).toBe(true);
});

// A fixed tooltip follows its trigger, also out of the part of a scroll area that shows, where it would point at nothing.
test('a tooltip is hidden while its trigger is scrolled out of view, and shows again when it is back', async ({ page }) => {
  const tooltip = tooltipOf(page, 'scrolled-out');
  await page.locator('#scrolled-out').focus();
  await expect(tooltip).toHaveCSS('opacity', '1');
  await expect(tooltip).toHaveCSS('visibility', 'visible');
  await animationsDone(tooltip);
  const before = await placement(page, 'scrolled-out');

  const scroller = page.locator('#scroller');
  await scroller.evaluate((el) => (el.scrollLeft = el.scrollWidth));
  await expect(tooltip).toHaveCSS('visibility', 'hidden');
  // Its trigger keeps focus, so it is still the shown tooltip.
  await expect(tooltip).toHaveAttribute('data-state', 'open');

  await scroller.evaluate((el) => (el.scrollLeft = 0));
  await expect(tooltip).toHaveCSS('visibility', 'visible');
  await expect.poll(() => placement(page, 'scrolled-out')).toEqual(before);
});

// Every browser reports a ResizeObserver loop as an error event on the window,
// which not every one also raises as a page error.
const recordLoopErrors = (page) =>
  page.evaluate(() => {
    window.loopErrors = [];
    window.addEventListener('error', (event) => window.loopErrors.push(event.message));
  });

// Where the tooltip sits against its trigger: the distance between the two, and whether it is over the trigger's centre.
const placement = (page, id) =>
  tooltipOf(page, id).evaluate((tip) => {
    const box = tip.getBoundingClientRect();
    const trigger = tip.previousElementSibling.getBoundingClientRect();
    const centre = trigger.left + trigger.width / 2;
    return { gap: Math.round(trigger.top - box.bottom), over: box.left <= centre && centre <= box.right };
  });

test('the tooltip of a focused trigger follows it while the page scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 400 });
  await recordLoopErrors(page);
  await page.locator('#own-limit').focus();
  await expect(tooltipOf(page, 'own-limit')).toHaveCSS('opacity', '1');
  const before = await placement(page, 'own-limit');
  expect(before).toEqual({ gap: 10, over: true });

  // Downwards while the page has that much left, so the trigger moves up and keeps the room above it.
  const scrolled = await page.evaluate(() => {
    const from = scrollY;
    scrollBy(0, from + innerHeight + 40 <= document.documentElement.scrollHeight ? 40 : -40);
    return Math.abs(scrollY - from);
  });
  expect(scrolled).toBe(40);
  await expect.poll(() => placement(page, 'own-limit')).toEqual(before);
  expect(await page.evaluate(() => window.loopErrors)).toEqual([]);
});

test('a tooltip shown while its popover opens sits at its trigger once the popover has opened', async ({ page }) => {
  await recordLoopErrors(page);
  // The popover's transition is held a millisecond before its end. Its box still holds the tooltip there,
  // and its last step moves the trigger by too little to count as a layout shift.
  await page.evaluate(async () => {
    document.getElementById('popover-open').click();
    const popover = document.querySelector('#popover-open + [data-slot=popover]');
    while (!popover.getAnimations().length) await new Promise(requestAnimationFrame);
    for (const opening of popover.getAnimations()) {
      opening.pause();
      opening.currentTime = opening.effect.getComputedTiming().endTime - 1;
    }
    document.getElementById('in-popover').focus();
  });
  const tooltip = tooltipOf(page, 'in-popover');
  await expect(tooltip).toHaveCSS('opacity', '1');
  await animationsDone(tooltip);

  await page.locator('#popover-open + [data-slot=popover]').evaluate((popover) => popover.getAnimations().forEach((opening) => opening.finish()));
  await expect.poll(() => placement(page, 'in-popover')).toEqual({ gap: 10, over: true });
  expect(await page.evaluate(() => window.loopErrors)).toEqual([]);
});

// Where the tooltip sits against its trigger and its arrow against both, in whole pixels: the distance between tooltip and trigger,
// how far the centre of the tooltip and that of the arrow are from the trigger's, and how far the arrow's centre is from the tooltip's lower edge.
const seat = (page, id) =>
  tooltipOf(page, id).evaluate((tip) => {
    const box = tip.getBoundingClientRect();
    const trigger = tip.previousElementSibling.getBoundingClientRect();
    const arrow = tip.lastElementChild.getBoundingClientRect();
    const centre = (rect) => rect.left + rect.width / 2;
    return {
      gap: Math.round(trigger.top - box.bottom),
      off: Math.round(Math.abs(centre(box) - centre(trigger))),
      arrowOff: Math.round(Math.abs(centre(arrow) - centre(trigger))),
      arrowFromEdge: Math.round(Math.abs(arrow.top + arrow.height / 2 - box.bottom)),
    };
  });

// Above its trigger and centered on it, with the arrow in the middle of its lower edge.
const seated = { gap: 10, off: 0, arrowOff: 0, arrowFromEdge: 0 };

// Sets whether the tooltips of the `changing` block show their long text.
const setShared = (page, shared) => page.evaluate((value) => (window.Alpine.$data(document.getElementById('changing')).shared = value), shared);

// A tooltip keeps the place it took when it showed, so a longer text grew down over the trigger and a shorter one left a gap above it.
test('a tooltip shown by focus is placed again when its text grows and when it shrinks', async ({ page }) => {
  await recordLoopErrors(page);
  const tooltip = tooltipOf(page, 'change-text');
  await page.locator('#change-text').focus();
  await expect(tooltip).toHaveCSS('opacity', '1');
  await animationsDone(tooltip);
  expect(await seat(page, 'change-text')).toEqual(seated);
  const oneLine = (await tooltip.boundingBox()).height;

  await setShared(page, true);
  await expect(tooltip).toContainText('thirty days');
  await expect.poll(() => seat(page, 'change-text')).toEqual(seated);
  expect((await tooltip.boundingBox()).height).toBeGreaterThan(oneLine);

  await setShared(page, false);
  await expect(tooltip).not.toContainText('thirty days');
  await expect.poll(() => seat(page, 'change-text')).toEqual(seated);
  expect((await tooltip.boundingBox()).height).toBe(oneLine);
  expect(await page.evaluate(() => window.loopErrors)).toEqual([]);
});

// The longer text used to grow over the pointer, which took it from the trigger, so the tooltip hid and showed again.
test('a tooltip that grows under the pointer stays shown at its trigger', async ({ page }) => {
  const tooltip = tooltipOf(page, 'change-text');
  await hoverShows(page, 'change-text');
  await animationsDone(tooltip);
  await page.locator('#change-text').evaluate((el) => {
    window.left = 0;
    el.addEventListener('pointerleave', () => window.left++);
  });
  // A click where the pointer is, since a click on the locator would move it first.
  await page.mouse.down();
  await page.mouse.up();
  await expect(tooltip).toContainText('thirty days');
  // The pointer is taken at the rendering that follows the change, so two frames later it would have been.
  await measured(page);
  expect(await page.evaluate(() => window.left)).toBe(0);
  await expect(tooltip).toHaveAttribute('data-state', 'open');
  await expect(tooltip).toHaveCSS('opacity', '1');
  await expect.poll(() => seat(page, 'change-text')).toEqual(seated);
});

// Neither text changes here. `x-show` writes the `style` of the two elements that hold them.
test('a tooltip is placed again when the text it shows is swapped for another with x-show', async ({ page }) => {
  const tooltip = tooltipOf(page, 'change-shown');
  await page.locator('#change-shown').focus();
  await expect(tooltip).toHaveCSS('opacity', '1');
  await animationsDone(tooltip);
  expect(await seat(page, 'change-shown')).toEqual(seated);

  await setShared(page, true);
  await expect(tooltip.getByText('thirty days')).toBeVisible();
  await expect.poll(() => seat(page, 'change-shown')).toEqual(seated);
});

// The tooltips of the triggers in #auto are added at the end of the page, and none of them is in the page while it is hidden.
const autoTooltips = (page) => page.locator('body > [data-slot=tooltip]');

test('a cell with the auto modifier shows its own text while it is cut off, and its tooltip leaves the page once hidden', async ({ page }) => {
  await hoverHides(page, 'auto-cell-1');
  await expect(autoTooltips(page)).toHaveCount(0);

  await page.locator('#auto-cell-0').hover();
  const tooltip = autoTooltips(page);
  await expect(tooltip).toHaveCSS('opacity', '1');
  await expect(tooltip).toHaveText('Survey of the northern coastline, spring season.pdf');

  await page.locator('#after').hover();
  await expect(autoTooltips(page)).toHaveCount(0);
});

// An element right after a cell is laid out as another cell of its row, which moves every cell.
test('the cells of a row keep their places while the tooltip of a cell shows', async ({ page }) => {
  const places = () =>
    page
      .locator('#auto tbody tr')
      .first()
      .locator('td')
      .evaluateAll((cells) =>
        cells.map((cell) => {
          const box = cell.getBoundingClientRect();
          return [box.left, box.width];
        })
      );
  const before = await places();
  await page.locator('#auto-cell-0').hover();
  await expect(autoTooltips(page)).toHaveCSS('opacity', '1');
  expect(await places()).toEqual(before);
});

test('a cell with the auto modifier is a tab stop while its text is cut off and shows its text on focus', async ({ page }) => {
  await expect(page.locator('#auto-cell-0')).toHaveAttribute('tabindex', '0');
  await expect(page.locator('#auto-cell-1')).not.toHaveAttribute('tabindex');
  await page.locator('#auto-cell-0').focus();
  const tooltip = autoTooltips(page);
  await expect(tooltip).toHaveCSS('opacity', '1');
  await expect(tooltip).toHaveText('Survey of the northern coastline, spring season.pdf');
});

test('the tooltip of a trigger with the auto modifier follows a text that changes while it shows', async ({ page }) => {
  const trigger = page.locator('#auto-text');
  await expect(trigger).toHaveAttribute('tabindex', '0');
  await trigger.focus();
  const tooltip = autoTooltips(page);
  await expect(tooltip).toHaveText('Minutes of the harbour committee, autumn session');
  await page.evaluate(() => (window.Alpine.$data(document.getElementById('auto')).note = 'Tide tables of the outer harbour for the winter months'));
  await expect(tooltip).toHaveText('Tide tables of the outer harbour for the winter months');
  await expect(tooltip).toHaveCSS('opacity', '1');
});

// A tooltip right after the last button of a group would make that button the second last child, which squares its end corners and adds a divider.
test('the last button of a group keeps its look while its tooltip with the auto modifier shows', async ({ page }) => {
  const trigger = page.locator('#auto-button');
  const look = () =>
    trigger.evaluate((el) => {
      const style = getComputedStyle(el);
      return { radius: style.borderTopRightRadius, border: style.borderRightWidth, width: el.getBoundingClientRect().width };
    });
  await animationsDone(page);
  const before = await look();
  await trigger.hover();
  const tooltip = autoTooltips(page);
  await expect(tooltip).toHaveCSS('opacity', '1');
  await expect(tooltip).toHaveText('Download the full report');
  expect(await look()).toEqual(before);
  await expect(tooltip).toHaveCSS('border-top-left-radius', await tooltip.evaluate((el) => getComputedStyle(el).borderTopRightRadius));
});

test('the tooltip of a trigger with the auto modifier in a dark area of a light page is dark', async ({ page }) => {
  await page.locator('#auto-dark').hover();
  const tooltip = autoTooltips(page);
  await expect(tooltip).toHaveCSS('opacity', '1');
  await expect(tooltip).toHaveCSS('background-color', await page.locator('#dark-foreground').evaluate((el) => getComputedStyle(el).backgroundColor));
});

// A modal dialog is drawn above the page, so a tooltip at the end of the page would be covered by it.
test('the tooltip of a trigger with the auto modifier in a modal dialog shows above the dialog', async ({ page }) => {
  await page.locator('#auto-dialog-open').click();
  await page.locator('#auto-in-dialog').hover();
  const tooltip = page.locator('dialog > [data-slot=tooltip]');
  await expect(tooltip).toHaveCSS('opacity', '1');
  await expect(tooltip).toHaveText('Notes from the pilot station on the evening shift');
  expect(
    await tooltip.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
    })
  ).toBe(true);
});
