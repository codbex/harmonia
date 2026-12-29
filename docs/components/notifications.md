# Notifications

The Notification component is used to present important system feedback, status updates, or contextual information to the user. Notifications communicate events that require awareness, confirmation, or action without interrupting the current workflow.

## Usage

Use Notifications to inform users about the result of an action, system state changes, or important contextual information.

- Keep messages concise and actionable.
- Prioritize clarity over technical detail.
- Match the notification style to the severity and urgency of the message.
- Use consistent wording and visual patterns across the product.
- Include actions only when users can meaningfully respond.
- Avoid showing multiple notifications simultaneously unless necessary.

## Behavior

To show only some of the notifications of an `x-h-notification-list`, filter the array that `x-for` iterates. Notifications hidden with `x-show`, the `hidden` attribute or an `x-if` inside the `x-for` also keep the dividers between the ones shown, but in a long list they are slow and hiding most of a thousand items can take more than a second. Don't hide a notification with a class such as `hidden`, which can leave a line under the last one shown.

## API Reference

The notification component contains a [magic method](https://alpinejs.dev/globals/alpine-data#using-magic-properties) called `$notifications`.
It is used to add, update and remove notifications from the global state.
Outside a component, such as in a store, the same object is `Harmonia.notifications`, or `notifications` imported from `@codbex/harmonia`.

### Component attribute(s)

```
x-h-notification-overlay
x-h-notification-list
x-h-notification
x-h-notification-media
x-h-notification-title
x-h-notification-description
x-h-notification-actions
x-h-notification-close
```

- `x-h-notification-overlay`

There can only be one `x-h-notification-overlay` element in the entire application.
Notification templates are placed inside it and each template must have an id.

- `x-h-notification-close`

This component does not render any UI. It adds a click listener to the element that it is attached to and handles all the logic for closing the notification from within it.

### Magic properties

| Property       | Type     | Description                       |
| -------------- | -------- | --------------------------------- |
| add            | function | Adds a notification.              |
| update         | function | Updates a notification.           |
| remove         | function | Removes a notification.           |
| addListener    | function | Adds a notification listener.     |
| removeListener | function | Removes a notification listener.  |
| native         | object   | Native (OS) notification helpers. |

#### Arguments

- `add` function

::: info Named arguments
The `add` function uses object destructuring for its arguments. You will need to call it by passing a single object containing the arguments.
:::

| Argument | Type                                                                                                      | Required | Description                                                                                                                                                                                                                                                                                                               |
| -------- | --------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id       | string                                                                                                    | false    | Unique notification ID. When omitted or empty, an ID is generated. It is set as the `id` of the rendered notification element, so it must be unique in the whole document, template IDs included. A number is taken as its string form. Adding a notification with the ID of one that is shown replaces it.               |
| template | string                                                                                                    | true     | Template ID.                                                                                                                                                                                                                                                                                                              |
| position | `top-left`<br />`top-center`<br />`top-right`<br />`bottom-left`<br />`bottom-center`<br />`bottom-right` | false    | Notification position. Defaults to `top-right`. On medium-size screens, a center notification is shown at the top or bottom right. On mobile screens, every notification is shown at the top or bottom center. A notification that is already shown moves to its new place when the window is resized across these sizes. |
| timeout  | number                                                                                                    | false    | Milliseconds before the notification is removed. Defaults to `5000`. Use `0` for a notification that should not be removed automatically.                                                                                                                                                                                 |
| data     | object                                                                                                    | false    | Contains all the properties that will be used to render the notification template.                                                                                                                                                                                                                                        |
| sound    | boolean<br />string (URL)                                                                                 | false    | Plays a sound once, when the notification is shown. `true` plays the built-in chime, a URL string plays that audio file and `false` keeps this notification silent. When omitted, the overlay's `data-sound` default applies.                                                                                             |

```js
this.$notifications.add({
  id: 'fileDeleted',
  template: 'basic',
  position: 'bottom-center',
  data: {
    title: 'Delete operation',
    message: 'File X was deleted',
  },
});
```

- `update` function

::: info Named arguments
The `update` function uses object destructuring for its arguments.
:::

| Argument | Type   | Required | Description                                                                                                                  |
| -------- | ------ | -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| id       | string | true     | Notification ID.                                                                                                             |
| data     | object | true     | Contains the updated properties. They are merged with the existing data, so only the changed properties need to be provided. |

```js
this.$notifications.update({
  id: 'fileDeleted',
  data: {
    message: 'File X was restored',
  },
});
```

- `remove` function

| Argument | Type   | Required | Description      |
| -------- | ------ | -------- | ---------------- |
| id       | string | true     | Notification ID. |

```js
this.$notifications.remove('fileDeleted');
```

- `addListener` function

| Argument   | Returns                   | Type   | Required | Description                                                                                |
| ---------- | ------------------------- | ------ | -------- | ------------------------------------------------------------------------------------------ |
| `listener` | Listener reference object | object | true     | Contains callbacks for one or more of the three events - `added`, `updated` and `removed`. |

- `listener` object functions

| function | Arguments    | Required | Description                                                                                                                   |
| -------- | ------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------- |
| added    | `item`       | false    | Called when a notification has been added. First argument is the notification object.                                         |
| updated  | `id`, `data` | false    | Called when a notification has been updated. First argument is the notification ID and the second is the updated data object. |
| removed  | `id`         | false    | Called when a notification has been removed. First argument is the notification ID.                                           |

```js
const listenerRef = this.$notifications.addListener({
  added(item) {
    console.log(item);
  },
  updated(id, data) {
    console.log(id, data);
  },
  removed(id) {
    console.log(id);
  },
});
```

- `removeListener` function

| Argument           | Returns | Type   | Required | Description                                                            |
| ------------------ | ------- | ------ | -------- | ---------------------------------------------------------------------- |
| Listener reference | void    | object | true     | The listener reference that is returned by the `addListener` function. |

```js
this.$notifications.removeListener(listenerRef);
```

- `native` object

The `native` object bridges to the browser's Notification API for notifications shown by the operating system. It is fully separate from the in-page notifications above, so you decide when a message appears inside the page and when it goes to the system. See the [Native Notifications](/utilities/native-notifications) utility for details, including image support.

| Function          | Arguments          | Returns                                                   | Description                                                                                                                                                                                                                      |
| ----------------- | ------------------ | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| isSupported       | none               | boolean                                                   | Whether the page can show native notifications once the user allows them.                                                                                                                                                        |
| getPermission     | none               | `granted`<br />`denied`<br />`default`<br />`unsupported` | The current notification permission, or `unsupported` when `isSupported` is `false`.                                                                                                                                             |
| requestPermission | none               | `Promise` resolving to the permission                     | Asks the user for permission to show notifications. Call it from a user gesture.                                                                                                                                                 |
| show              | title<br />options | `Notification`, `Promise` or `null`                       | Shows a native notification. `options` supports the standard options such as `body`, `icon` and `image`. Returns a `Promise` when the notification is shown through the site's service worker, and `null` when nothing is shown. |

```js
if (this.$notifications.native.getPermission() === 'granted') {
  this.$notifications.native.show('Harmonia', { body: 'A native notification.' });
}
```

### Attributes

#### x-h-notification-overlay

| Attribute       | Values                              | Required | Description                                                                                                                                                                                                                                                                                                                                                      |
| --------------- | ----------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-sound      | `true`<br />`false`<br />URL string | false    | Sets the default sound for every notification shown by this overlay. `data-sound` or `data-sound="true"` plays the built-in chime, `data-sound="false"` or omitting the attribute keeps notifications silent, and any other value is treated as the URL of an audio file to play. A notification can always override this default with its own `sound` argument. |
| data-sound-wait | `true`<br />`false`                 | false    | Keeps a sound the browser blocked, such as one added before the user interacted with the page, and plays it when the user next interacts with the page. With `false` or without the attribute, such a sound is dropped.                                                                                                                                          |

#### x-h-notification

| Attribute    | Values  | Required | Description                      |
| ------------ | ------- | -------- | -------------------------------- |
| data-unread  | boolean | false    | Marks the notification as unread |
| data-variant | `toast` | false    | Toast style notification         |

#### x-h-notification-actions

| Attribute        | Values                      | Required | Description                           |
| ---------------- | --------------------------- | -------- | ------------------------------------- |
| data-orientation | `vertical`<br/>`horizontal` | false    | Changes the alignment of the actions. |

### Modifiers

#### x-h-notification

| Modifier | Type    | Required | Description                                          |
| -------- | ------- | -------- | ---------------------------------------------------- |
| floating | boolean | false    | Adds rounded corners and shadow to the notification. |

### Data Slots

| Slot                       | Element                                                                                  |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| `notification-overlay`     | `x-h-notification-overlay`                                                               |
| `notification-list`        | `x-h-notification-list`                                                                  |
| `notification`             | `x-h-notification`                                                                       |
| `notification-media`       | `x-h-notification-media`                                                                 |
| `notification-title`       | `x-h-notification-title`                                                                 |
| `notification-description` | `x-h-notification-description`                                                           |
| `notification-actions`     | `x-h-notification-actions`                                                               |
| `notification-close`       | `x-h-notification-close`, unless another component on the same element sets its own slot |

## Examples

### Notification Overlay

In order to show a notification, you must place a `x-h-notification-overlay` component inside your application.

It is recommended to place it inside the body tag or the topmost element initialized with Alpine.

You can define multiple notification templates. Templates are not monitored for changes, so once the overlay initializes, any changes or new template additions will not be applied.

<LiveExample data-class="p-0 border-0">

```html
<section x-h-notification-overlay>
  <template id="basic">
    <li x-h-notification.floating>
      <div x-h-notification-title x-text="title"></div>
    </li>
  </template>
  <template id="progress">
    <li x-h-notification.floating class="hbox min-w-xs">
      <template x-if="progress >= 100">
        <div x-h-notification-media>
          <div x-h-avatar class="size-9" data-variant="information">
            <svg x-h-icon data-icon="circle-info" role="img" aria-label="info"></svg>
          </div>
        </div>
      </template>
      <template x-if="progress < 100">
        <div x-h-notification-actions data-orientation="vertical">
          <button x-h-button x-h-notification-close class="rounded-full" data-size="icon" data-variant="outline" aria-label="cancel">
            <svg x-h-icon data-icon="close" role="presentation"></svg>
          </button>
        </div>
      </template>
      <div class="vbox flex-1 gap-2">
        <h1 x-h-notification-title x-text="title"></h1>
        <div x-h-progress="progress"></div>
      </div>
    </li>
  </template>
</section>
```

</LiveExample>

- Lucide icons

The recommended way to render Lucide icons inside notifications is the [Lucide plugin](/plugins/lucide): add `x-h-lucide` to each icon placeholder and it renders automatically as each notification is shown, with no extra configuration.

```html
<svg data-lucide="bell" x-h-lucide></svg>
```

If you do not use the plugin, then you must enable template icon replacement in the `createIcons` configuration object, since the icons live inside a `<template>`.

```js
lucide.createIcons({ inTemplates: true });
```

### Notification Item

The notification item has four inner components but they have no strict structure. This gives you the flexibility to design your own notification.

- #### Toast-like notification

<LiveExample data-class="vbox items-start">

```html
<li x-h-notification.floating data-variant="toast">
  <div x-h-notification-title>Toast</div>
</li>
```

</LiveExample>

- #### Basic notification with icon

<LiveExample data-class="vbox items-start">

```html
<li x-h-notification.floating class="hbox items-center">
  <div x-h-notification-media>
    <svg x-h-icon data-icon="circle-info" role="presentation"></svg>
  </div>
  <div x-h-notification-title>Notification</div>
</li>
```

</LiveExample>

- #### Closable notification with icon, title and description

<LiveExample data-class="vbox items-start">

```html
<li x-h-notification.floating class="hbox">
  <div x-h-notification-media>
    <svg x-h-icon data-icon="circle-info" class="size-6" role="img" aria-label="Notification icon"></svg>
  </div>
  <div class="vbox flex-1">
    <h1 x-h-notification-title>Notification</h1>
    <p x-h-notification-description>Lorem ipsum dolor sit amet, consectetur adipiscing elit...</p>
  </div>
  <div x-h-notification-actions data-orientation="vertical">
    <button x-h-button data-variant="transparent" data-size="icon-sm" aria-label="close notification">
      <svg x-h-icon data-icon="close" role="presentation"></svg>
    </button>
  </div>
</li>
```

</LiveExample>

- #### Closable notification with avatar, title and description

<LiveExample data-class="vbox items-start">

```html
<li x-h-notification.floating class="hbox">
  <div x-h-notification-media>
    <div x-h-avatar>
      <img x-h-avatar-image src="/harmonia/logo/harmonia-square.svg" alt="@harmonia" />
      <div x-h-avatar-fallback>HM</div>
    </div>
  </div>
  <div class="vbox flex-1">
    <h1 x-h-notification-title>Notification</h1>
    <p x-h-notification-description>Lorem ipsum dolor sit amet, consectetur adipiscing elit...</p>
  </div>
  <div x-h-notification-actions data-orientation="vertical">
    <button x-h-button data-variant="transparent" data-size="icon-sm" aria-label="close notification">
      <svg x-h-icon data-icon="close" role="presentation"></svg>
    </button>
  </div>
</li>
```

</LiveExample>

- #### File deleted notification with undo button

<LiveExample data-class="vbox items-start">

```html
<li x-h-notification.floating class="hbox items-center">
  <div x-h-notification-title>File deleted</div>
  <div x-h-notification-actions data-orientation="horizontal">
    <button x-h-button data-size="sm" data-variant="outline">Undo</button>
  </div>
</li>
```

</LiveExample>

- #### Progress notification with cancel button

<LiveExample data-class="vbox items-start">

```html
<li x-h-notification.floating class="hbox">
  <div x-h-notification-actions data-orientation="vertical">
    <button x-h-button class="rounded-full" data-size="icon" data-variant="outline" aria-label="cancel">
      <svg x-h-icon data-icon="close" role="presentation"></svg>
    </button>
  </div>
  <div class="vbox flex-1 gap-2">
    <h1 x-h-notification-title>Generating project...</h1>
    <div x-h-progress="40"></div>
  </div>
</li>
```

</LiveExample>

- #### Upload notification with actions

<LiveExample data-class="vbox items-start">

```html
<li x-h-notification.floating class="vbox gap-2">
  <div x-h-notification-title class="hbox items-center gap-2">
    <svg x-h-icon data-icon="import" class="size-6" role="presentation"></svg>
    <span class="text-lg">Uploading in progress</span>
  </div>
  <p x-h-notification-description>Please wait while your file is being uploaded.<br />This may take a moment.</p>
  <div x-h-progress="40"></div>
  <div x-h-notification-actions data-orientation="horizontal">
    <button x-h-button class="flex-1" data-variant="outline">Cancel upload</button>
    <button x-h-button class="flex-1" data-variant="primary">Show all</button>
  </div>
</li>
```

</LiveExample>

- #### Chat notification with avatar and reply button

<LiveExample data-class="vbox items-start">

```html
<li x-h-notification.floating class="hbox">
  <div x-h-notification-media class="justify-start">
    <div x-h-avatar class="size-10">
      <img x-h-avatar-image src="/harmonia/logo/harmonia-square.svg" alt="@harmonia" />
      <div x-h-avatar-fallback>HM</div>
    </div>
  </div>
  <div class="vbox flex-1 gap-1">
    <h1 x-h-notification-title>Harmonia Doe</h1>
    <p x-h-notification-description>I just received the document. It looks good.</p>
    <div x-h-notification-actions class="pt-2" data-orientation="horizontal">
      <button x-h-button data-variant="primary" data-size="sm">
        <svg x-h-icon data-icon="reply" role="presentation"></svg>
        Reply
      </button>
    </div>
  </div>
  <div x-h-notification-actions data-orientation="vertical" class="justify-start">
    <button x-h-button data-variant="transparent" data-size="icon-sm" aria-label="close notification">
      <svg x-h-icon data-icon="close" role="presentation"></svg>
    </button>
  </div>
</li>
```

</LiveExample>

- #### Information variant notification

<LiveExample data-class="vbox items-start">

```html
<li x-h-notification.floating class="hbox items-center">
  <div x-h-notification-media>
    <div x-h-avatar class="rounded-lg" data-variant="information">
      <svg x-h-icon data-icon="circle-info" role="img" aria-label="info"></svg>
    </div>
  </div>
  <div x-h-notification-title>Information</div>
</li>
```

</LiveExample>

- #### Warning variant notification

<LiveExample data-class="vbox items-start">

```html
<li x-h-notification.floating class="hbox items-center">
  <div x-h-notification-media>
    <div x-h-avatar class="rounded-lg" data-variant="warning">
      <svg x-h-icon data-icon="circle-warning" role="img" aria-label="warning"></svg>
    </div>
  </div>
  <div x-h-notification-title>Warning</div>
</li>
```

</LiveExample>

- #### Success variant notification

<LiveExample data-class="vbox items-start">

```html
<li x-h-notification.floating class="hbox items-center">
  <div x-h-notification-media>
    <div x-h-avatar class="rounded-lg" data-variant="positive">
      <svg x-h-icon data-icon="circle-success" role="img" aria-label="success"></svg>
    </div>
  </div>
  <div x-h-notification-title>Success</div>
</li>
```

</LiveExample>

- #### Error variant notification

<LiveExample data-class="vbox items-start">

```html
<li x-h-notification.floating class="hbox items-center">
  <div x-h-notification-media>
    <div x-h-avatar class="rounded-lg" data-variant="negative">
      <svg x-h-icon data-icon="circle-error" role="img" aria-label="error"></svg>
    </div>
  </div>
  <div x-h-notification-title>Error</div>
</li>
```

</LiveExample>

### Notification Popover List

You can use the notification list anywhere but the most common place is usually inside a popover in a toolbar.

<LiveExample>

```html
<header x-h-toolbar>
  <img x-h-toolbar-image src="/harmonia/logo/harmonia.svg" alt="@harmonia" />
  <h1 x-h-toolbar-title>Harmonia</h1>
  <div x-h-toolbar-spacer></div>
  <button x-h-button x-h-popover-trigger data-variant="transparent" data-size="icon" aria-label="Notifications">
    <svg x-h-lucide role="presentation" data-lucide="bell"></svg>
  </button>
  <div x-h-popover data-innerclicks="true" class="w-full" data-max-w="lg">
    <div x-h-toolbar data-size="md">
      <span x-h-toolbar-title>Notifications (3)</span>
      <div x-h-toolbar-spacer></div>
      <button x-h-button data-size="md" data-variant="transparent">
        <svg x-h-icon data-icon="trash" role="presentation"></svg>
        <span>Clear</span>
      </button>
    </div>
    <ol x-h-notification-list>
      <li x-h-notification class="hbox" data-unread="true">
        <div x-h-notification-media class="justify-start">
          <div x-h-avatar class="size-10">
            <img x-h-avatar-image src="/harmonia/logo/harmonia-square.svg" alt="@harmonia" />
            <div x-h-avatar-fallback>HM</div>
          </div>
        </div>
        <div class="vbox flex-1 gap-1">
          <h1 x-h-notification-title>Harmonia Doe</h1>
          <p x-h-notification-description>I just received the document. It looks good.</p>
          <div x-h-notification-actions class="pt-2" data-orientation="horizontal">
            <button x-h-button data-variant="primary" data-size="sm">
              <svg x-h-icon data-icon="reply" role="presentation"></svg>
              Reply
            </button>
          </div>
        </div>
        <div x-h-notification-actions data-orientation="vertical" class="justify-start">
          <button x-h-button data-variant="transparent" data-size="icon-sm" aria-label="close notification">
            <svg x-h-icon data-icon="close" role="presentation"></svg>
          </button>
        </div>
      </li>
      <li x-h-notification class="hbox items-center">
        <div x-h-notification-media class="w-10">
          <div x-h-avatar class="rounded-lg" data-variant="negative">
            <svg x-h-icon data-icon="circle-error" role="img" aria-label="error"></svg>
          </div>
        </div>
        <div class="vbox flex-1">
          <h1 x-h-notification-title>Generation failed</h1>
          <p x-h-notification-description>Failed to generate a monthly report. Check console log.</p>
        </div>
        <div x-h-notification-actions data-orientation="vertical">
          <button x-h-button data-variant="transparent" data-size="icon-sm" aria-label="close notification">
            <svg x-h-icon data-icon="close" role="presentation"></svg>
          </button>
        </div>
      </li>
      <li x-h-notification class="hbox items-center">
        <div x-h-notification-media class="w-10">
          <svg x-h-icon data-icon="circle-info" class="size-6" role="img" aria-label="info"></svg>
        </div>
        <div x-h-notification-title class="flex-1">Monthly report generation started</div>
        <div x-h-notification-actions data-orientation="vertical">
          <button x-h-button data-variant="transparent" data-size="icon-sm" aria-label="close notification">
            <svg x-h-icon data-icon="close" role="presentation"></svg>
          </button>
        </div>
      </li>
    </ol>
  </div>
</header>
```

</LiveExample>

### Add a notification

The `$notifications` magic can be used both from inline HTML and from inside a component object.

**Inline**

<LiveExample data-exclude="generator">

```html
<button x-h-button @click="$notifications.add({ template: 'basic', data: { title: 'You have been notified.' } })">Notify</button>
```

</LiveExample>

**Component Object**

<LiveExample data-exclude="generator">

```html
<div x-data="notifyController">
  <button x-h-button @click="notify()">Notify</button>
</div>

<script>
  Alpine.data('notifyController', () => ({
    notify() {
      this.$notifications.add({
        template: 'basic',
        data: {
          title: 'You have been notified.',
        },
      });
    },
  }));
</script>
```

</LiveExample>

### Add a notification from outside a component

A store, a socket handler or any other script outside a component adds notifications through `Harmonia.notifications`, the same object `$notifications` returns, once Alpine has started. A notification added before the overlay is on the page, is shown as soon as the overlay is. In a module build, import `notifications` from `@codbex/harmonia` instead. Here a store warns that the session has expired.

<LiveExample data-exclude="generator">

```html
<div x-data>
  <button x-h-button @click="$store.sessionDemo.expire()">Expire session</button>
</div>

<script>
  Alpine.store('sessionDemo', {
    expire() {
      Harmonia.notifications.add({
        template: 'basic',
        data: {
          title: 'Your session has expired.',
        },
      });
    },
  });
</script>
```

</LiveExample>

### Notification with progress

Notifications can contain actions and dynamic information. The following example simulates a generation progress notification.

<LiveExample data-exclude="generator">

```html
<div x-data="notifyProgress">
  <button x-h-button @click="showNotification">Start</button>
</div>
<script>
  Alpine.data('notifyProgress', () => ({
    progress: 0,
    intervalID: undefined,
    showNotification() {
      // If there is an intervalID, that means the notification is already shown
      if (!this.intervalID) {
        // Reset the progress
        this.progress = 10;

        // Add the notification and set the timeout to 0, so it wouldn't automatically remove itself
        this.$notifications.add({
          id: 'progress-demo',
          template: 'progress',
          data: {
            title: 'Generating...',
            progress: this.progress,
          },
          timeout: 0,
        });

        // Notification listeners do not have the access to the same 'this' object as the controller.
        // We can work around this by creating a function and calling it instead.
        const clearNotification = () => {
          clearInterval(this.intervalID);
          this.intervalID = undefined;
          // Remove the notification listener
          this.$notifications.removeListener(listenerRef);
        };

        // Add a notification listener that will watch for removal changes.
        // If the user has canceled the notification, cancel the interval and progress update.
        const listenerRef = this.$notifications.addListener({
          removed(id) {
            if (id === 'progress-demo') {
              clearNotification();
            }
          },
        });

        // Simulate work with setInterval
        this.intervalID = setInterval(() => {
          this.progress += 10;
          if (this.progress >= 100) {
            this.$notifications.update({
              id: 'progress-demo',
              data: {
                title: 'Generated!',
                progress: 100,
              },
            });
            clearNotification();
            // Remove the notification
            setTimeout(() => {
              this.$notifications.remove('progress-demo');
            }, 3000);
          } else {
            this.$notifications.update({
              id: 'progress-demo',
              data: {
                progress: this.progress,
              },
            });
          }
        }, 1000);
      }
    },
  }));
</script>
```

</LiveExample>

### Notification Position

<LiveExample>

```html
<div class="size-full" x-data="notifyPosition">
  <div class="grid size-full grid-cols-3 place-content-center gap-4">
    <button x-h-button @click="notify('top-left')">Top Left</button>
    <button x-h-button @click="notify('top-center')">Top Center</button>
    <button x-h-button @click="notify('top-right')">Top Right</button>
    <button x-h-button @click="notify('bottom-left')">Bottom Left</button>
    <button x-h-button @click="notify('bottom-center')">Bottom Center</button>
    <button x-h-button @click="notify('bottom-right')">Bottom Right</button>
  </div>
</div>
<script>
  Alpine.data('notifyPosition', () => ({
    notify(pos) {
      this.$notifications.add({ template: 'basic', position: pos, data: { title: pos }, timeout: 3000 });
    },
  }));
</script>
```

</LiveExample>

### Notification Sound

Notifications can play a sound when they appear. Pass `sound: true` for the built-in chime or a URL for a custom audio file. A `data-sound` attribute on the overlay sets a default for every notification, which each notification can override with its own `sound` value, including `sound: false` to stay silent. Audio files play one at a time, so a notification's audio file stops one that is still playing.

Browsers only allow audio after the user has interacted with the page. These examples are triggered by a click, so the sound always plays.

<LiveExample>

```html
<div class="hbox gap-4">
  <button x-h-button @click="$notifications.add({ template: 'basic', sound: true, data: { title: 'Ding!' } })">Default sound</button>
  <button x-h-button data-variant="outline" @click="$notifications.add({ template: 'basic', sound: '/harmonia/audio/chime.wav', data: { title: 'Custom sound' } })">Custom sound</button>
</div>
```

</LiveExample>

The sound of a notification added before the user has interacted with the page, such as one for a message that arrives right after the page loads, is dropped. Some browsers also block a sound that comes more than a few seconds after the user last interacted with the page. An overlay with `data-sound` gets its default sound ready at the user's first interaction, so such browsers play it whenever a notification comes. A notification's own sound is made ready at the first interaction after it was asked for, so in those browsers the first one that comes late can be dropped. With `data-sound-wait` on the overlay, a sound the browser blocked plays the next time the user interacts with the page instead, as long as its notification is still shown. When several sounds were kept, only the newest one plays.

```html
<section x-h-notification-overlay data-sound data-sound-wait>
  <!-- notification templates -->
</section>
```

### Native Notification

The `$notifications.native` object shows notifications through the operating system instead of the page. The first button asks the browser for permission, which must happen from a user gesture. Once granted, the second button shows a native notification with an icon and a large image. The `image` option is only rendered on some platforms.

<LiveExample>

```html
<div class="hbox gap-4">
  <button x-h-button @click="$notifications.native.requestPermission()">Allow notifications</button>
  <button x-h-button data-variant="outline" @click="$notifications.native.show('Harmonia', { body: 'A native notification.', icon: '/harmonia/logo/harmonia-square.jpg', image: '/harmonia/photos/ignartonosbg-mountain.jpg' })">
    Show notification
  </button>
</div>
```

</LiveExample>
