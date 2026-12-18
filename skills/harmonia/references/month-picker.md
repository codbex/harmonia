# Month Picker

Allows users to select a month and year, either by typing it directly or by choosing from a popup of a year header and a twelve-month grid.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 32)
- Directives (line 36)
- API (line 44)
  - Attributes (line 46)
  - Modifiers (line 63)
  - Model (line 69)
  - Events (line 79)
  - Configuration (line 87)
  - Validation timing (line 97)
  - Data Slots (line 101)
- Keyboard Handling (line 110)
- Accessibility (line 122)
- Examples (line 126)
  - Listening for changes (line 145)
  - With locale (line 155)
  - With a year-first locale (line 165)
  - With translated labels (line 177)
  - Small size (line 189)
  - Invalid (line 199)
  - Disabled (line 211)
  - Read-only (line 223)
- Notes (line 237)

## Usage

Use the Month Picker when a field represents a whole month (a reporting period, a billing month, a statement month) rather than a specific day. For a specific day use the Date Picker instead.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-month-picker`
- `x-h-month-picker-trigger`
- `x-h-month-picker-popup`

## API

### Attributes

#### x-h-month-picker

| Attribute | Values             | Required | Description                           |
| --------- | ------------------ | -------- | ------------------------------------- |
| data-size | `sm`<br/>`default` | false    | Changes the size of the month picker. |

#### x-h-month-picker-popup

| Attribute           | Values                                                                                                                                                                        | Required | Description                                                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| data-align          | `bottom-start`<br/>`bottom`<br/>`bottom-end`<br/>`right-start`<br/>`right`<br/>`right-end`<br/>`left-start`<br/>`left`<br/>`left-end`<br/>`top-start`<br/>`top`<br/>`top-end` | false    | Aligns the popup relative to the picker trigger.                                                                                             |
| data-aria-prev-year | string                                                                                                                                                                        | false    | Sets the `aria-label` attribute value for the previous year button.                                                                          |
| data-aria-next-year | string                                                                                                                                                                        | false    | Sets the `aria-label` attribute value for the next year button.                                                                              |
| data-invalid-label  | string                                                                                                                                                                        | false    | Validation message of the input when the typed text or the bound value is not a valid month. Defaults to `Input value is not a valid month.` |

### Modifiers

| Modifier | Description                                                                                         |
| -------- | --------------------------------------------------------------------------------------------------- |
| table    | Required when the control is inside a table cell. See Table. |

### Model

The month picker reads and writes months as `YYYY-MM` strings (e.g. `"2025-06"`). The text input displays the month using the user's locale (e.g. "June 2025"). The model value is unaffected by the display format.

In a form, the picker sends this value under its input's `name`, not the text the input shows. An input showing `June 2025` sends `2025-06`. Text typed into the input that is not a valid month is sent as typed. The picker marks such an input invalid, so only a form that skips validation sends it.

Without `x-model`, the picker takes its value from the input's `value` attribute, written as `2025-06`. A form reset returns the picker, and the bound model, to the month in that attribute, or to no month when the input has no `value` attribute.

To clear the value, delete the text in the input, click the already selected month in the popup, or set the bound model to an empty string.

### Events

| Event  | Description                                                                                                                                                                                                                                                                               |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| change | Fired on the inner input when the user picks a month from the popup or types a valid month. The event bubbles, so a listener can be placed on the `x-h-month-picker` element. Read the new value from the bound model, as the input's own value holds the formatted display text instead. |

There is no need to use `$watch` to react to user selection - listen for `change` instead. See Listening for changes.

### Configuration

You can pass a configuration object to the popup as an expression or as a value.

| Key    | Description                                                                                                                                                                                             |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| locale | The locale of the month names as a BCP 47 language tag. If not provided, it is taken from the page's `<html lang>` attribute, then the browser locale. A later change of `<html lang>` applies at once. |

Some locales, such as `bg-BG`, conventionally abbreviate months numerically, so the popup grid shows numbers there. The text input is unaffected because it uses the full month name.

### Validation timing

By default this control shows native-constraint errors (for example `required`) only after the user interacts with it or attempts to submit, not on page load. To validate on load instead, set `data-validate="immediate"` on a wrapping `x-h-fieldset`, `x-h-field`, or any ancestor element. Setting `aria-invalid="true"` yourself always shows the error immediately. See Fieldset for details.

### Data Slots

| Slot                    | Element                    |
| ----------------------- | -------------------------- |
| `month-picker`          | `x-h-month-picker`         |
| `cell-input-month`      | `x-h-month-picker.table`   |
| `month-picker-trigger`  | `x-h-month-picker-trigger` |
| `month-picker-calendar` | `x-h-month-picker-popup`   |

## Keyboard Handling

The user can use the following keyboard shortcuts in order to navigate through the month picker:

- `Enter` / `Space` - Opens the popup, or selects the focused month when open. Pressing it on the already selected month deselects it and clears the value.
- `Left` / `Right` - Moves focus to the previous/next month, crossing into the previous/next year from January/December.
- `Up` / `Down` - Moves focus one row (three months) up/down.
- `Home` / `End` - Moves focus to January/December of the shown year.
- `PageUp` / `PageDown` - Moves focus to the same month of the previous/next year.
- `Tab` / `Shift+Tab` - Moves between the year buttons and the months. Focus stays inside the open popup.
- `Esc` - Closes the popup and returns focus to the control that opened it.

## Accessibility

The popup is a modal `dialog` that takes its accessible name from the trigger, so the trigger's label is what a screen reader announces when it opens. A popup that carries its own `aria-label` or `aria-labelledby` keeps that name instead.

## Examples

```html
<div
  x-h-month-picker
  x-data="{
  month: '',
  init() {
    const d = new Date();
    this.month = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  }
}"
>
  <input type="text" id="month-input-1" />
  <button x-h-month-picker-trigger aria-label="Choose month"></button>
  <div x-h-month-picker-popup x-model="month"></div>
