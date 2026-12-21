# Slot Picker

An inline calendar that shows a configurable number of consecutive days (1 to 7, three by default), each with a vertical stack of selectable time slots. Slots can carry a description, a note, a status color, and stacked sub-slot tiles. Designed for touch-friendly interaction, it keeps the day columns side by side by default and offers a `responsive` modifier that collapses the columns into a single stacked column on narrow screens.

## Usage

Use the Slot Picker when users need to book or choose one or more time slots from an upcoming schedule, for example booking appointments, selecting meeting windows, or configuring availability. To view and navigate a schedule of events, use the [Calendar](/components/calendar).

## Behavior

The day columns stay side by side at every width. In a narrow container they shrink to the width of their day header or of their widest slot time, whichever is wider, and the picker scrolls sideways when they still do not fit. A description or note wider than its slot is cut short with an ellipsis.

Given a height, the picker scrolls its days inside it, keeps its day headers and its toolbar in view, and stretches its day columns to its bottom. Without a height, it is as tall as its slots.

The picker keeps one day, the day it was last moved to, and the range of days it shows always holds that day. Without a `date` in the configuration, that day is today at first. Three things move the picker to a day, and the range then starts on that day:

- a day assigned to `date` in the configuration,
- the `x-h-slot-picker-today` control, which moves it to today,
- a day picked in the date dialog of the `x-h-slot-picker-calendar` control.

The `x-h-slot-picker-previous` and `x-h-slot-picker-next` controls move the range and that day together, back or forward by the number of days shown. When the number of days changes, in the configuration or at a breakpoint, the new range starts on that day too. When seven days are shown and `firstDay` is set, the range is the calendar week holding that day instead of starting on it. A range that would run past `maxDate` starts earlier, so that it ends on `maxDate`, but it never starts before `minDate`. The day itself never lies before `minDate` or after `maxDate`.

The picker writes that day back to `date` on the configuration object, so the page can read it there, and a day assigned to `date` moves the range even when `date` held that day before. This needs a configuration object the page holds, not one built in the expression. A new configuration object that repeats the `date` the page last set keeps the days in view. A `date` that is empty or not a real day counts as not set.

Replacing `slots` re-renders them in place and keeps the days in view. A slot the user is dragging stays in hand when `slots` is replaced, such as by a background refresh, as long as the new list still has a draggable slot on the same day at the same start time (for a tile, at the same position in its slot). `slot-drop` then names the objects of the new list. Otherwise the drag ends without a drop.

A line under a day header marks today, whichever day the picker was moved to. A disabled day carries no line.

## Keyboard Handling

- `Tab` / `Shift+Tab` - Move between the day grid (while it scrolls), the slots (available ones and unavailable ones marked `clickable`), the toolbar controls and, with `clickableHeaders`, the day headers.
- `Enter` / `Space` - Activate the focused slot (select it or fire `slot-click`) or day header (`day-click`).
- `ContextMenu` / `Shift+F10` - Fire `slot-contextmenu` for the focused slot, positioned at its bottom-left corner.
- `Up` / `Down` / `Left` / `Right`, `PageUp` / `PageDown`, `Home` / `End` - Scroll the focused day grid.

