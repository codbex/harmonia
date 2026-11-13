# Alert

Communicates important information to the user about a situation or task that requires attention. Alerts can be used to highlight status changes or show critical messages.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Usage

Use alerts to surface timely or important information that impacts the user’s current context. Avoid overusing alerts for non-critical content, as this can reduce their effectiveness.

## Directives

`x-h-alert` is the root. The directives compose one component and must be nested as shown in the Examples below (the library throws at runtime when a required ancestor is missing):

- `x-h-alert`
- `x-h-alert-title`
- `x-h-alert-description`
- `x-h-alert-actions`

## API

### Attributes

#### x-h-alert

| Attribute    | Type                                                                           | Required | Description                                              |
| ------------ | ------------------------------------------------------------------------------ | -------- | -------------------------------------------------------- |
| data-variant | `positive`<br />`negative`<br />`warning`<br />`information`                   | false    | Semantic color state                                     |
| data-border  | `left`<br />`right`<br />`top`<br />`bottom`<br />`vertical`<br />`horizontal` | false    | Edges that get a border, only with the `inline` modifier |

### Modifiers

#### x-h-alert

| Modifier        | Description                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------------------------------- |
| inline          | Shows the alert as a flat, full-width banner with a tinted background and a border on the edges chosen with `data-border`. |
| <s>floating</s> | Deprecated. Will be removed in the next major version.                                                                     |

### Data Slots

| Slot                | Element                 |
| ------------------- | ----------------------- |
| `alert`             | `x-h-alert`             |
| `alert-title`       | `x-h-alert-title`       |
| `alert-description` | `x-h-alert-description` |
| `alert-actions`     | `x-h-alert-actions`     |

## Examples

### Alert with icon, title and actions

```html
<div x-h-alert>
  <svg x-h-lucide role="presentation" data-lucide="files"></svg>
  <div x-h-alert-title>No description!</div>
  <div x-h-alert-actions>
    <button x-h-button data-size="icon-sm" data-variant="outline" aria-label="Close">
      <svg x-h-icon data-icon="close" role="presentation"></svg>
    </button>
  </div>
</div>
```

### Alert with icon, title and description

```html
<div x-h-alert>
  <svg x-h-lucide role="presentation" data-lucide="mail"></svg>
  <div x-h-alert-title>Mail Sent</div>
  <div x-h-alert-description>Your mail has been sent</div>
</div>
```

### Information variant

```html
<div x-h-alert data-variant="information">
  <svg x-h-lucide role="presentation" data-lucide="info"></svg>
  <div x-h-alert-title>Information</div>
  <div x-h-alert-description>Information variant description</div>
</div>
```

### Warning variant

```html
<div x-h-alert data-variant="warning">
  <svg x-h-lucide role="presentation" data-lucide="circle-alert"></svg>
  <div x-h-alert-title>Warning</div>
  <div x-h-alert-description>Warning variant description</div>
</div>
```

### Negative variant

```html
<div x-h-alert data-variant="negative">
  <svg x-h-lucide role="presentation" data-lucide="circle-x"></svg>
  <div x-h-alert-title>Negative</div>
  <div x-h-alert-description>Negative variant description</div>
</div>
```

### Positive variant

```html
<div x-h-alert data-variant="positive">
  <svg x-h-lucide role="presentation" data-lucide="circle-check"></svg>
  <div x-h-alert-title>Positive</div>
  <div x-h-alert-description>Positive variant description</div>
</div>
```

### Inline alert

An inline alert can be used as a banner that sits on top of the page or inside a section. Set `role="note"` for a message that does not need to interrupt the user.

```html
<div class="vbox gap-4">
  <div x-h-alert.inline data-variant="warning" data-border="bottom" role="note">
    <svg x-h-lucide role="presentation" data-lucide="triangle-alert"></svg>
    <div x-h-alert-title>Test environment</div>
    <div x-h-alert-description>Submitted requests are not processed.</div>
  </div>
  <div x-h-alert.inline data-variant="information" data-border="left">
    <svg x-h-lucide role="presentation" data-lucide="info"></svg>
    <div x-h-alert-title>Heads up</div>
    <div x-h-alert-description>The border is on the left edge.</div>
  </div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/alert.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
