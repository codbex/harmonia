# i18next

An optional plugin that binds the [i18next](https://www.i18next.com/) internationalization library to Alpine and Harmonia. It adds the `x-h-translate` directive, which renders a translation into the element's text content, and two magics: `$t`, which returns a translated string anywhere an Alpine expression runs (including `Alpine.data` objects), and `$i18n`, which exposes the current language reactively along with switching helpers. An Alpine store or a plain script has no magics and uses the plugin's `t` and `i18n` instead. Everything re-renders automatically when the language changes or translation resources load, and languages switched through `$i18n.changeLanguage` propagate to other same-origin tabs and iframes the way the color mode does.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 38)
- Installation (line 42)
  - CDN (line 46)
  - ESM (line 57)
  - Initializing i18next (line 71)
  - Loading i18next later (line 95)
- Behavior (line 144)
- Directive (line 160)
- API (line 164)
  - Arguments (line 168)
  - Attributes (line 174)
  - Magic properties (line 182)
  - Stores and scripts (line 237)
  - Configuration (line 260)
- Examples (line 365)
  - Basic translation (line 421)
  - Fallback text (line 432)
  - Translating with $t (line 446)
  - Default text (line 466)
  - Interpolation and plurals (line 478)
  - Language switcher (line 494)
  - Translating component labels (line 509)
  - Dates and times in the language of the page (line 527)
  - Translating in a store (line 581)
  - Reactive key (line 605)
  - Cross frame synchronization (line 619)
  - Keeping the language of the page (line 635)
- Notes (line 678)

## Usage

Use it when a page built with Alpine and Harmonia shows its text in more than one language and i18next manages the translations.

## Installation

Load i18next and Harmonia first, then add the plugin.

### CDN

The UMD build of i18next creates the `window.i18next` global itself:

```html
<script src="https://unpkg.com/i18next@27/dist/umd/i18next.min.js"></script>
<script src="https://unpkg.com/@codbex/harmonia/dist/harmonia.min.js"></script>
<!-- opt in: registers x-h-translate, $t and $i18n on alpine:init -->
<script src="https://unpkg.com/@codbex/harmonia/dist/harmonia-i18next.min.js"></script>
```

### ESM

The ESM build of i18next does not create the global, so assign it yourself before Alpine starts:

```js
import { I18next } from '@codbex/harmonia';
import Alpine from 'alpinejs';
import i18next from 'i18next';

window.i18next = i18next; // the plugin reads the global as i18next is never bundled
Alpine.plugin(I18next);
Alpine.start();
```

### Initializing i18next

Initialize i18next as usual. The plugin does not interfere with your configuration:

```js
i18next.init({
  lng: 'en',
  fallbackLng: 'en',
  resources: {
    en: { translation: { greeting: 'Hello!' } },
    de: { translation: { greeting: 'Hallo!' } },
  },
});
```

A page renders in its configured `lng` until the stored language is applied after initialization. To start in the stored language directly, seed the init with it:

```js
i18next.init({
  lng: localStorage.getItem(Harmonia.plugins.i18next.getLanguageStorageKey()) || 'en',
  // ...
});
```

### Loading i18next later

A page can start without i18next and load it only when it is needed, as a page written in English does for a reader of another language. Until then, and for a reader who never needs it, every translation shows its fallback or default text. Hand the library to the plugin with `attach` once it has loaded, and everything rendered so far is translated as soon as i18next has initialized.

Call `setLibraryOptional(true)` before Alpine starts, so the missing library is not reported as an error:

```html
<script src="https://unpkg.com/@codbex/harmonia/dist/harmonia.min.js"></script>
<script src="https://unpkg.com/@codbex/harmonia/dist/harmonia-i18next.min.js"></script>
<script>
  Harmonia.plugins.i18next.setLibraryOptional(true);

  function loadTranslations(lng) {
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/i18next@27/dist/umd/i18next.min.js';
    script.onload = () => {
      Harmonia.plugins.i18next.attach(i18next);
      i18next.init({
        lng,
        // ...
      });
    };
    document.head.appendChild(script);
  }
</script>
```

In the ESM build both functions are on the `I18next` export, and a library handed over with `attach` does not have to be assigned to `window.i18next`:

```js
import { I18next } from '@codbex/harmonia';
import Alpine from 'alpinejs';

I18next.setLibraryOptional(true);
Alpine.plugin(I18next);
Alpine.start();

async function loadTranslations(lng) {
  const { default: i18next } = await import('i18next');
  I18next.attach(i18next);
  await i18next.init({
    lng,
    // ...
  });
}
```

A language switched through `$i18n.changeLanguage` on an earlier visit is in localStorage, under the key `getLanguageStorageKey` returns, so the page can read it to decide whether to load i18next. A page that has not loaded i18next does not follow a language switched in another tab, and none of its language guards and listeners is called until i18next is attached.

## Behavior

Until i18next has initialized, and on a page that has not loaded it, a translation shows its fallback or default text, or its key when there is none, and the placeholders of that text are filled from the options. Before `i18next.init()` has been called, the plugin fills them itself, as i18next does. With a `count` it chooses the default text of the plural form, such as `defaultValue_one`, and it applies the formats i18next has built in - `number`, `currency`, `datetime`, `relativetime` and `list`. The plural form and the formats follow the `lng` of the call, or else the language of the page (`<html lang>`, then the browser's), also when `<html lang>` changes later. The values go in as they are, without the HTML escaping i18next applies by default, so bind the result as text. A format the page added to i18next is applied only once `init()` has been called.

A page that renders a translation without i18next gets an error in the console, also where a fallback or default text is shown. After `setLibraryOptional(true)`, the error is logged only for a translation that has neither and so shows its key. It is logged once for each such key. Calling `$i18n.changeLanguage` without i18next is an error either way.

Translations re-render once i18next has initialized, and again whenever the language changes or resources are loaded, added or removed, including through `i18next.changeLanguage(...)` on the global.

A language switched through `$i18n.changeLanguage` is saved to localStorage, and every other same-origin tab and iframe that uses the plugin follows it at once, exactly like the color mode. A document that loads later adopts the stored language once its own i18next has initialized, overriding the configured `lng`. A document does neither when one of its language guards refuses the language. Calling `i18next.changeLanguage(...)` on the global updates only the current document. Only documents using the same storage key stay in sync, so two apps on one origin can keep their languages apart through the Configuration.

A page lists the languages it offers in the `supportedLngs` of `i18next.init()`. A stored language, or one switched in another tab or iframe, that is not among them takes the page to the `fallbackLng` of i18next, or leaves it in its language when it has no `fallbackLng`, and the plugin logs a warning in the console, once for each such language. A regional form of a listed language, such as `de-AT` for `de`, counts as that language. A page that gives no `supportedLngs` follows every language.

The plugin leaves the `lang` attribute of `<html>` as the page wrote it. After calling `setDocumentLanguage(true)`, it writes the language of i18next there once i18next has initialized, and again on every change of the language, whatever made it. A component that takes its formats from `<html lang>`, such as a formatted date or a time picker, then formats in the language the texts are shown in.

Where the browser refuses access to local storage, such as in a sandboxed iframe, a switched language is not saved or shared with other tabs and iframes, and lasts until the page is reloaded.

## Directive

- `x-h-translate`

## API

Besides the directive, the plugin registers two [magic properties](https://alpinejs.dev/globals/alpine-data#using-magic-properties): `$t` for translating and `$i18n` for reading and switching the language.

### Arguments

| Attribute  | Type            | Required | Description                                                                                                                       |
| ---------- | --------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------- |
| expression | string or array | true     | The translation key, e.g. `x-h-translate="'app.title'"`, or a `[key, options]` array to pass interpolation and plural parameters. |

### Attributes

| Attribute       | Type   | Required | Description                                                                                                                                                                                                                                     |
| --------------- | ------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-fallback` | string | false    | Fallback text shown while the key cannot be resolved, without pre-filling the element. Takes precedence over the element's initial text content. Passed to i18next as `defaultValue`, so a `defaultValue` in the expression options still wins. |

When the key cannot be resolved and no fallback is provided, the key itself is rendered.

### Magic properties

- `$t` function

Returns the translated string for a key. It works inline (`x-text="$t('app.title')"`) and inside [Alpine.data](https://alpinejs.dev/globals/alpine-data) objects (`this.$t('app.title')`), and any effect that uses it re-runs when the language or the loaded resources change. While the key cannot be resolved (i18next is not available or not yet initialized, or the key is missing from the loaded resources), it returns the default text when one is given, and the key itself otherwise.

- `$i18n` object

| Property       | Type     | Description                                                                                             |
| -------------- | -------- | ------------------------------------------------------------------------------------------------------- |
| language       | string   | The current language. Reactive, e.g. `:data-variant="$i18n.language === 'de' ? 'primary' : 'outline'"`. |
| languages      | array    | The language fallback chain, most specific first. Reactive.                                             |
| isInitialized  | boolean  | Whether i18next has finished initializing. Reactive.                                                    |
| changeLanguage | function | Switches the language, persists it, and propagates it to other same-origin tabs and iframes.            |
| exists         | function | Whether a key resolves in the current language.                                                         |
| dir            | function | The text direction of the current (or a given) language.                                                |

#### Arguments

- `$t` function

| Argument     | Type   | Required | Description                                                                                                                                                                                     |
| ------------ | ------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| key          | string | true     | The translation key.                                                                                                                                                                            |
| defaultValue | string | false    | The text returned while the key cannot be resolved. It can instead be the `defaultValue` of the options, which wins when both are given.                                                        |
| options      | object | false    | Passed straight to `i18next.t`:<br />- interpolation values<br />- `count` for plurals<br />- `ns`<br />- `lng`<br />- any other option.<br />Without a default text it is the second argument. |

```js
this.$t('welcome', { name: 'Ada' });
this.$t('welcome', 'Welcome, {{name}}!', { name: 'Ada' });
```

- `changeLanguage` function

| Argument | Type   | Required | Description                                                                   |
| -------- | ------ | -------- | ----------------------------------------------------------------------------- |
| lng      | string | true     | The language to switch to. Returns the promise from `i18next.changeLanguage`. |

```js
this.$i18n.changeLanguage('de');
```

- `exists` function

| Argument | Type   | Required | Description                          |
| -------- | ------ | -------- | ------------------------------------ |
| key      | string | true     | The translation key to check.        |
| options  | object | false    | Passed straight to `i18next.exists`. |

- `dir` function

| Argument | Type   | Required | Description                                                                                     |
| -------- | ------ | -------- | ----------------------------------------------------------------------------------------------- |
| lng      | string | false    | The language to get the direction for. Defaults to the current one. Returns `'ltr'` or `'rtl'`. |

### Stores and scripts

An [Alpine store](https://alpinejs.dev/globals/alpine-store) and a plain script have no magic properties. For them, `$t` and `$i18n` are also on the `Harmonia.plugins.i18next` object, as `t` and `i18n`. In the ESM build they are on the `I18next` export, as `I18next.t` and `I18next.i18n`.

| Property | Type     | Description                                                         |
| -------- | -------- | ------------------------------------------------------------------- |
| t        | function | The same function as `$t`, with its arguments and its default text. |
| i18n     | object   | The same object as `$i18n`, with its properties and its functions.  |

Read inside an Alpine effect, such as a store getter that an `x-text` shows, both follow a language change and loaded resources, as the magics do. Called before Alpine has started, they answer from i18next as it is at that moment, and a text read then does not change later.

```js
Alpine.store('inbox', {
  count: 2,
  get summary() {
    return Harmonia.plugins.i18next.t('inbox.waiting', { count: this.count });
  },
  switchTo(lng) {
    return Harmonia.plugins.i18next.i18n.changeLanguage(lng);
  },
});
```

### Configuration

The plugin adds an `i18next` object to `Harmonia.plugins`. Besides `t` and `i18n`, it has functions for the language synchronization, for a page that loads i18next later and for the language of the document. In the ESM build, `setLanguageStorageKey` and `getLanguageStorageKey` are exported by name, and all the others are on the `I18next` export, such as `I18next.attach` and `I18next.addLanguageGuard`:

| Function               | Description                                                                                                                                                                                                                |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| setLanguageStorageKey  | Sets the localStorage key under which the language is persisted and synchronized. Call it before Alpine starts.                                                                                                            |
| getLanguageStorageKey  | Returns the current storage key, `codbex.harmonia.language` by default.                                                                                                                                                    |
| attach                 | Hands i18next to the plugin, which then uses it instead of the `window.i18next` global. What was rendered before is translated once i18next has initialized. An instance attached later takes the place of the one before. |
| setLibraryOptional     | Says whether the page may run without i18next. A fallback or default text shown without it is then not reported as an error. Call it before Alpine starts.                                                                 |
| setDocumentLanguage    | Says whether the plugin writes the language of i18next to `<html lang>`, which every component without a locale formats for.                                                                                               |
| addLanguageGuard       | Registers a callback that is asked before the page takes over a stored language, or one switched in another tab or iframe, and that can refuse it.                                                                         |
| removeLanguageGuard    | Unregisters a previously registered guard.                                                                                                                                                                                 |
| addLanguageListener    | Registers a callback that runs after the language of the page has changed.                                                                                                                                                 |
| removeLanguageListener | Unregisters a previously registered listener.                                                                                                                                                                              |

- `setLanguageStorageKey` function

| Argument | Type   | Required | Description                                                   |
| -------- | ------ | -------- | ------------------------------------------------------------- |
| key      | string | true     | The localStorage key. Empty or non-string values are ignored. |

```js
Harmonia.plugins.i18next.setLanguageStorageKey('myapp.language');
```

- `attach` function

| Argument | Type   | Required | Description                                         |
| -------- | ------ | -------- | --------------------------------------------------- |
| i18next  | object | true     | The i18next instance, before or after its `init()`. |

```js
Harmonia.plugins.i18next.attach(i18next);
```

- `setLibraryOptional` function

| Argument | Type    | Required | Description                                                |
| -------- | ------- | -------- | ---------------------------------------------------------- |
| value    | boolean | true     | `true` when i18next is optional. It is `false` by default. |

```js
Harmonia.plugins.i18next.setLibraryOptional(true);
```

- `setDocumentLanguage` function

| Argument | Type    | Required | Description                                                            |
| -------- | ------- | -------- | ---------------------------------------------------------------------- |
| value    | boolean | true     | `true` when the plugin writes `<html lang>`. It is `false` by default. |

The language written is the one `$i18n.language` shows, with an underscore replaced by a hyphen, so `en_US` is written as `en-US`. Called with `true` while the page is running, it writes the language the page is in at once. Called with `false`, it leaves `<html lang>` as it is.

```js
Harmonia.plugins.i18next.setDocumentLanguage(true);
```

- `addLanguageGuard` and `removeLanguageGuard` functions

| Argument | Type     | Required | Description                                 |
| -------- | -------- | -------- | ------------------------------------------- |
| callback | function | true     | The guard, called with the arguments below. |

A guard is asked only about a language the page did not switch to itself and is not already in. Every registered guard is asked, and the page keeps its language when one of them returns `false`. Any other result lets the page take the language over.

| Argument | Type   | Description                                                                                                                                                                        |
| -------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| lng      | string | The language the page is about to take over.                                                                                                                                       |
| source   | string | Where the language comes from:<br />- `init` for a stored language, found once i18next has initialized<br />- `storage` for a language switched just now in another tab or iframe. |

```js
// The page keeps the language its server chose, and is loaded again when the language is switched in another tab.
const guard = (lng, source) => {
  if (source === 'storage') location.reload();
  return false;
};
Harmonia.plugins.i18next.addLanguageGuard(guard);

Harmonia.plugins.i18next.removeLanguageGuard(guard);
```

- `addLanguageListener` and `removeLanguageListener` functions

| Argument | Type     | Required | Description                                   |
| -------- | -------- | -------- | --------------------------------------------- |
| callback | function | true     | The listener, called with the argument below. |

A listener runs after every change of the page's language, one made through `$i18n.changeLanguage`, one made through `i18next.changeLanguage(...)` on the global, and one taken over from storage. A switch to the language the page is already in does not run it. It also runs with the first language when i18next initializes after Alpine has started. `i18next.isInitialized` is not yet `true` during that first run.

| Argument | Type   | Description                           |
| -------- | ------ | ------------------------------------- |
| lng      | string | The language the page has changed to. |

```js
const listener = (lng) => {
  // The first language, which i18next reports while it initializes.
  if (!i18next.isInitialized) return;
  console.log(`Now showing ${lng}.`);
};
Harmonia.plugins.i18next.addLanguageListener(listener);

Harmonia.plugins.i18next.removeLanguageListener(listener);
```

## Examples

> **Note:**
> The live examples on this page share the docs site's single i18next instance, so switching the language in one example updates every example on the page. The instance is initialized with these demo resources:

```js
i18next.init({
  lng: 'en',
  fallbackLng: 'en',
  resources: {
    en: {
      translation: {
        greeting: 'Hello!',
        farewell: 'Goodbye!',
        welcome: 'Welcome, {{name}}!',
        items_one: '{{count}} item',
        items_other: '{{count}} items',
        time: 'Time',
        now: 'Now',
        done: 'Done',
        selectHour: 'Select hour',
        selectMinute: 'Select minute',
      },
    },
    de: {
      translation: {
        greeting: 'Hallo!',
        farewell: 'Auf Wiedersehen!',
        welcome: 'Willkommen, {{name}}!',
        items_one: '{{count}} Artikel',
        items_other: '{{count}} Artikel',
        time: 'Zeit',
        now: 'Jetzt',
        done: 'Fertig',
        selectHour: 'Stunde wählen',
        selectMinute: 'Minute wählen',
      },
    },
    bg: {
      translation: {
        greeting: 'Здравей!',
        farewell: 'Довиждане!',
        welcome: 'Добре дошли, {{name}}!',
        items_one: '{{count}} артикул',
        items_other: '{{count}} артикула',
        time: 'Час',
        now: 'Сега',
        done: 'Готово',
        selectHour: 'Изберете час',
        selectMinute: 'Изберете минута',
      },
    },
  },
});
```

### Basic translation

Point `x-h-translate` at a key with an expression:

```html
<div x-data class="vbox items-start gap-1">
  <p x-h-translate="'greeting'"></p>
  <p x-h-translate="'farewell'"></p>
</div>
```

### Fallback text

The element's initial text content is shown while the key cannot be resolved. It also keeps the element readable before i18next finishes initializing. The `data-fallback` attribute does the same without pre-filling the element and wins over the text content:

```html
<div x-data class="vbox items-start gap-1">
  <p x-h-translate="'missing.key'">This translation does not exist yet</p>
  <p x-h-translate="'missing.key'" data-fallback="Neither does this one"></p>
  <p x-h-translate="'missing.key'"></p>
</div>
```

Without a fallback, the key itself is rendered (the third line above).

### Translating with $t

The `$t` magic returns the translated string, so it can feed `x-text`, attribute bindings or any other expression:

```html
<div x-data class="vbox items-start gap-1">
  <span x-text="$t('greeting')"></span>
</div>
```

It is also available as `this.$t` inside component objects:

```js
Alpine.data('cart', () => ({
  get checkoutLabel() {
    return this.$t('farewell');
  },
}));
```

### Default text

An attribute cannot use the directive, so a placeholder or an `aria-label` is bound with `$t`. Give it a default text, as its second argument or as `defaultValue` in the options, and it returns that text instead of the key while the key cannot be resolved. With a `count`, each plural form can have a default text of its own, and a value the text inserts can name a format. The keys below have no translation:

```html
<div x-data="{ name: 'Ada', count: 1250 }" class="vbox items-start gap-2">
  <input x-h-input type="text" :placeholder="$t('missing.search', 'Search orders')" :aria-label="$t('missing.search', 'Search orders')" />
  <span x-text="$t('missing.greeting', { defaultValue: 'Good morning, {{name}}!', name })"></span>
  <span x-text="$t('missing.orders', { count, defaultValue_one: '{{count}} order', defaultValue_other: '{{count, number}} orders' })"></span>
</div>
```

### Interpolation and plurals

Pass options through the `[key, options]` expression form of the directive, or as the second argument of `$t`. Both stay reactive, so the text follows the bound values:

```html
<div x-data="{ name: 'Ada', count: 1 }" class="vbox items-start gap-2">
  <input x-h-input type="text" x-model="name" aria-label="Name" />
  <span x-h-translate="['welcome', { name }]"></span>
  <span x-text="$t('items', { count })"></span>
  <div class="hbox gap-2">
    <button x-h-button data-size="sm" @click="count++">More</button>
    <button x-h-button data-size="sm" data-variant="outline" @click="count = Math.max(0, count - 1)">Fewer</button>
  </div>
</div>
```

### Language switcher

`$i18n.language` is reactive, so the active language can drive styling, and `$i18n.changeLanguage` re-renders every translation on the page:

```html
<div x-data class="vbox items-start gap-3">
  <div class="hbox gap-2">
    <button x-h-button :data-variant="$i18n.language === 'en' ? 'primary' : 'outline'" @click="$i18n.changeLanguage('en')">English</button>
    <button x-h-button :data-variant="$i18n.language === 'de' ? 'primary' : 'outline'" @click="$i18n.changeLanguage('de')">Deutsch</button>
    <button x-h-button :data-variant="$i18n.language === 'bg' ? 'primary' : 'outline'" @click="$i18n.changeLanguage('bg')">Български</button>
  </div>
  <p x-h-translate="'greeting'"></p>
</div>
```

### Translating component labels

The words a Harmonia component writes itself, such as button labels and the names screen readers announce, are replaced through its label attributes. Bind them with `$t` and the component shows the new words as soon as the language changes. Open the time picker below after switching the language to see its buttons translated:

```html
<div x-data="{ time: '' }" class="vbox items-start gap-3">
  <div class="hbox gap-2">
    <button x-h-button :data-variant="$i18n.language === 'en' ? 'primary' : 'outline'" @click="$i18n.changeLanguage('en')">English</button>
    <button x-h-button :data-variant="$i18n.language === 'de' ? 'primary' : 'outline'" @click="$i18n.changeLanguage('de')">Deutsch</button>
    <button x-h-button :data-variant="$i18n.language === 'bg' ? 'primary' : 'outline'" @click="$i18n.changeLanguage('bg')">Български</button>
  </div>
  <div x-h-time-picker>
    <input type="text" :aria-label="$t('time')" x-model="time" x-h-time-picker-input />
    <div x-h-time-picker-popup :data-label-now="$t('now')" :data-label-ok="$t('done')" :data-label-hours="$t('selectHour')" :data-label-minutes="$t('selectMinute')"></div>
  </div>
</div>
```

### Dates and times in the language of the page

A component without a locale formats its dates and times for `<html lang>`, which a language switched through i18next does not change. A page that wants them to follow the language turns the document language on, and the plugin then writes the language to `<html lang>` on every switch:

```js
Harmonia.plugins.i18next.setDocumentLanguage(true);
```

The frame below is a separate document that has turned it on. Switch the language inside it, and the date and the time field change their format along with the greeting:

```html
<iframe src="/harmonia/i18next/i18next-format-frame.html" title="Harmonia page that formats in its language" class="w-full rounded-md border border-border" style="height: 29rem"></iframe>
```

The page in the frame:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" href="/harmonia/favicon.ico" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>i18next document language demo | Harmonia</title>
    <script src="/harmonia/lib/node_modules/i18next/dist/umd/i18next.min.js"></script>
    <!-- Shares the docs demo init (guarded), so the resources match the examples. -->
    <script src="/harmonia/js/i18next-demo.js"></script>
    <script defer src="/harmonia/lib/node_modules/alpinejs/dist/cdn.min.js"></script>
    <script src="/harmonia/lib/node_modules/@codbex/harmonia/dist/harmonia.js"></script>
    <script src="/harmonia/lib/node_modules/@codbex/harmonia/dist/harmonia-i18next.js"></script>
    <!-- The plugin now writes the language of i18next to <html lang>. -->
    <script>
      Harmonia.plugins.i18next.setDocumentLanguage(true);
    </script>
    <link href="/harmonia/lib/node_modules/@codbex/harmonia/dist/harmonia.css" rel="stylesheet" />
    <link href="/harmonia/fonts.css" rel="stylesheet" />
  </head>
  <body class="vbox items-start gap-3 bg-background p-4 text-foreground" x-data="{ time: '13:30' }">
    <div class="hbox gap-2">
      <button x-h-button data-size="sm" :data-variant="$i18n.language === 'en' ? 'primary' : 'outline'" @click="$i18n.changeLanguage('en')">English</button>
      <button x-h-button data-size="sm" :data-variant="$i18n.language === 'de' ? 'primary' : 'outline'" @click="$i18n.changeLanguage('de')">Deutsch</button>
      <button x-h-button data-size="sm" :data-variant="$i18n.language === 'bg' ? 'primary' : 'outline'" @click="$i18n.changeLanguage('bg')">Български</button>
    </div>
    <p x-h-translate="'greeting'"></p>
    <!-- Neither the date nor the time picker has a locale, so both format for <html lang>. -->
    <time x-h-date-format="'2026-06-19'" data-options='{ "dateStyle": "long" }'></time>
    <div x-h-time-picker>
      <input type="text" :aria-label="$t('time')" x-model="time" x-h-time-picker-input />
      <div x-h-time-picker-popup :data-label-now="$t('now')" :data-label-ok="$t('done')" :data-label-hours="$t('selectHour')" :data-label-minutes="$t('selectMinute')"></div>
    </div>
  </body>
</html>
```

### Translating in a store

A store has no `$t`, so its getter calls the `t` of the plugin. Shown with `x-text`, the text follows the language and the store's own `count`:

```html
<div x-data class="vbox items-start gap-3">
  <div class="hbox gap-2">
    <button x-h-button :data-variant="$i18n.language === 'en' ? 'primary' : 'outline'" @click="$i18n.changeLanguage('en')">English</button>
    <button x-h-button :data-variant="$i18n.language === 'de' ? 'primary' : 'outline'" @click="$i18n.changeLanguage('de')">Deutsch</button>
    <button x-h-button :data-variant="$i18n.language === 'bg' ? 'primary' : 'outline'" @click="$i18n.changeLanguage('bg')">Български</button>
  </div>
  <span x-text="$store.basket.summary"></span>
  <button x-h-button data-size="sm" @click="$store.basket.count++">Add item</button>
</div>
<script>
  Alpine.store('basket', {
    count: 1,
    get summary() {
      return Harmonia.plugins.i18next.t('items', { count: this.count });
    },
  });
</script>
```

### Reactive key

The directive's expression is reactive, so switching the key re-renders the element:

```html
<div x-data="{ key: 'greeting' }" class="vbox items-start gap-2">
  <div class="hbox gap-2">
    <button x-h-button data-size="sm" @click="key = 'greeting'">greeting</button>
    <button x-h-button data-size="sm" data-variant="outline" @click="key = 'farewell'">farewell</button>
  </div>
  <p x-h-translate="key"></p>
</div>
```

### Cross frame synchronization

The frame below is a separate document with its own i18next instance, embedded in an iframe. Switching the language here updates the frame, switching it inside the frame updates this page (and every other example on it), and the frame comes up in the stored language when it loads:

```html
<div x-data class="vbox items-start gap-3">
  <div class="hbox gap-2">
    <button x-h-button :data-variant="$i18n.language === 'en' ? 'primary' : 'outline'" @click="$i18n.changeLanguage('en')">English</button>
    <button x-h-button :data-variant="$i18n.language === 'de' ? 'primary' : 'outline'" @click="$i18n.changeLanguage('de')">Deutsch</button>
    <button x-h-button :data-variant="$i18n.language === 'bg' ? 'primary' : 'outline'" @click="$i18n.changeLanguage('bg')">Български</button>
  </div>
  <p x-h-translate="'greeting'"></p>
  <iframe src="/harmonia/i18next/i18next-frame.html" title="Harmonia page in an iframe" class="w-full rounded-md border border-border" style="height: 12rem"></iframe>
</div>
```

### Keeping the language of the page

A page whose language is not its own to change, such as one whose server chose it and answered its data in it, registers a language guard. The guard is asked before the page takes over a language switched in another tab or iframe, or a stored one when the page loads. While the switch below is on, the guard returns `false`. Switch the language inside the frame, and the "Asked about" line shows the new language while this page keeps its own. With the switch off the page follows, and the listener shows the language it changed to. The controller adds both in `init()` and removes them in `destroy()`:

```html
<div x-data="languageKeeper" class="vbox items-start gap-3">
  <div x-h-field data-orientation="horizontal">
    <span x-h-switch>
      <input type="checkbox" id="keep-language" x-model="keep" />
    </span>
    <label x-h-label for="keep-language">Keep the language of this page</label>
  </div>
  <p x-h-translate="'greeting'"></p>
  <p class="text-sm text-muted-foreground">Asked about: <span x-text="asked"></span></p>
  <p class="text-sm text-muted-foreground">Changed to: <span x-text="changed"></span></p>
  <iframe src="/harmonia/i18next/i18next-frame.html" title="Harmonia page in an iframe" class="w-full rounded-md border border-border" style="height: 12rem"></iframe>
</div>
<script>
  Alpine.data('languageKeeper', () => ({
    keep: false,
    asked: 'nothing yet',
    changed: 'nothing yet',
    init() {
      this.guard = (lng) => {
        this.asked = lng;
        return !this.keep;
      };
      this.listener = (lng) => {
        this.changed = lng;
      };
      Harmonia.plugins.i18next.addLanguageGuard(this.guard);
      Harmonia.plugins.i18next.addLanguageListener(this.listener);
    },
    destroy() {
      Harmonia.plugins.i18next.removeLanguageGuard(this.guard);
      Harmonia.plugins.i18next.removeLanguageListener(this.listener);
    },
  }));
</script>
```

Full docs: https://www.codbex.com/harmonia/plugins/i18next.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
