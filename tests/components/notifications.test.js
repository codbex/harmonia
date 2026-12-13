import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playNotificationSound, startNotificationAudio } from '../../src/common/notification-sound.js';
import notificationsPlugin, { notifications } from '../../src/components/notifications.js';
import { createMockAlpine, createMockContext } from '../test-utils.js';

vi.mock('../../src/common/notification-sound.js', () => ({ playNotificationSound: vi.fn(() => Promise.resolve(false)), startNotificationAudio: vi.fn() }));

function makeAlpineWithStore() {
  const alpine = createMockAlpine();
  const stores = {};
  alpine.store = vi.fn((name, value) => {
    if (value !== undefined) {
      stores[name] = value;
    }
    return stores[name];
  });
  alpine.magic = vi.fn();
  alpine.nextTick = vi.fn((fn) => fn && fn());
  alpine.reactive = (obj) => obj;
  return alpine;
}

describe('notifications plugin registration', () => {
  it('registers _h_notifications store', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    expect(alpine.store).toHaveBeenCalledWith('_h_notifications', expect.any(Object));
  });

  it('registers $notifications magic helper', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    expect(alpine.magic).toHaveBeenCalledWith('notifications', expect.any(Function));
  });

  it('store has push, update, remove methods', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const store = alpine.store('_h_notifications');
    expect(typeof store.push).toBe('function');
    expect(typeof store.update).toBe('function');
    expect(typeof store.remove).toBe('function');
  });

  it('store.push throws if template not provided', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const store = alpine.store('_h_notifications');
    expect(() => store.push('id1', null)).toThrow('Notification must have a template ID');
  });

  it('store.push adds item to items', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const store = alpine.store('_h_notifications');
    store.push('id1', 'my-template', 'top-right', 5000, {});
    expect(store.items.length).toBe(1);
    expect(store.items[0].id).toBe('id1');
  });

  it('store.update throws if no id provided', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const store = alpine.store('_h_notifications');
    expect(() => store.update(null, {})).toThrow();
  });

  it('store.remove throws if no id provided', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const store = alpine.store('_h_notifications');
    expect(() => store.remove(null)).toThrow();
  });

  it('store.remove filters out item', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const store = alpine.store('_h_notifications');
    store.push('id1', 'tmpl1');
    store.remove('id1');
    expect(store.items.length).toBe(0);
  });
});

describe('h-notification-overlay', () => {
  function createOverlayEl() {
    const el = document.createElement('section');
    return el;
  }

  it('throws if element is not section', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = document.createElement('div');
    const ctx = createMockContext(alpine);
    // The message used to say "must be a button", which is not what is checked.
    expect(() => alpine._directives['h-notification-overlay'](el, { original: 'x-h-notification-overlay', modifiers: [] }, ctx)).toThrow(/must be a section element/);
  });

  it('applies base classes', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = createOverlayEl();
    const ctx = createMockContext(alpine);
    alpine._directives['h-notification-overlay'](el, { original: 'x-h-notification-overlay', modifiers: [] }, ctx);
    expect(el.classList.contains('fixed')).toBe(true);
    expect(el.classList.contains('pointer-events-none')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('notification-overlay');
    expect(el.getAttribute('aria-live')).toBe('polite');
  });

  it('creates 6 ol child elements', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = createOverlayEl();
    alpine._directives['h-notification-overlay'](el, { original: 'x-h-notification-overlay', modifiers: [] }, createMockContext(alpine));
    const lists = el.querySelectorAll('ol');
    expect(lists.length).toBe(6);
  });

  // A side list hidden while it still holds a toast would drop the focus of a
  // control inside it before the breakpoint listener moves the toast.
  it('hides the side lists below lg only while they are empty', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = createOverlayEl();
    alpine._directives['h-notification-overlay'](el, { original: 'x-h-notification-overlay', modifiers: [] }, createMockContext(alpine));
    const lists = [...el.querySelectorAll('ol')];
    const sides = [lists[0], lists[2], lists[3], lists[5]];
    for (const list of sides) {
      expect(list.classList.contains('max-lg:empty:hidden')).toBe(true);
      expect(list.classList.contains('max-lg:hidden')).toBe(false);
    }
    for (const list of [lists[1], lists[4]]) expect([...list.classList].some((name) => name.endsWith('hidden'))).toBe(false);
  });

  it('top lists have common list classes and top mask', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = createOverlayEl();
    alpine._directives['h-notification-overlay'](el, { original: 'x-h-notification-overlay', modifiers: [] }, createMockContext(alpine));
    const lists = el.querySelectorAll('ol');
    const topLists = [lists[0], lists[1], lists[2]];
    for (const list of topLists) {
      expect(list.classList.contains('flex')).toBe(true);
      expect(list.classList.contains('flex-col')).toBe(true);
      expect(list.classList.contains('overflow-visible')).toBe(true);
      expect(list.classList.contains('mask-[linear-gradient(to_bottom,black_85%,transparent)]')).toBe(true);
    }
  });

  it('bottom lists have common list classes and bottom mask', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = createOverlayEl();
    alpine._directives['h-notification-overlay'](el, { original: 'x-h-notification-overlay', modifiers: [] }, createMockContext(alpine));
    const lists = el.querySelectorAll('ol');
    const bottomLists = [lists[3], lists[4], lists[5]];
    for (const list of bottomLists) {
      expect(list.classList.contains('flex')).toBe(true);
      expect(list.classList.contains('flex-col')).toBe(true);
      expect(list.classList.contains('overflow-visible')).toBe(true);
      expect(list.classList.contains('mask-[linear-gradient(to_top,black_85%,transparent)]')).toBe(true);
    }
  });
});

