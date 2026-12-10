// Lazily created and shared for the page's lifetime. Browsers cap the number
// of AudioContexts, and a fire-and-forget chime has nothing to clean up.
let audioContext = null;

// The number of the newest chime that waits for the context to start.
// Only it plays, so one start never plays several chimes at once.
let waitingChime = 0;

// Once audio is allowed, a suspended context starts within milliseconds.
// One that has not started by then waits for the user to interact with the page and a chime played that late would be out of context.
const START_WINDOW = 1000;

function getAudioContext() {
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return null;
  if (!audioContext) audioContext = new window.AudioContext();
  return audioContext;
}

function scheduleChime(ctx) {
  const now = ctx.currentTime;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
  gain.connect(ctx.destination);
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(880, now);
  osc.frequency.setValueAtTime(1318.5, now + 0.08);
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
  osc.connect(gain);
  osc.start(now);
  osc.stop(now + 0.4);
}

// `sound` is `true` for the built-in chime or a non-empty audio file URL.
// Resolves to true when the browser blocked the sound until the user interacts with the page, and to false when it played or cannot play at all.
export function playNotificationSound(sound) {
  if (typeof sound === 'string') {
    if (typeof window === 'undefined' || typeof window.Audio === 'undefined') return Promise.resolve(false);
    // play() rejects with NotAllowedError under autoplay policies. The notification itself still shows.
    return new window.Audio(sound).play().then(
      () => false,
      (error) => error.name === 'NotAllowedError'
    );
  }
  const ctx = getAudioContext();
  if (!ctx) return Promise.resolve(false);
  if (ctx.state === 'running') {
    scheduleChime(ctx);
    return Promise.resolve(false);
  }
  // Firefox and WebKit create a context suspended and start it a moment later.
  // A context created before the user's first interaction stays suspended until it is resumed.
  // The chime plays once the context starts, unless it is late.
  const chime = ++waitingChime;
  return new Promise((resolve) => {
    let late = false;
    const timer = setTimeout(() => {
      late = true;
      resolve(true);
    }, START_WINDOW);
    ctx.resume().then(
      () => {
        if (late) return;
        clearTimeout(timer);
        if (chime === waitingChime) scheduleChime(ctx);
        resolve(false);
      },
      () => {
        clearTimeout(timer);
        resolve(false);
      }
    );
  });
}
