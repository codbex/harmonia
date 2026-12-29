import { expect, test } from '@playwright/test';
import { animationsDone, gotoFixture, nextTick } from './helpers.js';

// x-h-select-input turns the real input into a visually hidden model carrier
// and generates a [data-slot=select-input] button as the interactive trigger.
const trigger = (page, select = '#select') => page.locator(`${select} [data-slot=select-input]`);

test('picking an option updates the bound x-model value and closes the list', async ({ page }) => {
  await gotoFixture(page, 'select');
  await expect(page.locator('#content')).toBeAttached();
  await expect(page.locator('#content')).toBeHidden();

  await trigger(page).click();
  await expect(page.locator('#content')).toBeVisible();
  // A pick closes the list through the click listener the open attaches in a nextTick.
  await nextTick(page);
  await page.locator('#opt-banana').click();

  await expect(page.locator('#content')).toBeHidden();
  await expect(page.locator('#model')).toHaveText('banana');
  await expect(trigger(page)).toHaveText('Banana');
});

// data-value is always a string. A model holding a number has to find its
// option by the string form, and x-model.number has to write the pick back as
// a number, which only real Alpine's x-model and a bound :data-value show.
test('a select bound to a number shows its selection and x-model.number writes a number back', async ({ page }) => {
  await gotoFixture(page, 'select');
  await expect(trigger(page, '#number-select')).toHaveText('South clinic');
  await expect(page.locator('#number-select [role=option][aria-selected=true]')).toHaveAttribute('data-value', '2');
  await expect(page.locator('#number-model')).toHaveText('2');

  await trigger(page, '#number-select').click();
  await expect(page.locator('#number-content')).toBeVisible();
  await nextTick(page);
  await page.locator('#number-select [role=option]', { hasText: 'North clinic' }).click();

  await expect(page.locator('#number-content')).toBeHidden();
  await expect(trigger(page, '#number-select')).toHaveText('North clinic');
  await expect(page.locator('#number-model')).toHaveText('1');
});

test('a select near the bottom edge opens its list upward, inside the viewport', async ({ page }) => {
  await gotoFixture(page, 'select');
  await trigger(page, '#pinned-select').click();
  await expect(page.locator('#pinned-content')).toBeVisible();
  // The list is placed once it loses `scale-95`, and measured once its zoom-in has run.
  await expect(page.locator('#pinned-content')).not.toHaveClass(/scale-95/);
  await animationsDone(page.locator('#pinned-content'));

  const input = await trigger(page, '#pinned-select').boundingBox();
  const content = await page.locator('#pinned-content').boundingBox();
  expect(content.y + content.height).toBeLessThanOrEqual(input.y + 1);
  expect(content.y).toBeGreaterThanOrEqual(0);
});

test('the option list is size-limited to fit the available space', async ({ page }) => {
  await gotoFixture(page, 'select');
  // Small viewport so the 12 options cannot fit and the size() middleware
  // must cap the list.
  await page.setViewportSize({ width: 800, height: 320 });
  await trigger(page, '#pinned-select').click();
  await expect(page.locator('#pinned-content')).toBeVisible();
  await expect(page.locator('#pinned-content')).not.toHaveClass(/scale-95/);
  await animationsDone(page.locator('#pinned-content'));

  const content = await page.locator('#pinned-content').boundingBox();
  const viewport = page.viewportSize();
  expect(content.y).toBeGreaterThanOrEqual(0);
  expect(content.y + content.height).toBeLessThanOrEqual(viewport.height);
  const scrollable = await page.locator('#pinned-content').evaluate((el) => {
    const list = el.querySelector('[data-slot=select-list]');
    return el.scrollHeight > el.clientHeight || list.scrollHeight > list.clientHeight;
  });
  expect(scrollable).toBe(true);
});

test('the full keyboard flow selects an option and returns focus', async ({ page }) => {
  await gotoFixture(page, 'select');
  await trigger(page).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#content')).toBeVisible();

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await expect(page.locator('#content')).toBeHidden();
  await expect(page.locator('#model')).not.toHaveText('');
  const focusIsTrigger = await page.evaluate(() => document.activeElement.getAttribute('data-slot') === 'select-input');
  expect(focusIsTrigger).toBe(true);
});

