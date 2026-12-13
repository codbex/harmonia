import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// `resume` stands in for AudioContext.resume(), which settles once the context starts.
function createAudioContextStub(state = 'running', resume = () => Promise.resolve()) {
  const osc = {
    type: '',
    frequency: { setValueAtTime: vi.fn() },
    connect: vi.fn(),
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  };
  const gain = {
    gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    connect: vi.fn(),
    disconnect: vi.fn(),
  };
  const instances = [];
  class AudioContextStub {
    constructor() {
      this.state = state;
      this.currentTime = 0;
      this.destination = {};
      this.resume = vi.fn(resume);
      instances.push(this);
    }
    createOscillator() {
      return osc;
    }
    createGain() {
      return gain;
    }
  }
  window.AudioContext = AudioContextStub;
  return { osc, gain, instances };
}

// A context that starts only when the test calls `start()`, as one waiting for the user does.
function createWaitingContextStub() {
  let start;
  const starting = new Promise((resolve) => {
    start = resolve;
  });
  return { ...createAudioContextStub('suspended', () => starting), start };
}

// `urls` lists the `src` values set on the elements, `instances` the elements created.
function stubAudio(play) {
  const urls = [];
  const instances = [];
  window.Audio = class {
    constructor() {
      this.paused = true;
      this.play = vi.fn(play);
      this.load = vi.fn();
      instances.push(this);
    }
    set src(url) {
      urls.push(url);
    }
  };
  return { urls, instances };
}

async function importModule() {
  return import('../../src/common/notification-sound.js');
}

async function importHelper() {
  return (await importModule()).playNotificationSound;
}

// `hasBeenActive` is whether the user has interacted with the page yet.
let activation;

beforeEach(() => {
  vi.resetModules();
  activation = { isActive: true, hasBeenActive: true };
  Object.defineProperty(navigator, 'userActivation', { value: activation, configurable: true });
});

afterEach(() => {
  vi.useRealTimers();
  delete window.AudioContext;
  delete window.Audio;
  delete navigator.userActivation;
});

