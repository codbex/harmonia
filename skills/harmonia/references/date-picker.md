# Date Picker

Allows users to enter a date either by typing it directly or by selecting it from a calendar popover. The component combines text input flexibility with a visual calendar to simplify accurate date selection.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 38)
- Behavior (line 42)
- Directives (line 52)
- API (line 60)
  - Attributes (line 62)
  - Modifiers (line 83)
  - Model (line 89)
  - Events (line 99)
  - Configuration (line 107)
  - Display format (line 124)
  - Range selection (line 138)
  - Validation timing (line 156)
  - Data Slots (line 160)
- Keyboard Handling (line 169)
- Accessibility (line 194)
- Examples (line 198)
  - Listening for changes (line 217)
  - With locale (line 227)
  - With a year-first locale (line 239)
  - With translated labels (line 260)
  - With custom display format (line 291)
  - With min and max dates (line 310)
  - Date of birth (line 322)
  - Small size (line 347)
  - Invalid (line 357)
  - Disabled (line 369)
  - Read-only (line 381)
- Notes (line 395)

## Usage

Use the Date Picker when users need to input a specific date while providing both manual entry and visual selection options. For scenarios requiring only simple date selection, an Inline Calendar alone may suffice.

## Behavior

The month and the year in the calendar header are buttons. Pressing the month shows a month grid in place of the days, and pressing the year shows a scrollable grid of years. Pressing the same button again returns to the days.

- While the month grid is shown, the back/forward buttons step the month.
- While the year list is shown, they are replaced by back/forward year buttons.
- Picking a month or a year shows its days and keeps the calendar open. It changes only the displayed month, never the selected date.
- The year list runs 100 years either side of the current year.
- The calendar always opens on the days, on the month of the value or of a range's start, with focus on that day. With no value, it shows the current month, or the nearest month inside `min` and `max`.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-date-picker`
- `x-h-date-picker-trigger`
- `x-h-date-picker-popup`

## API

### Attributes

#### x-h-date-picker

| Attribute | Values             | Required | Description                          |
| --------- | ------------------ | -------- | ------------------------------------ |
| data-size | `sm`<br/>`default` | false    | Changes the size of the date picker. |

#### x-h-date-picker-popup

| Attribute              | Values                                                                                                                                                                        | Required | Description                                                                                                                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-align             | `bottom-start`<br/>`bottom`<br/>`bottom-end`<br/>`right-start`<br/>`right`<br/>`right-end`<br/>`left-start`<br/>`left`<br/>`left-end`<br/>`top-start`<br/>`top`<br/>`top-end` | false    | Aligns the calendar popup relative to the date picker trigger.                                                                                                                                        |
| data-aria-prev-year    | string                                                                                                                                                                        | false    | Sets the `aria-label` attribute value for the previous year button.                                                                                                                                   |
| data-aria-prev-month   | string                                                                                                                                                                        | false    | Sets the `aria-label` attribute value for the previous month button.                                                                                                                                  |
| data-aria-next-month   | string                                                                                                                                                                        | false    | Sets the `aria-label` attribute value for the next month button.                                                                                                                                      |
| data-aria-next-year    | string                                                                                                                                                                        | false    | Sets the `aria-label` attribute value for the next year button.                                                                                                                                       |
| data-aria-choose-month | string                                                                                                                                                                        | false    | Sets the text after the month name in the month button's `aria-label`. Defaults to `choose month`.                                                                                                    |
| data-aria-choose-year  | string                                                                                                                                                                        | false    | Sets the text after the year in the year button's `aria-label`. Defaults to `choose year`.                                                                                                            |
| data-invalid-label     | string                                                                                                                                                                        | false    | Validation message of the input when the typed text or the bound value is not a valid date. Defaults to `Input value is not a valid date.`, or `Input value is not a valid date range.` with `range`. |

### Modifiers

| Modifier | Description                                                                                         |
| -------- | --------------------------------------------------------------------------------------------------- |
| table    | Required when the control is inside a table cell. See Table. |

### Model

The date picker reads and writes dates as `YYYY-MM-DD` strings (e.g. `"2025-06-09"`), matching the value format of a native `<input type="date">`. The display format shown in the text input is separate and can be customised via the `options` key in the calendar config.