// A key pressed as soon as the list opens, as a test script does, must be
// handled. Alpine's nextTick runs a task after the list opened, when focus may
// already be in its search field, which only real Alpine shows. Nothing waits
// here, since waiting is what hides it.
test('a key pressed right after the list opens is handled', async ({ page }) => {
  await gotoFixture(page, 'select');
  await trigger(page).click();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#opt-apple')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#content')).toBeHidden();

  // The list keeps Apple as its tab stop, so ArrowDown moves on from it.
  await trigger(page).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#opt-banana')).toBeFocused();
});

// Space opens the list in the step that handles the key, as Enter does, so the
// key after it finds the list open.
test('a key pressed right after Space opens the list is handled', async ({ page }) => {
  await gotoFixture(page, 'select');
  await trigger(page).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#opt-apple')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#content')).toBeHidden();

  await page.keyboard.press('Space');
  await page.keyboard.press('Escape');
  // A step later, where a list opened late would show.
  await nextTick(page);
  await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#content')).toBeHidden();
});

test('a letter typed right after Space opens the list goes to its search field', async ({ page }) => {
  await gotoFixture(page, 'select-tab');
  await trigger(page, '#search-select').focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('c');
  const search = page.locator('#search-content [data-slot=select-search-input]');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('c');
});

// A dialog or sheet that closes on an Escape reaching the window must stay
// open when that Escape only closed the select's list.
test('an Escape that closes the list stops at the select, and passes through once it is closed', async ({ page }) => {
  await gotoFixture(page, 'select');
  await page.evaluate(() => {
    window.escapesOnWindow = 0;
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') window.escapesOnWindow++;
    });
  });
  const escapesOnWindow = () => page.evaluate(() => window.escapesOnWindow);

  // Focus on the trigger.
  await trigger(page).click();
  await expect(page.locator('#content')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#content')).toBeHidden();
  expect(await escapesOnWindow()).toBe(0);

  // Focus on an option.
  await page.keyboard.press('Enter');
  await expect(page.locator('#content')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#content [role=option]:focus')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('#content')).toBeHidden();
  expect(await escapesOnWindow()).toBe(0);

  await page.keyboard.press('Escape');
  expect(await escapesOnWindow()).toBe(1);
});

test('clicking outside closes the list without changing the selection', async ({ page }) => {
  await gotoFixture(page, 'select');
  await trigger(page).click();
  await expect(page.locator('#content')).toBeVisible();
  await nextTick(page);
  await page.mouse.click(500, 400);
  await expect(page.locator('#content')).toBeHidden();
  await expect(page.locator('#model')).toHaveText('');
});

const requiredBorder = (page) => page.locator('#required-select').evaluate((el) => getComputedStyle(el).borderColor);

const negativeColor = (page) =>
  page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--negative)';
    document.body.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });

// checkValidity() fires the same invalid event as a submit attempt, but only
// the submit attempt makes the input :user-invalid.
test('a required select shows its error after a submit attempt, not after checkValidity()', async ({ page }) => {
  await gotoFixture(page, 'select');
  const requiredTrigger = trigger(page, '#required-select');
  const negative = await negativeColor(page);

  // The select reads the result of the invalid event in a `setTimeout(0)`, and this one runs after it.
  await page.locator('#required-form').evaluate((form) => {
    form.checkValidity();
    return new Promise((resolve) => setTimeout(resolve));
  });
  await expect(requiredTrigger).not.toHaveAttribute('aria-invalid');
  await expect(page.locator('#required-error')).toBeHidden();
  expect(await requiredBorder(page)).not.toBe(negative);

  await page.locator('#required-submit').click();
  await expect(requiredTrigger).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#required-error')).toBeVisible();
  await expect.poll(() => requiredBorder(page)).toBe(negative);
});

