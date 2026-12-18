# Chip

A compact element used to represent an applied filter, a selected item, or a categorization. Chips support semantic color variants, an optional clickable body, and an optional close button for dismissal.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 33)
- Behavior (line 37)
- Directives (line 41)
- API (line 49)
  - Attributes (line 51)
  - Data Slots (line 72)
- Keyboard Handling (line 80)
- Accessibility (line 84)
- Examples (line 92)
  - Text-Only (line 94)
  - Truncate Text (line 100)
  - Icon & Text (line 110)
  - Clickable (line 119)
  - Icon, Text & Close Button (line 131)
  - Clickable & Dismissible (line 143)
  - Outline Variant (line 158)
  - Primary Variant (line 168)
  - Information Variant (line 178)
  - Warning Variant (line 188)
  - Positive Variant (line 198)
  - Negative Variant (line 208)
  - With Popover (line 218)
- Notes (line 236)

## Usage

Use chips to display user-generated input or active selections that can be reviewed and removed. For a status, a category or a count that cannot be removed, use a Badge.

## Behavior

A chip is a container for its own buttons, so it goes on an element that is not interactive, such as a `<div>`, a `<span>` or an `<li>`. Without buttons it is a plain label. Put `@click`, `aria-pressed` and `disabled` on its buttons, not on the chip.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-chip`
- `x-h-chip-button`
- `x-h-chip-close`

## API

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

> **Note:** \* One of `aria-label` or `aria-labelledby` is required.

### Data Slots

| Slot          | Element           |
| ------------- | ----------------- |
| `chip`        | `x-h-chip`        |
| `chip-button` | `x-h-chip-button` |
| `chip-close`  | `x-h-chip-close`  |

## Keyboard Handling

`Tab` moves through a chip's buttons in order, and `Enter` or `Space` presses the focused one. A chip with both a button and a close button is two tab stops. A `disabled` button is skipped.

## Accessibility

The chip itself has no role. Only its buttons are announced as controls.

The close button shows only an icon, so give it an `aria-label` or `aria-labelledby` that names what it removes, such as "Remove Marketing" rather than "Remove".

A chip that toggles something carries `aria-pressed` on its button, which is announced as a pressed state and is styled for you.

## Examples

### Text-Only

```html
<div x-h-chip>Chip</div>
```

### Truncate Text

Put a `truncate` class on the element that holds the label, so a long label ends with an ellipsis.

```html
<div x-h-chip style="max-width:4rem">
  <span class="truncate">Truncate text</span>
</div>
```

### Icon & Text

```html
<div x-h-chip>
  <svg x-h-icon data-icon="mail" role="presentation"></svg>
  <span>Chip</span>
</div>
```

### Clickable

Put `x-h-chip-button` on a `<button>` inside the chip.

```html
<div x-data="{ unread: false }">
  <div x-h-chip :data-variant="unread ? 'primary' : 'outline'">
    <button x-h-chip-button :aria-pressed="unread" @click="unread = !unread">Unread only</button>
  </div>
</div>
```

### Icon, Text & Close Button

To make a chip dismissible, put `x-h-chip-close` on a `<button>` inside it.

```html
<div x-h-chip>
  <svg x-h-icon data-icon="circle-info" role="presentation"></svg>
  <span>Chip</span>
  <button x-h-chip-close aria-label="remove chip"></button>
</div>
```

### Clickable & Dismissible

The two buttons split the pill between them, each with an action of its own. These chips are applied filters, so the body turns its filter off and on while the close drops it altogether.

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

### Outline Variant

```html
<div x-h-chip data-variant="outline">
  <svg x-h-icon data-icon="circle-info" role="presentation"></svg>
  <span>Chip</span>
  <button x-h-chip-close aria-label="remove chip"></button>
</div>
```

### Primary Variant

```html
<div x-h-chip data-variant="primary">
  <svg x-h-icon data-icon="circle-info" role="presentation"></svg>
  <span>Chip</span>
  <button x-h-chip-close aria-label="remove chip"></button>
</div>
```

### Information Variant

```html
<div x-h-chip data-variant="information">
  <svg x-h-icon data-icon="circle-info" role="presentation"></svg>
  <span>Chip</span>
  <button x-h-chip-close aria-label="remove chip"></button>
</div>
```

### Warning Variant

```html
<div x-h-chip data-variant="warning">
  <svg x-h-icon data-icon="circle-warning" role="presentation"></svg>
  <span>Chip</span>
  <button x-h-chip-close aria-label="remove chip"></button>
</div>
```

### Positive Variant

```html
<div x-h-chip data-variant="positive">
  <svg x-h-icon data-icon="circle-success" role="presentation"></svg>
  <span>Chip</span>
  <button x-h-chip-close aria-label="remove chip"></button>
</div>
```

### Negative Variant

```html
<div x-h-chip data-variant="negative">
  <svg x-h-icon data-icon="circle-error" role="presentation"></svg>
  <span>Chip</span>
  <button x-h-chip-close aria-label="remove chip"></button>
</div>
```

### With Popover

The popover panel goes inside the chip, after the button that opens it.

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

Full docs: https://www.codbex.com/harmonia/components/chip.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
