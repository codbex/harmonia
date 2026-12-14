import { afterEach, describe, expect, it, vi } from 'vitest';
import { getNativeNotificationPermission, isNativeNotificationSupported, requestNativeNotificationPermission, showNativeNotification } from '../../src/utils/native-notifications.js';

// `throwOnConstruct` is `true` for the error of Chromium on Android, or the
// error to throw.
function stubNotification({ permission = 'granted', requestPermission = vi.fn().mockResolvedValue('granted'), throwOnConstruct = false } = {}) {
  class NotificationStub {
    static permission = permission;
    static requestPermission = requestPermission;
    static constructed = 0;
    constructor(title, options) {
      NotificationStub.constructed++;
      if (throwOnConstruct instanceof Error) throw throwOnConstruct;
      if (throwOnConstruct) throw new TypeError("Failed to construct 'Notification': Illegal constructor. Use ServiceWorkerRegistration.showNotification() instead.");
      this.title = title;
      this.options = options;
    }
  }
  window.Notification = NotificationStub;
  return NotificationStub;
}

// happy-dom has no navigator.serviceWorker.
function stubServiceWorker({ controller = {} } = {}) {
  const registration = { showNotification: vi.fn().mockResolvedValue(undefined) };
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { controller, ready: Promise.resolve(registration) } });
  return registration;
}

afterEach(() => {
  delete window.Notification;
  delete navigator.serviceWorker;
  vi.restoreAllMocks();
});

describe('isNativeNotificationSupported', () => {
  it('returns false when the Notification API is missing', () => {
    expect(isNativeNotificationSupported()).toBe(false);
  });

  it('returns true when the Notification API is available', () => {
    stubNotification();
    expect(isNativeNotificationSupported()).toBe(true);
  });

  it.each(['default', 'denied'])('returns false when the constructor throws while permission is "%s"', (permission) => {
    stubNotification({ permission, throwOnConstruct: true });
    expect(isNativeNotificationSupported()).toBe(false);
  });

  it('tests the constructor once while permission is not granted', () => {
    const NotificationStub = stubNotification({ permission: 'default' });
    expect(isNativeNotificationSupported()).toBe(true);
    expect(isNativeNotificationSupported()).toBe(true);
    expect(NotificationStub.constructed).toBe(1);
  });

  it('constructs nothing while permission is granted', () => {
    const NotificationStub = stubNotification({ permission: 'granted' });
    expect(isNativeNotificationSupported()).toBe(true);
    expect(NotificationStub.constructed).toBe(0);
  });

  it('returns true when the constructor throws and a service worker controls the page', () => {
    stubNotification({ permission: 'default', throwOnConstruct: true });
    stubServiceWorker();
    expect(isNativeNotificationSupported()).toBe(true);
  });

  it('returns false when the constructor throws and no service worker controls the page', () => {
    stubNotification({ permission: 'default', throwOnConstruct: true });
    stubServiceWorker({ controller: null });
    expect(isNativeNotificationSupported()).toBe(false);
  });
});

describe('getNativeNotificationPermission', () => {
  it('returns "unsupported" when the Notification API is missing', () => {
    expect(getNativeNotificationPermission()).toBe('unsupported');
  });

  it.each(['default', 'granted', 'denied'])('passes through the "%s" permission', (permission) => {
    stubNotification({ permission });
    expect(getNativeNotificationPermission()).toBe(permission);
  });

  it('returns "unsupported" when the constructor throws', () => {
    stubNotification({ permission: 'default', throwOnConstruct: true });
    expect(getNativeNotificationPermission()).toBe('unsupported');
  });

  it('passes the permission through when the constructor throws and a service worker controls the page', () => {
    stubNotification({ permission: 'default', throwOnConstruct: true });
    stubServiceWorker();
    expect(getNativeNotificationPermission()).toBe('default');
  });
});

