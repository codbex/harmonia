# Alert

Communicates important information to the user about a situation or task that requires attention. Alerts can be used to highlight status changes or show critical messages.

## Usage

Use alerts to surface timely or important information that impacts the user’s current context. Avoid overusing alerts for non-critical content, as this can reduce their effectiveness.

## API Reference

### Component attribute(s)

```
x-h-alert
x-h-alert-title
x-h-alert-description
x-h-alert-actions
```

### Attributes

#### x-h-alert

| Attribute    | Type                                                                           | Required | Description                                             |
| ------------ | ------------------------------------------------------------------------------ | -------- | ------------------------------------------------------- |
| data-variant | `positive`<br />`negative`<br />`warning`<br />`information`                   | false    | Semantic color state                                    |
| data-border  | `left`<br />`right`<br />`top`<br />`bottom`<br />`vertical`<br />`horizontal` | false    | Edges that get a border, only with the `strip` modifier |

### Modifiers

#### x-h-alert

| Modifier        | Description                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------------------------------- |
| pronounced      | Tints the background and the border in the variant color and keeps the rounded corners of the regular alert.               |
| strip           | Shows the alert as a flat, full-width banner with a tinted background and a border on the edges chosen with `data-border`. |
| inline          | Drops the border, the rounded corners, the padding and the background, so the alert sits inside a card or beside a form.   |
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

<LiveExample>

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

</LiveExample>

### Alert with icon, title and description

<LiveExample>

```html
<div x-h-alert>
  <svg x-h-lucide role="presentation" data-lucide="mail"></svg>
  <div x-h-alert-title>Mail Sent</div>
  <div x-h-alert-description>Your mail has been sent</div>
</div>
```

</LiveExample>

### Description with inline markup

The description places its content inline.

<LiveExample>

```html
<div x-h-alert data-variant="warning">
  <svg x-h-lucide role="presentation" data-lucide="clock"></svg>
  <div x-h-alert-title>Your payment is on hold</div>
  <div x-h-alert-description>Pay within <strong>15 minutes</strong> or your cart will be emptied. <a href="#">See terms and conditions</a>.</div>
</div>
```

</LiveExample>

### Information variant

<LiveExample>

```html
<div x-h-alert data-variant="information">
  <svg x-h-lucide role="presentation" data-lucide="info"></svg>
  <div x-h-alert-title>Information</div>
  <div x-h-alert-description>Information variant description</div>
</div>
```

</LiveExample>

### Warning variant

<LiveExample>

```html
<div x-h-alert data-variant="warning">
  <svg x-h-lucide role="presentation" data-lucide="circle-alert"></svg>
  <div x-h-alert-title>Warning</div>
  <div x-h-alert-description>Warning variant description</div>
</div>
```

</LiveExample>

### Negative variant

<LiveExample>

```html
<div x-h-alert data-variant="negative">
  <svg x-h-lucide role="presentation" data-lucide="circle-x"></svg>
  <div x-h-alert-title>Negative</div>
  <div x-h-alert-description>Negative variant description</div>
</div>
```

</LiveExample>

### Positive variant

<LiveExample>

```html
<div x-h-alert data-variant="positive">
  <svg x-h-lucide role="presentation" data-lucide="circle-check"></svg>
  <div x-h-alert-title>Positive</div>
  <div x-h-alert-description>Positive variant description</div>
</div>
```

</LiveExample>

### Pronounced alert

A pronounced alert keeps the shape of the regular alert and fills it with the variant color, for a message that must stand out from the content around it.

<LiveExample>

```html
<div class="vbox gap-4">
  <div x-h-alert.pronounced data-variant="positive">
    <svg x-h-lucide role="presentation" data-lucide="circle-check"></svg>
    <div x-h-alert-title>Payment received</div>
    <div x-h-alert-description>Your order is on its way.</div>
  </div>
  <div x-h-alert.pronounced data-variant="negative">
    <svg x-h-lucide role="presentation" data-lucide="circle-x"></svg>
    <div x-h-alert-title>Payment declined</div>
    <div x-h-alert-description>Check the card details and try again.</div>
  </div>
</div>
```

</LiveExample>

### Strip alert

A strip alert can be used as a banner that sits on top of the page or inside a section. Set `role="note"` for a message that does not need to interrupt the user.

<LiveExample>

```html
<div class="vbox gap-4">
  <div x-h-alert.strip data-variant="warning" data-border="bottom" role="note">
    <svg x-h-lucide role="presentation" data-lucide="triangle-alert"></svg>
    <div x-h-alert-title>Test environment</div>
    <div x-h-alert-description>Submitted requests are not processed.</div>
  </div>
  <div x-h-alert.strip data-variant="information" data-border="left">
    <svg x-h-lucide role="presentation" data-lucide="info"></svg>
    <div x-h-alert-title>Heads up</div>
    <div x-h-alert-description>The border is on the left edge.</div>
  </div>
</div>
```

</LiveExample>

### Inline alert

An inline alert has no box of its own, so it sits inside a card or beside a form without competing with them.

<LiveExample>

```html
<div x-h-card>
  <div x-h-card-header>
    <div x-h-card-title>Billing address</div>
  </div>
  <div x-h-card-content class="vbox gap-4">
    <div x-h-field>
      <label x-h-label for="alert-inline-postcode">Postcode</label>
      <input x-h-input id="alert-inline-postcode" value="1000" />
    </div>
    <div x-h-alert.inline data-variant="information">
      <svg x-h-lucide role="presentation" data-lucide="info"></svg>
      <div x-h-alert-title>Deliveries outside the city take two more days</div>
    </div>
  </div>
</div>
```

</LiveExample>