describe('$notifications magic', () => {
  function getMagic() {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const magic = alpine.magic.mock.calls[0][1]();
    return { alpine, magic, store: alpine.store('_h_notifications') };
  }

  it('add forwards the sound option to the store', () => {
    const { magic, store } = getMagic();
    magic.add({ template: 'tmpl1', timeout: 0, sound: '/audio/ping.mp3' });
    expect(store.items[0].sound).toBe('/audio/ping.mp3');
  });

  it('exposes the native notification helpers', () => {
    const { magic } = getMagic();
    expect(typeof magic.native.isSupported).toBe('function');
    expect(typeof magic.native.getPermission).toBe('function');
    expect(typeof magic.native.requestPermission).toBe('function');
    expect(typeof magic.native.show).toBe('function');
  });

  it('is the object exported for code outside a component', () => {
    const { magic } = getMagic();
    expect(magic).toBe(notifications);
  });
});

describe('notifications export', () => {
  it('adds, updates and removes a notification in the store', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const store = alpine.store('_h_notifications');
    notifications.add({ id: 'session', template: 'basic', position: 'bottom-left', data: { title: 'Expired' } });
    expect(store.items).toHaveLength(1);
    expect(store.items[0]).toMatchObject({ id: 'session', template: 'basic', position: 'bottom-left' });
    notifications.update({ id: 'session', data: { title: 'Renewed' } });
    expect(store.items[0].data.title).toBe('Renewed');
    notifications.remove('session');
    expect(store.items).toHaveLength(0);
  });

  it('adds and removes a listener', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const added = vi.fn();
    const listenerRef = notifications.addListener({ added });
    notifications.add({ template: 'basic' });
    expect(added).toHaveBeenCalledTimes(1);
    notifications.removeListener(listenerRef);
    notifications.add({ template: 'basic' });
    expect(added).toHaveBeenCalledTimes(1);
  });

  it('throws before the plugin has registered', async () => {
    vi.resetModules();
    const fresh = await import('../../src/components/notifications.js');
    expect(() => fresh.notifications.add({ template: 'basic' })).toThrow(/not registered/);
  });
});

describe('h-notification-overlay sound', () => {
  // An overlay with a sound listens for interactions until it is cleaned up.
  const contexts = [];

  function mockContext(alpine) {
    const ctx = createMockContext(alpine);
    contexts.push(ctx);
    return ctx;
  }

  afterEach(() => {
    contexts.splice(0).forEach((ctx) => ctx.cleanup.mock.calls.forEach(([fn]) => fn()));
  });

  function setupOverlayWithTemplate(attrs = {}) {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = document.createElement('section');
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    const tpl = document.createElement('template');
    tpl.setAttribute('id', 'basic');
    tpl.content.appendChild(document.createElement('li'));
    el.appendChild(tpl);
    document.body.appendChild(el);
    alpine._directives['h-notification-overlay'](el, { original: 'x-h-notification-overlay', modifiers: [] }, mockContext(alpine));
    return { alpine, el, store: alpine.store('_h_notifications') };
  }

  it('stores the sound option on the pushed item', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const store = alpine.store('_h_notifications');
    store.push('id1', 'tmpl1', 'top-right', 0, {}, true);
    expect(store.items[0].sound).toBe(true);
  });

  it('plays the chime for sound: true', () => {
    const { store } = setupOverlayWithTemplate();
    store.push('id1', 'basic', 'top-right', 0, {}, true);
    expect(playNotificationSound).toHaveBeenCalledWith(true);
  });

  it('per-notification URL wins over the overlay default', () => {
    const { store } = setupOverlayWithTemplate({ 'data-sound': 'true' });
    store.push('id1', 'basic', 'top-right', 0, {}, '/audio/ping.mp3');
    expect(playNotificationSound).toHaveBeenCalledWith('/audio/ping.mp3');
  });

  it('sound: false silences a notification despite the overlay default', () => {
    const { store } = setupOverlayWithTemplate({ 'data-sound': 'true' });
    store.push('id1', 'basic', 'top-right', 0, {}, false);
    expect(playNotificationSound).not.toHaveBeenCalled();
  });

  it('stays silent without a sound option or overlay default', () => {
    const { store } = setupOverlayWithTemplate();
    store.push('id1', 'basic', 'top-right', 0, {});
    expect(playNotificationSound).not.toHaveBeenCalled();
  });

  it('a bare data-sound attribute plays the chime by default', () => {
    const { store } = setupOverlayWithTemplate({ 'data-sound': '' });
    store.push('id1', 'basic', 'top-right', 0, {});
    expect(playNotificationSound).toHaveBeenCalledWith(true);
  });

  it('data-sound="true" plays the chime by default', () => {
    const { store } = setupOverlayWithTemplate({ 'data-sound': 'true' });
    store.push('id1', 'basic', 'top-right', 0, {});
    expect(playNotificationSound).toHaveBeenCalledWith(true);
  });

  it('a data-sound URL plays that file by default', () => {
    const { store } = setupOverlayWithTemplate({ 'data-sound': '/audio/ping.mp3' });
    store.push('id1', 'basic', 'top-right', 0, {});
    expect(playNotificationSound).toHaveBeenCalledWith('/audio/ping.mp3');
  });

  it('data-sound="false" turns the default sound off', () => {
    const { store } = setupOverlayWithTemplate({ 'data-sound': 'false' });
    store.push('id1', 'basic', 'top-right', 0, {});
    expect(playNotificationSound).not.toHaveBeenCalled();
  });

  it('per-notification sound still plays despite data-sound="false"', () => {
    const { store } = setupOverlayWithTemplate({ 'data-sound': 'false' });
    store.push('id1', 'basic', 'top-right', 0, {}, true);
    expect(playNotificationSound).toHaveBeenCalledWith(true);
  });

  function mountOverlay(alpine) {
    const el = document.createElement('section');
    const tpl = document.createElement('template');
    tpl.setAttribute('id', 'basic');
    tpl.content.appendChild(document.createElement('li'));
    el.appendChild(tpl);
    document.body.appendChild(el);
    alpine._directives['h-notification-overlay'](el, { original: 'x-h-notification-overlay', modifiers: [] }, mockContext(alpine));
    return el;
  }

  // One added from a store's init(), or before Alpine starts in a module build.
  it('plays the sound of a notification added before the overlay mounted, when it is first shown', () => {
    playNotificationSound.mockClear();
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    alpine.store('_h_notifications').push('id1', 'basic', 'top-right', 0, {}, true);
    expect(playNotificationSound).not.toHaveBeenCalled();
    const el = mountOverlay(alpine);
    expect(el.querySelector('li[id="id1"]')).not.toBeNull();
    expect(playNotificationSound).toHaveBeenCalledTimes(1);
    expect(playNotificationSound).toHaveBeenCalledWith(true);
  });

  it('stays silent for a notification that an earlier overlay already showed', () => {
    playNotificationSound.mockClear();
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    mountOverlay(alpine);
    alpine.store('_h_notifications').push('id1', 'basic', 'top-right', 0, {}, true);
    expect(playNotificationSound).toHaveBeenCalledTimes(1);
    const later = mountOverlay(alpine);
    expect(later.querySelector('li[id="id1"]')).not.toBeNull();
    expect(playNotificationSound).toHaveBeenCalledTimes(1);
  });
});

