// Checked per call, not at import time, so this module is safe to import in
// server bundles and in browsers without the Notification API.
const hasNotificationApi = () => typeof window !== 'undefined' && typeof window.Notification !== 'undefined';

// Chromium on Android exposes Notification but its constructor throws, since
// pages there may only show notifications through a service worker. Calling
// the constructor is the only way to tell, and it is only safe while
// permission is not granted. The browser then fires `error` on the
// notification instead of showing it. Once granted, support is assumed. The
// result is kept per constructor, so a replaced window.Notification is tested
// again. Where the constructor cannot be used, the site's own service worker
// shows the notification, once it controls the page.
const constructible = new WeakMap();

// A controller is the only synchronous sign of an active worker. There is no
// navigator.serviceWorker in insecure contexts and some private modes.
const hasServiceWorker = () => !!navigator.serviceWorker?.controller;

const showThroughServiceWorker = (title, options) => navigator.serviceWorker.ready.then((registration) => registration.showNotification(title, options));

const isNativeNotificationSupported = () => {
  if (!hasNotificationApi()) return false;
  const Notification = window.Notification;
  if (!constructible.has(Notification) && Notification.permission !== 'granted') {
    try {
      new Notification('');
      constructible.set(Notification, true);
    } catch {
      constructible.set(Notification, false);
    }
  }
  return constructible.get(Notification) !== false || hasServiceWorker();
};

const getNativeNotificationPermission = () => {
  if (!isNativeNotificationSupported()) return 'unsupported';
  return window.Notification.permission;
};

const requestNativeNotificationPermission = () => {
  if (!isNativeNotificationSupported()) return Promise.resolve('unsupported');
  return window.Notification.requestPermission();
};

let warned = false;

const showNativeNotification = (title, options) => {
  if (!title) {
    throw new Error('Native notification must have a title');
  }
  if (!isNativeNotificationSupported() || window.Notification.permission !== 'granted') return null;
  if (constructible.get(window.Notification) === false) return showThroughServiceWorker(title, options);
  try {
    return new window.Notification(title, options);
  } catch {
    // Reached on a platform whose constructor throws (see above) when
    // permission was granted before support could be tested, or for options
    // only a service worker accepts, such as `actions`, so support is not
    // switched off here.
    if (hasServiceWorker()) return showThroughServiceWorker(title, options);
    if (!warned) {
      warned = true;
      console.warn('Native notifications cannot be constructed on this platform');
    }
    return null;
  }
};

export { getNativeNotificationPermission, isNativeNotificationSupported, requestNativeNotificationPermission, showNativeNotification };