describe('requestNativeNotificationPermission', () => {
  it('resolves "unsupported" when the Notification API is missing', async () => {
    await expect(requestNativeNotificationPermission()).resolves.toBe('unsupported');
  });

  it('resolves the permission returned by the browser', async () => {
    const requestPermission = vi.fn().mockResolvedValue('denied');
    stubNotification({ requestPermission });
    await expect(requestNativeNotificationPermission()).resolves.toBe('denied');
    expect(requestPermission).toHaveBeenCalledTimes(1);
  });

  it('resolves "unsupported" without asking when the constructor throws', async () => {
    const requestPermission = vi.fn().mockResolvedValue('granted');
    stubNotification({ permission: 'default', requestPermission, throwOnConstruct: true });
    await expect(requestNativeNotificationPermission()).resolves.toBe('unsupported');
    expect(requestPermission).not.toHaveBeenCalled();
  });

  it('asks when the constructor throws and a service worker controls the page', async () => {
    const requestPermission = vi.fn().mockResolvedValue('granted');
    stubNotification({ permission: 'default', requestPermission, throwOnConstruct: true });
    stubServiceWorker();
    await expect(requestNativeNotificationPermission()).resolves.toBe('granted');
    expect(requestPermission).toHaveBeenCalledTimes(1);
  });
});

describe('showNativeNotification', () => {
  it('throws when no title is provided', () => {
    expect(() => showNativeNotification()).toThrow(/must have a title/);
  });

  it('throws for a missing title even when the API is unsupported', () => {
    expect(() => showNativeNotification('')).toThrow(/must have a title/);
  });

  it('returns null when the Notification API is missing', () => {
    expect(showNativeNotification('Hello')).toBeNull();
  });

  it.each(['default', 'denied'])('returns null without constructing when permission is "%s"', (permission) => {
    stubNotification({ permission });
    expect(showNativeNotification('Hello')).toBeNull();
  });

  it('constructs and returns the notification when permission is granted', () => {
    const NotificationStub = stubNotification();
    const options = { body: 'Body text', icon: '/icon.jpg', image: '/image.jpg', badge: '/badge.png' };
    const result = showNativeNotification('Hello', options);
    expect(result).toBeInstanceOf(NotificationStub);
    expect(result.title).toBe('Hello');
    expect(result.options).toEqual(options);
  });

  it("returns null and warns once with the browser's error when the constructor throws", () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    stubNotification({ throwOnConstruct: true });
    expect(showNativeNotification('Hello')).toBeNull();
    expect(showNativeNotification('Hello again')).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('Illegal constructor');
  });

  // The warning is kept per message, so each test here throws its own.
  it('warns again when the browser refuses a notification for another reason', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    stubNotification({ throwOnConstruct: new TypeError('Notifications which set the renotify flag must specify a non-empty tag.') });
    expect(showNativeNotification('Hello', { renotify: true })).toBeNull();
    stubNotification({ throwOnConstruct: new TypeError('Silent notifications must not specify vibration patterns.') });
    expect(showNativeNotification('Hello', { silent: true, vibrate: [100] })).toBeNull();
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls[0][0]).toContain('renotify flag');
    expect(warn.mock.calls[1][0]).toContain('vibration patterns');
  });

  it('shows through the service worker when the constructor failed the support test', async () => {
    const NotificationStub = stubNotification({ permission: 'default', throwOnConstruct: true });
    const registration = stubServiceWorker();
    expect(isNativeNotificationSupported()).toBe(true);
    NotificationStub.permission = 'granted';
    const options = { body: 'Body text', tag: 'export' };
    const result = showNativeNotification('Hello', options);
    expect(result).toBeInstanceOf(Promise);
    await expect(result).resolves.toBeUndefined();
    expect(registration.showNotification).toHaveBeenCalledWith('Hello', options);
  });

  it('falls back to the service worker when the constructor throws under a granted permission', async () => {
    stubNotification({ permission: 'granted', throwOnConstruct: true });
    const registration = stubServiceWorker();
    const result = showNativeNotification('Hello');
    expect(result).toBeInstanceOf(Promise);
    await result;
    expect(registration.showNotification).toHaveBeenCalledWith('Hello', undefined);
  });

  it('keeps using the constructor where it works, even with a service worker', () => {
    const NotificationStub = stubNotification({ permission: 'granted' });
    const registration = stubServiceWorker();
    expect(showNativeNotification('Hello')).toBeInstanceOf(NotificationStub);
    expect(registration.showNotification).not.toHaveBeenCalled();
  });
});