describe('playNotificationSound', () => {
  it('plays the built-in chime through the Web Audio API', async () => {
    const { osc, gain, instances } = createAudioContextStub();
    const playNotificationSound = await importHelper();
    await expect(playNotificationSound(true)).resolves.toBe(false);
    expect(instances.length).toBe(1);
    expect(osc.frequency.setValueAtTime).toHaveBeenNthCalledWith(1, 880, 0);
    expect(osc.frequency.setValueAtTime).toHaveBeenNthCalledWith(2, 1318.5, 0.08);
    expect(gain.gain.setValueAtTime).toHaveBeenCalledWith(0.0001, 0);
    expect(gain.gain.exponentialRampToValueAtTime).toHaveBeenCalledTimes(2);
    expect(gain.connect).toHaveBeenCalledWith(instances[0].destination);
    expect(osc.connect).toHaveBeenCalledWith(gain);
    expect(osc.start).toHaveBeenCalledWith(0);
    expect(osc.stop).toHaveBeenCalledWith(0.4);
  });

  it('plays the chime once a suspended context starts', async () => {
    const { osc, instances } = createAudioContextStub('suspended');
    const playNotificationSound = await importHelper();
    const blocked = playNotificationSound(true);
    expect(instances[0].resume).toHaveBeenCalledTimes(1);
    expect(osc.start).not.toHaveBeenCalled();
    await expect(blocked).resolves.toBe(false);
    expect(osc.start).toHaveBeenCalledTimes(1);
  });

  // An audio output can take seconds to start, such as Bluetooth headphones waking up.
  it('plays the chime however long the context takes to start after the user interacted', async () => {
    vi.useFakeTimers();
    const { osc, start } = createWaitingContextStub();
    const playNotificationSound = await importHelper();
    const blocked = playNotificationSound(true);
    await vi.advanceTimersByTimeAsync(5000);
    expect(osc.start).not.toHaveBeenCalled();
    start();
    await expect(blocked).resolves.toBe(false);
    expect(osc.start).toHaveBeenCalledTimes(1);
  });

  it('resolves true without a chime when a context asked for before the first interaction starts only after it', async () => {
    activation.hasBeenActive = false;
    const { osc, start } = createWaitingContextStub();
    const playNotificationSound = await importHelper();
    const blocked = playNotificationSound(true);
    activation.hasBeenActive = true;
    start();
    await expect(blocked).resolves.toBe(true);
    expect(osc.start).not.toHaveBeenCalled();
  });

  it('plays a chime asked for before the first interaction when the browser starts the context anyway', async () => {
    activation.hasBeenActive = false;
    const { osc, start } = createWaitingContextStub();
    const playNotificationSound = await importHelper();
    const blocked = playNotificationSound(true);
    start();
    await expect(blocked).resolves.toBe(false);
    expect(osc.start).toHaveBeenCalledTimes(1);
  });

  it('plays only the newest of the chimes waiting for the context to start', async () => {
    const { osc, start } = createWaitingContextStub();
    const playNotificationSound = await importHelper();
    const first = playNotificationSound(true);
    const second = playNotificationSound(true);
    start();
    await expect(Promise.all([first, second])).resolves.toEqual([false, false]);
    expect(osc.start).toHaveBeenCalledTimes(1);
  });

  it('resolves false without a chime when the context cannot start', async () => {
    const { osc } = createAudioContextStub('suspended', () => Promise.reject(new DOMException('closed', 'InvalidStateError')));
    const playNotificationSound = await importHelper();
    await expect(playNotificationSound(true)).resolves.toBe(false);
    expect(osc.start).not.toHaveBeenCalled();
  });

  it('resolves false when the Web Audio API is missing', async () => {
    const playNotificationSound = await importHelper();
    await expect(playNotificationSound(true)).resolves.toBe(false);
  });

  it('reuses a single AudioContext across chimes', async () => {
    const { instances } = createAudioContextStub();
    const playNotificationSound = await importHelper();
    playNotificationSound(true);
    playNotificationSound(true);
    expect(instances.length).toBe(1);
  });

  it('plays a URL through an Audio element without touching the Web Audio API', async () => {
    const { instances } = createAudioContextStub();
    const audio = stubAudio(() => Promise.resolve());
    const playNotificationSound = await importHelper();
    await expect(playNotificationSound('/audio/chime.wav')).resolves.toBe(false);
    expect(audio.urls).toEqual(['/audio/chime.wav']);
    expect(audio.instances[0].play).toHaveBeenCalledTimes(1);
    expect(instances.length).toBe(0);
  });

  // An element that played or loaded during an interaction may play again later where a new one may not.
  it('plays every audio file through one element', async () => {
    const audio = stubAudio(() => Promise.resolve());
    const playNotificationSound = await importHelper();
    await playNotificationSound('/audio/chime.wav');
    await playNotificationSound('/audio/ping.mp3');
    expect(audio.instances.length).toBe(1);
    expect(audio.urls).toEqual(['/audio/chime.wav', '/audio/ping.mp3']);
    expect(audio.instances[0].play).toHaveBeenCalledTimes(2);
  });

  it('resolves true when the browser blocks a URL until the user interacts', async () => {
    stubAudio(() => Promise.reject(new DOMException('blocked', 'NotAllowedError')));
    const playNotificationSound = await importHelper();
    await expect(playNotificationSound('/audio/chime.wav')).resolves.toBe(true);
  });

  it('resolves false when a URL cannot be played', async () => {
    stubAudio(() => Promise.reject(new DOMException('no source', 'NotSupportedError')));
    const playNotificationSound = await importHelper();
    await expect(playNotificationSound('/audio/missing.wav')).resolves.toBe(false);
  });

  it('resolves false when the Audio element is missing', async () => {
    const playNotificationSound = await importHelper();
    await expect(playNotificationSound('/audio/chime.wav')).resolves.toBe(false);
  });
});