In a form, the picker sends this value under its input's `name`, not the text the input shows. An input showing `6/9/2025` sends `2025-06-09`. A range is sent as one ISO 8601 interval, such as `2025-06-09/2025-06-15`. Text typed into the input that is not a valid date is sent as typed. The picker marks such an input invalid, so only a form that skips validation sends it.

Without `x-model`, the picker takes its value from the input's `value` attribute, written as `2025-06-09`, or for a range as its two dates joined by the `rangeSeparator`, `2025-06-09 - 2025-06-15`. A form reset returns the picker, and the bound model, to the date in that attribute, or to no date when the input has no `value` attribute.

To clear the value, delete the text in the input, click the already selected day in the calendar (single date mode), or set the bound model to an empty string. In range mode a cleared model has both `start` and `end` unset, and clicking a day of an existing range starts a new range instead of deselecting.

### Events

| Event  | Description                                                                                                                                                                                                                                                                               |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| change | Fired on the inner input when the user picks a date from the calendar or types a valid date. The event bubbles, so a listener can be placed on the `x-h-date-picker` element. Read the new value from the bound model, as the input's own value holds the formatted display text instead. |

There is no need to use `$watch` to react to user selection - listen for `change` instead. See Listening for changes.

### Configuration

You can pass a configuration object to the popup as an expression or as a value.

