# Date Format

A behavior-only directive that renders a date value as a locale-aware date string into the element's text content, plus a `$dateFormat` magic that exposes the same formatting engine for use directly in Alpine expressions. It shares the same formatting engine used by the date picker and date-time picker, so display output is consistent across the library.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 28)
- Behavior (line 32)
- Directive (line 36)
- API (line 40)
  - Arguments (line 42)
  - Magic properties (line 54)
  - Functions (line 72)
- Examples (line 82)
  - Format a bound date (line 84)
  - Reformat existing content in place (line 93)
  - Custom order and delimiter (line 101)
  - Intl options (line 107)
  - Full ISO date-time string (line 113)
  - Format a range (line 121)
  - Format inline with the magic (line 127)
  - Parse input with the magic factory (line 138)
  - In plain JS (line 152)
- Notes (line 169)

## Usage

Use the directive to show a date in the format of the page's language, or of a locale you choose, as an element's whole text content, and the `$dateFormat` magic for a formatted date inside an expression, such as `:title`. For a date the user enters, use a Date Picker.

## Behavior

The output follows the bound value and every formatting attribute. An empty value leaves the element empty. So does a value that is not a real date, such as 31 February, which is also reported in the console. On a `<time>` element, the `datetime` attribute is kept in sync with the date, and is removed for a range. When no locale is set, the directive and the magic take it from the page's `<html lang>` attribute, then from the browser, so declaring the page language once formats every date. When `<html lang>` changes later, the directive and every expression that uses the magic format again in the new language.

## Directive

- `x-h-date-format`

## API

### Arguments

| Attribute              | Type                                    | Required | Description                                                                                                                                                                            |
| ---------------------- | --------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| expression             | Date \| string \| number \| {start,end} | false    | The value to format (a `Date`, timestamp, ISO `YYYY-MM-DD` string, or a range object). When omitted, the element's own text content is used as the source.                             |
| `data-locale`          | string                                  | false    | BCP-47 locale tag (e.g. `en-GB`). When omitted, the locale is taken from the page's `<html lang>` attribute, then the browser locale. A later change of `<html lang>` applies at once. |
| `data-order`           | string                                  | false    | Field order expressed with `Y`/`M`/`D`, e.g. `DMY`. Defaults to the locale's order.                                                                                                    |
| `data-delimiter`       | string                                  | false    | Overrides the locale's field separator (e.g. `-`).                                                                                                                                     |
| `data-options`         | string (JSON)                           | false    | An `Intl.DateTimeFormat` options object, as JSON (e.g. `{"dateStyle":"long"}`).                                                                                                        |
| `data-range`           | boolean                                 | false    | When `"true"`, the value is treated as a `{ start, end }` object.                                                                                                                      |
| `data-range-separator` | string                                  | false    | String placed between start and end in range output. Defaults to `" - "`.                                                                                                              |

### Magic properties

