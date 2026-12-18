# Time Picker

Allows users to select a specific time, providing a controlled and consistent input method for hours, minutes and seconds.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 31)
- Directives (line 35)
- API (line 43)
  - Attributes (line 45)
  - Modifiers (line 65)
  - Model (line 73)
  - Events (line 85)
  - Configuration (line 93)
  - Validation timing (line 117)
  - Data Slots (line 121)
- Keyboard Handling (line 130)
- Accessibility (line 145)
- Examples (line 149)
  - Listening for changes (line 165)
  - With locale (line 174)
  - With translated labels (line 195)
  - Small size (line 206)
  - Invalid (line 215)
  - Disabled (line 226)
  - Read-only (line 237)
- Notes (line 250)

## Usage

Use the Time Picker when users need to input or select a time value, such as setting alarms.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-time-picker`
- `x-h-time-picker-input`
- `x-h-time-picker-popup`

## API

### Attributes

#### x-h-time-picker

| Attribute | Values             | Required | Description                          |
| --------- | ------------------ | -------- | ------------------------------------ |
| data-size | `sm`<br/>`default` | false    | Changes the size of the time picker. |

#### x-h-time-picker-popup

| Attribute           | Values                                                                                                                                                                        | Required | Description                                                                                                |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------- |
| data-label-hours    | string                                                                                                                                                                        | false    | Sets the `aria-label` attribute value for the hours list. Default value is `Select hour`.                  |
| data-label-minutes  | string                                                                                                                                                                        | false    | Sets the `aria-label` attribute value for the minutes list. Default value is `Select minute`.              |
| data-label-seconds  | string                                                                                                                                                                        | false    | Sets the `aria-label` attribute value for the seconds list. Default value is `Select second`.              |
| data-label-meridiem | string                                                                                                                                                                        | false    | Sets the `aria-label` attribute value for the day period (AM/PM) list. Default value is `Select meridiem`. |
| data-label-now      | string                                                                                                                                                                        | false    | Label for the button that sets the current time as selected. Default value is `Now`.                       |
| data-label-ok       | string                                                                                                                                                                        | false    | Label for the button that confirms the time and closes the popup. Default value is `OK`.                   |
| data-align          | `bottom-start`<br/>`bottom`<br/>`bottom-end`<br/>`right-start`<br/>`right`<br/>`right-end`<br/>`left-start`<br/>`left`<br/>`left-end`<br/>`top-start`<br/>`top`<br/>`top-end` | false    | Aligns the popup relative to the time picker.                                                              |

### Modifiers

#### x-h-time-picker

| Modifier | Description                                                                                         |
| -------- | --------------------------------------------------------------------------------------------------- |
| table    | Required when the control is inside a table cell. See Table. |

### Model

When using `x-model` on `x-h-time-picker-input`, the time picker reads and writes times as `HH:MM` strings in 24-hour format (e.g. `"13:30"`). With seconds enabled, the format is `HH:MM:SS` (e.g. `"13:30:45"`). A value that is not a time in this format leaves the picker empty, and the console reports it.

Whether the picker shows a 12-hour or a 24-hour clock changes only what it displays. The model value is always in 24-hour format.

Without `x-model`, the picker takes its time from the input's `value`, in the same 24-hour format. A bound `:value` that changes and a value set from a script are followed.

In a form, the picker sends its time under the input's `name` in the same 24-hour format, not the text the input shows. An input showing `01:30 PM` sends `13:30`.

Setting the bound model to an empty string clears the picker. The input goes blank and the popup selection is reset.

### Events

| Event  | Description                                                                                                                                                                                                                                                          |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| change | Fired on the `x-h-time-picker-input` element when the user selects a time from the popup. The event bubbles, so a listener can be placed on the `x-h-time-picker` element. Read the new value from the bound model, as the input's own value holds the display text. |

There is no need to use `$watch` to react to user selection - listen for `change` instead. See Listening for changes.

### Configuration

You can pass a configuration object to the time picker as an expression or as a value.

Example:

```html
<div x-h-time-picker="timeConfig">
  <input type="text" x-h-time-picker-input />
  <div x-h-time-picker-popup></div>
</div>
<script>
  Alpine.data('controller', () => ({
    timeConfig: { locale: 'en-US', seconds: false, is12Hour: true },
  }));