| Key            | Description                                                                                                                                                                                                                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| locale         | The locale of the calendar as a BCP 47 language tag. If not provided, it is taken from the page's `<html lang>` attribute, then the browser locale. A later change of `<html lang>` applies at once.                                                                                                               |
| firstDay       | The start day of the week. `0` is Sunday.                                                                                                                                                                                                                                                                          |
| min            | The earliest date selectable. Must be provided in the standard ISO 8601 format - `YYYY-MM-DD`.                                                                                                                                                                                                                     |
| max            | The latest date selectable. Must be provided in the standard ISO 8601 format - `YYYY-MM-DD`.                                                                                                                                                                                                                       |
| options        | [Intl.DateTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat#options) options.                                                                                                                                                        |
| delimiter      | Custom separator character between day, month, and year in the display format (e.g. `"-"`). Does not affect the model value.                                                                                                                                                                                       |
| order          | Custom display order of the date parts as a three-character string of `Y` (year), `M` (month), `D` (day) (e.g. `"MDY"` for month-day-year). Defaults to the locale's natural order. Does not affect the model value.                                                                                               |
| range          | When `true`, the picker selects a start-and-end date range instead of a single date. See Range selection.                                                                                                                                                                                      |
| rangeSeparator | Text placed between the two dates in the display input when `range` is enabled. Defaults to `" - "`.                                                                                                                                                                                                               |
| placeholder    | When `true`, shows the display format as the input's placeholder, in the locale's own letters (for example `mm/dd/yyyy`, `TT.MM.JJJJ` or `年/月/日`). In range mode the format shows twice, joined by `rangeSeparator`. A format with a month name has no pattern to show, so the input keeps its own placeholder. |

### Display format

By default the input displays the date using the user's locale. To customise it, pass [Intl.DateTimeFormat options](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat#options) via the `options` key on `x-h-date-picker-popup`. The model value always remains `YYYY-MM-DD` regardless of the display format.

```html
<div x-h-date-picker ...>
  <input type="text" />
  <button x-h-date-picker-trigger aria-label="Choose date"></button>
  <div x-h-date-picker-popup="{ options: { day: '2-digit', month: '2-digit', year: 'numeric' } }" x-model="date"></div>
</div>
```

Typed text is read in the display format or as an ISO `YYYY-MM-DD` date. The locale's own text around the date, such as the ` г.` after a `bg-BG` date or a weekday, and the spaces in its separators can be left out. Anything else, or a day that does not exist such as 31 February, is refused as not a valid date, and the model keeps its value. Text in a format that writes the month as a word is read by the browser instead. With a calendar other than the Gregorian one, such as the Buddhist calendar of `th-TH`, only an ISO date is read.

### Range selection

Set `range: true` on the popup config to let the user pick a start-and-end date range. The first click selects the start, the second completes the range (picks are ordered automatically, so clicking an earlier day second still produces a valid range). With the keyboard, press `Enter` once to set the start and again to set the end.

In range mode the model value is an object with `start` and `end` keys (each a `YYYY-MM-DD` string), and the input displays both dates joined by the `rangeSeparator` (default `" - "`):

```js
{ start: '2025-06-09', end: '2025-06-16' }
```

```html
<div x-h-date-picker x-data="{ range: { start: '', end: '' } }">
  <input type="text" id="date-input-range" />
  <button x-h-date-picker-trigger aria-label="Choose date range"></button>
  <div x-h-date-picker-popup="{ range: true }" x-model="range"></div>
</div>
```

### Validation timing

By default this control shows native-constraint errors (for example `required`) only after the user interacts with it or attempts to submit, not on page load. To validate on load instead, set `data-validate="immediate"` on a wrapping `x-h-fieldset`, `x-h-field`, or any ancestor element. Setting `aria-invalid="true"` yourself always shows the error immediately. See Fieldset for details.

### Data Slots

| Slot                   | Element                   |
| ---------------------- | ------------------------- |
| `date-picker`          | `x-h-date-picker`         |
| `cell-input-date`      | `x-h-date-picker.table`   |
| `date-picker-trigger`  | `x-h-date-picker-trigger` |
| `date-picker-calendar` | `x-h-date-picker-popup`   |

## Keyboard Handling

The user can use the following keyboard shortcuts in order to navigate through the date picker:

- `Up` / `Down` - Moves focus to the day above/below the current day.
- `Right` - Moves focus to the next day.
- `Left` - Moves focus to the previous day.
- `Enter` / `Space` - Opens the calendar and moves focus into it. If already shown, selects the focused day. Pressing it on the already selected day deselects it and clears the value (single date mode).
- `Home` - Moves focus to the first day of the month.
- `End` - Moves focus to the last day of the month.
- `PageUp` - Moves focus to the same or closest day of the previous month.
- `PageDown` - Moves focus to the same or closest day of the next month.
- `Tab` / `Shift+Tab` - Moves between the calendar's buttons and the days. Focus stays inside the open calendar.
- `Esc` - Closes the date picker calendar and returns focus to the control that opened it.

In the month and year grids:

- `Up` / `Down` - Moves focus to the month or year above/below the current one.
- `Left` / `Right` - Moves focus to the previous/next month or year.
- `Home` / `End` - Moves focus to the first/last month or year.
- `PageUp` / `PageDown` - Moves focus 12 years back/forward in the year grid.
- `Enter` / `Space` - Shows the days of the focused month or year, with focus on the same or closest day.
- `Tab` / `Shift+Tab` - Cycles between the calendar header buttons and the grid.
- `Esc` - Returns to the days without a change. A second `Esc` closes the calendar.

## Accessibility

The calendar popup is a modal `dialog` holding the same ARIA date grid as the Inline Calendar, including its month and year toggle buttons and grids. It takes its name from the trigger's label, unless it carries an `aria-label` or `aria-labelledby` of its own.

## Examples

```html
<div
  x-h-date-picker
  x-data="{
  date: '',
  init() {
    const d = new Date();
    this.date = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
}"
>
  <input type="text" id="date-input-1" />
  <button x-h-date-picker-trigger aria-label="Choose date"></button>
  <div x-h-date-picker-popup x-model="date"></div>
</div>
```

### Listening for changes

```html
<div x-h-date-picker x-data="{ date: '' }" @change="console.log('Selected date:', date)">
  <input type="text" id="date-input-change" />
  <button x-h-date-picker-trigger aria-label="Choose date"></button>
  <div x-h-date-picker-popup x-model="date"></div>
</div>
```

### With locale

With a fixed locale, the display format is known, so a placeholder can be set on the input directly.

```html
<div x-h-date-picker x-data="{ date: '' }">
  <input type="text" id="date-input-locale" placeholder="дд.мм.гггг г." />
  <button x-h-date-picker-trigger aria-label="Choose date"></button>
  <div x-h-date-picker-popup="{ locale: 'bg-BG', firstDay: 1 }" x-model="date"></div>
</div>
```

### With a year-first locale

In a locale that writes the year before the month, such as Japanese, Chinese or Hungarian, the year button comes before the month button.

```html
<div
  x-h-date-picker
  x-data="{
  date: '',
  init() {
    const d = new Date();
    this.date = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
}"
>
  <input type="text" id="date-input-year-first" />
  <button x-h-date-picker-trigger aria-label="日付を選択"></button>
  <div x-h-date-picker-popup="{ locale: 'ja-JP' }" x-model="date"></div>
</div>
```

### With translated labels

Translate the trigger's `aria-label` and the calendar's `data-aria-*` labels along with the locale, so screen readers announce every button in the page's language. `data-invalid-label` translates the validation message for a value that is not a valid date.

```html
<div
  x-h-date-picker
  x-data="{
  date: '',
  init() {
    const d = new Date();
    this.date = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
}"
>
  <input type="text" id="date-input-labels" />
  <button x-h-date-picker-trigger aria-label="Изберете дата"></button>
  <div
    x-h-date-picker-popup="{ locale: 'bg-BG', firstDay: 1 }"
    x-model="date"
    data-aria-prev-year="предишна година"
    data-aria-prev-month="предишен месец"
    data-aria-next-month="следващ месец"
    data-aria-next-year="следваща година"
    data-aria-choose-month="изберете месец"
    data-aria-choose-year="изберете година"
    data-invalid-label="Невалидна дата."
  ></div>
</div>
```

### With custom display format

```html
<div
  x-h-date-picker
  x-data="{
  date: '',
  init() {
    const d = new Date();
    this.date = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
}"
>
  <input type="text" id="date-input-2" />
  <button x-h-date-picker-trigger aria-label="Choose date"></button>
  <div x-h-date-picker-popup="{ options: { day: '2-digit', month: 'long', year: 'numeric' }, order: 'DMY' }" x-model="date"></div>
</div>
```

### With min and max dates

Days before `min` and after `max` cannot be selected. The month grid disables the months outside the range, the year list holds only the years inside it, and the back/forward buttons are disabled at the `min` and `max` months. The keys keep focus between the `min` and `max` days.

```html
<div x-h-date-picker x-data="{ date: '2026-07-09' }">
  <input type="text" id="date-input-min-max" />
  <button x-h-date-picker-trigger aria-label="Choose date"></button>
  <div x-h-date-picker-popup="{ min: '2026-07-01', max: '2026-08-31' }" x-model="date"></div>
</div>
```

### Date of birth

With `min` far in the past and `max` set to today, the year list runs from 1900 to the current year, so a birth year is a few presses away. With `placeholder: true`, the empty input shows the format to type in the page's locale.

```html
<div
  x-h-field
  x-data="{
  date: '',
  today: '',
  init() {
    const d = new Date();
    this.today = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
}"
>
  <label x-h-label for="date-input-birth">Date of birth</label>
  <div x-h-date-picker>
    <input type="text" id="date-input-birth" />
    <button x-h-date-picker-trigger aria-label="Choose date of birth"></button>
    <div x-h-date-picker-popup="{ min: '1900-01-01', max: today, placeholder: true }" x-model="date"></div>
  </div>
</div>
```

### Small size

```html
<div x-h-date-picker data-size="sm" x-data="{ date: '2026-07-09' }">
  <input type="text" id="date-input-sm" />
  <button x-h-date-picker-trigger aria-label="Choose date"></button>
  <div x-h-date-picker-popup x-model="date"></div>
</div>
```

### Invalid

Reacts to the native invalid state or to the `aria-invalid` attribute.

```html
<div x-h-date-picker x-data="{ date: '2026-07-09' }">
  <input type="text" id="date-input-invalid" aria-invalid="true" />
  <button x-h-date-picker-trigger aria-label="Choose date"></button>
  <div x-h-date-picker-popup x-model="date"></div>
</div>
```

### Disabled

Set the native `disabled` attribute on the inner input to disable the whole picker.

```html
<div x-h-date-picker x-data="{ date: '2026-07-09' }">
  <input type="text" id="date-input-disabled" disabled />
  <button x-h-date-picker-trigger aria-label="Choose date"></button>
  <div x-h-date-picker-popup x-model="date"></div>
</div>
```

### Read-only

Set the native `readonly` attribute on the inner input. The value is shown with a muted background, and neither typing nor the calendar popover can change it.

```html
<div x-h-date-picker x-data="{ date: '2026-07-09' }">
  <input type="text" id="date-input-readonly" readonly />
  <button x-h-date-picker-trigger aria-label="Choose date"></button>
  <div x-h-date-picker-popup x-model="date"></div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/date-picker.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