describe('h-notification-overlay data-sound-wait', () => {
  const cleanups = [];
  let activation;

  function setupOverlay(attrs = { 'data-sound-wait': '' }) {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = document.createElement('section');
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    const tpl = document.createElement('template');
    tpl.setAttribute('id', 'basic');
    tpl.content.appendChild(document.createElement('li'));
    el.appendChild(tpl);
    document.body.appendChild(el);
    const ctx = createMockContext(alpine);
    alpine._directives['h-notification-overlay'](el, { original: 'x-h-notification-overlay', modifiers: [] }, ctx);
    const cleanup = () => ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    cleanups.push(cleanup);
    return { store: alpine.store('_h_notifications'), cleanup };
  }

  const flush = () => new Promise((resolve) => setTimeout(resolve));

  // Adds a notification whose sound the browser blocks until the user interacts.
  async function addBlocked(store, id, sound = true) {
    playNotificationSound.mockResolvedValueOnce(true);
    store.push(id, 'basic', 'top-right', 0, {}, sound);
    await flush();
  }

  async function interact(type = 'pointerdown') {
    window.dispatchEvent(new Event(type));
    await flush();
  }

  beforeEach(() => {
    playNotificationSound.mockClear();
    activation = { isActive: true, hasBeenActive: true };
    Object.defineProperty(navigator, 'userActivation', { value: activation, configurable: true });
  });

  afterEach(() => {
    cleanups.splice(0).forEach((cleanup) => cleanup());
    delete navigator.userActivation;
  });

  it('plays the newest blocked sound once on the first interaction', async () => {
    const { store } = setupOverlay();
    await addBlocked(store, 'id1');
    await addBlocked(store, 'id2', '/audio/ping.mp3');
    expect(playNotificationSound).toHaveBeenCalledTimes(2);
    await interact();
    expect(playNotificationSound).toHaveBeenCalledTimes(3);
    expect(playNotificationSound).toHaveBeenLastCalledWith('/audio/ping.mp3');
    await interact('keydown');
    expect(playNotificationSound).toHaveBeenCalledTimes(3);
  });

  it('waits for an event the browser counts as an interaction', async () => {
    const { store } = setupOverlay();
    await addBlocked(store, 'id1');
    activation.isActive = false;
    await interact('keydown');
    expect(playNotificationSound).toHaveBeenCalledTimes(1);
    activation.isActive = true;
    await interact('keydown');
    expect(playNotificationSound).toHaveBeenCalledTimes(2);
  });

  it('keeps waiting when the browser blocks the sound again', async () => {
    const { store } = setupOverlay();
    await addBlocked(store, 'id1');
    playNotificationSound.mockResolvedValueOnce(true);
    await interact();
    await interact();
    await interact();
    expect(playNotificationSound).toHaveBeenCalledTimes(3);
  });

  it('tries one interaction at a time', async () => {
    const { store } = setupOverlay();
    await addBlocked(store, 'id1');
    playNotificationSound.mockReturnValueOnce(new Promise(() => {}));
    window.dispatchEvent(new Event('pointerdown'));
    window.dispatchEvent(new Event('pointerup'));
    await flush();
    expect(playNotificationSound).toHaveBeenCalledTimes(2);
  });

  it('plays a sound on an interaction that comes while the browser is still deciding', async () => {
    const { store } = setupOverlay();
    playNotificationSound.mockReturnValueOnce(new Promise(() => {}));
    store.push('id1', 'basic', 'top-right', 0, {}, true);
    await interact();
    expect(playNotificationSound).toHaveBeenCalledTimes(2);
  });

  // The browser refuses an audio file at once. One whose play() has not
  // answered is allowed and loading, and a second play() would sound twice.
  it('does not play an audio file again on an interaction that comes while it is loading', async () => {
    const { store } = setupOverlay();
    playNotificationSound.mockReturnValueOnce(new Promise(() => {}));
    store.push('id1', 'basic', 'top-right', 0, {}, '/audio/ping.mp3');
    await interact();
    await interact('keydown');
    expect(playNotificationSound).toHaveBeenCalledTimes(1);
  });

  it('plays an older blocked sound while a newer audio file is loading', async () => {
    const { store } = setupOverlay();
    await addBlocked(store, 'id1');
    playNotificationSound.mockReturnValueOnce(new Promise(() => {}));
    store.push('id2', 'basic', 'top-right', 0, {}, '/audio/ping.mp3');
    await interact();
    expect(playNotificationSound).toHaveBeenCalledTimes(3);
    expect(playNotificationSound).toHaveBeenLastCalledWith(true);
  });

  it('drops a kept sound when its notification leaves', async () => {
    const { store } = setupOverlay();
    await addBlocked(store, 'id1');
    store.remove('id1');
    await interact();
    expect(playNotificationSound).toHaveBeenCalledTimes(1);
  });

  it('does not keep a sound that played', async () => {
    const { store } = setupOverlay();
    store.push('id1', 'basic', 'top-right', 0, {}, true);
    await flush();
    await interact();
    expect(playNotificationSound).toHaveBeenCalledTimes(1);
  });

  it('drops a blocked sound without data-sound-wait or with data-sound-wait="false"', async () => {
    for (const attrs of [{}, { 'data-sound-wait': 'false' }]) {
      playNotificationSound.mockClear();
      const { store } = setupOverlay(attrs);
      await addBlocked(store, 'id1');
      await interact();
      expect(playNotificationSound).toHaveBeenCalledTimes(1);
    }
  });

  it('data-sound-wait="true" keeps a blocked sound', async () => {
    const { store } = setupOverlay({ 'data-sound-wait': 'true' });
    await addBlocked(store, 'id1');
    await interact();
    expect(playNotificationSound).toHaveBeenCalledTimes(2);
  });

  it('stops listening for interactions on cleanup', async () => {
    const { store, cleanup } = setupOverlay();
    await addBlocked(store, 'id1');
    cleanup();
    await interact();
    expect(playNotificationSound).toHaveBeenCalledTimes(1);
  });
});