// Closing the list is the select's "edited and left", so an empty required
// select shows its error from then on, until the form is reset.
test('a required select shows its error once its list is closed empty, until the form is reset', async ({ page }) => {
  await gotoFixture(page, 'select');
  const requiredTrigger = trigger(page, '#required-select');
  const content = page.locator('#required-select [data-slot=select-content]');
  const negative = await negativeColor(page);

  await requiredTrigger.click();
  await expect(content).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(content).toBeHidden();
  await expect(requiredTrigger).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#required-error')).toBeVisible();
  // The trigger has focus again here, so this also checks that the invalid
  // border is not lost to the focus ring.
  await expect.poll(() => requiredBorder(page)).toBe(negative);

  await page.locator('#required-form').evaluate((form) => form.reset());
  await expect(requiredTrigger).not.toHaveAttribute('aria-invalid');
  await expect(page.locator('#required-error')).toBeHidden();

  await requiredTrigger.click();
  await expect(content).toBeVisible();
  await nextTick(page);
  await page.locator('#required-select [data-slot=select-option]').click();
  await expect(content).toBeHidden();
  await expect(requiredTrigger).toHaveText('Apple');
  await expect(requiredTrigger).not.toHaveAttribute('aria-invalid');
});

// The native input stays in normal flow. Positioned absolutely inside the
// unpositioned select it was placed against the page, where it stretched the
// document below the window and made the whole page scroll.
test('a select low in a scrolling form does not make the page scroll', async ({ page }) => {
  await gotoFixture(page, 'select-scroll');
  const pageScrolls = await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight);
  expect(pageScrolls).toBe(false);

  const select = await page.locator('#low-select').boundingBox();
  const input = await page.locator('#low-input').boundingBox();
  expect(input.x).toBeGreaterThanOrEqual(select.x);
  expect(input.y).toBeGreaterThanOrEqual(select.y);
  expect(input.x + input.width).toBeLessThanOrEqual(select.x + select.width);
  expect(input.y + input.height).toBeLessThanOrEqual(select.y + select.height);
});

