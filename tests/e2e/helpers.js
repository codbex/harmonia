export const FIXTURES = '/tests/e2e/fixtures';
export const COLOR_MODE_KEY = 'codbex.harmonia.colorMode';
export const FIXED_TIME = new Date('2025-06-15T10:00:00');

// Navigates to a fixture page and waits until the bundle registered on
// alpine:init and at least one directive produced its data-slot attribute.
export async function gotoFixture(page, name) {
  await page.goto(`${FIXTURES}/${name}.html`);
  await page.waitForFunction(() => window.Alpine && window.Harmonia);
  await page.waitForSelector('[data-slot]', { state: 'attached' });
}

// Resolves once Alpine has run every `nextTick` callback queued so far.
// Components move focus and attach listeners (outside click, a menu's keys and
// picks) in one after an open, and nothing in the DOM marks it.
export function nextTick(page) {
  return page.evaluate(() => window.Alpine.nextTick());
}

// Resolves once every CSS transition and animation that has an end has ended,
// on the page or inside `target` (a page or a locator). Infinite ones, such as
// a spinner's, are skipped. A transition that has not started yet is not seen,
// so wait for the state change first (an attribute, focus, an end value).
export function animationsDone(target) {
  return target.evaluate(async (root) => {
    const running = () => (root instanceof Element ? root.getAnimations({ subtree: true }) : document.getAnimations()).filter((animation) => animation.playState === 'running' && animation.effect.getComputedTiming().endTime !== Infinity);
    for (let list = running(); list.length; list = running()) await Promise.all(list.map((animation) => animation.finished.catch(() => {})));
  });
}

// Must run before navigation: dist/harmonia.js reads this key at script-eval
// time, long before Alpine starts.
export function seedColorScheme(context, mode) {
  return context.addInitScript(([key, value]) => localStorage.setItem(key, value), [COLOR_MODE_KEY, mode]);
}

// Real pointer drag from the center of `locator` by (dx, dy). Multiple steps
// so pointermove fires repeatedly like a real drag gesture.
export async function drag(page, locator, dx, dy, steps = 10) {
  const box = await locator.boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + dx, cy + dy, { steps });
  await page.mouse.up();
}

// Popover-like content (menu, select, picker popups) is attached but hidden
// until opened, so a default visibility wait on it times out.
export async function openAttached(page, trigger, contentSelector) {
  await page.waitForSelector(contentSelector, { state: 'attached' });
  await trigger.click();
  const content = page.locator(contentSelector);
  await content.waitFor({ state: 'visible' });
  return content;
}
