import { expect, test } from '@playwright/test';
import { FIXED_TIME, gotoFixture } from './helpers.js';

// A picker popup is a modal dialog named after its trigger. The name is read
// from the trigger each time the popup opens, so it follows attributes that
// Alpine binds after load, which the unit suite cannot show.
const PICKERS = [
  { id: 'date', name: 'Choose date' },
  { id: 'datetime', name: 'Choose date and time' },
  { id: 'month', name: 'Choose month' },
  { id: 'week', name: 'Choose week' },
];

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(FIXED_TIME);
  await gotoFixture(page, 'picker-dialog-name');
});

const trigger = (page, id) => page.locator(`#${id} [data-slot$=picker-trigger]`);
const popup = (page, id) => page.locator(`#${id} [role=dialog]`);
const dialogNamed = (page, id, name) => page.locator(`#${id}`).getByRole('dialog', { name, exact: true });

async function open(page, id) {
  await trigger(page, id).click();
  await expect(popup(page, id)).toBeVisible();
  // Focus moves into the popup once it is placed, and Escape is handled there.
  await expect(page.locator(`#${id} [role=dialog]:focus-within`)).toHaveCount(1);
}

async function close(page, id) {
  await page.keyboard.press('Escape');
  await expect(popup(page, id)).toBeHidden();
}

for (const { id, name } of PICKERS) {
  test(`the open ${id} picker is a dialog named after its trigger`, async ({ page }) => {
    await open(page, id);
    await expect(dialogNamed(page, id, name)).toBeVisible();
    await expect(popup(page, id)).toHaveAttribute('aria-labelledby', await trigger(page, id).getAttribute('id'));

    // Closed, the popup holds no name of the component's.
    await close(page, id);
    await expect(popup(page, id)).not.toHaveAttribute('aria-labelledby', /./);
  });
}

test('a trigger named by another element hands its dialog the same name', async ({ page }) => {
  await open(page, 'labelled');
  await expect(popup(page, 'labelled')).toHaveAttribute('aria-labelledby', 'delivery-label');
  await expect(dialogNamed(page, 'labelled', 'Delivery date')).toBeVisible();
});

test('an id and a label bound on the trigger are followed on the next open', async ({ page }) => {
  await open(page, 'bound');
  await expect(dialogNamed(page, 'bound', 'Choose date')).toBeVisible();
  await close(page, 'bound');

  await page.locator('#rename-opener').click();
  await expect(trigger(page, 'bound')).toHaveAttribute('id', 'late-opener');
  await open(page, 'bound');
  await expect(popup(page, 'bound')).toHaveAttribute('aria-labelledby', 'late-opener');
  await expect(dialogNamed(page, 'bound', 'Pick a day')).toBeVisible();
});

test('a popup with a name of its own keeps it', async ({ page }) => {
  await open(page, 'own');
  await expect(dialogNamed(page, 'own', 'Departure calendar')).toBeVisible();
  await expect(popup(page, 'own')).not.toHaveAttribute('aria-labelledby', /./);
});

test('a name that reaches the popup after it was open once takes over', async ({ page }) => {
  await open(page, 'own-late');
  await expect(dialogNamed(page, 'own-late', 'Choose date')).toBeVisible();
  await close(page, 'own-late');

  await page.locator('#name-popup').click();
  await expect(popup(page, 'own-late')).toHaveAttribute('aria-label', 'Trip dates');
  await open(page, 'own-late');
  await expect(dialogNamed(page, 'own-late', 'Trip dates')).toBeVisible();
  await expect(popup(page, 'own-late')).not.toHaveAttribute('aria-labelledby', /./);
});

test('the accessibility tree reports the names', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'reads the accessibility tree through CDP');
  const cdp = await page.context().newCDPSession(page);
  const nameOf = async (selector) => {
    const { root } = await cdp.send('DOM.getDocument');
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
    const [node] = (await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false })).nodes;
    return node.name?.value;
  };

  for (const { id, name } of [...PICKERS, { id: 'labelled', name: 'Delivery date' }, { id: 'own', name: 'Departure calendar' }]) {
    await open(page, id);
    await expect.poll(() => nameOf(`#${id} [role=dialog]`), { message: id }).toBe(name);
    await close(page, id);
  }
});