// The browser focuses the first invalid control and scrolls it into view. The
// input sits inside the select, so the form's own scroller moves to the select
// and the window stays put.
test('a failed submit scrolls the form scroller to the select, not the window', async ({ page }) => {
  await gotoFixture(page, 'select-scroll');
  await page.evaluate(() => {
    document.getElementById('main').scrollTop = 0;
    document.getElementById('form').requestSubmit();
  });

  await expect(trigger(page, '#low-select')).toHaveAttribute('aria-invalid', 'true');
  // The window would scroll in the same pass that scrolls the form.
  await expect.poll(() => page.locator('#main').evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  const scroll = await page.evaluate(() => ({
    window: window.scrollY,
    main: document.getElementById('main').scrollTop,
    viewport: window.innerHeight,
  }));
  expect(scroll.window).toBe(0);
  expect(scroll.main).toBeGreaterThan(0);
  // The anchor is the 1px input at the select's top edge, so the top is what
  // every engine brings into view.
  const select = await page.locator('#low-select').boundingBox();
  expect(select.y).toBeGreaterThanOrEqual(0);
  expect(select.y).toBeLessThan(scroll.viewport);
});

// A select with many options used to refresh its trigger label once per
// option, from inside each option's effect, so mounting n options and every
// change of the bound value walked the n options n times. A refresh writes
// aria-selected on every option, and the fixture counts those writes, so the
// number of refreshes is that count divided by the 1,400 options. Only real
// Alpine shows the cost: its scheduler is what re-ran the effects.
const MANY_OPTIONS = 1400;
const refreshes = (page) => page.evaluate((count) => window.ariaSelectedWrites / count, MANY_OPTIONS);

test('mounting 1,400 options resolves the preselected label with a bounded number of refreshes', async ({ page }) => {
  await gotoFixture(page, 'select-many');
  await expect(trigger(page, '#many-select')).toHaveText('Customer 42');
  await expect(page.locator('#many-select [role=option][aria-selected=true]')).toHaveCount(1);
  expect(await refreshes(page)).toBeLessThan(10);
});

test('changing the bound value of a 1,400 option select refreshes the label once, not once per option', async ({ page }) => {
  await gotoFixture(page, 'select-many');
  await expect(trigger(page, '#many-select')).toHaveText('Customer 42');
  const before = await refreshes(page);

  await page.evaluate(() => (window.Alpine.$data(document.getElementById('many')).value = '7'));
  await expect(trigger(page, '#many-select')).toHaveText('Customer 7');
  await expect(page.locator('#many-select [role=option][aria-selected=true]')).toHaveAttribute('data-value', '7');
  expect((await refreshes(page)) - before).toBeLessThan(10);

  // The option's label is reactive too, and renaming the selected one has to
  // reach the trigger through the refresh the option schedules.
  await page.evaluate(() => (window.Alpine.$data(document.getElementById('many')).options[6].text = 'Renamed 7'));
  await expect(trigger(page, '#many-select')).toHaveText('Renamed 7');
});

// The hidden input keeps the bound value even when no option carries it, so
// the label of an option that is gone, or that the value no longer points at,
// must not stay on the trigger.
test('the trigger falls back to the placeholder when the selected option is removed or the value matches no option', async ({ page }) => {
  await gotoFixture(page, 'select-many');
  const many = trigger(page, '#many-select');
  const selectedOptions = page.locator('#many-select [role=option][aria-selected=true]');

  await page.evaluate(() => (window.Alpine.$data(document.getElementById('many')).value = '7'));
  await expect(many).toHaveText('Customer 7');

  await page.evaluate(() => window.Alpine.$data(document.getElementById('many')).options.splice(6, 1));
  await expect(many).toHaveText('Select');
  await expect(page.locator('#many-select [data-slot=select-input] > span')).toHaveClass(/text-muted-foreground/);
  await expect(selectedOptions).toHaveCount(0);

  await page.evaluate(() => (window.Alpine.$data(document.getElementById('many')).value = '42'));
  await expect(many).toHaveText('Customer 42');

  await page.evaluate(() => (window.Alpine.$data(document.getElementById('many')).value = 'nope'));
  await expect(many).toHaveText('Select');
  await expect(selectedOptions).toHaveCount(0);
});

// A custom action (x-h-select-action) is a consumer button below the options.
// Clicking it must not count as an outside click, and once it loads the last
// page the fixture removes it with x-if.
test('a custom action loads more options and keeps the list open', async ({ page }) => {
  await gotoFixture(page, 'select-action');
  await trigger(page).click();
  await expect(page.locator('#content')).toBeVisible();
  // Once the outside click listener is attached, so the action's click is one it could catch.
  await nextTick(page);
  await expect(page.locator('#content [role=option]')).toHaveCount(3);

  await page.locator('#content [data-slot=select-action]').click();
  await expect(page.locator('#content [role=option]')).toHaveCount(6);
  await expect(page.locator('#content')).toBeVisible();
  await expect(page.locator('#content [data-slot=select-action]')).toHaveCount(0);

  await page.mouse.click(500, 400);
  await expect(page.locator('#content')).toBeHidden();
  await expect(page.locator('#model')).toHaveText('');
});

test('the arrow keys reach the custom action after the last option, and its removal hands focus to the list', async ({ page }) => {
  await gotoFixture(page, 'select-action');
  await trigger(page).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#content')).toBeVisible();

  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#content [data-slot=select-action]:focus')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#content [role=option]:focus')).toHaveText('Item 1');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');

  await expect(page.locator('#content [role=option]')).toHaveCount(6);
  await expect(page.locator('#content')).toBeVisible();
  await expect(page.locator('#content [data-slot=select-action]')).toHaveCount(0);
  const focusIsList = await page.evaluate(() => document.activeElement.getAttribute('role') === 'listbox');
  expect(focusIsList).toBe(true);

  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#content [role=option]:focus')).toHaveText('Item 6');
  await page.keyboard.press('Escape');
  await expect(page.locator('#content')).toBeHidden();
  const focusIsTrigger = await page.evaluate(() => document.activeElement.getAttribute('data-slot') === 'select-input');
  expect(focusIsTrigger).toBe(true);
});

// The trigger comes after the popup in the DOM, and the popup stays rendered
// while it fades out. Only the browser's own Tab shows where focus ends up.
const openWithEnter = async (page, select, content) => {
  await trigger(page, select).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator(content)).toBeVisible();
};

