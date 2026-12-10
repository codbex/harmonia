# Theme

Utility functions for retrieving and updating the color scheme.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Usage

Use these functions to read or change the active color scheme from your own code, for example to build a light/dark toggle or to react when the scheme changes.

## Behavior

Two values describe the color scheme. The **mode** is what the user selected: `light`, `dark` or `auto`. The **scheme** is what the application shows: `light` or `dark`. The two differ only under `auto`, where the scheme follows the browser or operating system.

`setColorScheme` saves the mode to the browser's local storage, so it is applied again on the next page load. The change is also applied to every other same-origin frame and browser tab that uses Harmonia.

A listener runs when the scheme or the mode changes:

- after a `setColorScheme` call
- after a change made in another frame or tab
- when the system scheme changes under `auto`.

It does not run when it is registered, and it does not run when a call selects the mode that is already active.

Where the browser refuses access to local storage, such as in a sandboxed iframe, the selected mode lasts until the page is reloaded and is not shared with other frames and tabs.

## API

### Functions

| Property                  | Arguments                       | Returns                         | Description                                                         |
| ------------------------- | ------------------------------- | ------------------------------- | ------------------------------------------------------------------- |
| getColorScheme            | none                            | `light`<br />`dark`<br />`auto` | Returns the selected mode.                                          |
| setColorScheme            | `light`<br />`dark`<br />`auto` | none                            | Selects a mode, applies it and saves it.                            |
| addColorSchemeListener    | callbackFunction                | none                            | Registers a callback that runs when the scheme or the mode changes. |
| removeColorSchemeListener | callbackFunction                | none                            | Unregisters a previously registered callback.                       |
| getSystemColorScheme      | none                            | `light`<br />`dark`             | Returns the color scheme of the browser or operating system.        |

### callbackFunction

| Arguments | Description                                                                                    |
| --------- | ---------------------------------------------------------------------------------------------- |
| scheme    | The color scheme the application is now showing. It can be either `light` or `dark`.           |
| mode      | The selected mode, the same value `setColorScheme` takes. It can be `light`, `dark` or `auto`. |

> **Note:** Which argument to use
> Use `scheme` to react to how the application looks, for example to redraw a canvas or swap an image. Use `mode` to reflect the user's choice in a light/dark/auto control, since `auto` cannot be recovered from `scheme`. Under `auto`, `mode` stays `auto` while `scheme` follows the system.

## Examples

### In plain JS

```js
const listener = (scheme, mode) => {
  console.log(`Now showing the ${scheme} scheme.`);
  if (mode === 'auto') {
    console.log('Following the system preference.');
  }
};
Harmonia.addColorSchemeListener(listener);

const mode = Harmonia.getColorScheme();
const isDark = mode === 'dark' || (mode === 'auto' && Harmonia.getSystemColorScheme() === 'dark');
if (isDark) {
  Harmonia.setColorScheme('light');
}

Harmonia.removeColorSchemeListener(listener);
```

### In a module

```js
import { addColorSchemeListener, getColorScheme, getSystemColorScheme, removeColorSchemeListener, setColorScheme } from '@codbex/harmonia';

const listener = (scheme, mode) => {
  console.log(`Now showing the ${scheme} scheme.`);
  if (mode === 'auto') {
    console.log('Following the system preference.');
  }
};

addColorSchemeListener(listener);

const mode = getColorScheme();
const isDark = mode === 'dark' || (mode === 'auto' && getSystemColorScheme() === 'dark');
if (isDark) {
  setColorScheme('light');
}

removeColorSchemeListener(listener);
```

Full docs: https://www.codbex.com/harmonia/utilities/theme.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