</script>
```

| Key      | Values  | Description                                                                                                                                                                                                                                                                                                                                                                               |
| -------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| locale   | string  | The locale of the time picker as a BCP 47 language tag. It decides whether the picker shows 12 or 24 hours, unless `is12Hour` is set, and gives the words of the day periods. If not provided, it is taken from the page's `<html lang>` attribute, then the browser locale. A later change of `<html lang>` applies at once.                                                             |
| seconds  | boolean | Include seconds in the picker. When not set, seconds are shown if the picker's first value has them.                                                                                                                                                                                                                                                                                      |
| is12Hour | boolean | `true` shows a 12-hour clock and `false` a 24-hour clock, whatever the locale. When not set, the picker shows the clock of its locale. On a 12-hour clock the locale gives the words of the day periods, the side they are written on and whether the hours count from 1 or from 0, such as `12:05 AM` in `en-US` and `午前 00:05` in `ja-JP`. The model value remains in 24-hour format. |

### Validation timing

By default this control shows native-constraint errors (for example `required`) only after the user interacts with it or attempts to submit, not on page load. To validate on load instead, set `data-validate="immediate"` on a wrapping `x-h-fieldset`, `x-h-field`, or any ancestor element. Setting `aria-invalid="true"` yourself always shows the error immediately. See Fieldset for details.

### Data Slots

| Slot                | Element                 |
| ------------------- | ----------------------- |
| `time-picker`       | `x-h-time-picker`       |
| `cell-input-time`   | `x-h-time-picker.table` |
| `time-picker-input` | `x-h-time-picker-input` |
| `time-picker-popup` | `x-h-time-picker-popup` |

## Keyboard Handling

The user can use the following keyboard shortcuts in order to navigate through the time picker:

- `Up` / `Down` - Moves focus to the previous/next item in the column, wrapping at the ends.
- `Tab` - Moves focus to the next column in the order shown, then to the "Now" and "OK" buttons, looping back to the first column.
- `Shift` + `Tab` - Moves focus to the previous column or button, looping from the first column to the last button. Focus stays inside the open popup.
- `Right` - Moves focus to the next column. Focuses the first item or the last focused/selected one.
- `Left` - Moves focus to the previous column. Focuses the first item or the last focused/selected one.
- `Enter` - Opens the popup and moves focus into its first column, to the selected item or to the first one when none is selected. In the open popup, it selects the focused item.
- `Space` - Selects the focused item.
- `PageUp` / `Home` - Moves focus to the first item in the column.
- `PageDown` / `End` - Moves focus to the last item in the column.
- `Esc` - Closes the popup and returns focus to the input.

## Accessibility

The popup is a modal `dialog` with the same accessible name as the input, taken from the input's `aria-labelledby`, its `aria-label` or its `<label>`, so a screen reader announces the field's name when the popup opens. The name does not change with the time the input holds. When the input has no name, the dialog is named `Select time`. A popup with an `aria-label` or `aria-labelledby` of its own keeps that name.

## Examples

```html
<div x-data="{ timeConfig: { seconds: true, is12Hour: true } }" x-h-time-picker="timeConfig">
  <input type="text" id="tpi-1" x-h-time-picker-input />
  <div x-h-time-picker-popup></div>
</div>
```

```html
<div x-data="{ time: '13:33' }" x-h-time-picker>
  <input type="text" id="tpi-2" x-model="time" x-h-time-picker-input />
  <div x-h-time-picker-popup></div>
</div>
```

### Listening for changes

```html
<div x-data="{ time: '' }" x-h-time-picker @change="console.log('Selected time:', time)">
  <input type="text" id="tpi-3" x-model="time" x-h-time-picker-input />
  <div x-h-time-picker-popup></div>
</div>
```

### With locale

The locale sets whether the clock has 12 or 24 hours, the words of the day periods and the side they are written on, so the same value reads `01:33 PM` in `en-US` and `13:33` in `bg-BG`, and `ko-KR` writes its day period before the time.

```html
<div x-data="{ time: '13:33' }" class="vbox gap-4">
  <div x-h-time-picker="{ locale: 'en-US' }">
    <input type="text" id="tpi-locale-us" aria-label="Time in en-US" x-model="time" x-h-time-picker-input />
    <div x-h-time-picker-popup></div>
  </div>
  <div x-h-time-picker="{ locale: 'ko-KR' }">
    <input type="text" id="tpi-locale-ko" aria-label="Time in ko-KR" x-model="time" x-h-time-picker-input />
    <div x-h-time-picker-popup></div>
  </div>
  <div x-h-time-picker="{ locale: 'bg-BG' }">
    <input type="text" id="tpi-locale-bg" aria-label="Time in bg-BG" x-model="time" x-h-time-picker-input />
    <div x-h-time-picker-popup></div>
  </div>
</div>
```

### With translated labels

The `data-label-*` attributes name the popup's lists for screen readers and set the text of its "Now" and "OK" buttons. The popup itself is named after the input, here by its `aria-label`.

```html
<div x-data="{ time: '13:33' }" x-h-time-picker="{ locale: 'bg-BG' }">
  <input type="text" id="tpi-labels" aria-label="Начален час" x-model="time" x-h-time-picker-input />
  <div x-h-time-picker-popup data-label-hours="Изберете час" data-label-minutes="Изберете минути" data-label-now="Сега" data-label-ok="Готово"></div>
</div>
```

### Small size

```html
<div x-data="{ time: '13:33' }" x-h-time-picker data-size="sm">
  <input type="text" id="tpi-sm" x-model="time" x-h-time-picker-input />
  <div x-h-time-picker-popup></div>
</div>
```

### Invalid

Reacts to the native invalid state or to the `aria-invalid` attribute.

```html
<div x-data="{ time: '13:33' }" x-h-time-picker>
  <input type="text" id="tpi-invalid" x-model="time" x-h-time-picker-input aria-invalid="true" />
  <div x-h-time-picker-popup></div>
</div>
```

### Disabled

Set the native `disabled` attribute on the inner input to disable the whole picker.

```html
<div x-data="{ time: '13:33' }" x-h-time-picker>
  <input type="text" id="tpi-disabled" x-model="time" x-h-time-picker-input disabled />
  <div x-h-time-picker-popup></div>
</div>
```

### Read-only

Set the native `readonly` attribute on the inner input. The value is shown with a muted background, and the popup cannot be opened.

```html
<div x-data="{ time: '13:33' }" x-h-time-picker>
  <input type="text" id="tpi-readonly" x-model="time" x-h-time-picker-input readonly />
  <div x-h-time-picker-popup></div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/time-picker.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
