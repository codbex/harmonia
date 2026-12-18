# Alert

Communicates important information to the user about a situation or task that requires attention. Alerts can be used to highlight status changes or show critical messages.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 33)
- Behavior (line 37)
- Directives (line 41)
- API (line 50)
  - Attributes (line 52)
  - Modifiers (line 67)
  - Data Slots (line 78)
- Accessibility (line 87)
- Examples (line 91)
  - Alert with icon, title and actions (line 93)
  - Alert with icon, title and description (line 109)
  - Actions under the text (line 119)
  - Actions under and next to the text (line 135)
  - Description with bold text and a link (line 156)
  - Information variant (line 168)
  - Warning variant (line 178)
  - Negative variant (line 188)
  - Positive variant (line 198)
  - Pronounced alert (line 208)
  - Strip alert (line 227)
  - Inline alert (line 246)
  - Alert with a margin (line 268)
- Notes (line 285)

## Usage

Use alerts to surface timely or important information that impacts the user’s current context. Avoid overusing alerts for non-critical content, as this can reduce their effectiveness. An alert is part of the page layout and stays where it is placed. For a message that appears over the page, such as the result of an action, use Notifications instead.

## Behavior

An alert fills the width of the element it is placed in. A width class on the alert, such as `w-auto` or `w-1/2`, sets a different width, and a width class for larger screens only, such as `md:w-1/2`, keeps the full width on smaller screens. The title stays on one line and is cut off with an ellipsis when it is too long.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-alert`
- `x-h-alert-title`
- `x-h-alert-description`
- `x-h-alert-actions`

## API

### Attributes

#### x-h-alert

| Attribute    | Type                                                                           | Required | Description                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------ | -------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| data-variant | `positive`<br />`negative`<br />`warning`<br />`information`                   | false    | Semantic color state                                                                                                                          |
| data-border  | `left`<br />`right`<br />`top`<br />`bottom`<br />`horizontal`<br />`vertical` | false    | Which edges get a border. `horizontal` is the top and bottom edges, `vertical` the left and right ones. Works only with the `strip` modifier. |

#### x-h-alert-actions

| Attribute     | Type                    | Required | Description                                                                                                                                       |
| ------------- | ----------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-position | `default`<br />`bottom` | false    | `bottom` puts the actions on a row of their own instead of beside the title. Place the actions after the description to show them under the text. |

### Modifiers

#### x-h-alert

| Modifier        | Description                                                                                                                                                       |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| pronounced      | Gives the alert a light background and a border in the variant color, and keeps the rounded corners of the regular alert.                                         |
| strip           | Shows the alert as a flat banner with square corners and a light background in the variant color, with a border only on the edges chosen with `data-border`.      |
| inline          | Removes the border, the rounded corners, the padding and the background, so only the icon and the text remain and the alert fits inside a card or next to a form. |
| <s>floating</s> | Deprecated. Will be removed in the next major version.                                                                                                            |

### Data Slots

| Slot                | Element                 |
| ------------------- | ----------------------- |
| `alert`             | `x-h-alert`             |
| `alert-title`       | `x-h-alert-title`       |
| `alert-description` | `x-h-alert-description` |
| `alert-actions`     | `x-h-alert-actions`     |

## Accessibility

Screen readers read out an alert that is added to the page or shown later right away, interrupting what the user is doing. For a message that does not need that, such as a notice that stays on the page, set `role="note"` on the alert, as the first strip alert below does.

## Examples

### Alert with icon, title and actions

Next to the title, use icon buttons or a button with one short word, such as OK. Longer buttons squeeze the title and the description, so place them under the text with `data-position="bottom"`.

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

### Actions under the text

With `data-position="bottom"` the actions get a row of their own, where buttons with longer text fit. The actions are shown where they are written, so write them after the description to place them under the text.

```html
<div x-h-alert data-variant="information">
  <svg x-h-lucide role="presentation" data-lucide="mail"></svg>
  <div x-h-alert-title>Verify your email address</div>
  <div x-h-alert-description>We sent a link to the address on your account. Open it to keep receiving booking confirmations.</div>
  <div x-h-alert-actions data-position="bottom" class="hbox gap-2">
    <button x-h-button data-size="sm" data-variant="primary">Verify now</button>
    <button x-h-button data-size="sm" data-variant="outline">Later</button>
  </div>
</div>
```

### Actions under and next to the text

An alert can hold two groups of actions, such as a close button beside the title and buttons that act on the message under the text.

```html
<div x-h-alert data-variant="information">
  <svg x-h-lucide role="presentation" data-lucide="mail"></svg>
  <div x-h-alert-title>Verify your email address</div>
  <div x-h-alert-description>We sent a link to the address on your account. Open it to keep receiving booking confirmations.</div>
  <div x-h-alert-actions>
    <button x-h-button data-size="icon-sm" data-variant="outline" aria-label="Close">
      <svg x-h-icon data-icon="close" role="presentation"></svg>
    </button>
  </div>
  <div x-h-alert-actions data-position="bottom" class="hbox gap-2">
    <button x-h-button data-size="sm" data-variant="primary">Verify now</button>
    <button x-h-button data-size="sm" data-variant="outline">Later</button>
  </div>
</div>
```

### Description with bold text and a link

The description wraps like a normal paragraph, so bold text and links stay inside the sentence.

```html
<div x-h-alert data-variant="warning">
  <svg x-h-lucide role="presentation" data-lucide="clock"></svg>
  <div x-h-alert-title>Your payment is on hold</div>
  <div x-h-alert-description>Pay within <strong>15 minutes</strong> or your cart will be emptied. <a href="#">See terms and conditions</a>.</div>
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

### Pronounced alert

Use a pronounced alert for a message that must stand out from the content around it.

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

### Strip alert

A strip alert works as a banner across the top of a page or a section.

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

### Inline alert

An inline alert has no frame of its own, so it fits inside a card or next to a form without looking like a second card.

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

### Alert with a margin

A margin on an alert, such as `ml-4`, needs `w-auto` as well. Without it the alert keeps the full width and the margin pushes it past the edge of the element it is placed in.

```html
<div class="vbox gap-4">
  <h3 class="ml-4 text-lg font-semibold">Checkout</h3>
  <div x-h-alert data-variant="warning" class="ml-4 w-auto">
    <svg x-h-lucide role="presentation" data-lucide="clock"></svg>
    <div x-h-alert-title>Payment pending</div>
    <div x-h-alert-description>Pay within 15 minutes or your cart will be emptied.</div>
  </div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/alert.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