Drag and drop has no keyboard equivalent, so offer the same moves through `slot-contextmenu` actions or controls of your own. The keys of the date dialog are those of the [Inline Calendar](/components/inline-calendar#behavior).

## Accessibility

The picker is a labeled `group` (default name "Time slot picker", overridable with an `aria-label` attribute). Each day is its own `group` labeled by its header, so the day and its description are announced for the slots inside it. Today's group carries `aria-current="date"`, the counterpart of the line under its header. The day grid is a `group` named by the visible range and a tab stop while it scrolls, so a week of taken slots can still be scrolled from the keyboard. Its focus ring is drawn along the inside edge of the picker. When selection is enabled (an `x-model` is bound), available slots are toggle buttons with a day + time `aria-label` and `aria-pressed` reflecting selection. Without an `x-model` they are plain action buttons with the same label and no `aria-pressed`. The label joins the start and end time as "09:00 to 10:00" (overridable with `data-time-range-label`), and a tile without a description is named "Option 1", "Option 2" and so on (overridable with `data-tile-label`). The alt texts of a slot's icons follow in that label, then the `label` of its badge, or the badge's text when it has no `label`. Give a badge a `label` when its text alone does not say what it counts, and always when it is a dot. Unavailable slots are marked `aria-disabled` with a hidden "Not available" note. An unavailable slot with `clickable: true` is a regular button instead, named with the same "Not available" suffix (overridable with `data-unavailable-label`), so it is announced as taken but stays operable. With `clickableHeaders`, each enabled day's header is a button named by the day, the date, its description and the alt texts of its markers, and the day's group takes that name too. A disabled day's header stays plain text. A selection, made on a slot or through the model, updates the cells in place rather than re-rendering, so keyboard focus stays where it is. When the day grid is rebuilt, as after `slots` is replaced, keyboard focus stays on the same slot, tile or day header. When that one is gone or is no longer a button, focus moves to the first button of the same day, or to the day grid. The `x-h-slot-picker-calendar` control opens a `dialog` containing a fully keyboard-navigable date grid, and the dialog takes its accessible name from that control. The labels of the dialog's month and year navigation buttons can be replaced with the `data-aria-*` attributes. The month and year in the grid's header are toggle buttons that open a month grid or a year list in place of the days, as described in the [Inline Calendar](/components/inline-calendar#behavior) behavior. While one is shown, `Tab` cycles between the header buttons and that grid, and `Esc` returns to the days. Picking a date moves the visible range and returns focus to the control, and `Esc` closes it. While the dialog is open, `Tab` and `Shift+Tab` stay inside it. Because you supply the toolbar, give each control button an accessible name (an `aria-label` on an icon-only button, or visible text). Drag-and-drop moving is a pointer-only convenience, and every slot stays reachable through its button, `slot-click` and `slot-contextmenu`, which the `ContextMenu` key and `Shift+F10` fire as well.

## API Reference

### Component attribute(s)

```
x-h-slot-picker
x-h-slot-picker-previous
x-h-slot-picker-next
x-h-slot-picker-today
x-h-slot-picker-title
x-h-slot-picker-calendar
```

The picker renders only the day grid. You compose the toolbar yourself from the control directives (every example below shows one). Put each on an ordinary [Button](/components/button) inside an [`x-h-toolbar`](/components/toolbar), where the button supplies the icon, label, and styling and the directive supplies the behavior. `x-h-slot-picker-previous` and `-next` page the window and disable themselves at the `minDate` / `maxDate` bounds, `-today` returns to the current day, `-title` renders the current period, and `-calendar` opens the built-in date-jump dialog. Each control must be a descendant of `x-h-slot-picker`.

### Attributes

The control directives take no attributes of their own. These apply to `x-h-slot-picker`:

| Attribute              | Values | Required | Description                                                                                                                                                                     |
| ---------------------- | ------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-unavailable-label | string | false    | Overrides the "Not available" label shown for fully disabled days and announced for unavailable slots.                                                                          |
| data-time-range-label  | string | false    | Template for a slot's time in its accessible label. `{start}` and `{end}` are substituted. Defaults to `{start} to {end}`.                                                      |
| data-tile-label        | string | false    | Template for the accessible name of a tile without a `description`. `{index}` is substituted with the tile's position in its slot, starting at 1. Defaults to `Option {index}`. |
| data-aria-prev-year    | string | false    | Overrides the previous year button's `aria-label`.                                                                                                                              |
| data-aria-prev-month   | string | false    | Overrides the previous month button's `aria-label`.                                                                                                                             |
| data-aria-next-month   | string | false    | Overrides the next month button's `aria-label`.                                                                                                                                 |
| data-aria-next-year    | string | false    | Overrides the next year button's `aria-label`.                                                                                                                                  |
| data-aria-choose-month | string | false    | Overrides the text after the month name in the month button's `aria-label`. Defaults to `choose month`.                                                                         |
| data-aria-choose-year  | string | false    | Overrides the text after the year in the year button's `aria-label`. Defaults to `choose year`.                                                                                 |

### Modifiers

#### x-h-slot-picker

| Modifier   | Description                                                                                                                                 |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| responsive | Collapse the day columns into a single stacked column on narrow screens (below the `md` breakpoint). Without it the columns never collapse. |

#### x-h-slot-picker-title

| Modifier  | Description                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------ |
| text-only | Render the period text with no built-in styling, so you can style the title (or its wrapper) yourself. |

### Model

Binding an `x-model` is what makes slots selectable. With a model bound, clicking a slot toggles its selection and updates the value. Without one, slots are still clickable and emit `slot-click`, but they cannot be selected and carry no selected state.

When used with `x-model`, the bound value follows the selection mode:

- **Single mode** (`multiple: false`): a `'YYYY-MM-DDTHH:MM'` string (e.g. `'2026-06-22T09:00'`), or `null` when nothing is selected.
- **Multiple mode** (`multiple: true`): an array of `'YYYY-MM-DDTHH:MM'` strings, or an empty array.

A selected sub-slot tile uses a composite key of the form `'YYYY-MM-DDTHH:MM#index'` (e.g. `'2026-06-22T09:00#1'`), where the index is the tile's position in its slot's `tiles` array.

### Events

| Event            | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| slot-click       | Dispatched on every slot or tile click, including deselection, clicks on an unavailable `clickable` slot and when no `x-model` is bound. `event.detail.slot` contains `date`, `start`, `end`, `available`, `selected` (the new state after the click), `description`, `note`, `color`, `status`, `key`, `tileIndex` (a number for a tile, `null` for a plain slot), `item` (your original slot or tile object, with every field you set) and `parent` (for a tile, the slot that holds it, otherwise `null`).                                                                                                                                                                                                   |
| slot-contextmenu | Dispatched on a contextmenu event that came from a slot, a tile or the header of a slot with tiles. `event.detail.slot` carries the same fields as `slot-click`'s, and `event.detail.x` and `event.detail.y` the position in viewport coordinates (the pointer, or the slot's bottom-left corner from the keyboard). Cancel it (`@slot-contextmenu.prevent`) to keep the browser's own menu from appearing.                                                                                                                                                                                                                                                                                                     |
| range-change     | Dispatched once after the picker initializes and whenever the visible range changes, whether through the controls, the date dialog, a new `date` or `days` in the configuration, or a number of days that changes at a breakpoint. `event.detail.from` and `event.detail.to` are the first and last visible dates and `event.detail.date` the day the picker was moved to, as `YYYY-MM-DD`. Replacing `slots` in the handler keeps the range, so it is the place to load the slots for the days in view.                                                                                                                                                                                                        |
| date-change      | Dispatched once after the picker initializes and whenever the day the picker was moved to changes (through the controls, the date dialog or a new `date` in the configuration). `event.detail.date` is that day as `YYYY-MM-DD`. Unlike `range-change`, it also reports a day picked inside the currently shown range.                                                                                                                                                                                                                                                                                                                                                                                          |
| slot-drop        | Dispatched when a dragged slot or tile is dropped (requires the `draggable` option). `event.detail.slot` carries the same fields as `slot-click`'s detail without `selected`. In reorder mode (the default) a drop at the unchanged position dispatches nothing, `event.detail.date` is the target day as `YYYY-MM-DD`, `event.detail.index` the slot's new position within that day's slot list and `event.detail.slots` a new array with the move applied, built without mutating yours - assign it to your `slots` config to accept the move. In `dropMode: 'slot'`, `event.detail.target` carries the target slot in the same shape and there is no `date`, `index` or `slots`, so apply the move yourself. |
| day-click        | Dispatched when a day header is clicked or activated with `Enter` or `Space`, with `clickableHeaders` enabled. `event.detail.date` is the day as `YYYY-MM-DD`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

### Configuration

Pass a configuration object as an Alpine expression.

```html
<div x-h-slot-picker="myConfig"></div>
```

| Key              | Default     | Description                                                                                                                                                                                                                                                                                                                                                              |
| ---------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| date             | today       | The day to show. Accepts a `YYYY-MM-DD` string or a `Date` object. Changing it moves the visible range. The picker writes the day it was moved to back to it, as a `Date` when it holds a `Date`, otherwise as a `YYYY-MM-DD` string. An empty value counts as not set. So does a value that is not a real day, such as `2026-02-31`, which also logs a console warning. |
| days             | `3`         | Number of day columns to show. Clamped to the range 1 to 7. An object sets the number per breakpoint instead: `base` applies at every width and `sm`, `md`, `lg` and `xl` from that breakpoint up, so `{ base: 1, md: 7 }` shows one day below `md` and seven from there. A missing `base` counts as `3`.                                                                |
| start            | `'08:00'`   | The first time slot of the day as `HH:MM`. Used in shorthand mode (when `slots` is not provided).                                                                                                                                                                                                                                                                        |
| end              | `'18:00'`   | The exclusive end time as `HH:MM`. Used in shorthand mode.                                                                                                                                                                                                                                                                                                               |
| step             | `60`        | Duration of each slot in minutes. Used in shorthand mode.                                                                                                                                                                                                                                                                                                                |
| slots            | -           | Explicit array of slot objects (see below). When provided, it overrides `start`, `end`, and `step` on a per-day basis. Days without an entry show nothing unless `fillEmptyDays` is set, so an empty array shows every day empty.                                                                                                                                        |
| fillEmptyDays    | `false`     | When `true`, days that have no entry in `slots` fall back to the generated `start`/`end`/`step` schedule instead of showing nothing. Use it to mix explicit per-day slots with a default schedule for the remaining days.                                                                                                                                                |
| multiple         | `false`     | When `true`, multiple slots can be selected simultaneously.                                                                                                                                                                                                                                                                                                              |
| locale           | user locale | BCP 47 language tag for day names and the date display (e.g. `'en-US'`, `'de-DE'`). When not provided, it is taken from the page's `<html lang>` attribute, then the browser locale. A later change of `<html lang>` applies at once.                                                                                                                                    |
| disabledDates    | `[]`        | Array of `'YYYY-MM-DD'` strings and/or `{ from, to }` range objects. Matching days show "Not available" instead of slots.                                                                                                                                                                                                                                                |
| disabledDays     | `[]`        | Array of weekday numbers to always disable (0 = Sunday, 6 = Saturday).                                                                                                                                                                                                                                                                                                   |
| minDate          | -           | Start day. When set, the user cannot page to any day before it. Accepts a `YYYY-MM-DD` string or a `Date`. Independent of `maxDate`. A value that is not a real day sets no bound and logs a console warning.                                                                                                                                                            |
| maxDate          | -           | End day. When set, the user cannot page to any day after it. Accepts a `YYYY-MM-DD` string or a `Date`. Independent of `minDate`. A value that is not a real day sets no bound and logs a console warning.                                                                                                                                                               |
| showNowIndicator | `false`     | When `true`, a current-time indicator is shown in today's column and moves on its own as time passes.                                                                                                                                                                                                                                                                    |
| draggable        | `false`     | Enable reordering slots within a day and moving them to another day by drag and drop. Requires explicit `slots`. See [Drag and drop](#drag-and-drop).                                                                                                                                                                                                                    |
| dropMode         | `'reorder'` | How a dragged slot is dropped. `'reorder'` moves it to a position in a day's list. `'slot'` drops it onto another slot. Only slots with `droppable: true` accept it, tiles can be dragged too, and `slot-drop` names the dragged item and the target. Requires `draggable: true`. See [Drop a slot onto another slot](#drop-a-slot-onto-another-slot).                   |
| clickableHeaders | `false`     | When `true`, each day header is a button that dispatches `day-click` with the day's date. Disabled and out-of-range days keep a plain header and dispatch nothing.                                                                                                                                                                                                       |
| dayDetails       | -           | Shows a description and markers in the header of specific days and adds classes and `data-*` attributes to their columns. An object keyed by `YYYY-MM-DD` whose values are [day objects](#day-object).                                                                                                                                                                   |
| dayIcons         | -           | Deprecated and will be removed in the next major version. Use the `icons` of `dayDetails` instead. Markers for the day headers. An object keyed by `YYYY-MM-DD` whose values have the shape of a day's `icons`, `{ left, right }` arrays of `{ url, alt }` images rendered in the header's top corners.                                                                  |
| firstDay         | -           | First day of the week, `0` is Sunday and `1` Monday. The date dialog starts its weeks on it. When set and seven days are shown, the visible window is always a calendar week. `date`, the today control and the date dialog move to the week containing the chosen day. Without it the chosen day is the first visible day, unless `maxDate` holds the window back.      |

#### Slot object (explicit mode)

| Key         | Type                           | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| date        | string                         | The date of the slot in `YYYY-MM-DD` format.                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| start       | string                         | Start time in `HH:MM` format.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| end         | string                         | End time in `HH:MM` format.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| available   | boolean                        | When `false`, the slot is shown as unavailable and, unless `clickable` is set, unclickable. A colored unavailable slot keeps its color (useful for showing a booked slot).                                                                                                                                                                                                                                                                                                                     |
| description | string                         | A short line rendered under the time.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| note        | string                         | A secondary line rendered under the description.                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| color       | string                         | Status color: one of `blue`, `red`, `green`, `yellow`, `purple`, `pink`, `indigo`, `orange`, `gray`, `teal`. An unknown value leaves the slot uncolored.                                                                                                                                                                                                                                                                                                                                       |
| status      | string                         | For a colored slot, `confirmed` (default) renders it filled, `unconfirmed` renders it as an outline, and `rejected` renders it as an outline with a dashed border. Ignored when no `color` is set.                                                                                                                                                                                                                                                                                             |
| icons       | `{ left, right, top, bottom }` | Small images on the slot. Each key is optional and takes an array of `{ url, alt }` objects, where `url` is the image path and `alt` is the alt text (defaults to `''`). `left` and `right` stack theirs in a column in the top corner of that side, `top` and `bottom` center theirs in a row above or below the text. A slot with `tiles` shows none of its own.                                                                                                                             |
| badge       | object                         | A count or a dot on a corner of the slot, shown as a [Badge indicator](/components/badge#badge-indicator). `text` is the count or a short text, and a badge without one is a dot. `label` says what the badge means and is read with the slot's name in place of `text`. `variant` and `position` take the values of the indicator's `data-variant` and `data-position`. A value that is not an object shows no badge and logs a console error. A slot with `tiles` shows no badge of its own. |
| tiles       | Tile[]                         | Sub-slots (see below). When present and non-empty, the slot renders as a labeled group and only its tiles are selectable. The slot's own `start` labels the group.                                                                                                                                                                                                                                                                                                                             |
| draggable   | boolean                        | Set to `false` to exclude the slot from drag and drop when the picker has `draggable: true`.                                                                                                                                                                                                                                                                                                                                                                                                   |
| clickable   | boolean                        | With `available: false`, keeps the slot a focusable button that dispatches `slot-click` (with `available: false`) and `slot-contextmenu`, for example to open a booking's details. It is announced as not available and can never be selected.                                                                                                                                                                                                                                                 |
| droppable   | boolean                        | In `dropMode: 'slot'`, marks the slot as a drop target. Only droppable slots are highlighted and accept a drop.                                                                                                                                                                                                                                                                                                                                                                                |
| tooltip     | string                         | Hover text of the slot. Replaces the default, which is the description and the note joined by a hyphen. An empty string shows no hover text.                                                                                                                                                                                                                                                                                                                                                   |
| class       | string                         | Extra classes added to the slot's element, for a state that `color` and `status` cannot express.                                                                                                                                                                                                                                                                                                                                                                                               |
| data        | object                         | Extra `data-*` attributes: each `{ name: value }` becomes `data-name="value"` (`null` and `undefined` entries are skipped). Use lowercase or kebab-case names, since HTML lowercases attribute names. The picker's own attributes (`slot`, `key`, `date`, `start`, `tile-index`, `color`, `status`, `colored`, `dragging`, `drop-target`) always win.                                                                                                                                          |

Any other field you add stays on your object, which every event hands back as `item`.

#### Tile object (sub-slots)

A tile is an individually selectable sub-slot inside a slot's `tiles` array. It inherits the slot's time unless it sets its own `start`/`end`.

| Key         | Type                           | Description                                                                                                                                                        |
| ----------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| description | string                         | The tile's primary label.                                                                                                                                          |
| note        | string                         | A secondary line under the description.                                                                                                                            |
| color       | string                         | Status color, same values as a slot's `color`.                                                                                                                     |
| status      | string                         | For a colored tile, `confirmed` (default) renders it filled, `unconfirmed` renders it as an outline, and `rejected` renders it as an outline with a dashed border. |
| available   | boolean                        | When `false`, the tile is shown as unavailable and, unless `clickable` is set, unclickable.                                                                        |
| start       | string                         | Optional own start time in `HH:MM`. When set, it is shown on the tile, otherwise the group time applies.                                                           |
| end         | string                         | Optional own end time in `HH:MM`.                                                                                                                                  |
| icons       | `{ left, right, top, bottom }` | Small images on the tile, placed as on a slot.                                                                                                                     |
| badge       | object                         | A count or a dot on a corner of the tile, as on a slot.                                                                                                            |
| clickable   | boolean                        | With `available: false`, keeps the tile a focusable button that dispatches `slot-click` with `available: false`. It can never be selected.                         |
| draggable   | boolean                        | Set to `false` to keep the tile in place when the picker has `draggable: true` and `dropMode: 'slot'`. Tiles never drag in reorder mode.                           |
| tooltip     | string                         | Hover text of the tile, replacing the default. An empty string shows no hover text.                                                                                |
| class       | string                         | Extra classes added to the tile's element.                                                                                                                         |
| data        | object                         | Extra `data-*` attributes, as on a slot.                                                                                                                           |

#### Day object

Sets what one day shows in its header and on its column. The day's slots stay as they are.

| Key         | Type              | Description                                                                                                                                                                                                              |
| ----------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| description | string            | A short text shown as a pill under the date in the day's header and read with the day's name. A long text is cut short and shown in full on hover. A disabled day shows it too.                                          |
| color       | string            | Color of the description pill, one of the slot colors. Without one, or with an unknown value, the pill is neutral.                                                                                                       |
| status      | string            | For a colored pill, `confirmed` (default) renders it filled, `unconfirmed` renders it as an outline, and `rejected` renders it as an outline with a dashed border.                                                       |
| icons       | `{ left, right }` | Markers in the header's top corners. `left` and `right` are optional arrays of `{ url, alt }` objects, where `url` is the image path and `alt` is the alt text (defaults to `''`). The markers of a corner sit in a row. |
| class       | string            | Extra classes added to the day's column, separated by spaces, for a state of your own.                                                                                                                                   |
| data        | object            | Extra `data-*` attributes on the day's column, as on a slot. The picker's own attributes (`slot`, `date`) always win.                                                                                                    |

### Data Slots

| Slot                      | Element                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------- |
| `slot-picker`             | `x-h-slot-picker`                                                                     |
| `slot-picker-day-grid`    | Scrolling day grid created by `x-h-slot-picker`                                       |
| `slot-picker-day`         | Day column created by `x-h-slot-picker`                                               |
| `slot-picker-header`      | Day header created by `x-h-slot-picker`                                               |
| `slot-picker-day-desc`    | Description of a day, in its header                                                   |
| `slot-picker-cell`        | Selectable slot created by `x-h-slot-picker`                                          |
| `slot-picker-slot`        | Slot with sub-slot tiles, created by `x-h-slot-picker`                                |
| `slot-picker-slot-header` | Header of a slot with sub-slot tiles                                                  |
| `slot-picker-tile`        | Selectable sub-slot tile created by `x-h-slot-picker`                                 |
| `slot-picker-time`        | Time of a slot or tile                                                                |
| `slot-picker-desc`        | Description of a slot or tile                                                         |
| `slot-picker-note`        | Note of a slot or tile                                                                |
| `slot-picker-icons`       | Icons of one placement on a slot, a tile or a day header, which `data-position` names |
| `badge-indicator`         | Badge of a slot or tile                                                               |
| `slot-picker-now`         | Current time indicator created by `x-h-slot-picker`                                   |
| `slot-picker-ghost`       | Copy of a slot that follows the pointer while it is dragged                           |
| `slot-picker-title`       | `x-h-slot-picker-title`                                                               |
| `slot-picker-calendar`    | Date popover created by `x-h-slot-picker-calendar`                                    |

## Examples

### Basic (single select) with scroll

This example enables the current-time indicator, so a red line marks the current time in today's column.
It also sets the height of the slot picker, in order to show how the overflow is handled.

<LiveExample data-class="p-0 overflow-visible">

```html
<div
  x-h-slot-picker="config"
  x-data="{
    config: {},
    selected: null,
    init() {
      const today = new Date().toISOString().slice(0, 10);
      this.config = { date: today, start: '08:00', end: '17:00', step: 15, showNowIndicator: true };
    }
  }"
  x-model="selected"
  style="height: 28rem"
>
  <div x-h-toolbar data-variant="transparent">
    <div x-h-button-group>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
        <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
        <svg x-h-icon data-icon="calendar" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
        <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
      </button>
    </div>
    <div x-h-slot-picker-title></div>
    <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
  </div>
</div>
```

</LiveExample>

### Multi-select with 30-minute slots

<LiveExample data-class="p-0 overflow-visible" data-exclude="generator">

```html
<div
  x-h-slot-picker="config"
  x-data="{
    config: {},
    selected: [],
    init() {
      const today = new Date().toISOString().slice(0, 10);
      this.config = { date: today, start: '08:00', end: '12:00', step: 30, multiple: true };
    }
  }"
  x-model="selected"
>
  <div x-h-toolbar data-variant="transparent">
    <div x-h-button-group>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
        <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
        <svg x-h-icon data-icon="calendar" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
        <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
      </button>
    </div>
    <div x-h-slot-picker-title></div>
    <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
  </div>
</div>
```

</LiveExample>

### Explicit slots with availability and icons

<LiveExample data-class="p-0 overflow-visible">

```html
<div
  x-h-slot-picker="config"
  x-data="{
    config: {},
    selected: null,
    init() {
      const dateIn = (days) => {
        const d = new Date();
        d.setDate(d.getDate() + days);
        return d.toISOString().slice(0, 10);
      };
      this.config = {
        date: dateIn(0),
        multiple: true,
        slots: [
          { date: dateIn(0), start: '09:00', end: '09:30', available: true },
          { date: dateIn(0), start: '09:30', end: '10:00', available: false },
          { date: dateIn(0), start: '10:00', end: '10:30', available: true, icons: { right: [{ url: '/harmonia/logo/harmonia-circle.svg', alt: 'Harmonia' }] } },
          { date: dateIn(0), start: '10:30', end: '11:00', available: true },
          { date: dateIn(1), start: '09:00', end: '09:30', available: true },
          { date: dateIn(1), start: '09:30', end: '10:00', available: true, icons: { left: [{ url: '/harmonia/logo/harmonia-circle.svg', alt: 'Harmonia' }] } },
          { date: dateIn(1), start: '10:00', end: '10:30', available: false },
          { date: dateIn(1), start: '10:30', end: '11:00', available: true },
          { date: dateIn(2), start: '09:00', end: '09:30', available: false },
          { date: dateIn(2), start: '09:30', end: '10:00', available: true },
          { date: dateIn(2), start: '10:00', end: '10:30', available: true },
          { date: dateIn(2), start: '10:30', end: '11:00', available: false },
        ],
      };
    }
  }"
  x-model="selected"
>
  <div x-h-toolbar data-variant="transparent">
    <div x-h-button-group>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
        <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
        <svg x-h-icon data-icon="calendar" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
        <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
      </button>
    </div>
    <div x-h-slot-picker-title></div>
    <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
  </div>
</div>
```

</LiveExample>

### Icon placements and a badge

The `icons` of a slot or tile take four placements. `left` and `right` put theirs in the top corner of that side, stacked in a column, and the slot grows to hold the column. `top` and `bottom` center theirs in a row above or below the text. A `badge` sits on a corner, the top right one unless its `position` names another. It covers the icons of its corner, so keep the two on different corners. Its `label` is read with the slot's name.

<LiveExample data-class="p-0 overflow-visible">

```html
<div
  x-h-slot-picker="config"
  x-data="{
    config: {},
    init() {
      const dateIn = (days) => {
        const d = new Date();
        d.setDate(d.getDate() + days);
        return d.toISOString().slice(0, 10);
      };
      const icon = (alt) => ({ url: '/harmonia/logo/harmonia-circle.svg', alt });
      this.config = {
        date: dateIn(0),
        slots: [
          { date: dateIn(0), start: '09:00', end: '09:30', description: 'Checkup', icons: { left: [icon('First visit'), icon('Paid online')] } },
          { date: dateIn(0), start: '10:00', end: '10:30', description: 'Vaccination', icons: { top: [icon('First visit'), icon('Paid online')] } },
          { date: dateIn(0), start: '11:00', end: '11:30', description: 'Follow-up', icons: { bottom: [icon('Paid online')] }, badge: { text: '2', label: '2 new messages', variant: 'negative' } },
          { date: dateIn(1), start: '09:00', end: '10:00', description: 'Group session', icons: { right: [icon('First visit'), icon('Paid online'), icon('Interpreter booked')] }, badge: { text: '3', label: '3 places left', position: 'top-left' } },
          { date: dateIn(1), start: '10:00', end: '10:30', description: 'Checkup', badge: { label: 'Moved since you last looked', variant: 'information' } },
          {
            date: dateIn(2),
            start: '09:00',
            end: '10:00',
            tiles: [
              { description: 'Room A', badge: { text: '1', label: '1 place left', variant: 'warning' } },
              { description: 'Room B', icons: { right: [icon('Step-free access')] } },
            ],
          },
        ],
      };
    }
  }"
>
  <div x-h-toolbar data-variant="transparent">
    <div x-h-button-group>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
        <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
        <svg x-h-icon data-icon="calendar" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
        <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
      </button>
    </div>
    <div x-h-slot-picker-title></div>
    <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
  </div>
</div>
```

</LiveExample>

### Default schedule with per-day overrides

Provide `start`, `end`, and `step` for the default daily schedule, list `slots` only for the days you want to customize, and set `fillEmptyDays: true` so every other day still shows the default slots. A day that appears in `slots` shows only its explicit slots (it is not merged with the default schedule).

<LiveExample data-class="p-0 overflow-visible" data-exclude="generator">

```html
<div
  x-h-slot-picker="config"
  x-data="{
    config: {},
    selected: null,
    init() {
      const dateIn = (days) => {
        const d = new Date();
        d.setDate(d.getDate() + days);
        return d.toISOString().slice(0, 10);
      };
      this.config = {
        date: dateIn(0),
        start: '09:00',
        end: '17:00',
        step: 60,
        fillEmptyDays: true,
        slots: [
          { date: dateIn(0), start: '10:00', end: '10:30', available: true },
          { date: dateIn(0), start: '10:30', end: '11:00', available: true },
          { date: dateIn(0), start: '11:00', end: '11:30', available: false },
        ],
      };
    }
  }"
  x-model="selected"
>
  <div x-h-toolbar data-variant="transparent">
    <div x-h-button-group>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
        <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
        <svg x-h-icon data-icon="calendar" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
        <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
      </button>
    </div>
    <div x-h-slot-picker-title></div>
    <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
  </div>
</div>
```

</LiveExample>

### Disabled weekdays and date ranges

Use `disabledDays` to block recurring days (e.g. weekends) and `disabledDates` for specific dates or ranges.

<LiveExample data-class="p-0 overflow-visible" data-exclude="generator">

```html
<div
  x-h-slot-picker="config"
  x-data="{
    config: {},
    selected: null,
    init() {
      const dateIn = (days) => {
        const d = new Date();
        d.setDate(d.getDate() + days);
        return d.toISOString().slice(0, 10);
      };
      this.config = {
        date: dateIn(0),
        start: '09:00',
        end: '17:00',
        step: 60,
        disabledDays: [0, 6],
        disabledDates: [
          dateIn(5),
          { from: dateIn(5), to: dateIn(10) },
        ],
      };
    }
  }"
  x-model="selected"
>
  <div x-h-toolbar data-variant="transparent">
    <div x-h-button-group>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
        <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
        <svg x-h-icon data-icon="calendar" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
        <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
      </button>
    </div>
    <div x-h-slot-picker-title></div>
    <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
  </div>
</div>
```

</LiveExample>

### Start and end day bounds

Set `minDate` to a start day and/or `maxDate` to an end day to stop the user paging outside a window. The two options are independent, so you can set just one. The previous/next buttons disable at the edges, and jumping via the calendar is clamped so the visible range always stays within the bounds.

<LiveExample data-class="p-0 overflow-visible" data-exclude="generator">

```html
<div
  x-h-slot-picker="config"
  x-data="{
    config: {},
    selected: null,
    init() {
      const dateIn = (days) => {
        const d = new Date();
        d.setDate(d.getDate() + days);
        return d.toISOString().slice(0, 10);
      };
      this.config = {
        date: dateIn(0),
        start: '09:00',
        end: '17:00',
        step: 60,
        minDate: dateIn(0),
        maxDate: dateIn(10),
      };
    }
  }"
  x-model="selected"
>
  <div x-h-toolbar data-variant="transparent">
    <div x-h-button-group>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
        <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
        <svg x-h-icon data-icon="calendar" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
        <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
      </button>
    </div>
    <div x-h-slot-picker-title></div>
    <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
  </div>
</div>
```

</LiveExample>

### Colored slots

Give a slot a `color` to signal its status, using the same palette as the Calendar's events. Colored slots are filled by default. Set `status: 'unconfirmed'` to render one as an outline, or `status: 'rejected'` for a dashed outline.

<LiveExample data-class="p-0 overflow-visible">

```html
<div
  x-h-slot-picker="config"
  x-data="{
    config: {},
    selected: null,
    init() {
      const today = new Date().toISOString().slice(0, 10);
      this.config = {
        date: today,
        multiple: true,
        slots: [
          { date: today, start: '09:00', end: '09:30', available: true, color: 'green' },
          { date: today, start: '09:30', end: '10:00', available: true, color: 'blue', status: 'unconfirmed' },
          { date: today, start: '10:00', end: '10:30', available: false, color: 'red' },
          { date: today, start: '10:30', end: '11:00', available: true, color: 'purple' },
          { date: today, start: '11:00', end: '11:30', available: true, color: 'red', status: 'rejected' },
        ],
      };
    }
  }"
  x-model="selected"
>
  <div x-h-toolbar data-variant="transparent">
    <div x-h-button-group>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
        <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
        <svg x-h-icon data-icon="calendar" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
        <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
      </button>
    </div>
    <div x-h-slot-picker-title></div>
    <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
  </div>
</div>
```

</LiveExample>

### Descriptions and notes

Add a `description` and a `note` to explain what a slot is. Both render under the time.

<LiveExample data-class="p-0 overflow-visible" data-exclude="generator">

```html
<div
  x-h-slot-picker="config"
  x-data="{
    config: {},
    selected: null,
    init() {
      const today = new Date().toISOString().slice(0, 10);
      this.config = {
        date: today,
        slots: [
          { date: today, start: '09:00', end: '09:45', available: true, description: 'Consultation', note: 'Bring your documents' },
          { date: today, start: '10:00', end: '10:45', available: true, description: 'Follow-up', note: 'Room 2', color: 'teal' },
          { date: today, start: '11:00', end: '11:45', available: true, description: 'Screening' },
        ],
      };
    }
  }"
  x-model="selected"
>
  <div x-h-toolbar data-variant="transparent">
    <div x-h-button-group>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
        <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
        <svg x-h-icon data-icon="calendar" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
        <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
      </button>
    </div>
    <div x-h-slot-picker-title></div>
    <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
  </div>
</div>
```

</LiveExample>

### Week view

Set `days` to show up to seven day columns at once. The previous/next buttons then move by that many days. An object sets the number per breakpoint. This example shows three days, and a full week from the `sm` breakpoint up. Shrink the browser window below 640 pixels to see the number change.

<LiveExample data-class="p-0 overflow-visible" data-exclude="generator">

```html
<div
  x-h-slot-picker="config"
  x-data="{
    config: {},
    selected: null,
    init() {
      const today = new Date().toISOString().slice(0, 10);
      this.config = { date: today, days: { base: 3, sm: 7 }, start: '09:00', end: '13:00', step: 60 };
    }
  }"
  x-model="selected"
>
  <div x-h-toolbar data-variant="transparent">
    <div x-h-button-group>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
        <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
        <svg x-h-icon data-icon="calendar" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
        <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
      </button>
    </div>
    <div x-h-slot-picker-title></div>
    <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
  </div>
</div>
```

</LiveExample>

### Responsive layout

Add the `responsive` modifier to stack the day columns into a single column on narrow screens. Below the `md` breakpoint each day shows its header above its slots, and the picker scrolls through the days one after another. From `md` up the columns sit side by side again. Shrink the browser window below 768 pixels to see the columns stack.

<LiveExample data-class="p-0 overflow-visible">

```html
<div
  x-h-slot-picker.responsive="config"
  x-data="{
    config: {},
    selected: null,
    init() {
      const today = new Date().toISOString().slice(0, 10);
      this.config = { date: today, start: '09:00', end: '12:00', step: 30 };
    }
  }"
  x-model="selected"
  style="height: 24rem"
>
  <div x-h-toolbar data-variant="transparent">
    <div x-h-button-group>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
        <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
        <svg x-h-icon data-icon="calendar" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
        <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
      </button>
    </div>
    <div x-h-slot-picker-title></div>
    <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
  </div>
</div>
```

</LiveExample>

### Load slots for the visible range

Handle `range-change` to load the slots for the days in view. The event reports the first and last visible dates once after the picker initializes and again whenever the user pages or picks a date, so one handler covers the initial load and every move. Assigning the loaded `slots` keeps the days in view. Here `loadSlots` stands in for a request to your API and generates two slots for each visible day.

<LiveExample data-class="p-0 overflow-visible">

```html
<div
  x-data="{
    config: {},
    selected: null,
    range: '',
    init() {
      const d = new Date();
      const today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      this.config = { date: today, slots: [] };
    },
    loadSlots({ from, to }) {
      const slots = [];
      const day = new Date(from);
      while (day.toISOString().slice(0, 10) <= to) {
        const date = day.toISOString().slice(0, 10);
        slots.push({ date, start: '09:00', end: '09:30' }, { date, start: '11:00', end: '11:30', description: 'Consultation', color: 'blue' });
        day.setUTCDate(day.getUTCDate() + 1);
      }
      this.config.slots = slots;
      this.range = from + ' to ' + to;
    }
  }"
>
  <div x-h-slot-picker="config" x-model="selected" @range-change="loadSlots($event.detail)">
    <div x-h-toolbar data-variant="transparent">
      <div x-h-button-group>
        <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
          <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
        </button>
        <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
          <svg x-h-icon data-icon="calendar" role="presentation"></svg>
        </button>
        <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
          <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
        </button>
      </div>
      <div x-h-slot-picker-title></div>
      <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
    </div>
  </div>
  <p class="border-t p-3 text-center text-sm text-muted-foreground">Loaded slots for <span x-text="range" class="font-medium text-foreground"></span></p>
</div>
```

</LiveExample>

### Read and set the day from the page

The picker writes the day it was last moved to back to `date`, so the line under the picker reads it straight from the configuration. "Today" is a button of the page, outside the picker. It assigns the opening day again, which moves the range back. `date-change` reports the day whenever it changes, including a day picked inside the week already shown, and here it clears the selected slot.

<LiveExample data-class="p-0 overflow-visible">

```html
<div
  x-data="{
    config: {},
    today: '',
    selected: null,
    init() {
      const d = new Date();
      this.today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      this.config = { date: this.today, days: 7, firstDay: 1, start: '09:00', end: '12:00', step: 60 };
    }
  }"
>
  <div x-h-slot-picker="config" x-model="selected" @date-change="selected = null">
    <div x-h-toolbar data-variant="transparent">
      <div x-h-button-group>
        <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
          <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
        </button>
        <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
          <svg x-h-icon data-icon="calendar" role="presentation"></svg>
        </button>
        <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
          <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
        </button>
      </div>
      <div x-h-slot-picker-title></div>
    </div>
  </div>
  <div class="flex items-center justify-between gap-2 border-t p-3 text-sm text-muted-foreground">
    <p>Day shown: <span x-text="config.date" class="font-medium text-foreground"></span></p>
    <button x-h-button data-variant="outline" @click="config.date = today">Today</button>
  </div>
</div>
```

</LiveExample>

### Sub-slots (tiles)

Give a slot an array of `tiles` to offer several options at the same time (for example parallel rooms or providers). The slot's time labels the group and each tile is selected on its own.

<LiveExample data-class="p-0 overflow-visible">

```html
<div
  x-h-slot-picker="config"
  x-data="{
    config: {},
    selected: [],
    init() {
      const today = new Date().toISOString().slice(0, 10);
      this.config = {
        date: today,
        multiple: true,
        slots: [
          {
            date: today,
            start: '09:00',
            end: '10:00',
            tiles: [
              { description: 'Room A', note: 'Dr. Smith', color: 'blue', available: true },
              { description: 'Room B', note: 'Dr. Jones', color: 'green', status: 'unconfirmed', available: true },
              { description: 'Room C', note: 'Fully booked', color: 'red', available: false },
            ],
          },
          {
            date: today,
            start: '10:00',
            end: '11:00',
            tiles: [
              { description: 'Room A', note: 'Dr. Smith', available: true },
              { description: 'Room B', note: 'Dr. Jones', available: true },
            ],
          },
        ],
      };
    }
  }"
  x-model="selected"
>
  <div x-h-toolbar data-variant="transparent">
    <div x-h-button-group>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
        <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
        <svg x-h-icon data-icon="calendar" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
        <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
      </button>
    </div>
    <div x-h-slot-picker-title></div>
    <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
  </div>
</div>
```

</LiveExample>

### Clickable slots without selection

Selection is enabled by binding `x-model`. Leave it off to use the picker purely as a set of clickable actions: each slot still fires a `slot-click` event you can react to, but nothing is ever marked selected. Here the clicked slot is shown below the picker.

<LiveExample data-class="p-0 overflow-visible" data-exclude="generator">

```html
<div
  x-data="{
    config: {},
    last: 'None yet',
    init() {
      const today = new Date().toISOString().slice(0, 10);
      this.config = { date: today, start: '09:00', end: '13:00', step: 30 };
    }
  }"
>
  <div x-h-slot-picker="config" @slot-click="last = $event.detail.slot.date + ' ' + $event.detail.slot.start">
    <div x-h-toolbar data-variant="transparent">
      <div x-h-button-group>
        <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
          <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
        </button>
        <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
          <svg x-h-icon data-icon="calendar" role="presentation"></svg>
        </button>
        <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
          <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
        </button>
      </div>
      <div x-h-slot-picker-title></div>
      <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
    </div>
  </div>
  <p class="border-t p-3 text-center text-sm text-muted-foreground">Last clicked: <span x-text="last" class="font-medium text-foreground"></span></p>
</div>
```

</LiveExample>

### Drag and drop

Enable `draggable: true` and handle `slot-drop` to let users rearrange the schedule. Only explicit `slots` drag, never generated ones, a slot with tiles drags as a whole, and an unavailable slot drags only when it is `clickable`. While dragging, a half-transparent copy of the slot follows the pointer and the other slots part to show where it will land - within the same day (reorder) or on another day. Disabled and out-of-range days are never targets. The dragged slot snaps back until your handler applies the change, and applying a drop on a day with generated slots makes that day explicit. Dragging is a mouse or pen interaction, and a plain click still selects the slot. `$event.detail.slots` has the move applied but the slot keeps its original time, so a real handler adjusts it to the new position before assigning - that is the place for your own scheduling rules. Here `onDrop` preserves the slot's duration and starts it where its new predecessor ends (dropped at the top of a day, it ends where the next slot starts), so dragging the 11:00 Consultation after the 14:00 slot makes it start at 14:30. The gray "Fixed" slot opts out with `draggable: false`.

<LiveExample data-class="p-0 overflow-visible">

```html
<div
  x-h-slot-picker="config"
  x-data="{
    config: {},
    selected: null,
    init() {
      const dateIn = (days) => {
        const d = new Date();
        d.setDate(d.getDate() + days);
        return d.toISOString().slice(0, 10);
      };
      this.config = {
        date: dateIn(0),
        draggable: true,
        slots: [
          { date: dateIn(0), start: '09:00', end: '09:30' },
          { date: dateIn(0), start: '10:00', end: '10:30', description: 'Fixed', color: 'gray', draggable: false },
          { date: dateIn(0), start: '11:00', end: '11:30', description: 'Consultation', color: 'blue' },
          { date: dateIn(1), start: '09:30', end: '10:00', color: 'green' },
          { date: dateIn(2), start: '14:00', end: '14:30' },
        ],
      };
    },
    onDrop({ date, index, slots }) {
      const toMins = (t) => {
        const [h, m] = t.split(':').map(Number);
        return h * 60 + m;
      };
      const toTime = (mins) => String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
      const day = slots.filter((s) => s.date === date);
      const moved = day[index];
      const duration = toMins(moved.end) - toMins(moved.start);
      const prev = day[index - 1];
      const next = day[index + 1];
      if (prev || next) {
        const start = prev ? toMins(prev.end) : toMins(next.start) - duration;
        moved.start = toTime(start);
        moved.end = toTime(start + duration);
      }
      this.config.slots = slots;
    }
  }"
  x-model="selected"
  @slot-drop="onDrop($event.detail)"
>
  <div x-h-toolbar data-variant="transparent">
    <div x-h-button-group>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
        <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
        <svg x-h-icon data-icon="calendar" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
        <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
      </button>
    </div>
    <div x-h-slot-picker-title></div>
    <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
  </div>
</div>
```

</LiveExample>

### Context menu on slots

A right-click or a long press on a slot, a tile or the header of a slot with tiles dispatches `slot-contextmenu` with the slot and the pointer position, which can open a [Menu](/components/menu#open-at-a-point). The browser's own context menu is not canceled automatically, so if you do not want the default menu, you have to cancel the original event yourself using the `prevent` modifier or call the `preventDefault()` function on the event object. Blocked slots are not clickable but can still get a menu on a right-click.

<LiveExample data-class="p-0 overflow-visible" data-exclude="generator">

```html
<div
  x-data="{
    config: {},
    menuAt: null,
    hit: null,
    last: 'None yet',
    init() {
      const today = new Date().toISOString().slice(0, 10);
      this.config = {
        date: today,
        slots: [
          { date: today, start: '09:00', end: '09:30' },
          { date: today, start: '09:30', end: '10:00', available: false, clickable: true, color: 'blue', description: 'Anna Berg', note: 'Follow-up', tooltip: 'Prefers mornings' },
          { date: today, start: '10:00', end: '10:30', available: false, color: 'gray', description: 'Blocked' },
          { date: today, start: '10:30', end: '11:00' },
        ],
      };
    },
    openMenu(detail) {
      this.hit = detail.slot;
      this.menuAt = { x: detail.x, y: detail.y };
    },
    act(action) {
      this.last = action + ': ' + this.hit.date + ' ' + this.hit.start;
    }
  }"
>
  <div x-h-slot-picker="config" @slot-contextmenu.prevent="openMenu($event.detail)" @slot-click="last = 'Opened: ' + $event.detail.slot.date + ' ' + $event.detail.slot.start">
    <div x-h-toolbar data-variant="transparent">
      <div x-h-button-group>
        <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
          <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
        </button>
        <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
          <svg x-h-icon data-icon="calendar" role="presentation"></svg>
        </button>
        <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
          <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
        </button>
      </div>
      <div x-h-slot-picker-title></div>
      <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
    </div>
  </div>
  <ul x-h-menu="menuAt" aria-label="Slot actions">
    <template x-if="hit && hit.available">
      <li x-h-menu-item @click="act('Book appointment')">Book appointment</li>
    </template>
    <template x-if="hit && hit.available">
      <li x-h-menu-item @click="act('Block')">Block</li>
    </template>
    <template x-if="hit && !hit.available && hit.item.clickable">
      <li x-h-menu-item @click="act('Move booking')">Move booking</li>
    </template>
    <template x-if="hit && !hit.available && hit.item.clickable">
      <li x-h-menu-item data-variant="negative" @click="act('Cancel booking')">Cancel booking</li>
    </template>
    <template x-if="hit && !hit.available && !hit.item.clickable">
      <li x-h-menu-item @click="act('Unblock')">Unblock</li>
    </template>
  </ul>
  <p class="border-t p-3 text-center text-sm text-muted-foreground">Last action: <span x-text="last" class="font-medium text-foreground"></span></p>
</div>
```

</LiveExample>

### Drop a slot onto another slot

Set `dropMode: 'slot'` and mark the free slots `droppable: true`. The bookings are unavailable but `clickable`, so they stay draggable. Drag one onto a free slot, which is highlighted while the pointer is over it. In this mode tiles drag too, a drop on a tile targets its slot, and a drop anywhere else dispatches nothing. Nothing changes until `onDrop` applies the move, here by giving the target the booking and freeing the old slot, comparing by the original objects in `slot.item` and `target.item`. The blocked slot is neither draggable nor a target.

<LiveExample data-class="p-0 overflow-visible" data-exclude="generator">

```html
<div
  x-h-slot-picker="config"
  x-data="{
    config: {},
    init() {
      const dateIn = (days) => {
        const d = new Date();
        d.setDate(d.getDate() + days);
        return d.toISOString().slice(0, 10);
      };
      const free = (date, start, end) => ({ date, start, end, droppable: true });
      const booked = (date, start, end, patient) => ({ date, start, end, available: false, clickable: true, color: 'blue', description: patient });
      this.config = {
        date: dateIn(0),
        draggable: true,
        dropMode: 'slot',
        slots: [
          booked(dateIn(0), '09:00', '09:30', 'Anna Berg'),
          free(dateIn(0), '09:30', '10:00'),
          { date: dateIn(0), start: '10:00', end: '10:30', available: false, color: 'gray', description: 'Blocked' },
          free(dateIn(1), '09:00', '09:30'),
          booked(dateIn(1), '09:30', '10:00', 'Tom Reed'),
          free(dateIn(2), '09:00', '09:30'),
          free(dateIn(2), '09:30', '10:00'),
        ],
      };
    },
    onDrop({ slot, target }) {
      const from = slot.item;
      const to = target.item;
      this.config.slots = this.config.slots.map((s) => {
        if (s === to) return { date: to.date, start: to.start, end: to.end, available: false, clickable: true, color: from.color, description: from.description };
        if (s === from) return { date: from.date, start: from.start, end: from.end, droppable: true };
        return s;
      });
    }
  }"
  @slot-drop="onDrop($event.detail)"
>
  <div x-h-toolbar data-variant="transparent">
    <div x-h-button-group>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
        <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
        <svg x-h-icon data-icon="calendar" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
        <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
      </button>
    </div>
    <div x-h-slot-picker-title></div>
    <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
  </div>
</div>
```

</LiveExample>

### Clickable day headers with markers

Set `clickableHeaders: true` to make each day header a button that dispatches `day-click` with the day's date, for example to open the editor for that day's working hours. The `icons` of a day in `dayDetails` put small markers in its header's top corners, an image with an alt text each, listed under `left` and `right`.

<LiveExample data-class="p-0 overflow-visible">

```html
<div
  x-data="{
    config: {},
    last: 'None yet',
    init() {
      const dateIn = (days) => {
        const d = new Date();
        d.setDate(d.getDate() + days);
        return d.toISOString().slice(0, 10);
      };
      this.config = {
        date: dateIn(0),
        start: '09:00',
        end: '12:00',
        step: 60,
        clickableHeaders: true,
        dayDetails: {
          [dateIn(1)]: { icons: { right: [{ url: '/harmonia/logo/harmonia-circle.svg', alt: 'Working hours changed' }] } },
          [dateIn(2)]: {
            icons: {
              left: [{ url: '/harmonia/logo/harmonia-symbolic.svg', alt: 'Holiday' }],
              right: [{ url: '/harmonia/logo/harmonia-circle.svg', alt: 'Running late' }],
            },
          },
        },
      };
    }
  }"
>
  <div x-h-slot-picker="config" @day-click="last = $event.detail.date">
    <div x-h-toolbar data-variant="transparent">
      <div x-h-button-group>
        <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
          <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
        </button>
        <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
          <svg x-h-icon data-icon="calendar" role="presentation"></svg>
        </button>
        <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
          <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
        </button>
      </div>
      <div x-h-slot-picker-title></div>
      <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
    </div>
  </div>
  <p class="border-t p-3 text-center text-sm text-muted-foreground">Last day clicked: <span x-text="last" class="font-medium text-foreground"></span></p>
</div>
```

</LiveExample>

### Describing a day

`dayDetails` marks specific days. Here a leave request waits for a decision, so its day carries an outlined pill and a light tint from its `class`, and its slots stay available. The public holiday is disabled, and its pill says why it is closed.

<LiveExample data-class="p-0 overflow-visible">

```html
<div
  x-h-slot-picker="config"
  x-data="{
    config: {},
    init() {
      const dateIn = (days) => {
        const d = new Date();
        d.setDate(d.getDate() + days);
        return d.toISOString().slice(0, 10);
      };
      this.config = {
        date: dateIn(0),
        start: '09:00',
        end: '12:00',
        step: 60,
        disabledDates: [dateIn(2)],
        dayDetails: {
          [dateIn(1)]: { description: 'Leave requested', color: 'orange', status: 'unconfirmed', class: 'bg-warning/5' },
          [dateIn(2)]: { description: 'Public holiday', color: 'red' },
        },
      };
    }
  }"
>
  <div x-h-toolbar data-variant="transparent">
    <div x-h-button-group>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
        <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
        <svg x-h-icon data-icon="calendar" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
        <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
      </button>
    </div>
    <div x-h-slot-picker-title></div>
    <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
  </div>
</div>
```

</LiveExample>

### Week starting on Monday

With `days: 7` and `firstDay: 1` the visible window is the Monday to Sunday week containing the date, the today control returns to the current week, and the date dialog starts its weeks on Monday and opens the week of the picked day. With `minDate` or `maxDate`, the first and last reachable weeks are the ones holding them, and the days of those weeks outside the bounds show as not available.

<LiveExample data-class="p-0 overflow-visible" data-exclude="generator">

```html
<div
  x-h-slot-picker="config"
  x-data="{
    config: {},
    init() {
      this.config = { date: new Date().toISOString().slice(0, 10), days: 7, firstDay: 1, start: '09:00', end: '12:00', step: 60 };
    }
  }"
>
  <div x-h-toolbar data-variant="transparent">
    <div x-h-button-group>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Previous" x-h-slot-picker-previous>
        <svg x-h-icon data-icon="chevron-left" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Choose date" x-h-slot-picker-calendar>
        <svg x-h-icon data-icon="calendar" role="presentation"></svg>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" aria-label="Next" x-h-slot-picker-next>
        <svg x-h-icon data-icon="chevron-right" role="presentation"></svg>
      </button>
    </div>
    <div x-h-slot-picker-title></div>
    <button x-h-button data-variant="outline" x-h-slot-picker-today>Today</button>
  </div>
</div>
```

</LiveExample>

## Agent Notes

The slot picker has no border around it. Place it flush with its box, give the padding to the elements around it, and give it `flex-1 min-h-0` where it fills the rest of a column. The [Agent Guidelines](/agent-guidelines) reference shows a wrong and a correct example.
