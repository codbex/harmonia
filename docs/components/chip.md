# Chip

A compact element used to represent an applied filter, a selected item, or a categorization. Chips support semantic color variants, an optional clickable body, and an optional close button for dismissal.

## Usage

Use chips to display user-generated input or active selections that can be reviewed and removed. For a status, a category or a count that cannot be removed, use a [Badge](/components/badge).

## Behavior

A chip is a container for its own buttons, so it goes on an element that is not interactive, such as a `<div>`, a `<span>` or an `<li>`. Without buttons it is a plain label. Put `@click`, `aria-pressed` and `disabled` on its buttons, not on the chip.

## Keyboard Handling

`Tab` moves through a chip's buttons in order, and `Enter` or `Space` presses the focused one. A chip with both a button and a close button is two tab stops. A `disabled` button is skipped.

## Accessibility

The chip itself has no role. Only its buttons are announced as controls.

The close button shows only an icon, so give it an `aria-label` or `aria-labelledby` that names what it removes, such as "Remove Marketing" rather than "Remove".

A chip that toggles something carries `aria-pressed` on its button, which is announced as a pressed state and is styled for you.

## API Reference

### Component attribute(s)

```
x-h-chip
x-h-chip-button
x-h-chip-close
```

### Attributes

#### x-h-chip

> Must not be applied to an interactive element such as a `<button>` or an `<a>`.

| Attribute    | Type                                                                                       | Required | Description    |
| ------------ | ------------------------------------------------------------------------------------------ | -------- | -------------- |
| data-variant | `primary`<br />`positive`<br />`negative`<br />`warning`<br />`information`<br />`outline` | false    | Semantic color |

#### x-h-chip-close

> Must be applied to a `<button>` element.

| Attribute       | Type   | Required | Description                                              |
| --------------- | ------ | -------- | -------------------------------------------------------- |
| aria-label      | string | true\*   | Accessible label for the close action                    |
| aria-labelledby | string | true\*   | References an element whose text labels the close action |

::: info \* One of `aria-label` or `aria-labelledby` is required.
:::

### Data Slots

| Slot          | Element           |
| ------------- | ----------------- |
| `chip`        | `x-h-chip`        |
| `chip-button` | `x-h-chip-button` |
| `chip-close`  | `x-h-chip-close`  |

## Examples

### Text-Only

<LiveExample data-exclude="generator">

```html
<div x-h-chip>Chip</div>
```

</LiveExample>

### Truncate Text

Put a `truncate` class on the element that holds the label, so a long label ends with an ellipsis.

<LiveExample data-exclude="generator">

```html
<div x-h-chip style="max-width:4rem">
  <span class="truncate">Truncate text</span>
</div>
```

</LiveExample>

### Icon & Text

<LiveExample data-exclude="generator">

```html
<div x-h-chip>
  <svg x-h-icon data-icon="mail" role="presentation"></svg>
  <span>Chip</span>
</div>
```

</LiveExample>

### Clickable

Put `x-h-chip-button` on a `<button>` inside the chip.

<LiveExample>

```html
<div x-data="{ unread: false }">
  <div x-h-chip :data-variant="unread ? 'primary' : 'outline'">
    <button x-h-chip-button :aria-pressed="unread" @click="unread = !unread">Unread only</button>
  </div>
</div>
```

</LiveExample>

### Icon, Text & Close Button

To make a chip dismissible, put `x-h-chip-close` on a `<button>` inside it.

<LiveExample data-exclude="generator">

```html
<div x-h-chip>
  <svg x-h-icon data-icon="circle-info" role="presentation"></svg>
  <span>Chip</span>
  <button x-h-chip-close aria-label="remove chip"></button>
</div>
```

</LiveExample>

### Clickable & Dismissible

The two buttons split the pill between them, each with an action of its own. These chips are applied filters, so the body turns its filter off and on while the close drops it altogether.

<LiveExample data-exclude="generator">

```html
<div x-data="{ filters: [{ label: 'Overdue', on: true }, { label: 'Unassigned', on: false }] }" class="flex gap-2">
  <template x-for="filter in filters" :key="filter.label">
    <div x-h-chip :data-variant="filter.on ? 'primary' : 'outline'">
      <button x-h-chip-button :aria-pressed="filter.on" @click="filter.on = !filter.on" x-text="filter.label"></button>
      <button x-h-chip-close :aria-label="'Remove ' + filter.label + ' filter'" @click="filters = filters.filter((f) => f !== filter)"></button>
    </div>
  </template>
</div>
```

</LiveExample>

### Outline Variant

<LiveExample>

```html
<div x-h-chip data-variant="outline">
  <svg x-h-icon data-icon="circle-info" role="presentation"></svg>
  <span>Chip</span>
  <button x-h-chip-close aria-label="remove chip"></button>
</div>
```

</LiveExample>

### Primary Variant

<LiveExample>

```html
<div x-h-chip data-variant="primary">
  <svg x-h-icon data-icon="circle-info" role="presentation"></svg>
  <span>Chip</span>
  <button x-h-chip-close aria-label="remove chip"></button>
</div>
```

</LiveExample>

### Information Variant

<LiveExample>

```html
<div x-h-chip data-variant="information">
  <svg x-h-icon data-icon="circle-info" role="presentation"></svg>
  <span>Chip</span>
  <button x-h-chip-close aria-label="remove chip"></button>
</div>
```

</LiveExample>

### Warning Variant

<LiveExample>

```html
<div x-h-chip data-variant="warning">
  <svg x-h-icon data-icon="circle-warning" role="presentation"></svg>
  <span>Chip</span>
  <button x-h-chip-close aria-label="remove chip"></button>
</div>
```

</LiveExample>

### Positive Variant

<LiveExample>

```html
<div x-h-chip data-variant="positive">
  <svg x-h-icon data-icon="circle-success" role="presentation"></svg>
  <span>Chip</span>
  <button x-h-chip-close aria-label="remove chip"></button>
</div>
```

</LiveExample>

### Negative Variant

<LiveExample>

```html
<div x-h-chip data-variant="negative">
  <svg x-h-icon data-icon="circle-error" role="presentation"></svg>
  <span>Chip</span>
  <button x-h-chip-close aria-label="remove chip"></button>
</div>
```

</LiveExample>

### With Popover

The popover panel goes inside the chip, after the button that opens it.

<LiveExample>

```html
<div x-h-chip data-variant="information">
  <button x-h-chip-button x-h-popover-trigger>
    <svg x-h-icon data-icon="circle-info" role="presentation"></svg>
    <span class="text-muted-foreground">Chip:</span>
    <span>Enabled</span>
  </button>
  <button x-h-chip-close aria-label="remove chip"></button>
  <div class="w-3xs p-4" x-h-popover>Chip Popover</div>
</div>
```

</LiveExample>