test('Tab and Shift+Tab close the list and move to the control after or before the select', async ({ page }) => {
  await gotoFixture(page, 'select-tab');
  const leave = async (keys, target) => {
    await openWithEnter(page, '#select', '#content');
    for (const key of keys) await page.keyboard.press(key);
    await expect(page.locator(target)).toBeFocused();
    await expect(page.locator('#content')).toBeHidden();
  };

  // From the trigger.
  await leave(['Tab'], '#after');
  await leave(['Shift+Tab'], '#before');
  // From an option, which stays the tab stop of the list from here on.
  await leave(['ArrowDown', 'Tab'], '#after');
  await leave(['ArrowDown', 'Shift+Tab'], '#before');
  // From the trigger again, past the option that holds the stop.
  await leave(['Shift+Tab'], '#before');
  // From the action.
  await leave(['End', 'ArrowDown', 'Tab'], '#after');
  await leave(['End', 'ArrowDown', 'Shift+Tab'], '#before');

  // The list takes focus again on its next opening.
  await openWithEnter(page, '#select', '#content');
  await page.keyboard.press('Home');
  await expect(page.locator('#opt-apple')).toBeFocused();
});

test('Tab and Shift+Tab leave a select from its search field', async ({ page }) => {
  await gotoFixture(page, 'select-tab');
  const search = page.locator('#search-select [data-slot=select-search-input]');

  await openWithEnter(page, '#search-select', '#search-content');
  await expect(search).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#search-after')).toBeFocused();
  await expect(page.locator('#search-content')).toBeHidden();

  await openWithEnter(page, '#search-select', '#search-content');
  await expect(search).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#search-before')).toBeFocused();
  await expect(page.locator('#search-content')).toBeHidden();

  // From an option, with the search field before it in the popup.
  await openWithEnter(page, '#search-select', '#search-content');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#search-content [role=option]:focus')).toHaveCount(1);
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#search-before')).toBeFocused();
});

// A paste, a drop, dictation and an input method's commit put text in the
// search without a key being released. insertText is such an insertion, a
// composition in Firefox. A letter typed on an option goes to the search,
// which only the browser shows.
test('the search filters on text inserted without a key and on a letter typed on an option', async ({ page }) => {
  await gotoFixture(page, 'select-tab');
  const search = page.locator('#search-select [data-slot=select-search-input]');
  const visibleOptions = page.locator('#search-content [role=option]').filter({ visible: true });

  await openWithEnter(page, '#search-select', '#search-content');
  await expect(search).toBeFocused();
  await page.keyboard.insertText('le');
  await expect(search).toHaveValue('le');
  await expect(visibleOptions).toHaveText(['Leek']);

  await search.fill('');
  await expect(visibleOptions).toHaveText(['Carrot', 'Leek']);
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#search-content [role=option]:focus')).toHaveText('Carrot');
  await page.keyboard.press('c');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('c');
  await expect(visibleOptions).toHaveText(['Carrot']);
});

test('Space on the trigger closes an open list', async ({ page }) => {
  await gotoFixture(page, 'select-tab');
  await openWithEnter(page, '#select', '#content');
  await page.keyboard.press('Space');
  await expect(page.locator('#content')).toBeHidden();
  await expect(trigger(page)).toBeFocused();
});

