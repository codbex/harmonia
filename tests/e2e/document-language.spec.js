import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

// Each place the fixture formats for the page language: the element, how its text is read, and its text in each language.
// `value` reads an input's value, `text` the element's own text.
const formats = [
  { name: 'date picker', find: '#date input', read: 'value', en: '6/19/2026', de: '19.6.2026' },
  { name: 'month picker', find: '#month input', read: 'value', en: 'June 2026', de: 'Juni 2026' },
  { name: 'time picker', find: '#time input', read: 'value', en: '02:30 PM', de: '14:30' },
  { name: 'date format directive', find: '#format', read: 'text', en: '6/19/2026', de: '19.6.2026' },
  { name: 'date format magic', find: '#magic', read: 'text', en: '6/19/2026', de: '19.6.2026' },
  { name: 'file size', find: '#size', read: 'text', en: '2.3 MB', de: '2,3 MB' },
  { name: 'chart data label', find: '#chart [data-slot=chart-label]', read: 'text', en: '1,234.5', de: '1.234,5' },
];

async function expectFormat(target, read, expected) {
  if (read === 'value') await expect(target).toHaveValue(expected);
  else await expect(target).toHaveText(expected);
}

test.beforeEach(async ({ page }) => {
  await gotoFixture(page, 'document-language');
});

for (const format of formats) {
  test(`the ${format.name} follows a change of <html lang>`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));

    const target = page.locator(format.find);
    await expectFormat(target, format.read, format.en);
    await page.locator('#de').click();
    await expectFormat(target, format.read, format.de);
    await page.locator('#en').click();
    await expectFormat(target, format.read, format.en);
    expect(errors).toEqual([]);
  });
}