// A browser that allows audio only during an interaction plays the sounds that come later once one got it ready.
describe('h-notification-overlay audio start', () => {
  const cleanups = [];
  let activation;

  function setupOverlay(attrs = {}) {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = document.createElement('section');
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    const tpl = document.createElement('template');
    tpl.setAttribute('id', 'basic');
    tpl.content.appendChild(document.createElement('li'));
    el.appendChild(tpl);
    document.body.appendChild(el);
    const ctx = createMockContext(alpine);
    alpine._directives['h-notification-overlay'](el, { original: 'x-h-notification-overlay', modifiers: [] }, ctx);
    const cleanup = () => ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    cleanups.push(cleanup);
    return { store: alpine.store('_h_notifications'), cleanup };
  }

  const flush = () => new Promise((resolve) => setTimeout(resolve));

  async function interact(type = 'pointerdown') {
    window.dispatchEvent(new Event(type));
    await flush();
  }

  beforeEach(() => {
    playNotificationSound.mockClear();
    startNotificationAudio.mockClear();
    activation = { isActive: true, hasBeenActive: true };
    Object.defineProperty(navigator, 'userActivation', { value: activation, configurable: true });
  });

  afterEach(() => {
    cleanups.splice(0).forEach((cleanup) => cleanup());
    delete navigator.userActivation;
  });

  it('gets the default chime ready at the first interaction, once', async () => {
    setupOverlay({ 'data-sound': '' });
    expect(startNotificationAudio).not.toHaveBeenCalled();
    await interact();
    expect(startNotificationAudio).toHaveBeenCalledTimes(1);
    expect(startNotificationAudio).toHaveBeenCalledWith(true);
    await interact('keydown');
    expect(startNotificationAudio).toHaveBeenCalledTimes(1);
    expect(playNotificationSound).not.toHaveBeenCalled();
  });

  it('gets a default audio file ready at the first interaction', async () => {
    setupOverlay({ 'data-sound': '/audio/ping.mp3' });
    await interact();
    expect(startNotificationAudio).toHaveBeenCalledWith('/audio/ping.mp3');
  });

  it('gets nothing ready without a default sound', async () => {
    for (const attrs of [{}, { 'data-sound': 'false' }]) {
      setupOverlay(attrs);
      await interact();
    }
    expect(startNotificationAudio).not.toHaveBeenCalled();
  });

  it('gets a sound ready at the interaction after it was asked for', async () => {
    const { store } = setupOverlay();
    store.push('id1', 'basic', 'top-right', 0, {}, '/audio/ping.mp3');
    store.push('id2', 'basic', 'top-right', 0, {}, true);
    await flush();
    await interact();
    expect(startNotificationAudio.mock.calls).toEqual([['/audio/ping.mp3'], [true]]);
    await interact();
    expect(startNotificationAudio).toHaveBeenCalledTimes(2);
  });

  it('waits for an event the browser counts as an interaction', async () => {
    setupOverlay({ 'data-sound': '' });
    activation.isActive = false;
    await interact('keydown');
    expect(startNotificationAudio).not.toHaveBeenCalled();
    activation.isActive = true;
    await interact('keydown');
    expect(startNotificationAudio).toHaveBeenCalledTimes(1);
  });

  // Started first, a kept chime is the newest one and plays.
  it('gets the audio ready before it plays a kept sound', async () => {
    const { store } = setupOverlay({ 'data-sound-wait': '' });
    playNotificationSound.mockResolvedValueOnce(true);
    store.push('id1', 'basic', 'top-right', 0, {}, true);
    await flush();
    const order = [];
    startNotificationAudio.mockImplementationOnce(() => order.push('start'));
    playNotificationSound.mockImplementationOnce(() => {
      order.push('play');
      return Promise.resolve(false);
    });
    await interact();
    expect(order).toEqual(['start', 'play']);
  });

  it('stops listening for interactions on cleanup', async () => {
    const { cleanup } = setupOverlay({ 'data-sound': '' });
    cleanup();
    await interact();
    expect(startNotificationAudio).not.toHaveBeenCalled();
  });
});

