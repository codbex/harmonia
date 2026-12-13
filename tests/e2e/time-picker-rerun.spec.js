import { expect, test } from '@playwright/test';
import { gotoFixture, nextTick } from './helpers.js';

// A configuration read again while the popup is open must not open it a second
// time, and must not take back what the picker took from its value. One that
// changes must be followed by the input and the popup. Only real Alpine re-runs
// the effects, which the unit suite cannot see.

test.beforeEach(async ({ page }) => {
  await gotoFixture(page, 'time-picker-rerun');
});

const input = (page, id) => page.locator(`#${id} [data-slot=time-picker-input]`);
const popup = (page, id) => page.locator(`#${id} [data-slot=time-picker-popup]`);

for (const id of ['seconds-set', 'seconds-unset']) {
  test(`${id}: a configuration read again while the popup is open keeps its lists and its next opening`, async ({ page }) => {
    await input(page, id).click();
    await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
    const minutes = popup(page, id).locator('[data-type=minutes]');
    await minutes.evaluate((list) => (list.scrollTop = 0));
    await page.evaluate(() => window.Alpine.$data(document.body).tick++);
    // The configuration is read again, and the lists redrawn, in Alpine's effects.
    await nextTick(page);
    // The lists stay where the user scrolled them.
    expect(await minutes.evaluate((list) => list.scrollTop)).toBe(0);

    await page.keyboard.press('Escape');
    await expect(popup(page, id)).toBeHidden();
    // A scroll of the page after the close must not reach the closed popup. A popup still
    // following the page would be placed, and shown, before the frame after the scroll.
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          window.addEventListener('scroll', () => requestAnimationFrame(resolve), { once: true });
          window.scrollBy(0, 40);
        })
    );
    await expect(popup(page, id)).toHaveClass(/opacity-0/);
    await page.evaluate(() => window.scrollTo(0, 0));

    // The next opening moves focus into the popup again.
    await input(page, id).click();
    await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
  });
}

// A picker that does not set `seconds` takes it from its value, and a
// configuration read again must not take that back.
test('a configuration read again keeps the seconds taken from the value', async ({ page }) => {
  const id = 'seconds-kept';
  await expect(input(page, id)).toHaveValue('01:33:20 PM');
  await page.evaluate(() => window.Alpine.$data(document.body).tick++);
  await nextTick(page);
  await expect(input(page, id)).toHaveValue('01:33:20 PM');

  await input(page, id).click();
  await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
  await expect(popup(page, id).locator('[data-type=seconds]')).toBeVisible();
  // A pick still writes the seconds. 09 in the afternoon is 21.
  await popup(page, id).locator('[data-type=hours] [role=option]').nth(9).click();
  expect(await page.evaluate(() => window.Alpine.$data(document.querySelector('#seconds-kept')).stamp)).toBe('21:33:20');
  await expect(input(page, id)).toHaveValue('09:33:20 PM');
});

test('a value with seconds that arrives after load is shown with them', async ({ page }) => {
  await expect(input(page, 'seconds-late')).toHaveValue('');
  await page.evaluate(() => (window.Alpine.$data(document.querySelector('#seconds-late')).late = '13:33:20'));
  await expect(input(page, 'seconds-late')).toHaveValue('01:33:20 PM');
});

const selected = (page, id, type) => popup(page, id).locator(`[data-type=${type}] [aria-selected=true]`);

// Without x-model the input is the only place the time is kept, and its value
// is the text shown. The picker keeps the 24-hour value itself, so the input
// and the popup show the same time on a clock that changes.
test('a picker without x-model follows a bound clock', async ({ page }) => {
  const id = 'unbound';
  const set12Hour = (on) => page.evaluate((on) => (window.Alpine.$data(document.querySelector('#unbound')).h12 = on), on);
  await expect(input(page, id)).toHaveValue('13:33');
  await set12Hour(true);
  await expect(input(page, id)).toHaveValue('01:33 PM');

  await input(page, id).click();
  await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
  await expect(selected(page, id, 'hours')).toHaveText('01');
  await expect(selected(page, id, 'period')).toHaveText('PM');

  // Back on 24 hours while the popup is open.
  await set12Hour(false);
  await expect(input(page, id)).toHaveValue('13:33');
  await expect(selected(page, id, 'hours')).toHaveText('13');
  // A pick is written on the new clock. With the hour left at 01 it would write 01:40, a time in the night.
  await popup(page, id).locator('[data-type=minutes] [role=option]').nth(40).click();
  await expect(input(page, id)).toHaveValue('13:40');
});

