import { expect, test } from '@playwright/test';
import { gotoFixture } from './helpers.js';

// Each label the fixture binds to the page language: the element that shows it, found by its English label,
// and its text in each language. `attr` is the attribute that carries the text, `text` for the element's own
// text, or `value` for an input's value.
const labels = [
  { name: 'date picker nav button', find: '#date button[aria-label="Back a month"]', attr: 'aria-label', en: 'Back a month', bg: 'Предишен месец' },
  { name: 'date picker year toggle', find: '#date button[aria-label$=", pick a year"]', attr: 'aria-label', en: /, pick a year$/, bg: /, изберете година$/ },
  { name: 'datetime picker nav button', find: '#datetime button[aria-label="Forward a month"]', attr: 'aria-label', en: 'Forward a month', bg: 'Следващ месец' },
  { name: 'datetime picker Now button', find: '#datetime button:text-is("Right now")', attr: 'text', en: 'Right now', bg: 'Сега' },
  { name: 'datetime picker hour segment', find: '#datetime [data-part=hour]', attr: 'aria-label', en: 'Hours', bg: 'Часове' },
  { name: 'week picker shown value', find: '#week input', attr: 'value', en: 'Week 24, 2026', bg: 'Седмица 24, 2026' },
  { name: 'time picker OK button', find: '#time button[data-action=close]', attr: 'text', en: 'Done', bg: 'Готово' },
  { name: 'number input step button', find: '#number [data-slot=step-up-trigger]', attr: 'aria-label', en: 'More', bg: 'Повече' },
  { name: 'rating value text', find: '#rating [data-slot=rating]', attr: 'aria-valuetext', en: '3 of 5', bg: '3 от 5' },
  { name: 'select search', find: '#select [data-slot=select-search-input]', attr: 'aria-label', en: 'Find a fruit', bg: 'Намери плод' },
  { name: 'carousel slide', find: '#carousel [data-slot=carousel-item]:first-child', attr: 'aria-label', en: 'Picture 1', bg: 'Снимка 1' },
];

async function expectLabel(target, attr, expected) {
  if (attr === 'text') await expect(target).toHaveText(expected);
  else if (attr === 'value') await expect(target).toHaveValue(expected);
  else await expect(target).toHaveAttribute(attr, expected);
}

test.beforeEach(async ({ page }) => {
  await gotoFixture(page, 'bound-labels');
});

for (const label of labels) {
  test(`the ${label.name} follows its bound label when the language switches`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));

    // Marked once, so the same element is checked in both languages.
    await page.locator(label.find).evaluate((el) => el.setAttribute('data-probe', ''));
    const target = page.locator('[data-probe]');
    await expectLabel(target, label.attr, label.en);
    await page.locator('#switch').click();
    await expectLabel(target, label.attr, label.bg);
    await page.locator('#switch').click();
    await expectLabel(target, label.attr, label.en);
    expect(errors).toEqual([]);
  });
}
