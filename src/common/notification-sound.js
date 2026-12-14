// Lazily created and shared for the page's lifetime. Browsers cap the number
// of AudioContexts, and a fire-and-forget chime has nothing to clean up.
let audioContext = null;

// One element plays every audio file. A browser that allows audio only during an interaction
// lets an element that played or loaded during one play again later, but not a new element.
let audioElement = null;

// Whether `audioElement` has played or loaded during an interaction.
let audioElementStarted = false;

// The number of the newest chime that waits for the context to start.
// Only it plays, so one start never plays several chimes at once.
let waitingChime = 0;

// Whether the newest waiting chime was asked for during an interaction, such as by the click that added its notification.
let newestChimeInteractive = false;

function getAudioContext() {
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return null;
  if (!audioContext) audioContext = new window.AudioContext();
  return audioContext;
}

function getAudioElement() {
  if (typeof window === 'undefined' || typeof window.Audio === 'undefined') return null;
  if (!audioElement) audioElement = new window.Audio();
  return audioElement;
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
// A blocked chime resolves only if its context starts later, and stays pending while it does not.
export function playNotificationSound(sound) {
  if (typeof sound === 'string') {
    const audio = getAudioElement();
    if (!audio) return Promise.resolve(false);
    // A file that is still playing stops for the new one.
    audio.src = sound;
    // play() rejects with NotAllowedError under autoplay policies. The notification itself still shows.
    return audio.play().then(
      () => {
        audioElementStarted = true;
        return false;
      },
      (error) => error.name === 'NotAllowedError'
    );
  }
  const ctx = getAudioContext();
  if (!ctx) return Promise.resolve(false);
  if (ctx.state === 'running') {
    scheduleChime(ctx);
    return Promise.resolve(false);
  }
  // Firefox and WebKit create a context suspended and start it once the audio output runs, which can take a second or more.
  // Before the user first interacts with the page, the browser keeps the context suspended.
  // A chime asked for then is blocked, and if played once the user interacts, it would be out of context.
  // A browser that allows audio only during an interaction also keeps it suspended outside one, until `startNotificationAudio()` starts it.
  const interacted = navigator.userActivation.hasBeenActive;
  newestChimeInteractive = navigator.userActivation.isActive;
  const chime = ++waitingChime;
  return ctx.resume().then(
    () => {
      if (!interacted && navigator.userActivation.hasBeenActive) return true;
      if (chime === waitingChime) scheduleChime(ctx);
      return false;
    },
    () => false
  );
}

// Called during an interaction.
// Gets the browser ready to play `sound`, so one that allows audio only during an interaction plays the sounds that follow, whenever they come.
// A waiting chime asked for outside an interaction stays silent. Played now, it would be out of context.
export function startNotificationAudio(sound) {
  if (typeof sound === 'string') {
    const audio = getAudioElement();
    // Loading an element that is playing, or about to, would stop it.
    if (!audio || audioElementStarted || !audio.paused) return;
    audioElementStarted = true;
    audio.load();
    return;
  }
  const ctx = getAudioContext();
  if (!ctx || ctx.state === 'running') return;
  if (!newestChimeInteractive) waitingChime++;
  ctx.resume().catch(() => {});
}