The utility also registers a [magic method](https://alpinejs.dev/globals/alpine-data#using-magic-properties) called `$dateFormat` for formatting dates inline in Alpine expressions.

| Property           | Type     | Description                                                                                                                                                                                                                                                                                          |
| ------------------ | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `$dateFormat`      | function | `$dateFormat(value, config?)` returns the formatted string for a date value, or a formatted range when `value` is a `{ start, end }` object. Empty input returns `''`. So does input that is not a real date, which is also reported in the console.                                                 |
| `$dateFormat.with` | function | `$dateFormat.with(config?)` returns a reusable formatter object exposing `format`, `parse`, `formatRange` and `parseRange`, for cases that also need to parse input into a `Date`, and `placeholder`, the format as a typing hint such as `mm/dd/yyyy` (`undefined` for a format with a month name). |

#### Arguments

- `$dateFormat(value, config?)`

| Argument | Type                                    | Required | Description                                                                                                                                                                                                                                                                                                                        |
| -------- | --------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| value    | Date \| string \| number \| {start,end} | true     | The value to format (a `Date`, timestamp, ISO `YYYY-MM-DD` string, or a `{ start, end }` range object).                                                                                                                                                                                                                            |
| config   | object                                  | false    | Formatting options: `locale`, `order`, `delimiter`, `options` (an `Intl.DateTimeFormat` options object) and `rangeSeparator`. Mirrors the directive's `data-*` attributes. When `locale` is omitted it falls back to the page's `<html lang>` attribute, then the browser locale. A later change of `<html lang>` applies at once. |

### Functions

The formatting engine is also exported as a plain function, so it can be used outside Alpine (for example in application code or a build step). It returns the same reusable formatter object as `$dateFormat.with`.

| Property            | Arguments | Returns | Description                                                                                                                                                                     |
| ------------------- | --------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| createDateFormatter | config    | object  | Returns a reusable formatter exposing `format`, `parse`, `formatRange`, `parseRange` and `placeholder`. Import it from the package or read it off the global `Harmonia` object. |

The `config` argument accepts the same keys described above (`locale`, `order`, `delimiter`, `options` and `rangeSeparator`). Unlike the directive and magic, this plain function does not read the page's `<html lang>`. When `locale` is omitted it defers directly to the JavaScript engine's default locale.

## Examples

### Format a bound date

```html
<div x-data="{ date: '2026-06-19' }" class="vbox gap-2">
  <input x-h-input type="date" x-model="date" />
  <p>Formatted: <time x-h-date-format="date" data-locale="en-GB"></time></p>
</div>
```

### Reformat existing content in place

With no expression, the element's current text is used as the source value.

```html
<time x-h-date-format data-locale="fr-FR">2026-06-19</time>
```

### Custom order and delimiter

```html
<span x-h-date-format="'2026-06-19'" data-order="DMY" data-delimiter="<"></span>
```

### Intl options

```html
<span x-h-date-format="'2026-06-19'" data-options='{ "dateStyle": "long" }'></span>
```

### Full ISO date-time string

Any value the `Date` constructor understands is accepted, including a full ISO 8601 timestamp. Pair it with `data-options` to show the time as well as the date.

```html
<p>Meeting: <time x-h-date-format="'2026-06-19T14:30:00'" data-locale="en-GB" data-options='{ "dateStyle": "long", "timeStyle": "short" }'></time></p>
```

### Format a range

```html
<span x-h-date-format="{ start: '2026-06-01', end: '2026-06-07' }" data-range="true" data-locale="en-US"></span>
```

### Format inline with the magic

Use `$dateFormat` when you need a formatted date inside an expression rather than as an element's whole text content.

```html
<div x-data="{ date: '2026-06-19' }" class="vbox gap-2">
  <input x-h-input type="date" x-model="date" />
  <p x-text="`Selected: ${$dateFormat(date, { locale: 'en-GB' })}`"></p>
</div>
```

### Parse input with the magic factory

`$dateFormat.with(config)` returns a reusable formatter, so you can format a date and parse the string back into a `Date`. `parse` reads a date written in the display format, with its time when the format shows one. The text a locale writes around the date, such as the ` г.` after a `bg-BG` date, a weekday or an era, can be left out, and so can the time and the spaces in the separators, as in the `cs-CZ` `18. 6. 2027`. `parse` also reads an ISO `YYYY-MM-DD` date. Anything else gives an invalid `Date`, and so does a day that does not exist, such as 31 February.

Two kinds of format have no pattern to read. With a month written as a word, or with a time zone name, `parse` passes the text to the browser's `Date` constructor, so the result depends on the browser. With a calendar other than the Gregorian one, such as the Buddhist calendar of `th-TH`, `parse` reads only an ISO date.

```html
<div x-data="{ formatter: $dateFormat.with({ order: 'DMY', delimiter: '/' }) }" class="vbox gap-2">
  <p x-text="formatter.format(new Date(2026, 5, 19))"></p>
  <p x-text="'Parsed month index: ' + formatter.parse('19/06/2026').getMonth()"></p>
  <p x-text="'31/02/2026 is ' + (isNaN(formatter.parse('31/02/2026')) ? 'not a date' : 'a date')"></p>
</div>
```

### In plain JS

The `createDateFormatter` function works without Alpine. Import it from the package, or read it off the global `Harmonia` object when using the browser build.

```js
import { createDateFormatter } from '@codbex/harmonia';
// browser build: const { createDateFormatter } = Harmonia;

const fmt = createDateFormatter({ locale: 'en-GB', order: 'DMY' });

fmt.format(new Date(2026, 5, 19)); // "19/06/2026"
fmt.parse('19/06/2026'); // Date for 19 June 2026
fmt.formatRange(new Date(2026, 5, 1), new Date(2026, 5, 7)); // "01/06/2026 - 07/06/2026"
```

Full docs: https://www.codbex.com/harmonia/utilities/date-format.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
