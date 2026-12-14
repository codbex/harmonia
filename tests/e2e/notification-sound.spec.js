import { expect, test } from '@playwright/test';
import { FIXTURES, gotoFixture } from './helpers.js';

// Counts the sounds that started: built-in chimes and audio files whose play()
// resolved. `plays` counts the play() calls, `soundsBeforeInteraction` is the
// count at the first pointerdown, and `audioContexts` holds the contexts the
// page made. `onLoad` notifications are added once Alpine has started, before
// the user has interacted with the page, and `wait: false` drops
// data-sound-wait first. `early` notifications are added by the fixture on
// alpine:init, before the overlay is on the page.
//
// The page reports through console messages, which the test reads without
// touching it: `sounds asked for` once the notifications are added and the
// browser has answered every audio file, and `notification removed`.
async function instrument(page, { onLoad = [], early = [], wait = true } = {}) {
  await page.addInitScript(
    ({ onLoad, early, wait }) => {
      window.earlyNotifications = early;
      window.sounds = 0;
      window.plays = 0;
      window.soundsBeforeInteraction = null;
      window.audioContexts = [];
      const answers = [];
      const Context = window.AudioContext;
      window.AudioContext = class extends Context {
        constructor(...args) {
          super(...args);
          window.audioContexts.push(this);
        }
      };
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        window.sounds++;
        return start.apply(this, args);
      };
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        window.plays++;
        const playing = play.call(this);
        playing.then(
          () => window.sounds++,
          () => {}
        );
        answers.push(playing);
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
        window.Harmonia.notifications.addListener({ removed: () => console.log('notification removed') });
        onLoad.forEach((options) => window.Harmonia.notifications.add({ template: 'toast', timeout: 0, data: { title: 'On load' }, ...options }));
        Promise.allSettled(answers).then(() => console.log('sounds asked for'));
      });
    },
    { onLoad, early, wait }
  );
}

// Playwright runs evaluate, waitForFunction and locator waits as a user
// gesture, which lets the page play audio. Until the first click these tests
// only read the page's console messages, so the browser still blocks the
// sounds added on load.
async function gotoUntouched(page, message = 'sounds asked for') {
  const reported = page.waitForEvent('console', (entry) => entry.text() === message);
  await page.goto(`${FIXTURES}/notification-sound.html`);
  await reported;
}

async function click(page, selector) {
  await page.locator(selector).click();
}

function counts(page) {
  return page.evaluate(() => ({ before: window.soundsBeforeInteraction, after: window.sounds, plays: window.plays }));
}

// Starting a context settles every resume() asked of it in the order they were
// made, so once the test's own resume() has settled, the page has decided
// every chime that waited for the audio output.
function startAudio(page) {
  return page.evaluate(() => Promise.all(window.audioContexts.map((context) => context.resume())));
}

// An engine that blocks audio before the first interaction plays the kept sound
// once its audio output starts. One that does not has already played the
// sounds on load, so the interaction plays nothing more. A context that starts
// settles all its chimes at once, so a second sound would show before the
// count could read 1.
async function expectOneSoundAfterInteractionIfBlocked(page) {
  const { before } = await counts(page);
  await expect.poll(async () => (await counts(page)).after - before).toBe(before === 0 ? 1 : 0);
}

// The audio output runs by now, so a sound played again would start, or
// would call play(), inside the click.
async function expectNoSoundOnAnotherClick(page) {
  const settled = await counts(page);
  await click(page, '#elsewhere');
  expect(await counts(page)).toEqual(settled);
}

test('the first chime of a page plays from a click', async ({ page }) => {
  await instrument(page);
  await gotoFixture(page, 'notification-sound');
  await click(page, '#add');
  await expect.poll(async () => (await counts(page)).after).toBe(1);
});

test('after a chime the browser blocked, the next notification still plays its chime', async ({ page }) => {
  await instrument(page, { wait: false, onLoad: [{ sound: true }] });
  await gotoUntouched(page);
  await click(page, '#add');
  const { before } = await counts(page);
  await expect.poll(async () => (await counts(page)).after - before).toBe(1);
});

test('without data-sound-wait, a chime the browser blocked stays silent', async ({ page }) => {
  await instrument(page, { wait: false, onLoad: [{ sound: true }] });
  await gotoUntouched(page);
  await click(page, '#elsewhere');
  await click(page, '#elsewhere');
  await startAudio(page);
  const { before, after } = await counts(page);
  expect(after).toBe(before);
});

test('with data-sound-wait, a chime the browser blocked plays once on the first interaction', async ({ page }) => {
  await instrument(page, { onLoad: [{ sound: true }] });
  await gotoUntouched(page);
  await click(page, '#elsewhere');
  await expectOneSoundAfterInteractionIfBlocked(page);
  await expectNoSoundOnAnotherClick(page);
});

test('with data-sound-wait, an audio file the browser blocked plays once on the first interaction', async ({ page }) => {
  await instrument(page, { onLoad: [{ sound: '/docs/public/audio/chime.wav' }] });
  await gotoUntouched(page);
  await click(page, '#elsewhere');
  await expectOneSoundAfterInteractionIfBlocked(page);
  await expectNoSoundOnAnotherClick(page);
});

test('with data-sound-wait, several blocked chimes play as one', async ({ page }) => {
  await instrument(page, { onLoad: [{ sound: true }, { sound: true }] });
  await gotoUntouched(page);
  await click(page, '#elsewhere');
  await expectOneSoundAfterInteractionIfBlocked(page);
});

// A store's init() adds its notification before the overlay is on the page.
// The overlay shows it once it mounts, and that is the first time it is shown.
test('with data-sound-wait, the chime of a notification added before the overlay mounted plays on the first interaction', async ({ page }) => {
  await instrument(page, { early: [{ sound: true }] });
  await gotoUntouched(page);
  await click(page, '#elsewhere');
  await expectOneSoundAfterInteractionIfBlocked(page);
  await expectNoSoundOnAnotherClick(page);
});

// An audio file the browser allows loads before it plays, and its play()
// answers only then. A key pressed in that time must not start it again. The
// file is held until the key has been pressed. An engine that does not hold
// the file back plays it once all the same.
test('with data-sound-wait, a key pressed while an audio file loads does not play it twice', async ({ page }) => {
  await instrument(page);
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route('**/audio/chime.wav', async (route) => {
    await held;
    await route.continue();
  });
  await gotoFixture(page, 'notification-sound');
  await page.locator('#add-file').click();
  await page.keyboard.press('a');
  expect((await counts(page)).plays).toBe(1);
  release();
  await expect.poll(async () => (await counts(page)).after).toBe(1);
  expect((await counts(page)).plays).toBe(1);
});

test('with data-sound-wait, a blocked chime leaves with its notification', async ({ page }) => {
  await instrument(page, { onLoad: [{ sound: true, timeout: 500 }] });
  await gotoUntouched(page, 'notification removed');
  await click(page, '#elsewhere');
  await startAudio(page);
  const { before, after } = await counts(page);
  expect(after).toBe(before);
  await expect(page.locator('[data-slot=notification]')).toHaveCount(0);
});
