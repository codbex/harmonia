# Week Picker

Allows users to select a whole ISO week, either by typing it directly or by choosing from a month calendar whose rows are weeks (Monday-first).

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 32)
- Directives (line 36)
- API (line 44)
  - Attributes (line 46)
  - Modifiers (line 65)
  - Model (line 71)
  - Events (line 81)
  - Configuration (line 89)
  - Validation timing (line 97)
  - Data Slots (line 101)
- Keyboard Handling (line 110)
- Accessibility (line 121)
- Examples (line 125)
  - Listening for changes (line 135)
  - With locale (line 145)
  - With translated labels (line 155)
  - Preselected value (line 175)
  - Small size (line 185)
  - Invalid (line 195)
  - Disabled (line 207)
  - Read-only (line 219)
- Notes (line 233)

## Usage

Use the Week Picker when a field represents a whole week (a timesheet week, a planning week, a weekly report) rather than a single day. For a specific day use the Date Picker instead.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-week-picker`
- `x-h-week-picker-trigger`
- `x-h-week-picker-popup`

## API

### Attributes

#### x-h-week-picker

| Attribute | Values             | Required | Description                          |
| --------- | ------------------ | -------- | ------------------------------------ |
| data-size | `sm`<br/>`default` | false    | Changes the size of the week picker. |

#### x-h-week-picker-popup

| Attribute              | Values                                                                                                                                                                        | Required | Description                                                                                                                                |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| data-align             | `bottom-start`<br/>`bottom`<br/>`bottom-end`<br/>`right-start`<br/>`right`<br/>`right-end`<br/>`left-start`<br/>`left`<br/>`left-end`<br/>`top-start`<br/>`top`<br/>`top-end` | false    | Aligns the popup relative to the picker trigger.                                                                                           |
| data-aria-prev-month   | string                                                                                                                                                                        | false    | Sets the `aria-label` attribute value for the previous month button.                                                                       |
| data-aria-next-month   | string                                                                                                                                                                        | false    | Sets the `aria-label` attribute value for the next month button.                                                                           |
| data-week-label        | string                                                                                                                                                                        | false    | Sets the text placed before the week number in the input display value and in the week row labels. Defaults to `Week`.                     |
| data-week-column-label | string                                                                                                                                                                        | false    | Sets the accessible label of the week number column header (shown as `#`). Defaults to `Week number`.                                      |
| data-invalid-label     | string                                                                                                                                                                        | false    | Validation message of the input when the typed text or the bound value is not a valid week. Defaults to `Input value is not a valid week.` |

### Modifiers

| Modifier | Description                                                                                         |
| -------- | --------------------------------------------------------------------------------------------------- |
| table    | Required when the control is inside a table cell. See Table. |

### Model

