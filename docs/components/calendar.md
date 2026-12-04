# Calendar

A full multi-view event calendar with month, week, day, and year views. Events are supplied through a reactive config object.

The component renders its own toolbar (previous/next navigation, Today button, and view switcher). The host element must have a defined height (e.g. `style="height: 600px"`) because the week and day views contain a scrollable time grid.

For a compact calendar that selects a single date or a date range, see [Inline Calendar](/components/inline-calendar).

## Usage

Use the calendar when users need to view and navigate a schedule - appointments, team calendars, project timelines, and so on.

## Behavior

The all-day header of the week and day views shows up to three events per day. If there are more, it shows the first two and puts the rest behind a "+N more" button that opens a popover, listing all events that day, the same way an overflowing month cell does. Both popovers list the day in full.

The calendar follows the clock. The current-time line moves every minute, and when the day changes the calendar redraws to mark the new day.

When the calendar redraws but keeps showing the same days, it keeps the user's place. That happens when the day changes, and when a new config keeps the same `view` and `date`, for example to load new events. The time grid stays scrolled where it was, and focus stays where it was. Resizing the calendar keeps focus where it was too. When new events are loaded, an event keeps focus only if it has an `id`. If the focused element is no longer shown, for example because its event was removed or moved behind "+N more", focus moves to that day's "+N more" button, to the day itself in the month view, or into the time grid.

## Keyboard Handling

In the month view the day cells form an ARIA grid with roving focus:

- `Up` / `Down` - Move focus a week earlier/later.
- `Left` / `Right` - Move focus to the previous/next day (crossing month boundaries).
- `Home` / `End` - Move focus to the first/last day of the month.
- `PageUp` / `PageDown` - Move focus to the previous/next month.
- `Enter` / `Space` - Fire `date-click` for the focused day.

In the year view the days of each month form a grid of their own with roving focus. The arrow keys, `Home` and `End` move focus within the month as in the month view, and a key that would move it into another month, `PageUp` and `PageDown` included, leaves it where it is. `Enter` / `Space` open the focused day in the day view.

In the week and day views the time grid is a tab stop of its own whenever it shows more hours than fit, so `Tab` reaches it from the toolbar, and `Up` / `Down`, `PageUp` / `PageDown` and `Home` / `End` scroll it. A grid that fits its height leaves the tab order.

Events are buttons in the tab order. Activate them to fire `event-click`. The "+N more" overflow in the month view and in the week and day all-day strip opens a dialog that moves focus to its event list. While it is open, `Tab` and `Shift+Tab` cycle through its own events instead of switching to the calendar behind it. Hitting `Escape` or a second click on the button, closes it and returns focus to the button.

## Accessibility

The calendar is a labeled `group` (default name "Calendar", overridable with an `aria-label` attribute). The toolbar period heading is an `aria-live` region. The month grid uses `role="grid"`/`row`/`gridcell` with `aria-current="date"` on today and full keyboard navigation. The week and day time grid is a `group` named by the period heading, and a tab stop while it scrolls. Each day's column in it is a `group` named by its date, and today's carries `aria-current="date"`, the counterpart of the circle around its date in the header. The time grid's focus ring is drawn around the calendar, so either leave room on every side in a parent that clips its overflow or make sure the parent makes its overflow visible. Events are `button`s whose accessible label includes the title, time (or "all day"), and status (e.g. "unconfirmed"). The week/day time grid's empty-slot "click to pick a time" is a pointer-only convenience. Drag-and-drop rescheduling is a pointer-only convenience as well, and every event stays reachable through its button and `event-click`.

## API Reference

### Component attribute(s)

```
x-h-calendar
```

### Attributes