</div>
```

### Listening for changes

```html
<div x-h-month-picker x-data="{ month: '' }" @change="console.log('Selected month:', month)">
  <input type="text" id="month-input-change" />
  <button x-h-month-picker-trigger aria-label="Choose month"></button>
  <div x-h-month-picker-popup x-model="month"></div>
</div>
```

### With locale

```html
<div x-h-month-picker x-data="{ month: '2026-07' }">
  <input type="text" id="month-input-locale" />
  <button x-h-month-picker-trigger aria-label="Choose month"></button>
  <div x-h-month-picker-popup="{ locale: 'bg-BG' }" x-model="month"></div>
</div>
```

### With a year-first locale

In a locale that writes the year before the month, such as Japanese, Chinese or Hungarian, the input shows the year first.

```html
<div x-h-month-picker x-data="{ month: '2026-07' }">
  <input type="text" id="month-input-year-first" />
  <button x-h-month-picker-trigger aria-label="月を選択"></button>
  <div x-h-month-picker-popup="{ locale: 'ja-JP' }" x-model="month"></div>
</div>
```

### With translated labels

Translate the trigger's `aria-label` and the popup's `data-aria-*` labels along with the locale, so screen readers announce every button in the page's language. `data-invalid-label` translates the validation message for a value that is not a valid month.

```html
<div x-h-month-picker x-data="{ month: '2026-07' }">
  <input type="text" id="month-input-labels" />
  <button x-h-month-picker-trigger aria-label="Изберете месец"></button>
  <div x-h-month-picker-popup="{ locale: 'bg-BG' }" x-model="month" data-aria-prev-year="предишна година" data-aria-next-year="следваща година" data-invalid-label="Невалиден месец."></div>
</div>
```

### Small size

```html
<div x-h-month-picker data-size="sm" x-data="{ month: '2026-07' }">
  <input type="text" id="month-input-sm" />
  <button x-h-month-picker-trigger aria-label="Choose month"></button>
  <div x-h-month-picker-popup x-model="month"></div>
</div>
```

### Invalid

Reacts to the native invalid state or to the `aria-invalid` attribute.

```html
<div x-h-month-picker x-data="{ month: '2026-07' }">
  <input type="text" id="month-input-invalid" aria-invalid="true" />
  <button x-h-month-picker-trigger aria-label="Choose month"></button>
  <div x-h-month-picker-popup x-model="month"></div>
</div>
```

### Disabled

Set the native `disabled` attribute on the inner input to disable the whole picker.

```html
<div x-h-month-picker x-data="{ month: '2026-07' }">
  <input type="text" id="month-input-disabled" disabled />
  <button x-h-month-picker-trigger aria-label="Choose month"></button>
  <div x-h-month-picker-popup x-model="month"></div>
</div>
```

### Read-only

Set the native `readonly` attribute on the inner input. The value is shown with a muted background, and neither typing nor the popup can change it.

```html
<div x-h-month-picker x-data="{ month: '2026-07' }">
  <input type="text" id="month-input-readonly" readonly />
  <button x-h-month-picker-trigger aria-label="Choose month"></button>
  <div x-h-month-picker-popup x-model="month"></div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/month-picker.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