describe('startNotificationAudio', () => {
  it('creates and starts the context for the chime', async () => {
    const { instances } = createAudioContextStub('suspended');
    const { startNotificationAudio } = await importModule();
    startNotificationAudio(true);
    expect(instances.length).toBe(1);
    expect(instances[0].resume).toHaveBeenCalledTimes(1);
  });

  it('leaves a running context alone', async () => {
    const { instances } = createAudioContextStub();
    const { playNotificationSound, startNotificationAudio } = await importModule();
    await playNotificationSound(true);
    startNotificationAudio(true);
    expect(instances[0].resume).not.toHaveBeenCalled();
  });

  // A browser that allows audio only during an interaction starts the context only then.
  it('keeps a chime asked for outside an interaction silent once an interaction starts the context', async () => {
    activation.isActive = false;
    const { osc, start } = createWaitingContextStub();
    const { playNotificationSound, startNotificationAudio } = await importModule();
    const blocked = playNotificationSound(true);
    activation.isActive = true;
    startNotificationAudio(true);
    start();
    await expect(blocked).resolves.toBe(false);
    expect(osc.start).not.toHaveBeenCalled();
  });

  it('plays a chime asked for during the interaction that starts the context', async () => {
    const { osc, start } = createWaitingContextStub();
    const { playNotificationSound, startNotificationAudio } = await importModule();
    const blocked = playNotificationSound(true);
    startNotificationAudio(true);
    start();
    await expect(blocked).resolves.toBe(false);
    expect(osc.start).toHaveBeenCalledTimes(1);
  });

  it('plays a chime asked for after the interaction that starts the context', async () => {
    activation.isActive = false;
    const { osc, start } = createWaitingContextStub();
    const { playNotificationSound, startNotificationAudio } = await importModule();
    playNotificationSound(true);
    activation.isActive = true;
    startNotificationAudio(true);
    const blocked = playNotificationSound(true);
    start();
    await expect(blocked).resolves.toBe(false);
    expect(osc.start).toHaveBeenCalledTimes(1);
  });

  it('loads the audio file element once', async () => {
    const audio = stubAudio(() => Promise.resolve());
    const { startNotificationAudio } = await importModule();
    startNotificationAudio('/audio/chime.wav');
    startNotificationAudio('/audio/ping.mp3');
    expect(audio.instances.length).toBe(1);
    expect(audio.instances[0].load).toHaveBeenCalledTimes(1);
    expect(audio.urls).toEqual([]);
  });

  it('does not load the element after a file played', async () => {
    const audio = stubAudio(() => Promise.resolve());
    const { playNotificationSound, startNotificationAudio } = await importModule();
    await playNotificationSound('/audio/chime.wav');
    startNotificationAudio('/audio/chime.wav');
    expect(audio.instances[0].load).not.toHaveBeenCalled();
  });

  it('loads the element after the browser refused a file', async () => {
    const audio = stubAudio(() => Promise.reject(new DOMException('blocked', 'NotAllowedError')));
    const { playNotificationSound, startNotificationAudio } = await importModule();
    await playNotificationSound('/audio/chime.wav');
    startNotificationAudio('/audio/chime.wav');
    expect(audio.instances[0].load).toHaveBeenCalledTimes(1);
  });

  // Loading stops the file the element is playing or about to play.
  it('does not load an element that is playing a file', async () => {
    const audio = stubAudio(() => new Promise(() => {}));
    const { playNotificationSound, startNotificationAudio } = await importModule();
    playNotificationSound('/audio/chime.wav');
    audio.instances[0].paused = false;
    startNotificationAudio('/audio/chime.wav');
    expect(audio.instances[0].load).not.toHaveBeenCalled();
  });

  it('does nothing without the Web Audio API or the Audio element', async () => {
    const { startNotificationAudio } = await importModule();
    expect(() => {
      startNotificationAudio(true);
      startNotificationAudio('/audio/chime.wav');
    }).not.toThrow();
  });
});