| Attribute              | Values | Required | Description                                                                                                                                                                                                                                                                                                               |
| ---------------------- | ------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-aria-prev         | string | false    | Sets the `aria-label` for the previous-period navigation button.                                                                                                                                                                                                                                                          |
| data-aria-next         | string | false    | Sets the `aria-label` for the next-period navigation button.                                                                                                                                                                                                                                                              |
| data-aria-views        | string | false    | Sets the `aria-label` for the view switcher menu (Defaults to `"Change view"`).                                                                                                                                                                                                                                           |
| data-today-label       | string | false    | Sets the text label for the Today button (Defaults to `"Today"`).                                                                                                                                                                                                                                                         |
| data-more-label        | string | false    | Template for the overflow button. `{count}` is substituted. Defaults to `+{count} more`.                                                                                                                                                                                                                                  |
| data-day-label         | string | false    | Sets the label for the Day view option (Defaults to `"Day"`).                                                                                                                                                                                                                                                             |
| data-week-label        | string | false    | Sets the label for the Week view option (Defaults to `"Week"`).                                                                                                                                                                                                                                                           |
| data-month-label       | string | false    | Sets the label for the Month view option (Defaults to `"Month"`).                                                                                                                                                                                                                                                         |
| data-year-label        | string | false    | Sets the label for the Year view option (Defaults to `"Year"`).                                                                                                                                                                                                                                                           |
| data-all-day-label     | string | false    | Sets the label of the all-day row in the week and day views and the all-day part of an all-day event's name (Defaults to `"All day"` and `"all day"`).                                                                                                                                                                    |
| data-time-range-label  | string | false    | Template for the time part of a timed event's name. `{start}` and `{end}` are substituted. Defaults to `{start} to {end}`.                                                                                                                                                                                                |
| data-unconfirmed-label | string | false    | Sets the status part of an unconfirmed event's name (Defaults to `"unconfirmed"`).                                                                                                                                                                                                                                        |
| data-rejected-label    | string | false    | Sets the status part of a rejected event's name (Defaults to `"rejected"`).                                                                                                                                                                                                                                               |
| data-event-count-label | string | false    | Template for the event count in the name a screen reader announces for a month-view day, as in "Thursday, June 18, 2026, 3 events". `{count}` is replaced with the number. A day with one event uses the same template, so word it to fit 1 as well, e.g. `{count} event(s)`. Defaults to `1 event` and `{count} events`. |
| data-has-events-label  | string | false    | Sets the text added to the name of a year-view day that has events (Defaults to `"has events"`).                                                                                                                                                                                                                          |

### Events

| Event       | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| event-click | Fired when the user clicks an event. The original event object is passed in `$event.detail.event`.                                                                                                                                                                                                                                                                                                                                                                                                   |
| date-click  | Fired when the user clicks an empty date cell or time slot. The clicked `Date` is in `$event.detail.date`. For time-grid views the slot time string (`"HH:MM"`) is also in `$event.detail.time`.                                                                                                                                                                                                                                                                                                     |
| event-drop  | Fired when a dragged event is dropped on a new day or time (requires the `draggable` option). `$event.detail.event` is the event object. `$event.detail.start` and `$event.detail.end` hold the proposed new values in the same string shape as the event's own fields (`"YYYY-MM-DDTHH:MM"`, or `"YYYY-MM-DD"` when the original value was date-only and the time of day is unchanged). `detail.end` is `undefined` when the event has no `end`. Assign the values to your event to apply the move. |

### Configuration

Pass a configuration object to the directive as an expression.

```html
<div x-h-calendar="calConfig" style="height: 600px"></div>
```

