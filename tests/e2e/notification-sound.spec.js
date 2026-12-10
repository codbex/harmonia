import { expect, test } from '@playwright/test';
import { FIXTURES, gotoFixture, settle } from './helpers.js';

// A browser opens its audio output with its first sound, which can take seconds on a CI runner.
// Each test reads its count half a second after a click, so a blank page plays first.
test.beforeEach(async ({ context }) => {
  const blank = await context.newPage();
  await blank.evaluate(() => new AudioContext().resume());
  await blank.close();
});

// Counts the sounds that started: built-in chimes and audio files whose play()
// resolved. `soundsBeforeInteraction` is the count at the first pointerdown.
// `onLoad` notifications are added once Alpine has started, before the user
// has interacted with the page, and `wait: false` drops data-sound-wait first.
// `early` notifications are added by the fixture on alpine:init, before the
// overlay is on the page.
async function instrument(page, { onLoad = [], early = [], wait = true } = {}) {
  await page.addInitScript(
    ({ onLoad, early, wait }) => {
      window.earlyNotifications = early;
      window.sounds = 0;
      window.soundsBeforeInteraction = null;
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        window.sounds++;
        return start.apply(this, args);
      };
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        const playing = play.call(this);
        playing.then(
          () => window.sounds++,
          () => {}
        );
        return playing;
      };
      window.addEventListener(
        'pointerdown',
        () => {
          if (window.soundsBeforeInteraction === null) window.soundsBeforeInteraction = window.sounds;
        },
        true
      );
      document.addEventListener('alpine:initialized', () => {
        if (!wait) document.querySelector('[data-slot=notification-overlay]').removeAttribute('data-sound-wait');
        onLoad.forEach((options) => window.Harmonia.notifications.add({ template: 'toast', timeout: 0, data: { title: 'On load' }, ...options }));
      });
    },
    { onLoad, early, wait }
  );
}

// Playwright runs waitForFunction, locator waits and evaluate as a user
// gesture, which lets the page play audio. Until the first click these tests
// only wait, so the browser still blocks the sounds added on load.
async function gotoUntouched(page) {
  await page.goto(`${FIXTURES}/notification-sound.html`);
  await settle(page, 1500);
}

async function click(page, selector) {
  await page.locator(selector).click();
  await settle(page, 500);
}

function counts(page) {
  return page.evaluate(() => ({ before: window.soundsBeforeInteraction, after: window.sounds }));
}

// An engine that blocks audio before the first interaction played nothing
// before the click. One that does not has already played the sounds on load,
// so the click plays nothing more.
function expectOneSoundAfterInteractionIfBlocked({ before, after }) {
  expect(after - before).toBe(before === 0 ? 1 : 0);
}

test('the first chime of a page plays from a click', async ({ page }) => {
  await instrument(page);
  await gotoFixture(page, 'notification-sound');
  await click(page, '#add');
  expect((await counts(page)).after).toBe(1);
});

test('after a chime the browser blocked, the next notification still plays its chime', async ({ page }) => {
  await instrument(page, { wait: false, onLoad: [{ sound: true }] });
  await gotoUntouched(page);
  await click(page, '#add');
  const { before, after } = await counts(page);
  expect(after - before).toBe(1);
});

test('without data-sound-wait, a chime the browser blocked stays silent', async ({ page }) => {
  await instrument(page, { wait: false, onLoad: [{ sound: true }] });
  await gotoUntouched(page);
  await click(page, '#elsewhere');
  await click(page, '#elsewhere');
  const { before, after } = await counts(page);
  expect(after).toBe(before);
});

test('with data-sound-wait, a chime the browser blocked plays once on the first interaction', async ({ page }) => {
  await instrument(page, { onLoad: [{ sound: true }] });
  await gotoUntouched(page);
  await click(page, '#elsewhere');
  await click(page, '#elsewhere');
  expectOneSoundAfterInteractionIfBlocked(await counts(page));
});

test('with data-sound-wait, an audio file the browser blocked plays once on the first interaction', async ({ page }) => {
  await instrument(page, { onLoad: [{ sound: '/docs/public/audio/chime.wav' }] });
  await gotoUntouched(page);
  await click(page, '#elsewhere');
  await click(page, '#elsewhere');
  expectOneSoundAfterInteractionIfBlocked(await counts(page));
});

test('with data-sound-wait, several blocked chimes play as one', async ({ page }) => {
  await instrument(page, { onLoad: [{ sound: true }, { sound: true }] });
  await gotoUntouched(page);
  await click(page, '#elsewhere');
  expectOneSoundAfterInteractionIfBlocked(await counts(page));
});

// A store's init() adds its notification before the overlay is on the page.
// The overlay shows it once it mounts, and that is the first time it is shown.
test('with data-sound-wait, the chime of a notification added before the overlay mounted plays on the first interaction', async ({ page }) => {
  await instrument(page, { early: [{ sound: true }] });
  await gotoUntouched(page);
  await click(page, '#elsewhere');
  await click(page, '#elsewhere');
  expectOneSoundAfterInteractionIfBlocked(await counts(page));
});

// An audio file the browser allows loads before it plays, and its play()
// answers only then. A key pressed in that time must not start it again. An
// engine that does not hold the file back plays it once all the same.
test('with data-sound-wait, a key pressed while an audio file loads does not play it twice', async ({ page }) => {
  await instrument(page);
  await page.route('**/audio/chime.wav', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.continue();
  });
  await gotoFixture(page, 'notification-sound');
  await page.locator('#add-file').click();
  await page.keyboard.press('a');
  await settle(page, 1500);
  expect((await counts(page)).after).toBe(1);
});

test('with data-sound-wait, a blocked chime leaves with its notification', async ({ page }) => {
  await instrument(page, { onLoad: [{ sound: true, timeout: 500 }] });
  await gotoUntouched(page);
  await click(page, '#elsewhere');
  const { before, after } = await counts(page);
  expect(after).toBe(before);
  await expect(page.locator('[data-slot=notification]')).toHaveCount(0);
});
