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

function stubAudio(play) {
  const urls = [];
  window.Audio = class {
    constructor(url) {
      urls.push(url);
      this.play = play;
    }
  };
  return urls;
}

async function importHelper() {
  const { playNotificationSound } = await import('../../src/common/notification-sound.js');
  return playNotificationSound;
}

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.useRealTimers();
  delete window.AudioContext;
  delete window.Audio;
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

  it('resolves true and drops the chime when the context has not started within a second', async () => {
    vi.useFakeTimers();
    const { osc, start } = createWaitingContextStub();
    const playNotificationSound = await importHelper();
    const blocked = playNotificationSound(true);
    await vi.advanceTimersByTimeAsync(999);
    expect(osc.start).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await expect(blocked).resolves.toBe(true);
    start();
    await vi.advanceTimersByTimeAsync(0);
    expect(osc.start).not.toHaveBeenCalled();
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
    const play = vi.fn().mockResolvedValue();
    const urls = stubAudio(play);
    const playNotificationSound = await importHelper();
    await expect(playNotificationSound('/audio/chime.wav')).resolves.toBe(false);
    expect(urls).toEqual(['/audio/chime.wav']);
    expect(play).toHaveBeenCalledTimes(1);
    expect(instances.length).toBe(0);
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
