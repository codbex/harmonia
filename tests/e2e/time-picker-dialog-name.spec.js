import { expect, test } from '@playwright/test';
import { gotoFixture, settle } from './helpers.js';

// The time picker's popup is a modal dialog named like the input that opens
// it. A dialog that points at the input itself is named after the input's
// value, so the name is checked with a time set too. The unit suite cannot see
// the name a browser computes, nor attributes that Alpine binds after load.
// `keeps` is the name the author wrote on the popup, which stays when closed.
const ROWS = [
  { id: 'for', name: 'Start time' },
  { id: 'plain', name: 'Plain label' },
  { id: 'two', name: 'First Second' },
  { id: 'field', name: 'Opens at' },
  { id: 'label', name: 'End time' },
  { id: 'labelledby', name: 'Reminder' },
  { id: 'none', name: 'Select time' },
  { id: 'popup-first', name: 'Popup first' },
  { id: 'own', name: 'Pick a start time', keeps: ['aria-label', 'Pick a start time'] },
  { id: 'own-by', name: 'Departure', keeps: ['aria-labelledby', 'departure-heading'] },
];

test.beforeEach(async ({ page }) => {
  await gotoFixture(page, 'time-picker-dialog-name');
});

const input = (page, id) => page.locator(`#${id} [data-slot=time-picker-input]`);
const popup = (page, id) => page.locator(`#${id} [data-slot=time-picker-popup]`);
const dialogNamed = (page, id, name) => page.locator(`#${id}`).getByRole('dialog', { name, exact: true });

async function open(page, id) {
  await input(page, id).click();
  await expect(popup(page, id)).toBeVisible();
  // Focus moves into the popup once it is placed, and Escape is handled there.
  await expect(popup(page, id).locator('[role=option]:focus')).toHaveCount(1);
  await settle(page);
}

async function close(page, id) {
  await page.keyboard.press('Escape');
  await expect(popup(page, id)).toBeHidden();
}

for (const { id, name, keeps = [] } of ROWS) {
  test(`${id}: the dialog is named "${name}" with and without a time`, async ({ page }) => {
    await open(page, id);
    await expect(dialogNamed(page, id, name)).toBeVisible();
    await close(page, id);

    await page.locator('#set-time').click();
    await expect(input(page, id)).toHaveValue('10:30 AM');
    await open(page, id);
    await expect(dialogNamed(page, id, name)).toBeVisible();
    await expect(page.getByRole('dialog', { name: '10:30 AM' })).toHaveCount(0);

    // Closed, the popup holds no name of the component's.
    await close(page, id);
    for (const attribute of ['aria-label', 'aria-labelledby']) {
      if (attribute === keeps[0]) await expect(popup(page, id)).toHaveAttribute(attribute, keeps[1]);
      else await expect(popup(page, id)).not.toHaveAttribute(attribute, /./);
    }
  });
}

test('an id and a for that arrive after load are followed on the next open', async ({ page }) => {
  await open(page, 'late-input');
  await expect(dialogNamed(page, 'late-input', 'Select time')).toBeVisible();
  await close(page, 'late-input');

  await page.locator('#late').click();
  await expect(input(page, 'late-input')).toHaveAttribute('id', 'late-input-id');
  await open(page, 'late-input');
  await expect(dialogNamed(page, 'late-input', 'Late label')).toBeVisible();
});

// Nothing is added to the page or removed from it here, on a clock that writes nothing into the popup either.
// Firefox then keeps the list of the input's labels it had on the first open, and WebKit does when it is the id that arrived.
for (const [id, button, name] of [
  ['late-for', '#late', 'Late for'],
  ['late-id', '#fill-id', 'Late id'],
]) {
  test(`${id}: a for or an id that arrives alone is followed on the next open`, async ({ page }) => {
    await open(page, id);
    await expect(dialogNamed(page, id, 'Select time')).toBeVisible();
    await close(page, id);

    await page.locator(button).click();
    await open(page, id);
    await expect(dialogNamed(page, id, name)).toBeVisible();
  });
}

test('a label bound on the input is followed on the next open', async ({ page }) => {
  await open(page, 'bound-label');
  await expect(dialogNamed(page, 'bound-label', 'Alarm')).toBeVisible();
  await close(page, 'bound-label');

  await page.locator('#late').click();
  await expect(input(page, 'bound-label')).toHaveAttribute('aria-label', 'Wake up');
  await open(page, 'bound-label');
  await expect(dialogNamed(page, 'bound-label', 'Wake up')).toBeVisible();
});

test('a name that reaches the popup after it was open once takes over', async ({ page }) => {
  await open(page, 'own-late');
  await expect(dialogNamed(page, 'own-late', 'Check-out')).toBeVisible();
  await close(page, 'own-late');

  await page.locator('#late').click();
  await expect(popup(page, 'own-late')).toHaveAttribute('aria-label', 'Late popup name');
  await open(page, 'own-late');
  await expect(dialogNamed(page, 'own-late', 'Late popup name')).toBeVisible();
  await expect(popup(page, 'own-late')).not.toHaveAttribute('aria-labelledby', /./);
});

test('the accessibility tree reports the names with a time set', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'reads the accessibility tree through CDP');
  const cdp = await page.context().newCDPSession(page);
  const nameOf = async (selector) => {
    const { root } = await cdp.send('DOM.getDocument');
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
    const [node] = (await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false })).nodes;
    return node.name?.value;
  };

  await page.locator('#set-time').click();
  for (const { id, name } of ROWS) {
    await open(page, id);
    await expect.poll(() => nameOf(`#${id} [data-slot=time-picker-popup]`), { message: id }).toBe(name);
    await close(page, id);
  }
});
