import { expect, test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { animationsDone, gotoFixture } from './helpers.js';

// A drag event carrying real files, built in the page, as the browser hands a drop from the file manager.
async function dragFiles(page, selector, type, files) {
  const dataTransfer = await page.evaluateHandle((list) => {
    const transfer = new DataTransfer();
    for (const [name, mime] of list) transfer.items.add(new File(['x'], name, { type: mime }));
    return transfer;
  }, files);
  await page.dispatchEvent(selector, type, { dataTransfer });
}

const names = (page, selector) => page.locator(selector).evaluate((input) => Array.from(input.files).map((file) => file.name));

const primaryColor = (page) =>
  page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--primary)';
    document.body.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });

const activeId = (page) => page.evaluate(() => document.activeElement?.id);

test('a drop puts the files that fit into the input, shows them and submits them', async ({ page }) => {
  await gotoFixture(page, 'file-upload');
  await page.evaluate(() => {
    window.changes = 0;
    document.getElementById('contracts-input').addEventListener('change', () => window.changes++);
  });

  await dragFiles(page, '#contracts', 'drop', [
    ['lease.pdf', 'application/pdf'],
    ['site.png', 'image/png'],
    ['notes.txt', 'text/plain'],
  ]);

  expect(await names(page, '#contracts-input')).toEqual(['lease.pdf', 'site.png']);
  expect(await page.evaluate(() => window.changes)).toBe(1);
  // A drop zone shows no tags, the page lists the files of its model.
  await expect(page.locator('#contracts li')).toHaveText(['lease.pdf', 'site.png']);
  const submitted = await page.evaluate(() => new FormData(document.getElementById('contracts-form')).getAll('contracts').map((file) => file.name));
  expect(submitted).toEqual(['lease.pdf', 'site.png']);
});

test('a drop replaces the chosen files, or adds to them with data-selection="append"', async ({ page }) => {
  await gotoFixture(page, 'file-upload');

  await dragFiles(page, '#contracts', 'drop', [['a.pdf', 'application/pdf']]);
  await dragFiles(page, '#contracts', 'drop', [['b.pdf', 'application/pdf']]);
  expect(await names(page, '#contracts-input')).toEqual(['b.pdf']);

  await dragFiles(page, '#photos', 'drop', [['one.jpg', 'image/jpeg']]);
  await dragFiles(page, '#photos', 'drop', [
    ['two.jpg', 'image/jpeg'],
    ['three.jpg', 'image/jpeg'],
  ]);
  expect(await names(page, '#photos-input')).toEqual(['one.jpg', 'two.jpg', 'three.jpg']);
});

test('an input without multiple keeps the first dropped file', async ({ page }) => {
  await gotoFixture(page, 'file-upload');
  await dragFiles(page, '#bare', 'drop', [
    ['first.csv', 'text/csv'],
    ['second.csv', 'text/csv'],
  ]);
  expect(await names(page, '#bare-input')).toEqual(['first.csv']);
});

// The tint comes from a data attribute the CSS reads, so only real CSS shows it.
test('the zone is tinted while files are dragged over it, across its children', async ({ page }) => {
  await gotoFixture(page, 'file-upload');
  const primary = await primaryColor(page);
  const border = () => page.locator('#contracts').evaluate((el) => getComputedStyle(el).borderTopColor);
  const background = () => page.locator('#contracts').evaluate((el) => getComputedStyle(el).backgroundColor);
  // The zone's colors transition in once the directive has styled it.
  await animationsDone(page.locator('#contracts'));
  const idle = await background();
  expect(await border()).not.toBe(primary);

  const file = [['a.pdf', 'application/pdf']];
  await dragFiles(page, '#contracts', 'dragenter', file);
  await dragFiles(page, '#contracts-text', 'dragenter', file);
  await dragFiles(page, '#contracts', 'dragleave', file);
  await expect.poll(border).toBe(primary);
  await expect.poll(background).not.toBe(idle);

  await dragFiles(page, '#contracts-text', 'dragleave', file);
  await expect.poll(background).toBe(idle);
  await expect.poll(border).not.toBe(primary);
});

