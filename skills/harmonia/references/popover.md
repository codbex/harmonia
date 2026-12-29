# Popover

Displays supplementary information or content in a compact overlay without navigating away from the current page. Popovers provide contextual details or actions while maintaining focus on the primary interface.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 30)
- Behavior (line 34)
- Directives (line 38)
- API (line 45)
  - Attributes (line 47)
  - Modifiers (line 63)
  - Data Slots (line 77)
- Keyboard Handling (line 84)
- Accessibility (line 89)
- Examples (line 95)
  - Popover (line 97)
  - Constrained width (line 104)
  - Disable closing on inner click events (line 113)
  - Popover with a toolbar (line 122)
  - Popover with a date picker (line 151)
  - Bind the open state (two-way) (line 175)
  - Manually open and close the popover (line 189)
  - Chevron (line 204)
  - Alignment (line 216)
- Notes (line 259)

## Usage

Use popovers to show contextual help, tips, or additional options related to a specific element. Avoid using popovers as dropdowns and use the Menu component for selectable lists or navigation. The trigger should be clearly indicated. For a short hint shown while an element is hovered or focused, use a Tooltip.

## Behavior

A popover scrolls when its content does not fit in the space available to it, and the `no-scroll` modifier clips the content instead. An `overflow-` class written on the popover replaces either one.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-popover`
- `x-h-popover-trigger`

## API

### Attributes

#### x-h-popover-trigger

| Attribute | Type    | Required | Description                                                                                                                                                                                                                                                                                                                                           |
| --------- | ------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `self`    | boolean | false    | Optional boolean variable bound to the open state. On its own it stays in sync two-way: the popover still opens and closes automatically (toggle on trigger click, dismiss on outside click), and you can also show or hide it by setting the variable. Add your own `@click` handler on the trigger to take full manual control instead (see below). |

#### x-h-popover

| Attribute        | Type                                                                                                                                                                          | Required | Description                                                                                                                                                                                                                                                             |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-align       | `bottom-start`<br/>`bottom`<br/>`bottom-end`<br/>`right-start`<br/>`right`<br/>`right-end`<br/>`left-start`<br/>`left`<br/>`left-end`<br/>`top-start`<br/>`top`<br/>`top-end` | false    | Aligns the popover body relative to the trigger. Defaults to `bottom-start`.                                                                                                                                                                                            |
| data-innerclicks | boolean                                                                                                                                                                       | false    | Prevents the popover from closing when there is a click inside it.<br />This is not a dynamic attribute. Its value is read on initialization and it is not monitored for changes.                                                                                       |
| data-max-w       | `3xs`<br/>`2xs`<br/>`xs`<br/>`sm`<br/>`md`<br/>`lg`<br/>`xl`<br/>`2xl`<br/>`3xl`<br/>`4xl`<br/>`5xl`<br/>`6xl`<br/>`7xl`<br/>`8xl`<br/>`9xl`<br/>`10xl`                       | false    | Sets the popover's maximum width to the matching container size (for example `md` sets `max-width: var(--container-md)`). The popover still sizes to its content. This only limits how wide it can get. Without it, the maximum is the width available in the viewport. |

### Modifiers

#### x-h-popover-trigger

| Modifier | Description                                                                        |
| -------- | ---------------------------------------------------------------------------------- |
| chevron  | Rotates the last icon inside the trigger by 180 degrees while the popover is open. |

#### x-h-popover

| Modifier  | Description                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------------- |
| no-scroll | The popover is as tall as its content instead of scrolling, and clips anything that reaches past its edge. |

### Data Slots

| Slot              | Element                                                                               |
| ----------------- | ------------------------------------------------------------------------------------- |
| `popover`         | `x-h-popover`                                                                         |
| `popover-trigger` | `x-h-popover-trigger`, unless another component on the same element sets its own slot |

## Keyboard Handling

- `Esc` - Closes the popover and returns focus to its trigger. A manually opened and closed popover leaves the key to the page, which can close it as in Manually open and close the popover.
- `Tab` - While the popover can scroll, moves focus from its trigger to the popover, and the arrow keys then scroll it. A popover whose content fits is not a tab stop.

## Accessibility

A popover takes its accessible name from its trigger, unless it has an `aria-label` or `aria-labelledby` attribute of its own.

When the popover closes with focus inside it, focus goes back to its trigger. When a click inside the popover closes it and opens a dialog, focus goes to the trigger once the dialog closes.

## Examples

### Popover

```html
<button x-h-button x-h-popover-trigger>Popover</button>
<div class="w-3xs p-4" x-h-popover>Popover content</div>
```

### Constrained width

The popover sizes to its content, up to a maximum width. That maximum defaults to the width available in the viewport. Set `data-max-w` to a container size to cap it smaller (here `sm`), so long content wraps instead of stretching the popover wider.

```html
<button x-h-button x-h-popover-trigger>Popover</button>
<div class="p-4" x-h-popover data-max-w="sm">Long content wraps once the popover reaches the small container width instead of getting any wider.</div>
```

### Disable closing on inner click events

```html
<button x-h-button x-h-popover-trigger>Popover</button>
<div class="w-3xs p-4" x-h-popover data-innerclicks="true">
  <button x-h-button data-variant="primary">Click</button>