| Key              | Description                                                                                                                                                                                                                                                                                                                                                   |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| events           | Array of event objects. See [Event object](#event-object) below.                                                                                                                                                                                                                                                                                              |
| view             | The view to show. The options are `"month"` (default), `"week"`, `"day"`, or `"year"`. Changing it switches the view. Other keys keep the view the user chose.                                                                                                                                                                                                |
| date             | The focus date in `YYYY-MM-DD` format. Defaults to today. Changing it moves the calendar to that date. Other keys keep the period the user navigated to.                                                                                                                                                                                                      |
| locale           | BCP 47 language tag for formatting. When not provided, it is taken from the page's `<html lang>` attribute, then the browser locale.                                                                                                                                                                                                                          |
| firstDay         | First day of the week. `0` = Sunday (default), `1` = Monday.                                                                                                                                                                                                                                                                                                  |
| showNowIndicator | Show the current-time indicator in week and day views. Defaults to `true`. Set to `false` to hide it.                                                                                                                                                                                                                                                         |
| views            | Show the view-switcher button group in the toolbar. Defaults to `true`. Set to `false` to lock the calendar to the view set in `view` and hide the switcher.                                                                                                                                                                                                  |
| scrollTo         | Where week and day views scroll to when they open a period - `"now"` anchors on the current time, `"first-event"` anchors on the earliest event in view. Falls back to `"now"` when the view has no timed events or to 08:00 when today isn't in view. A configuration that changes neither `view` nor `date` keeps the time grid where the user scrolled it. |
| draggable        | Enable drag-and-drop rescheduling of events in the month, week, and day views. Defaults to `false`. See [Drag and drop](#drag-and-drop).                                                                                                                                                                                                                      |
| dragStep         | Minutes value, used as a step when a timed event is dragged vertically in the week and day views. Defaults to `15`.                                                                                                                                                                                                                                           |

### Event object

Each item in the `events` array supports the following fields:

| Field       | Type                                                                                                                       | Required | Description                                                                                                                                                    |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id          | string                                                                                                                     | false    | Unique identifier for the event. Auto-generated if omitted.                                                                                                    |
| title       | string                                                                                                                     | true     | Display title of the event.                                                                                                                                    |
| start       | string                                                                                                                     | true     | Start datetime as an ISO string (`"YYYY-MM-DDTHH:MM:SS"`) or date (`"YYYY-MM-DD"` for all-day).                                                                |
| end         | string                                                                                                                     | false    | End datetime. Defaults to `start`. For all-day events, defaults to end of the start day.                                                                       |
| allDay      | boolean                                                                                                                    | false    | When `true`, the event appears in the all-day strip of week/day views. Defaults to `false`.                                                                    |
| color       | `blue`<br />`red`<br />`green`<br />`yellow`<br />`purple`<br />`pink`<br />`indigo`<br />`orange`<br />`gray`<br />`teal` | false    | Color key.                                                                                                                                                     |
| status      | string                                                                                                                     | false    | Pill style. `confirmed` (default) renders a filled pill, `unconfirmed` renders an outlined pill, and `rejected` renders an outlined pill with a dashed border. |
| description | string                                                                                                                     | false    | Shown as a tooltip on event pills.                                                                                                                             |
| draggable   | boolean                                                                                                                    | false    | Set to `false` to exclude the event from drag and drop when the calendar has `draggable: true`.                                                                |

### Data Slots

| Slot                 | Element                                                                  |
| -------------------- | ------------------------------------------------------------------------ |
| `calendar`           | `x-h-calendar`                                                           |
| `calendar-view`      | Area under the toolbar that holds the view, created by `x-h-calendar`    |
| `calendar-time-grid` | Scrolling time grid of the week and day views, created by `x-h-calendar` |
| `overflow-more-btn`  | Button created by `x-h-calendar` for events that do not fit a day        |

## Examples

### Month view

<LiveExample data-class="p-0 overflow-visible">

```html
<div
  x-data="{
  cal: {},
  init() {
    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = new Date(new Date().setDate(new Date().getDate() + 1)).toISOString().slice(0, 10);
    this.cal = {
      view: 'month',
      events: [
        { id: '1', title: 'Team Sync', start: today + 'T10:00:00', end: today + 'T11:00:00', color: 'blue' },
        { id: '2', title: 'Company Meeting', start: today + 'T10:00:00', end: today + 'T11:00:00', status: 'unconfirmed', color: 'blue' },
        { id: '3', title: 'All Hands', start: today, allDay: true, color: 'green' },
        { id: '4', title: 'Off-site', start: today + 'T08:00:00', end: tomorrow + 'T18:00:00', color: 'purple' },
        { id: '5', title: 'Vendor Call', start: today + 'T13:00:00', end: today + 'T14:00:00', status: 'rejected', color: 'red' },
      ],
    };
  }
}"
  x-h-calendar="cal"
  style="height: 560px"
  @event-click="console.log('event clicked:', $event.detail.event)"
  @date-click="console.log('date clicked:', $event.detail.date)"
></div>
```

</LiveExample>

### Week view

<LiveExample data-class="p-0 overflow-visible" data-exclude="generator">

```html
<div
  x-data="{
  cal: {},
  init() {
    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = new Date(new Date().setDate(new Date().getDate() + 1)).toISOString().slice(0, 10);
    this.cal = {
      view: 'week',
      scrollTo: 'first-event',
      events: [
        { id: '1', title: 'Team Sync', start: today + 'T09:00:00', end: today + 'T10:00:00', color: 'blue' },
        { id: '2', title: 'Design Review', start: today + 'T09:30:00', end: today + 'T10:30:00', color: 'purple' },
        { id: '3', title: 'Lunch with Client', start: today + 'T12:00:00', end: today + 'T13:30:00', color: 'green' },
        { id: '4', title: 'Off-site', start: today, end: tomorrow, allDay: true, color: 'orange' },
        { id: '5', title: 'Budget Review', start: today + 'T15:00:00', end: today + 'T16:00:00', color: 'red', status: 'unconfirmed' },
      ],
    };
  }
}"
  x-h-calendar="cal"
  style="height: 560px"
  @event-click="console.log('event clicked:', $event.detail.event)"
  @date-click="console.log('date clicked:', $event.detail.date, $event.detail.time)"
></div>
```

</LiveExample>

### All-day events

In this example, Monday has five events. The header can show up to 3 events, so the Monday column shows two and moves the rest behind a "+N more" button that opens a popover list of events.

<LiveExample data-class="p-0 overflow-visible" data-exclude="generator">

```html
<div
  x-data="{
  cal: {},
  init() {
    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = new Date(new Date().setDate(new Date().getDate() + 1)).toISOString().slice(0, 10);
    this.cal = {
      view: 'week',
      scrollTo: 'first-event',
      events: [
        { id: '1', title: 'Company Offsite', start: today, end: tomorrow, allDay: true, color: 'orange' },
        { id: '2', title: 'Quarter Close', start: today, allDay: true, color: 'purple' },
        { id: '3', title: 'Hiring Week', start: today, allDay: true, color: 'teal' },
        { id: '4', title: 'Release Freeze', start: today, allDay: true, color: 'red' },
        { id: '5', title: 'Charity Drive', start: today, allDay: true, color: 'green' },
        { id: '6', title: 'Design Review', start: today + 'T11:00:00', end: today + 'T12:00:00', color: 'blue' },
      ],
    };
  }
}"
  x-h-calendar="cal"
  style="height: 560px"
  @event-click="console.log('event clicked:', $event.detail.event)"
></div>
```

</LiveExample>

### Day view

<LiveExample data-class="p-0 overflow-visible" data-exclude="generator">

```html
<div
  x-data="{
  cal: {},
  init() {
    const today = new Date().toISOString().slice(0, 10);
    this.cal = {
      view: 'day',
      events: [
        { id: '1', title: 'Stand-up', start: today + 'T09:00:00', end: today + 'T09:15:00', color: 'blue' },
        { id: '2', title: 'Sprint Planning', start: today + 'T10:00:00', end: today + 'T12:00:00', color: 'indigo' },
        { id: '3', title: 'Lunch', start: today + 'T12:00:00', end: today + 'T13:00:00', color: 'green' },
        { id: '4', title: '1:1 with Manager', start: today + 'T14:00:00', end: today + 'T14:30:00', color: 'teal' },
        { id: '5', title: 'Code Review', start: today + 'T14:00:00', end: today + 'T15:00:00', color: 'orange' },
        { id: '6', title: 'Release Call', start: today + 'T16:00:00', end: today + 'T17:00:00', color: 'red', status: 'unconfirmed' },
      ],
    };
  }
}"
  x-h-calendar="cal"
  style="height: 560px"
  @event-click="console.log('event clicked:', $event.detail.event)"
  @date-click="console.log('date clicked:', $event.detail.date, $event.detail.time)"
></div>
```

</LiveExample>

### Year view

<LiveExample data-class="p-0 overflow-visible" data-exclude="generator">

```html
<div
  x-data="{
  cal: {},
  init() {
    const today = new Date().toISOString().slice(0, 10);
    this.cal = {
      view: 'year',
      events: [
        { id: '1', title: 'Team Sync', start: today + 'T10:00:00', end: today + 'T11:00:00', color: 'blue' },
        { id: '2', title: 'All Hands', start: today, allDay: true, color: 'green' },
      ],
    };
  }
}"
  x-h-calendar="cal"
  style="height: 560px"
></div>
```

</LiveExample>

### Drag and drop

Enable rescheduling with `draggable: true` and apply the change in an `@event-drop` handler. Dropping never changes the data directly. The event snaps back, and the handler accepts the proposed `start` and `end` or ignores them. What a drag moves depends on the view:

- **Week and day views** - dragging a timed event vertically moves its start in steps of `dragStep` minutes, and dragging it onto another day column of the week view moves it to that day. The duration is kept. An event that continues from an earlier day only moves between days.
- **Week view all-day strip** and **month view** - an event moves to another day and keeps its time. The month view highlights the target cell.
- **Year view** - no drag and drop.

Dragging is a mouse or pen interaction, and a plain click still fires `event-click`. The "Public Holiday" event opts out with `draggable: false`.

An event the user is dragging stays in hand when `events` is replaced, such as by a background refresh, as long as the new list still has a draggable event with the same `id` on the same day. `event-drop` then carries the event from the new list. Otherwise the drag ends without a drop.

<LiveExample data-class="p-0 overflow-visible">

```html
<div
  x-data="{
  cal: {},
  init() {
    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = new Date(new Date().setDate(new Date().getDate() + 1)).toISOString().slice(0, 10);
    this.cal = {
      view: 'week',
      scrollTo: 'first-event',
      draggable: true,
      events: [
        { id: '1', title: 'Team Sync', start: today + 'T09:00:00', end: today + 'T10:00:00', color: 'blue' },
        { id: '2', title: 'Design Review', start: today + 'T11:00:00', end: today + 'T12:30:00', color: 'purple' },
        { id: '3', title: 'Off-site', start: tomorrow, allDay: true, color: 'orange' },
        { id: '4', title: 'Public Holiday', start: today, allDay: true, color: 'gray', draggable: false },
      ],
    };
  },
  onDrop(detail) {
    const ev = this.cal.events.find((e) => e.id === detail.event.id);
    ev.start = detail.start;
    if (detail.end) ev.end = detail.end;
  }
}"
  x-h-calendar="cal"
  style="height: 560px"
  @event-drop="onDrop($event.detail)"
></div>
```

</LiveExample>