describe('h-notification-overlay toast removal', () => {
  function setupRemoval(templateId = 'basic') {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = document.createElement('section');
    const tpl = document.createElement('template');
    tpl.setAttribute('id', templateId);
    tpl.content.appendChild(document.createElement('li'));
    el.appendChild(tpl);
    document.body.appendChild(el);
    alpine._directives['h-notification-overlay'](el, { original: 'x-h-notification-overlay', modifiers: [] }, createMockContext(alpine));
    const store = alpine.store('_h_notifications');
    function show(id, timeout = 0) {
      store.push(id, templateId, 'top-right', timeout, {});
      // An attribute selector takes any id, unlike `#id`.
      return el.querySelector(`ol > [id="${id}"]`);
    }
    return { alpine, el, store, show };
  }

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('fades the toast out click-transparent and removes it on transitionend', () => {
    const { alpine, store, show } = setupRemoval();
    const toast = show('toast-1');
    store.remove('toast-1');
    expect(toast.classList.contains('opacity-0')).toBe(true);
    expect(toast.classList.contains('pointer-events-none')).toBe(true);
    expect(toast.isConnected).toBe(true);
    toast.dispatchEvent(new Event('transitionend'));
    expect(toast.isConnected).toBe(false);
    expect(alpine.destroyTree).toHaveBeenCalledWith(toast);
  });

  it('removes the toast via the fallback timer when transitionend never fires', () => {
    vi.useFakeTimers();
    const { alpine, store, show } = setupRemoval();
    const toast = show('toast-1');
    store.remove('toast-1');
    // The toast fades for 300ms, so the timer waits past it.
    vi.advanceTimersByTime(300);
    expect(toast.isConnected).toBe(true);
    vi.advanceTimersByTime(50);
    expect(toast.isConnected).toBe(false);
    expect(alpine.destroyTree).toHaveBeenCalledTimes(1);
    // The timer and the event are idempotent between each other.
    toast.dispatchEvent(new Event('transitionend'));
    expect(alpine.destroyTree).toHaveBeenCalledTimes(1);
  });

  // Removed inside the click that closed it, the toast would take the button's
  // other click listeners away before the browser reached them.
  it('under reduced motion, removes the toast in a later task', () => {
    vi.useFakeTimers();
    const { alpine, store, show } = setupRemoval();
    const toast = show('toast-1');
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true });
    store.remove('toast-1');
    expect(toast.isConnected).toBe(true);
    expect(alpine.destroyTree).not.toHaveBeenCalled();
    vi.advanceTimersByTime(0);
    expect(toast.isConnected).toBe(false);
    expect(alpine.destroyTree).toHaveBeenCalledTimes(1);
  });

  it('never removes a template, even when a toast repeats its id', () => {
    const { el, store, show } = setupRemoval('saved');
    const toast = show('saved');
    store.remove('saved');
    toast.dispatchEvent(new Event('transitionend'));
    expect(toast.isConnected).toBe(false);
    const template = el.querySelector('template');
    expect(template.isConnected).toBe(true);
    expect(template.classList.contains('opacity-0')).toBe(false);
  });

  it('removes a toast whose id is not a valid CSS identifier', () => {
    const { store, show } = setupRemoval();
    const toast = show('42');
    expect(() => store.remove('42')).not.toThrow();
    toast.dispatchEvent(new Event('transitionend'));
    expect(toast.isConnected).toBe(false);
  });

  it('a timed toast with such an id leaves when its timeout elapses', () => {
    vi.useFakeTimers();
    const { store, show } = setupRemoval();
    const toast = show('7', 500);
    vi.advanceTimersByTime(500);
    expect(toast.classList.contains('opacity-0')).toBe(true);
    vi.advanceTimersByTime(350);
    expect(toast.isConnected).toBe(false);
    expect(store.items.length).toBe(0);
  });

  // update and remove refuse an empty id, so a toast that kept one could never leave.
  it('gives a notification added with an empty id a generated one, so it leaves on its timeout', () => {
    vi.useFakeTimers();
    const { el, store } = setupRemoval();
    store.push('', 'basic', 'top-right', 500, {});
    store.push(null, 'basic', 'top-right', 500, {});
    const [first, second] = store.items.map((item) => item.id);
    expect(first).toMatch(/^hn./);
    expect(second).toMatch(/^hn./);
    expect(second).not.toBe(first);
    expect(el.querySelectorAll('ol > li').length).toBe(2);
    vi.advanceTimersByTime(850);
    expect(el.querySelectorAll('ol > li').length).toBe(0);
    expect(store.items.length).toBe(0);
  });

  // A leaving toast has given up its id. The mark tells a close button that an
  // x-if renders into it during the fade that there is nothing to report.
  it('marks a toast that is leaving', () => {
    const { store, show } = setupRemoval();
    const toast = show('toast-1');
    expect(toast._h_leaving).toBeUndefined();
    store.remove('toast-1');
    expect(toast._h_leaving).toBe(true);
  });

  it('ignores a second remove during the fade', () => {
    const { alpine, store, show } = setupRemoval();
    const toast = show('toast-1');
    store.remove('toast-1');
    store.remove('toast-1');
    toast.dispatchEvent(new Event('transitionend'));
    expect(alpine.destroyTree).toHaveBeenCalledTimes(1);
  });

  // The close button reads the id back from the element, where it is a string,
  // so a notification added under a number has to be found by that string.
  it('removes a toast added under a number id by the string its element carries', () => {
    const { store, show } = setupRemoval();
    const toast = show(42);
    expect(store.items[0].id).toBe('42');
    store.remove(toast.id);
    toast.dispatchEvent(new Event('transitionend'));
    expect(toast.isConnected).toBe(false);
    expect(store.items.length).toBe(0);
  });

  it('updates and removes a toast by the number it was added under, 0 included', () => {
    const { store, show } = setupRemoval();
    const toast = show(0);
    store.update(0, { title: 'Zero' });
    expect(store.items[0].data.title).toBe('Zero');
    store.remove(0);
    toast.dispatchEvent(new Event('transitionend'));
    expect(toast.isConnected).toBe(false);
    expect(store.items.length).toBe(0);
  });

  it('still refuses an empty id', () => {
    const { store } = setupRemoval();
    expect(() => store.remove('')).toThrow('Cannot remove a notification if an ID is not provided');
    expect(() => store.update(undefined, {})).toThrow('Cannot update a notification if an ID is not provided');
  });

  it('replaces a shown toast when its id is added again, each on its own timer', () => {
    vi.useFakeTimers();
    const { el, store, show } = setupRemoval();
    const first = show('saved', 500);
    vi.advanceTimersByTime(300);
    const second = show('saved', 500);
    expect(second).not.toBe(first);
    // The first one leaves at once and gives up its id, so only one element carries it.
    expect(first.classList.contains('opacity-0')).toBe(true);
    expect(first.hasAttribute('id')).toBe(false);
    expect(el.querySelectorAll('[id="saved"]').length).toBe(1);
    expect(store.items.length).toBe(1);

    // The first toast's timeout elapses during its fade and must not take the second one.
    vi.advanceTimersByTime(350);
    expect(first.isConnected).toBe(false);
    expect(second.classList.contains('opacity-0')).toBe(false);
    expect(store.items.length).toBe(1);

    // The second one leaves on its own timeout.
    vi.advanceTimersByTime(150);
    expect(second.classList.contains('opacity-0')).toBe(true);
    expect(store.items.length).toBe(0);
  });
});