// A bound `:value` that changes fires no event. The picker sees the write to its
// input, shows the time on its clock and selects it in the popup.
test('a picker without x-model follows a bound value', async ({ page }) => {
  const id = 'bound-value';
  const data = (change) => page.evaluate(`(${change})(window.Alpine.$data(document.querySelector('#bound-value')))`);
  await expect(input(page, id)).toHaveValue('01:33 PM');
  await data((scope) => (scope.at.time = '15:00'));
  await expect(input(page, id)).toHaveValue('03:00 PM');

  // The same time bound again. Alpine writes it to the input once more, which must not leave it there as written.
  await data((scope) => (scope.at = { time: '15:00' }));
  // Alpine writes the value in its effects, and the picker follows it a microtask later.
  await nextTick(page);
  await expect(input(page, id)).toHaveValue('03:00 PM');

  await input(page, id).click();
  await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
  await expect(selected(page, id, 'hours')).toHaveText('03');
  await expect(selected(page, id, 'minutes')).toHaveText('00');

  // A time picked after that stays when the clock changes. Were the bound value
  // written again for the new clock, it would take the place of the pick.
  await popup(page, id).locator('[data-type=hours] [role=option]').nth(9).click();
  await expect(input(page, id)).toHaveValue('09:00 PM');
  await data((scope) => (scope.h12 = false));
  await expect(input(page, id)).toHaveValue('21:00');
});

// The input shows `:00` for a value without seconds, so the popup must select
// it too. Left without a second, it keeps OK disabled and writes no pick.
test('seconds switched on later are selected in the popup', async ({ page }) => {
  const id = 'seconds-on';
  await page.evaluate(() => (window.Alpine.$data(document.querySelector('#seconds-on')).secs = true));
  await expect(input(page, id)).toHaveValue('01:33:00 PM');

  await input(page, id).click();
  await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
  await expect(selected(page, id, 'seconds')).toHaveText('00');
  await expect(popup(page, id).locator('button[data-action=close]')).toBeEnabled();
  // 02 in the afternoon is 14.
  await popup(page, id).locator('[data-type=hours] [role=option]').nth(2).click();
  expect(await page.evaluate(() => window.Alpine.$data(document.querySelector('#seconds-on')).plain)).toBe('14:33:00');
  await expect(input(page, id)).toHaveValue('02:33:00 PM');
});

// A redraw for a new clock hides the hours the clock no longer has, and one for
// seconds switched off hides their column. An option with focus that is hidden
// drops focus to the page, where Esc no longer reaches the popup.
test('a redraw that hides the focused option moves focus to the first column', async ({ page }) => {
  const id = 'redraw';
  const data = (change) => page.evaluate(`(${change})(window.Alpine.$data(document.querySelector('#redraw')))`);
  const focused = popup(page, id).locator('[role=option]:focus');
  await input(page, id).click();
  await expect(focused).toHaveText('13');

  // 13 is no hour of a 12-hour clock.
  await data((scope) => (scope.h12 = true));
  await expect(input(page, id)).toHaveValue('01:33:20 PM');
  await expect(focused).toHaveText('01');

  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(focused).toHaveText('20');
  await data((scope) => (scope.secs = false));
  await expect(popup(page, id).locator('[data-type=seconds]')).toBeHidden();
  await expect(focused).toHaveText('01');

  // The popup still has the keyboard.
  await page.keyboard.press('Escape');
  await expect(popup(page, id)).toBeHidden();
  await expect(input(page, id)).toBeFocused();
});

// A reset writes the input's default value, the 24-hour `value` attribute, over
// the text shown. Only a browser does that, so the unit suite cannot see it.
test('a form reset shows the value of a picker without x-model on its clock', async ({ page }) => {
  const id = 'reset';
  await expect(input(page, id)).toHaveValue('01:33 PM');
  await input(page, id).click();
  await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
  // 09 in the afternoon.
  await popup(page, id).locator('[data-type=hours] [role=option]').nth(9).click();
  await expect(input(page, id)).toHaveValue('09:33 PM');
  await page.keyboard.press('Escape');
  await expect(popup(page, id)).toBeHidden();

  await page.locator('#reset button[type=reset]').click();
  await expect(input(page, id)).toHaveValue('01:33 PM');
  // The popup selects the reset time, not the one picked before.
  await input(page, id).click();
  await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
  await expect(selected(page, id, 'hours')).toHaveText('01');
});