// The click that closes the list has already moved focus to what was clicked.
test('a click on another field while the list is open leaves focus in that field', async ({ page }) => {
  await gotoFixture(page, 'select-tab');
  await trigger(page).click();
  await expect(page.locator('#content')).toBeVisible();
  await nextTick(page);

  await page.locator('#after').click();
  await expect(page.locator('#content')).toBeHidden();
  await page.keyboard.type('abc');
  await expect(page.locator('#after')).toHaveValue('abc');

  // A pick still hands focus back to the trigger.
  await trigger(page).click();
  await expect(page.locator('#content')).toBeVisible();
  await nextTick(page);
  await page.locator('#opt-banana').click();
  await expect(page.locator('#content')).toBeHidden();
  await expect(page.locator('#model')).toHaveText('banana');
  await expect(trigger(page)).toBeFocused();
});

// A busy action drops its highlight, which is also its only focus indicator,
// so an action that holds keyboard focus has to keep it.
test('a busy action keeps its highlight under keyboard focus and drops it after a mouse click', async ({ page }) => {
  const background = () => page.locator('#action').evaluate((el) => getComputedStyle(el).backgroundColor);
  const transparent = 'rgba(0, 0, 0, 0)';

  await gotoFixture(page, 'select-tab');
  await openWithEnter(page, '#select', '#content');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#action')).toBeFocused();
  const highlight = await background();
  expect(highlight).not.toBe(transparent);
  await page.keyboard.press('Enter');
  await expect(page.locator('#action')).toHaveAttribute('aria-busy', 'true');
  expect(await background()).toBe(highlight);

  await gotoFixture(page, 'select-tab');
  await trigger(page).click();
  await expect(page.locator('#content')).toBeVisible();
  await page.locator('#action').click();
  await expect(page.locator('#action')).toHaveAttribute('aria-busy', 'true');
  // Off the action, so its hover color is not what is read.
  await page.mouse.move(600, 500);
  await expect.poll(background).toBe(transparent);
});

// The spinner's own color is the color of that highlight, so in an action it
// has to follow the text instead.
test('the spinner of a busy action under keyboard focus has the color of its text', async ({ page }) => {
  await gotoFixture(page, 'select-tab');
  await openWithEnter(page, '#select', '#content');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#action')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#action-spinner')).toBeVisible();
  await animationsDone(page);

  const action = await page.locator('#action').evaluate((el) => {
    const style = getComputedStyle(el);
    return { color: style.color, background: style.backgroundColor };
  });
  const spinner = await page.locator('#action-spinner').evaluate((el) => {
    const style = getComputedStyle(el);
    return { side: style.borderRightColor, top: style.borderTopColor };
  });
  expect(spinner.side).toBe(action.color);
  expect(spinner.side).not.toBe(action.background);
  expect(spinner.top).toBe('rgba(0, 0, 0, 0)');
});

test('the arrow keys walk a list swapped in by x-if', async ({ page }) => {
  await gotoFixture(page, 'select-tab');
  await openWithEnter(page, '#swap-select', '#swap-content');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#swap-content [role=option]:focus')).toHaveText('Oats');
  await page.keyboard.press('Escape');
  await expect(page.locator('#swap-content')).toBeHidden();

  await page.locator('#swap').click();
  await expect(page.locator('#swap-content [role=option]')).toHaveCount(2);
  await openWithEnter(page, '#swap-select', '#swap-content');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#swap-content [role=option]:focus')).toHaveText('Rye');
});

// x-html sets up the markup it inserts inside its own effect. A select that
// subscribed that effect to its label made x-html insert a new select each time
// the label resolved, so the page froze.
test('a select inserted by x-html renders once and stays usable', async ({ page }) => {
  await gotoFixture(page, 'select-html');
  await expect(trigger(page)).toHaveText('Banana');
  expect(await page.evaluate(() => window.renderCount())).toBe(1);

  await trigger(page).click();
  await expect(page.locator('#select [data-slot=select-content]')).toBeVisible();
  await nextTick(page);
  await page.locator('#select [data-slot=select-option][data-value=apple]').click();

  await expect(page.locator('#model')).toHaveText('apple');
  await expect(trigger(page)).toHaveText('Apple');
  expect(await page.evaluate(() => window.renderCount())).toBe(1);
});