describe('h-notification-list', () => {
  it('applies base classes and attributes', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = document.createElement('ol');
    const ctx = createMockContext(alpine);
    alpine._directives['h-notification-list'](el, { original: 'x-h-notification-list', modifiers: [] }, ctx);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('flex-col')).toBe(true);
    expect(el.classList.contains('divide-y')).toBe(true);
    expect(el.classList.contains('*:last-rendered:border-b-0')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('notification-list');
    expect(el.getAttribute('role')).toBe('group');
  });

  it('throws if element is not ol or ul', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = document.createElement('div');
    const ctx = createMockContext(alpine);
    expect(() => alpine._directives['h-notification-list'](el, { original: 'x-h-notification-list', modifiers: [] }, ctx)).toThrow();
  });
});

describe('h-notification', () => {
  it('applies base classes and attributes', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = document.createElement('li');
    const ctx = createMockContext(alpine);
    alpine._directives['h-notification'](el, { original: 'x-h-notification', modifiers: [] }, ctx);
    expect(el.classList.contains('pointer-events-auto')).toBe(true);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('notification');
    expect(el.getAttribute('role')).toBe('alert');
  });

  it('adds floating classes for floating modifier', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = document.createElement('li');
    const ctx = createMockContext(alpine);
    alpine._directives['h-notification'](el, { original: 'x-h-notification', modifiers: ['floating'] }, ctx);
    expect(el.classList.contains('rounded-lg')).toBe(true);
    expect(el.classList.contains('border')).toBe(true);
  });

  it('throws if element is not li', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = document.createElement('div');
    const ctx = createMockContext(alpine);
    expect(() => alpine._directives['h-notification'](el, { original: 'x-h-notification', modifiers: [] }, ctx)).toThrow();
  });
});