test('a drop zone without a trigger rings itself while its input has keyboard focus', async ({ page }) => {
  await gotoFixture(page, 'file-upload');
  await page.locator('#photos-input').focus();
  await page.keyboard.press('Tab');
  expect(await activeId(page)).toBe('bare-input');
  await expect.poll(() => page.locator('#bare').evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe('none');
});

test('the trigger is the tab stop of the upload, not its input', async ({ page }) => {
  await gotoFixture(page, 'file-upload');
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  expect(await activeId(page)).toBe('resume-trigger');
  await page.keyboard.press('Tab');
  expect(await activeId(page)).toBe('resume-submit');
});

// Firefox stops focusing a control that lost focus while it was still being focused.
test('every failed submit moves focus to the trigger', async ({ page }) => {
  await gotoFixture(page, 'file-upload');
  for (let attempt = 1; attempt <= 3; attempt++) {
    await page.locator('#resume-submit').focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => activeId(page), `attempt ${attempt}`).toBe('resume-trigger');
  }
});

test('a disabled upload disables its trigger and dims it once', async ({ page }) => {
  await gotoFixture(page, 'file-upload');
  await page.locator('#contracts-input').evaluate((input) => (input.disabled = true));
  await expect(page.locator('#contracts-trigger')).toBeDisabled();
  await expect.poll(async () => Number(await page.locator('#contracts').evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(1);
  // A trigger dimmed a second time would fade out through its own transition.
  await animationsDone(page.locator('#contracts-trigger'));
  expect(await page.locator('#contracts-trigger').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');

  await page.locator('#contracts-input').evaluate((input) => (input.disabled = false));
  await expect(page.locator('#contracts-trigger')).toBeEnabled();
});

// The options of a select are not native controls, and a click on one must not reach the picker.
test('a select inside the zone picks an option without opening the picker', async ({ page }) => {
  await gotoFixture(page, 'file-upload');
  let choosers = 0;
  page.on('filechooser', () => choosers++);
  await page.locator('#sorted [role=combobox]').click();
  await page.getByRole('option', { name: 'Receipt' }).click();
  await expect(page.locator('#sorted-kind')).toHaveValue('receipt');

  // Choosers arrive in order, so one the option opened is counted before the one the zone's text opens.
  const chooser = page.waitForEvent('filechooser');
  await page.locator('#sorted-text').click();
  await chooser;
  expect(choosers).toBe(1);
});

// The attach button's input sits in the composer's input group, hidden behind the button.
test('a click beside the attach button focuses the text area of the composer', async ({ page }) => {
  await gotoFixture(page, 'file-upload');
  await page.locator('#composer-count').click();
  expect(await activeId(page)).toBe('composer-text');
});

// The picker opens on a click on the hidden input, which bubbles up to the addon around the button.
test('the attach button keeps focus while it opens the picker', async ({ page }) => {
  // Before the page loads. Playwright starts catching file choosers when the first listener is
  // added and does not wait for that, so a key sent right after it can open a picker nobody sees.
  const chooser = page.waitForEvent('filechooser');
  await gotoFixture(page, 'file-upload');
  await page.locator('#composer-trigger').focus();
  await page.keyboard.press('Enter');
  await chooser;
  expect(await activeId(page)).toBe('composer-trigger');
});

// A 1x1 PNG, so a preview has an image to load.
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const image = (name, buffer = png) => ({ name, mimeType: 'image/png', buffer });
const pdf = (name) => ({ name, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });

const rows = (page) => page.locator('#gallery [data-slot=list-item]');
const modelNames = (page) => page.evaluate(() => window.Alpine.$data(document.getElementById('gallery')).files.map((file) => file.name));
const submitted = (page) => page.evaluate(() => new FormData(document.getElementById('gallery-form')).getAll('gallery').map((file) => file.name));

test('picks add to the bound list and submit with the form', async ({ page }) => {
  await gotoFixture(page, 'file-upload');
  const input = page.locator('#gallery-input');
  await input.setInputFiles([image('site.png')]);
  await input.setInputFiles([pdf('plan.pdf')]);

  await expect(rows(page)).toHaveCount(2);
  expect(await rows(page).evaluateAll((items) => items.map((item) => item.dataset.name))).toEqual(['site.png', 'plan.pdf']);
  expect(await names(page, '#gallery-input')).toEqual(['site.png', 'plan.pdf']);
  // x-model on the host also hears the input's own input event, which carries a path, not files.
  expect(await modelNames(page)).toEqual(['site.png', 'plan.pdf']);
  expect(await submitted(page)).toEqual(['site.png', 'plan.pdf']);
  await expect(rows(page).first().locator('.size')).toHaveText(`${png.length} bytes`);
});

test('a file picked again is skipped', async ({ page }, testInfo) => {
  await gotoFixture(page, 'file-upload');
  // A file on disk keeps its date, which a file built in memory would not.
  const path = testInfo.outputPath('site.png');
  writeFileSync(path, png);
  await page.locator('#gallery-input').setInputFiles(path);
  await page.locator('#gallery-input').setInputFiles(path);
  await expect(rows(page)).toHaveCount(1);
  expect(await names(page, '#gallery-input')).toEqual(['site.png']);
});

test('a remove button takes its file out, without a change and without opening the picker', async ({ page }) => {
  await gotoFixture(page, 'file-upload');
  let choosers = 0;
  page.on('filechooser', () => choosers++);
  await page.locator('#gallery-input').setInputFiles([image('site.png'), pdf('plan.pdf')]);
  await page.evaluate(() => {
    window.galleryChanges = 0;
    document.getElementById('gallery-input').addEventListener('change', () => window.galleryChanges++);
  });

  await page.getByRole('button', { name: 'Remove site.png' }).click();
  await expect(rows(page)).toHaveCount(1);
  expect(await names(page, '#gallery-input')).toEqual(['plan.pdf']);
  expect(await submitted(page)).toEqual(['plan.pdf']);
  expect(await page.evaluate(() => window.galleryChanges)).toBe(0);
  expect(choosers).toBe(0);

  // The zone's own text still opens it.
  await page.locator('#gallery-text').click();
  await expect.poll(() => choosers).toBe(1);
});

test('a splice of the model takes the file out of the input', async ({ page }) => {
  await gotoFixture(page, 'file-upload');
  await page.locator('#gallery-input').setInputFiles([image('a.png'), image('b.png')]);
  await page.evaluate(() => window.Alpine.$data(document.getElementById('gallery')).files.splice(0, 1));
  await expect(rows(page)).toHaveCount(1);
  expect(await names(page, '#gallery-input')).toEqual(['b.png']);
});

test('the limits keep the files that fit and report the others with a reason', async ({ page }) => {
  await gotoFixture(page, 'file-upload');
  await page.locator('#gallery-input').setInputFiles([image('large.png', Buffer.alloc(1001)), image('a.png'), image('b.png'), image('c.png'), image('d.png')]);
  expect(await names(page, '#gallery-input')).toEqual(['a.png', 'b.png', 'c.png']);
  await expect(page.locator('#gallery-refused li')).toHaveText(['large.png:size', 'd.png:count']);
});

test('a preview shows the image and frees it when its row goes', async ({ page }) => {
  await gotoFixture(page, 'file-upload');
  await page.locator('#gallery-input').setInputFiles([image('site.png')]);
  const preview = rows(page).first().locator('img');
  await expect(preview).toHaveAttribute('src', /^blob:/);
  await expect.poll(() => preview.evaluate((img) => img.complete && img.naturalWidth)).toBe(1);
  const url = await preview.getAttribute('src');

  await page.getByRole('button', { name: 'Remove site.png' }).click();
  await expect(rows(page)).toHaveCount(0);
  const read = await page.evaluate(
    (src) =>
      fetch(src).then(
        () => 'read',
        () => 'freed'
      ),
    url
  );
  expect(read).toBe('freed');
});

test('a form reset empties the bound list', async ({ page }) => {
  await gotoFixture(page, 'file-upload');
  await page.locator('#gallery-input').setInputFiles([image('site.png')]);
  await expect(rows(page)).toHaveCount(1);
  await page.locator('#gallery-reset').click();
  await expect(rows(page)).toHaveCount(0);
  expect(await modelNames(page)).toEqual([]);
});

// The reset event comes before the form empties its fields, and after a click on a reset button
// a microtask still runs before that.
test('a reset button puts the placeholder back in the tags', async ({ page }) => {
  await gotoFixture(page, 'file-upload');
  await page.locator('#cv-input').setInputFiles([pdf('resume.pdf')]);
  await expect(page.locator('#cv [data-file]')).toHaveText(['resume.pdf']);
  await page.locator('#cv-reset').click();
  await expect(page.locator('#cv [data-file]')).toHaveCount(0);
  await expect(page.locator('#cv [data-slot=file-input-placeholder]')).toBeAttached();
});
