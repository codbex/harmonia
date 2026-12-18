# Badge

Displays a short label for the status, category or count of an item, with an optional icon. A badge indicator puts a count or a dot on the corner of a button or an avatar.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 22)
- Directives (line 26)
- API (line 33)
  - Attributes (line 35)
  - CSS Variables (line 54)
  - Data Slots (line 60)
- Accessibility (line 67)
- Examples (line 71)
  - Badge (line 73)
  - Small Badge (line 86)
  - Badge Indicator (line 96)
- Notes (line 196)

## Usage

Use a badge to make a status, a category or a count stand out at a glance. Use a badge indicator to flag something new on a button or an avatar, such as unread notifications. Keep the meaning clear through text or an icon, not color alone. For input or a selection the user can remove, use a Chip.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-badge`
- `x-h-badge-indicator`

## API

### Attributes

#### x-h-badge

| Attribute    | Type                                                                                                      | Required | Description                                             |
| ------------ | --------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------- |
| data-variant | `default`<br />`primary`<br />`positive`<br />`negative`<br />`warning`<br />`information`<br />`outline` | false    | Semantic color (defaults to `default`, a neutral color) |
| data-size    | `default`<br />`sm`                                                                                       | false    | Badge size                                              |

#### x-h-badge-indicator

| Attribute     | Type                                                                        | Required | Description                                                           |
| ------------- | --------------------------------------------------------------------------- | -------- | --------------------------------------------------------------------- |
| data-variant  | `primary`<br />`positive`<br />`negative`<br />`warning`<br />`information` | false    | Semantic color (defaults to `primary`)                                |
| data-size     | `default`<br />`sm`                                                         | false    | Indicator size (defaults to `default`)                                |
| data-position | `top-right`<br />`top-left`<br />`bottom-left`<br />`bottom-right`          | false    | Corner of the host the indicator anchors to (defaults to `top-right`) |
| data-dot      | `true`                                                                      | false    | Renders a small dot without content instead of a labeled badge        |
| data-ping     | `true`                                                                      | false    | Adds a pulsing ping animation behind the indicator                    |

### CSS Variables

| Variable     | Default             | Description                                                                                                                                                                                                              |
| ------------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| --badge-ring | `var(--background)` | The color of the ring between the indicator and its host. Most Harmonia surfaces, such as cards, popovers, sidebars and toolbars, set it to their background. Elsewhere, set it on the indicator to the color behind it. |

### Data Slots

| Slot              | Element               |
| ----------------- | --------------------- |
| `badge`           | `x-h-badge`           |
| `badge-indicator` | `x-h-badge-indicator` |

## Accessibility

A badge indicator is read as part of its host's name, such as "Tasks 4". An `aria-label` on the host replaces that name, so include what the indicator shows in the label, such as "121 notifications" or "New notifications".

## Examples

### Badge

```html
<div x-h-badge>Badge</div>
<div x-h-badge data-variant="primary">Primary</div>
<div x-h-badge data-variant="positive"><svg x-h-icon data-icon="check" role="presentation"></svg>Positive</div>
<div x-h-badge data-variant="negative"><svg x-h-icon data-icon="close" role="presentation"></svg>Negative</div>
<div x-h-badge data-variant="warning"><svg x-h-icon data-icon="circle-warning" role="presentation"></svg>Warning</div>
<div x-h-badge data-variant="information"><svg x-h-icon data-icon="circle-info" role="presentation"></svg>Information</div>
<div x-h-badge data-variant="outline">Outline</div>
<a x-h-badge href="#">Link</a>
```

### Small Badge

A small badge suits a count beside a label, such as in a tab, where it does not make the tab taller. A single digit shows as a circle.

```html
<span x-h-badge data-size="sm">3</span>
<span x-h-badge data-size="sm">12</span>
<span x-h-badge data-size="sm" data-variant="primary">99+</span>
```

### Badge Indicator

Place a badge indicator inside an element with the `relative` class, and it sits in a corner of that element.

- Button badge with text

```html
<button class="relative" x-h-button data-variant="outline" data-size="icon" aria-label="121 notifications">
  <svg x-h-icon data-icon="bell" role="presentation"></svg>
  <span x-h-badge-indicator>121</span>
</button>
```

- Button badge as dot

```html
<button class="relative" x-h-button data-variant="outline" data-size="icon" aria-label="New notifications">
  <svg x-h-icon data-icon="bell" role="presentation"></svg>
  <span x-h-badge-indicator data-dot="true"></span>
</button>
```

- Avatar with badge

```html
<div x-h-avatar class="relative">
  <img x-h-avatar-image src="/harmonia/logo/harmonia-square.svg" alt="@harmonia" />
  <div x-h-avatar-fallback>HM</div>
  <span x-h-badge-indicator data-dot="true"></span>
</div>
```

- Small avatar with small badge

```html
<div x-h-avatar class="relative size-5!">
  <img x-h-avatar-image src="/harmonia/logo/harmonia-square.svg" alt="@harmonia" />
  <div x-h-avatar-fallback>HM</div>
  <span x-h-badge-indicator data-dot="true" data-size="sm"></span>
</div>
```

- Dot badge with ping animation

```html
<button class="relative" x-h-button data-variant="outline" data-size="icon" aria-label="New notifications">
  <svg x-h-icon data-icon="bell" role="presentation"></svg>
  <span x-h-badge-indicator data-dot="true" data-ping="true"></span>
</button>
```

- Negative variant badge indicator

```html
<button class="relative" x-h-button data-variant="outline">
  Tasks
  <span x-h-badge-indicator data-variant="negative">4</span>
</button>
```

- Small size

`data-size="sm"` makes the indicator smaller, both with text and as a dot.

```html
<button class="relative" x-h-button data-variant="outline" data-size="icon" aria-label="9 notifications">
  <svg x-h-icon data-icon="bell" role="presentation"></svg>
  <span x-h-badge-indicator data-size="sm">9</span>
</button>
<button class="relative" x-h-button data-variant="outline" data-size="icon" aria-label="New notifications">
  <svg x-h-icon data-icon="bell" role="presentation"></svg>
  <span x-h-badge-indicator data-size="sm" data-dot="true"></span>
</button>
```

- Positions

Use `data-position` to anchor the indicator to any corner of the host.

```html
<button class="relative" x-h-button data-variant="outline" data-size="icon" aria-label="New notifications">
  <svg x-h-icon data-icon="bell" role="presentation"></svg>
  <span x-h-badge-indicator data-position="top-right" data-dot="true"></span>
</button>
<button class="relative" x-h-button data-variant="outline" data-size="icon" aria-label="New notifications">
  <svg x-h-icon data-icon="bell" role="presentation"></svg>
  <span x-h-badge-indicator data-position="top-left" data-dot="true"></span>
</button>
<button class="relative" x-h-button data-variant="outline" data-size="icon" aria-label="New notifications">
  <svg x-h-icon data-icon="bell" role="presentation"></svg>
  <span x-h-badge-indicator data-position="bottom-left" data-dot="true"></span>
</button>
<button class="relative" x-h-button data-variant="outline" data-size="icon" aria-label="New notifications">
  <svg x-h-icon data-icon="bell" role="presentation"></svg>
  <span x-h-badge-indicator data-position="bottom-right" data-dot="true"></span>
</button>
```

Full docs: https://www.codbex.com/harmonia/components/badge.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