The week picker reads and writes weeks as ISO 8601 `YYYY-Www` strings (e.g. `"2025-W23"`). The week-numbering year follows ISO 8601 (the week containing the year's first Thursday is week 1), so early-January and late-December weeks may carry the neighbouring year. The text input displays the selection as `Week <n>, <year>` by default. The `Week` text can be customised via `data-week-label` on the popup. Typed text is read in either form, `Week 23, 2025` or `2025-W23`.

In a form, the picker sends this value under its input's `name`, not the text the input shows. An input showing `Week 23, 2025` sends `2025-W23`. Text typed into the input that is not a valid week is sent as typed. The picker marks such an input invalid, so only a form that skips validation sends it.

Without `x-model`, the picker takes its value from the input's `value` attribute, written as `2025-W23`. A form reset returns the picker, and the bound model, to the week in that attribute, or to no week when the input has no `value` attribute.

To clear the value, delete the text in the input, click the already selected week in the popup, or set the bound model to an empty string.

### Events

| Event  | Description                                                                                                                                                                                                                                                                            |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| change | Fired on the inner input when the user picks a week from the popup or types a valid week. The event bubbles, so a listener can be placed on the `x-h-week-picker` element. Read the new value from the bound model, as the input's own value holds the formatted display text instead. |

There is no need to use `$watch` to react to user selection - listen for `change` instead. See Listening for changes.

### Configuration

You can pass a configuration object to the popup as an expression or as a value.

| Key    | Description                                                                                                                                                                                          |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| locale | The locale of the calendar as a BCP 47 language tag. If not provided, it is taken from the page's `<html lang>` attribute, then the browser locale. A later change of `<html lang>` applies at once. |

### Validation timing

By default this control shows native-constraint errors (for example `required`) only after the user interacts with it or attempts to submit, not on page load. To validate on load instead, set `data-validate="immediate"` on a wrapping `x-h-fieldset`, `x-h-field`, or any ancestor element. Setting `aria-invalid="true"` yourself always shows the error immediately. See Fieldset for details.

### Data Slots

| Slot                   | Element                   |
| ---------------------- | ------------------------- |
| `week-picker`          | `x-h-week-picker`         |
| `cell-input-week`      | `x-h-week-picker.table`   |
| `week-picker-trigger`  | `x-h-week-picker-trigger` |
| `week-picker-calendar` | `x-h-week-picker-popup`   |

## Keyboard Handling

The user can use the following keyboard shortcuts in order to navigate through the week picker:

- `Enter` / `Space` - Opens the popup, or selects the focused week when open. Pressing it on the already selected week deselects it and clears the value.
- `Up` / `Down` - Moves focus to the previous/next week, moving the visible month when needed.
- `Home` / `End` - Moves focus to the first/last visible week.
- `PageUp` / `PageDown` - Shows the previous/next month. Focus stays on the same row.
- `Tab` / `Shift+Tab` - Moves between the month buttons and the weeks. Focus stays inside the open popup.
- `Esc` - Closes the popup and returns focus to the control that opened it.

## Accessibility

The popup is a modal `dialog` that takes its accessible name from the trigger, so the trigger's label is what a screen reader announces when it opens. A popup that carries its own `aria-label` or `aria-labelledby` keeps that name instead.

## Examples

```html
<div x-h-week-picker x-data="{ week: '' }">
  <input type="text" id="week-input-1" />
  <button x-h-week-picker-trigger aria-label="Choose week"></button>
  <div x-h-week-picker-popup x-model="week"></div>
</div>
```

### Listening for changes

```html
<div x-h-week-picker x-data="{ week: '' }" @change="console.log('Selected week:', week)">
  <input type="text" id="week-input-change" />
  <button x-h-week-picker-trigger aria-label="Choose week"></button>
  <div x-h-week-picker-popup x-model="week"></div>
</div>
```

### With locale

```html
<div x-h-week-picker x-data="{ week: '2026-W07' }">
  <input type="text" id="week-input-locale" />
  <button x-h-week-picker-trigger aria-label="Choose week"></button>
  <div x-h-week-picker-popup="{ locale: 'bg-BG' }" x-model="week"></div>
</div>
```

### With translated labels

`data-week-label` replaces the word before the week number in the input and on the week rows. `data-week-column-label` and the `data-aria-*` labels name the week number column and the month buttons for screen readers. `data-invalid-label` translates the validation message for a value that is not a valid week.

```html
<div x-h-week-picker x-data="{ week: '2026-W07' }">
  <input type="text" id="week-input-labels" />
  <button x-h-week-picker-trigger aria-label="Изберете седмица"></button>
  <div
    x-h-week-picker-popup="{ locale: 'bg-BG' }"
    x-model="week"
    data-week-label="Седмица"
    data-week-column-label="Номер на седмицата"
    data-aria-prev-month="предишен месец"
    data-aria-next-month="следващ месец"
    data-invalid-label="Невалидна седмица."
  ></div>
</div>
```

### Preselected value

```html
<div x-h-week-picker x-data="{ week: '2026-W07' }">
  <input type="text" id="week-input-preselected" />
  <button x-h-week-picker-trigger aria-label="Choose week"></button>
  <div x-h-week-picker-popup x-model="week"></div>
</div>
```

### Small size

```html
<div x-h-week-picker data-size="sm" x-data="{ week: '2026-W07' }">
  <input type="text" id="week-input-sm" />
  <button x-h-week-picker-trigger aria-label="Choose week"></button>
  <div x-h-week-picker-popup x-model="week"></div>
</div>
```

### Invalid

Reacts to the native invalid state or to the `aria-invalid` attribute.

```html
<div x-h-week-picker x-data="{ week: '2026-W07' }">
  <input type="text" id="week-input-invalid" aria-invalid="true" />
  <button x-h-week-picker-trigger aria-label="Choose week"></button>
  <div x-h-week-picker-popup x-model="week"></div>
</div>
```

### Disabled

Set the native `disabled` attribute on the inner input to disable the whole picker.

```html
<div x-h-week-picker x-data="{ week: '2026-W07' }">
  <input type="text" id="week-input-disabled" disabled />
  <button x-h-week-picker-trigger aria-label="Choose week"></button>
  <div x-h-week-picker-popup x-model="week"></div>
</div>
```

### Read-only

Set the native `readonly` attribute on the inner input. The value is shown with a muted background, and neither typing nor the popup can change it.

```html
<div x-h-week-picker x-data="{ week: '2026-W07' }">
  <input type="text" id="week-input-readonly" readonly />
  <button x-h-week-picker-trigger aria-label="Choose week"></button>
  <div x-h-week-picker-popup x-model="week"></div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/week-picker.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
