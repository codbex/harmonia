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

// The browser errors already reported, so a notification shown in a loop logs
// its error once.
const warned = new Set();

const showNativeNotification = (title, options) => {
  if (!title) {
    throw new Error('Native notification must have a title');
  }
  if (!isNativeNotificationSupported() || window.Notification.permission !== 'granted') return null;
  try {
    return new window.Notification(title, options);
  } catch (error) {
    // Reached on a platform whose constructor throws (see above), or for
    // options the browser refuses, such as `actions`, which only a service
    // worker accepts, or `renotify` without a `tag`.
    // The two cannot be told apart, so support is not switched off here.
    // A worker that controls the page gets the notification.
    // Without one, the browser's own error says which of the two it was.
    if (hasServiceWorker()) return showThroughServiceWorker(title, options);
    if (!warned.has(error.message)) {
      warned.add(error.message);
      console.warn(`Native notification was not shown: ${error.message}`);
    }
    return null;
  }
};

export { getNativeNotificationPermission, isNativeNotificationSupported, requestNativeNotificationPermission, showNativeNotification };