describe('h-notification-title', () => {
  it('applies base classes and data-slot', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = document.createElement('div');
    const ctx = createMockContext(alpine);
    alpine._directives['h-notification-title'](el, { modifiers: [] }, ctx);
    expect(el.classList.contains('text-sm')).toBe(true);
    expect(el.classList.contains('font-medium')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('notification-title');
  });
});

describe('h-notification-description', () => {
  it('applies base classes and data-slot', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = document.createElement('div');
    const ctx = createMockContext(alpine);
    alpine._directives['h-notification-description'](el, { modifiers: [] }, ctx);
    expect(el.classList.contains('text-sm')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('notification-description');
  });
});

describe('h-notification-media', () => {
  it('applies base classes and data-slot', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = document.createElement('div');
    const ctx = createMockContext(alpine);
    alpine._directives['h-notification-media'](el, { modifiers: [] }, ctx);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('flex-col')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('notification-media');
  });
});

describe('h-notification-actions', () => {
  it('applies base classes and data-slot', () => {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const el = document.createElement('div');
    const ctx = createMockContext(alpine);
    alpine._directives['h-notification-actions'](el, { modifiers: [] }, ctx);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('gap-2')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('notification-actions');
  });
});

describe('h-notification-close', () => {
  function mountClose(el, prepare) {
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const notification = document.createElement('div');
    notification.id = 'n1';
    notification.setAttribute('data-slot', 'notification');
    notification.appendChild(el);
    if (prepare) prepare(notification);
    alpine._directives['h-notification-close'](el, { modifiers: [], original: 'x-h-notification-close' }, createMockContext(alpine));
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports a notification that has no id', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    mountClose(document.createElement('button'), (notification) => notification.removeAttribute('id'));
    expect(error).toHaveBeenCalledTimes(1);
    expect(error.mock.calls[0][0]).toMatch(/must be inside a notification with an id/);
  });

  // An x-if inside a toast can render a close button while the toast fades out.
  it('reports nothing in a notification that is leaving', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    mountClose(document.createElement('button'), (notification) => {
      notification.removeAttribute('id');
      notification._h_leaving = true;
    });
    expect(error).not.toHaveBeenCalled();
  });

  it('sets data-slot="notification-close"', () => {
    const el = document.createElement('button');
    mountClose(el);
    expect(el.getAttribute('data-slot')).toBe('notification-close');
  });

  it('keeps the slot of a component on the same element', () => {
    const el = document.createElement('button');
    el.setAttribute('data-slot', 'button');
    mountClose(el);
    expect(el.getAttribute('data-slot')).toBe('button');
  });
});

