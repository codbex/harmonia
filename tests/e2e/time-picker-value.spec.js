import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

// What a time picker makes of a value it did not write itself: the text a
// browser restores into its input after a reload, and a model that holds no
// time. Only a browser restores fields, and only real Alpine reads the model.

const input = (page, id) => page.locator(`#${id} [data-slot=time-picker-input]`);
const popup = (page, id) => page.locator(`#${id} [data-slot=time-picker-popup]`);
const selected = (page, id, type) => popup(page, id).locator(`[data-type=${type}] [aria-selected=true]`);
// What the form sends for the picker, as the browser collects it.
const sent = (page, name) => page.evaluate((name) => new FormData(document.querySelector('#form')).get(name), name);

// Firefox writes the text an input showed back into it when the page is
// reloaded, before Alpine starts. The picker must read that text back into its
// time, not take it for a 24-hour value. A browser that restores nothing shows
// the `value` attribute again, which is right too.
for (const { id, start, picked, pickedValue, startValue } of [
  { id: 'restored', start: '01:33 PM', picked: '09:33 PM', pickedValue: '21:33', startValue: '13:33' },
  { id: 'restored-first', start: '午後 01:33:20', picked: '午後 09:33:20', pickedValue: '21:33:20', startValue: '13:33:20' },
]) {
  test(`${id}: a reload keeps the time of a 12-hour picker without x-model`, async ({ page, browserName }) => {
    // The test server sends `Cache-Control: no-store`, and a browser restores no fields of such a page.
    // The fixture is served without that header here, as a page of an application usually is.
    await page.route('**/time-picker-value.html', async (route) => {
      const response = await route.fetch();
      const headers = response.headers();
      delete headers['cache-control'];
      await route.fulfill({ response, headers });
    });
    await gotoFixture(page, 'time-picker-value');
    await expect(input(page, id)).toHaveValue(start);
    await input(page, id).click();
    await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
    await popup(page, id).locator('[data-type=hours] [role=option]', { hasText: '09' }).click();
    await expect(input(page, id)).toHaveValue(picked);
    await page.keyboard.press('Escape');
    await expect(popup(page, id)).toBeHidden();

    await page.reload();
    await page.waitForFunction(() => window.Alpine && window.Harmonia);
    await page.waitForSelector('[data-slot=time-picker-popup]', { state: 'attached' });

    const text = await input(page, id).inputValue();
    expect([picked, start]).toContain(text);
    // Firefox is the browser known to restore the text, so there the test must see the picked time.
    if (browserName === 'firefox') expect(text).toBe(picked);
    const restored = text === picked;
    expect(await sent(page, id)).toBe(restored ? pickedValue : startValue);

    await input(page, id).click();
    await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
    await expect(selected(page, id, 'hours')).toHaveText(restored ? '09' : '01');
    await expect(selected(page, id, 'minutes')).toHaveText('33');
  });
}

test('a model that holds no time leaves the picker empty and is reported once', async ({ page }) => {
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await gotoFixture(page, 'time-picker-value');
  const id = 'not-a-time';
  const setText = (text) => page.evaluate((text) => (window.Alpine.$data(document.querySelector('#not-a-time')).text = text), text);

  await expect(input(page, id)).toHaveValue('');
  await expect.poll(() => errors).toEqual(['x-h-time-picker-input: value is not a valid time - abc']);

  await input(page, id).click();
  await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
  await expect(popup(page, id).locator('[aria-selected=true]')).toHaveCount(0);
  await expect(popup(page, id).locator('button[data-action=close]')).toBeDisabled();
  await page.keyboard.press('Escape');

  // A time is shown again, and a value that is no time after it is reported again.
  await setText('13:33');
  await expect(input(page, id)).toHaveValue('01:33 PM');
  await setText('25:99');
  await expect(input(page, id)).toHaveValue('');
  await expect.poll(() => errors).toEqual(['x-h-time-picker-input: value is not a valid time - abc', 'x-h-time-picker-input: value is not a valid time - 25:99']);
});
