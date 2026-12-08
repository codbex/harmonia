# Native Notifications

Utility functions for showing operating system notifications through the browser's Notification API.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Usage

Use these functions to notify the user outside the page, for example when a long-running task finishes while they are on another tab or in another application. For a message inside the page, use the Notifications component.

## Behavior

Most browsers ignore a permission request that is not triggered by a user gesture such as a button click. The browser remembers the user's decision, so the permission prompt only appears while the permission is in its `default` state. Once denied, notifications can only be re-enabled from the browser's site settings.

Chromium-based browsers on Android show notifications only through a service worker. There these functions use the site's own service worker once it controls the page, and report the browser as unsupported without one. For a notification shown through the worker, `showNativeNotification` returns a `Promise` instead of a `Notification`, and a click on the notification reaches the worker's `notificationclick` event, not the page. Support can be tested only while the permission is not granted. A site that already holds the permission when the page loads, with no worker controlling the page, is therefore reported as supported on such a browser, and `showNativeNotification` returns `null`.

## API

### Functions

| Property                            | Arguments          | Returns                                                   | Description                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------------------- | ------------------ | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| isNativeNotificationSupported       | none               | boolean                                                   | Whether the page can show a native notification.                                                                                                                                                                                                                                                                                                                                                            |
| getNativeNotificationPermission     | none               | `granted`<br />`denied`<br />`default`<br />`unsupported` | The current notification permission. `unsupported` is returned when the page cannot show native notifications.                                                                                                                                                                                                                                                                                              |
| requestNativeNotificationPermission | none               | `Promise` resolving to the permission                     | Asks the user for permission to show notifications. Resolves to `unsupported` without asking the user when the page cannot show native notifications.                                                                                                                                                                                                                                                       |
| showNativeNotification              | title<br />options | `Notification`, `Promise` or `null`                       | Shows a native notification. `options` is the standard [Notification options object](https://developer.mozilla.org/en-US/docs/Web/API/Notification/Notification#options) (`body`, `icon`, `image`, `badge`, `tag`, `silent` and more), passed to the browser unchanged. Returns a `Promise` when the notification is shown through the site's service worker, and `null` when unsupported or not permitted. |

> **Note:** Images
> `icon` shows a small image next to the notification text, `image` shows a large picture in the notification body and `badge` provides a monochrome icon for places like the Android status bar. Support for `image` varies by platform. Chromium-based browsers show it, while others ignore it gracefully. Use raster formats such as PNG or JPEG, as some platforms do not render SVG icons.

## Examples

### In plain JS

Check that the browser supports notifications, ask for permission while it is still `default`, then show the notification. When the result is a `Notification`, it takes an `onclick` handler or a `close()` call.

```js
async function notifyExportFinished() {
  if (!Harmonia.isNativeNotificationSupported()) return;
  if (Harmonia.getNativeNotificationPermission() === 'default') {
    await Harmonia.requestNativeNotificationPermission();
  }
  const notification = Harmonia.showNativeNotification('Export finished', {
    body: 'Your report is ready to download.',
    icon: '/images/logo.jpg',
    image: '/images/report-preview.jpg',
  });
  if (notification instanceof Notification) {
    notification.onclick = () => window.focus();
  }
}
```

### In a module

```js
import { getNativeNotificationPermission, isNativeNotificationSupported, requestNativeNotificationPermission, showNativeNotification } from '@codbex/harmonia';

async function notifyExportFinished() {
  if (!isNativeNotificationSupported()) return;
  if (getNativeNotificationPermission() === 'default') {
    await requestNativeNotificationPermission();
  }
  const notification = showNativeNotification('Export finished', {
    body: 'Your report is ready to download.',
    icon: '/images/logo.jpg',
    image: '/images/report-preview.jpg',
  });
  if (notification instanceof Notification) {
    notification.onclick = () => window.focus();
  }
}
```

### With a service worker

Where the browser shows notifications only through a service worker, the site serves a worker script over HTTPS from its own origin and registers it. `clients.claim()` lets the worker control the page on the first visit, without a reload, and its `notificationclick` handler brings the page to the front, or opens it when it was closed.

```js
// sw.js, at the root of the site
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window' }).then((windows) => (windows.length ? windows[0].focus() : self.clients.openWindow('/'))));
});
```

The page registers the worker once, and `notifyExportFinished` above then works unchanged.

```js
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js');
}
```

### In Alpine markup

Inside Alpine markup the same functions are the `isSupported`, `getPermission`, `requestPermission` and `show` methods of the `$notifications.native` magic. Each button here is enabled only while its step can run.

```html
<div x-data="{ permission: $notifications.native.getPermission() }" class="hbox gap-4">
  <button x-h-button :disabled="permission !== 'default'" @click="permission = await $notifications.native.requestPermission()">Allow notifications</button>
  <button x-h-button data-variant="outline" :disabled="permission !== 'granted'" @click="$notifications.native.show('Export finished', { body: 'Your report is ready to download.' })">Notify me</button>
</div>
```

Full docs: https://www.codbex.com/harmonia/utilities/native-notifications.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