describe('h-notification-overlay breakpoints', () => {
  // The overlay reads --breakpoint-lg and --breakpoint-xl from its computed
  // style, so the two are set inline and happy-dom evaluates the listeners'
  // range queries against the viewport width.
  function setupBreakpoints(width, pushBeforeMount) {
    window.happyDOM.setViewport({ width });
    const alpine = makeAlpineWithStore();
    notificationsPlugin(alpine);
    const store = alpine.store('_h_notifications');
    if (pushBeforeMount) pushBeforeMount(store);
    const el = document.createElement('section');
    el.style.setProperty('--breakpoint-lg', '64rem');
    el.style.setProperty('--breakpoint-xl', '80rem');
    const tpl = document.createElement('template');
    tpl.setAttribute('id', 'basic');
    tpl.content.appendChild(document.createElement('li'));
    el.appendChild(tpl);
    document.body.appendChild(el);
    alpine._directives['h-notification-overlay'](el, { original: 'x-h-notification-overlay', modifiers: [] }, createMockContext(alpine));
    // 0 top-left, 1 top-center, 2 top-right, 3 bottom-left, 4 bottom-center, 5 bottom-right.
    const lists = el.querySelectorAll('ol');
    function show(id, position) {
      store.push(id, 'basic', position, 0, {});
      return el.querySelector(`ol > [id="${id}"]`);
    }
    function resize(width) {
      window.happyDOM.setViewport({ width });
    }
    return { alpine, el, store, lists, show, resize };
  }

  afterEach(() => {
    window.happyDOM.setViewport({ width: 1024 });
  });

  it('gives every position its own list at xl', () => {
    const { store, lists, show } = setupBreakpoints(1400);
    expect(show('tl', 'top-left').parentElement).toBe(lists[0]);
    expect(show('tc', 'top-center').parentElement).toBe(lists[1]);
    expect(show('tr', 'top-right').parentElement).toBe(lists[2]);
    expect(show('bl', 'bottom-left').parentElement).toBe(lists[3]);
    expect(show('bc', 'bottom-center').parentElement).toBe(lists[4]);
    expect(show('br', 'bottom-right').parentElement).toBe(lists[5]);
    expect(store.items[1].position).toBe('top-center');
  });

  it('shows a center notification at the right between lg and xl', () => {
    const { store, lists, show } = setupBreakpoints(1100);
    expect(show('tc', 'top-center').parentElement).toBe(lists[2]);
    expect(show('bc', 'bottom-center').parentElement).toBe(lists[5]);
    expect(store.items[0].position).toBe('top-center');
  });

  it('shows every notification at the center below lg', () => {
    const { lists, show } = setupBreakpoints(900);
    expect(show('tr', 'top-right').parentElement).toBe(lists[1]);
    expect(show('bl', 'bottom-left').parentElement).toBe(lists[4]);
  });

  // The lg: and xl: variants that lay the lists out apply from exactly their breakpoint.
  it('takes a window exactly as wide as lg as large, and one exactly as wide as xl as extra large', () => {
    const atLg = setupBreakpoints(1024);
    expect(atLg.show('tl', 'top-left').parentElement).toBe(atLg.lists[0]);
    expect(atLg.show('tc', 'top-center').parentElement).toBe(atLg.lists[2]);
    const atXl = setupBreakpoints(1280);
    expect(atXl.show('tc', 'top-center').parentElement).toBe(atXl.lists[1]);
  });

  // A notification added in a resize handler is placed before the breakpoint
  // change of the same frame moves it, and the move gives it another class to
  // leave with before the entrance has run.
  it('drops the class a notification entered with when the window narrows before its entrance runs', () => {
    const { alpine, lists, show, resize } = setupBreakpoints(1400);
    const ticks = [];
    alpine.nextTick = (fn) => ticks.push(fn);
    const toast = show('tr', 'top-right');
    expect(toast.classList.contains('translate-x-full')).toBe(true);
    resize(900);
    expect(toast.parentElement).toBe(lists[1]);
    ticks.forEach((fn) => fn());
    expect([...toast.classList].filter((name) => name.includes('translate-'))).toEqual([]);
    expect(toast.classList.contains('opacity-0')).toBe(false);
  });

  it('moves a shown notification to the center list when the window narrows below lg', () => {
    const { store, lists, show, resize } = setupBreakpoints(1400);
    const toast = show('tr', 'top-right');
    resize(900);
    expect(toast.parentElement).toBe(lists[1]);
    expect(store.items[0].position).toBe('top-right');
    store.remove('tr');
    // It leaves the way a center notification does.
    expect(toast.classList.contains('-translate-y-full')).toBe(true);
    expect(toast.classList.contains('translate-x-full')).toBe(false);
  });

  it('moves it back to its own list when the window widens', () => {
    const { lists, show, resize } = setupBreakpoints(1400);
    const toast = show('tr', 'top-right');
    resize(900);
    resize(1400);
    expect(toast.parentElement).toBe(lists[2]);
  });

  it('a center notification shown between lg and xl follows the window both ways', () => {
    // happy-dom reports a change only against a state that starts false, so
    // the xl query is first flipped to true by a resize from 1400.
    const { lists, show, resize } = setupBreakpoints(1400);
    resize(1100);
    const toast = show('tc', 'top-center');
    expect(toast.parentElement).toBe(lists[2]);
    resize(1400);
    expect(toast.parentElement).toBe(lists[1]);
    resize(900);
    expect(toast.parentElement).toBe(lists[1]);
    resize(1100);
    expect(toast.parentElement).toBe(lists[2]);
  });

  it('replays a notification from the position it was asked for', () => {
    const { el, store, lists } = setupBreakpoints(1100, (store) => store.push('tc', 'basic', 'top-center', 0, {}));
    const toast = el.querySelector('ol > [id="tc"]');
    expect(toast.parentElement).toBe(lists[2]);
    expect(store.items[0].position).toBe('top-center');
  });

  // A moved node loses focus in a browser, so the overlay hands it back.
  it('focuses a control inside a moved notification again, without scrolling', () => {
    const { lists, show, resize } = setupBreakpoints(1400);
    const toast = show('tr', 'top-right');
    const other = show('tl', 'top-left');
    const button = document.createElement('button');
    toast.appendChild(button);
    const idle = document.createElement('button');
    other.appendChild(idle);
    button.focus();
    const focus = vi.spyOn(button, 'focus');
    const idleFocus = vi.spyOn(idle, 'focus');

    resize(900);
    expect(toast.parentElement).toBe(lists[1]);
    expect(other.parentElement).toBe(lists[1]);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(idleFocus).not.toHaveBeenCalled();
  });
});