</div>
```

### Popover with a toolbar

```html
<button x-h-button x-h-popover-trigger>Filters</button>
<div class="w-2xs" x-h-popover data-innerclicks="true">
  <div x-h-toolbar data-variant="transparent" data-size="md">
    <span x-h-toolbar-title>Filters</span>
  </div>
  <div class="vbox gap-3 p-4">
    <div class="flex items-center gap-2">
      <span x-h-switch data-size="sm">
        <input type="checkbox" id="unreadOnlySw" checked />
      </span>
      <label x-h-label for="unreadOnlySw">Unread only</label>
    </div>
    <div class="flex items-center gap-2">
      <span x-h-switch data-size="sm">
        <input type="checkbox" id="withArchivedSw" />
      </span>
      <label x-h-label for="withArchivedSw">Include archived</label>
    </div>
  </div>
  <div x-h-toolbar.footer data-size="md" class="justify-end">
    <button x-h-button data-size="sm" data-variant="outline">Reset</button>
    <button x-h-button data-size="sm" data-variant="primary">Apply</button>
  </div>
</div>
```

### Popover with a date picker

The calendar of a date picker opens past the popover's edge, so the popover needs three things:

- `overflow-visible` shows the calendar in full.
- `no-scroll` lifts the height limit, which a popover that cannot scroll would overflow where room is short.
- `data-innerclicks` keeps the popover open while the picker is used.

The same apply to a time picker or a select inside a popover when inside the popover.

```html
<button x-h-button x-h-popover-trigger>Filter</button>
<div x-h-popover.no-scroll class="w-2xs overflow-visible p-4" data-innerclicks="true">
  <div x-h-field x-data="{ date: '' }">
    <label x-h-label for="filterFromDate">From date</label>
    <div x-h-date-picker>
      <input type="text" id="filterFromDate" />
      <button x-h-date-picker-trigger aria-label="Choose from date"></button>
      <div x-h-date-picker-popup x-model="date"></div>
    </div>
  </div>
</div>
```

### Bind the open state (two-way)

Bind a variable to the trigger to read or control the open state while keeping the automatic behavior. The popover still toggles on click and dismisses on an outside click, and setting the variable elsewhere shows or hides it. This is useful to close the popover from a button inside it (for example a "confirm" action) while other inner controls leave it open.

```html
<div x-data="{ open: false }">
  <button x-h-button x-h-popover-trigger="open">Popover</button>
  <div class="vbox w-3xs gap-2 p-4" x-h-popover data-innerclicks="true">
    <span>Clicking confirm closes the popover.</span>
    <button x-h-button data-variant="primary" data-size="sm" @click="open = false">Confirm</button>
  </div>
</div>
```

### Manually open and close the popover

Add your own `@click` handler on the trigger, alongside the bound variable, to take full manual control. The popover then opens and closes only through the variable, so neither an outside click nor `Esc` closes it on its own. To close it on `Esc`, set the variable to `false` in a `@keydown.escape` handler on the element that holds the trigger and the popover, as below. It catches the key on the trigger and anywhere inside the popover. Inside a dialog or a sheet that also closes on `Esc`, stop the key while the popover is open, so only the popover closes:

```
@keydown.escape="if (open) { open = false; $event.stopPropagation() }"
```

```html
<div x-data="{ open: false }" @keydown.escape="open = false">
  <button x-h-button x-h-popover-trigger="open" @click="open = !open">Popover</button>
  <div class="w-3xs p-4" x-h-popover>Popover content</div>
</div>
```

### Chevron

In order to use the chevron modifier, the trigger label must be placed inside a nested element (usually a `span`).

```html
<button x-h-button x-h-popover-trigger.chevron>
  <span>Popover</span>
  <svg x-h-lucide role="presentation" data-lucide="chevron-down"></svg>
</button>
<div class="p-4" x-h-popover>With chevron</div>
```

### Alignment

```html
<div class="flex flex-col" style="gap: 4rem">
  <div class="flex items-center justify-between gap-4">
    <button x-h-button x-h-popover-trigger>Bottom start</button>
    <div class="w-3xs p-4" x-h-popover data-align="bottom-start">Bottom start content</div>
    <button x-h-button x-h-popover-trigger>Bottom</button>
    <div class="w-3xs p-4" x-h-popover data-align="bottom">Bottom center content</div>
    <button x-h-button x-h-popover-trigger>Bottom end</button>
    <div class="w-3xs p-4" x-h-popover data-align="bottom-end">Bottom end content</div>
  </div>
  <div class="flex items-center justify-between gap-4">
    <button x-h-button x-h-popover-trigger>Right start</button>
    <div class="w-3xs p-4" x-h-popover data-align="right-start">Right start content</div>
    <button x-h-button x-h-popover-trigger>Left start</button>
    <div class="w-3xs p-4" x-h-popover data-align="left-start">Left start content</div>
  </div>
  <div class="flex items-center justify-between gap-4">
    <button x-h-button x-h-popover-trigger>Right</button>
    <div class="w-3xs p-4" x-h-popover data-align="right">Right center content</div>
    <button x-h-button x-h-popover-trigger>Left</button>
    <div class="w-3xs p-4" x-h-popover data-align="left">Left center content</div>
  </div>
  <div class="flex items-center justify-between gap-4">
    <button x-h-button x-h-popover-trigger>Right end</button>
    <div class="w-3xs p-4" x-h-popover data-align="right-end">Right end content</div>
    <button x-h-button x-h-popover-trigger>Left end</button>
    <div class="w-3xs p-4" x-h-popover data-align="left-end">Left end content</div>
  </div>
  <div class="flex items-center justify-between gap-4">
    <button x-h-button x-h-popover-trigger>Top start</button>
    <div class="w-3xs p-4" x-h-popover data-align="top-start">Top start content</div>
    <button x-h-button x-h-popover-trigger>Top</button>
    <div class="w-3xs p-4" x-h-popover data-align="top">Top center content</div>
    <button x-h-button x-h-popover-trigger>Top end</button>
    <div class="w-3xs p-4" x-h-popover data-align="top-end">Top end content</div>
  </div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/popover.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
