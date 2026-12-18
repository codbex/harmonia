# Button

Buttons can trigger an action or navigate the user to another location. They communicate intent through labeling, iconography and semantic styling.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 36)
- Agent Notes (line 40)
  - Keep button labels to one or two words (line 42)
- Directive (line 49)
- API (line 53)
  - Attributes (line 55)
  - Modifiers (line 64)
  - Data Slots (line 70)
- Examples (line 76)
  - Default (line 78)
  - Primary (line 84)
  - Positive (line 90)
  - Negative (line 96)
  - Warning (line 102)
  - Information (line 108)
  - Outline (line 114)
  - Transparent (line 120)
  - Link (line 126)
  - Disabled (line 132)
  - Disabled focusable (line 138)
  - Toggle button (line 147)
  - Button with icons (line 157)
  - Button with spinner (line 176)
  - Icon button (line 191)
  - Button sizes (line 199)
- Notes (line 227)

## Usage

Use buttons to represent clear, intentional actions. Select the appropriate semantic variant to match the action’s intent, and use outline, transparent, or link variants for lower-emphasis actions. The primary button should be used for the main or suggested action. For example, the "Create" button on a "New File" dialog should be the primary one. Avoid overloading interfaces with too many primary buttons.

## Agent Notes

### Keep button labels to one or two words

The card, list or dialog around a button already says what it acts on, so a longer label repeats it and clutters the page.

- Wrong: `Add a new vegetable`, `Remove all vegetables`
- Correct: `Add`, `Remove all`

## Directive

- `x-h-button`

## API

### Attributes

| Attribute     | Type                                                                                                                      | Required | Description                                                                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| data-variant  | `primary`<br />`positive`<br />`negative`<br />`warning`<br />`information`<br />`outline`<br />`transparent`<br />`link` | false    | Changes the color/shape of the button. Can be used to indicate different states.                                                               |
| data-size     | `sm`<br />`md`<br />`icon-sm`<br />`icon-md`<br />`icon`<br />`default`                                                   | false    | Changes the size of the button. When the button contains only an icon, the `icon-*` values should be used.                                     |
| data-toggled  | boolean                                                                                                                   | false    | Set the toggle state.                                                                                                                          |
| aria-disabled | boolean                                                                                                                   | false    | Styles the button as disabled while keeping it focusable and announced. Events like `click` still work, so it's the user's job to handle them. |

### Modifiers

| Modifier | Description                                         |
| -------- | --------------------------------------------------- |
| addon    | Used when the button is inside an input group addon |

### Data Slots

| Slot     | Element                                                                      |
| -------- | ---------------------------------------------------------------------------- |
| `button` | `x-h-button`, unless another component on the same element sets its own slot |

## Examples

### Default

```html
<button x-h-button>Default</button>
```

### Primary

```html
<button x-h-button data-variant="primary">Primary</button>
```

### Positive

```html
<button x-h-button data-variant="positive">Positive</button>
```

### Negative

```html
<button x-h-button data-variant="negative">Negative</button>
```

### Warning

```html
<button x-h-button data-variant="warning">Warning</button>
```

### Information

```html
<button x-h-button data-variant="information">Information</button>
```

### Outline

```html
<button x-h-button data-variant="outline">Outline</button>
```

### Transparent

```html
<button x-h-button data-variant="transparent">Transparent</button>
```

### Link

```html
<a x-h-button data-variant="link" href="#">Link</a>
```

### Disabled

```html
<button x-h-button disabled>Disabled</button>
```

### Disabled focusable

Use `aria-disabled="true"` instead of `disabled` when an unavailable button must stay reachable, for example so keyboard and screen reader users can find it and learn why it is unavailable.

```html
<button x-h-button x-h-tooltip-trigger aria-disabled="true">Publish</button>
<div x-h-tooltip>Add a title before publishing</div>
```

### Toggle button

A toggle button usually belongs in a button group. It is rarely used on its own. For a single on/off control, a switch or a checkbox is a better fit. When a toggle button does stand alone, for example in a toolbar, make its state clear from the label, the icon, or both. Do NOT rely on color alone.

```html
<div x-data="{ toggled: true }">
  <button x-h-button :data-toggled="toggled" @click="toggled = !toggled" x-text="toggled ? 'Untoggle' : 'Toggle'"></button>
</div>
```

### Button with icons

You can include an icon directly inside the button.

```html
<button x-h-button>
  <svg x-h-lucide role="presentation" data-lucide="chevron-left"></svg>
  Left-aligned
</button>
<button x-h-button>
  <svg x-h-lucide role="presentation" data-lucide="chevron-right"></svg>
  Right-aligned
</button>
<button x-h-button>
  <svg x-h-icon data-icon="search" role="presentation"></svg>
  Search
</button>
```

### Button with spinner

You can include a spinner directly inside the button. The spinner will adjust its color based on the button variant.

```html
<button x-h-button>
  <span x-h-spinner></span>
  <span>Saving...</span>
</button>
<button x-h-button data-variant="primary">
  <span x-h-spinner></span>
  <span>Saving...</span>
</button>
```

### Icon button

```html
<button x-h-button data-size="icon" aria-label="Icon button">
  <svg x-h-lucide role="presentation" data-lucide="save"></svg>
</button>
```

### Button sizes

#### Small

```html
<button x-h-button data-size="sm">
  <svg x-h-lucide role="presentation" data-lucide="save"></svg>
  Save
</button>
<button x-h-button data-size="icon-sm" aria-label="Icon button">
  <svg x-h-lucide role="presentation" data-lucide="save"></svg>
</button>
```

#### Medium

```html
<button x-h-button data-size="md">
  <svg x-h-lucide role="presentation" data-lucide="save"></svg>
  Save
</button>
<button x-h-button data-size="icon-md" aria-label="Icon button">
  <svg x-h-lucide role="presentation" data-lucide="save"></svg>
</button>
```

Full docs: https://www.codbex.com/harmonia/components/button.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
