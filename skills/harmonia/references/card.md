# Card

A flexible container that organizes content into distinct sections, typically including a header, main content area, and footer. Cards provide a clear, self-contained layout for displaying related information.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 31)
- Behavior (line 35)
- Agent Notes (line 47)
  - Put a border between a clickable header or content and the parts beside it (line 49)
- Directives (line 85)
- API (line 97)
  - Attributes (line 99)
  - Modifiers (line 121)
  - Data Slots (line 129)
- Examples (line 141)
  - Action Card (line 143)
  - Login Form (line 174)
  - Action Menu (line 207)
  - Clickable Header (line 234)
  - Clickable Content (line 251)
  - Separated Header (line 270)
  - Separated Footer (line 297)
  - Separated Header and Footer (line 327)
  - Flush Content (line 365)
  - Interactive List (line 411)
- Notes (line 433)

## Usage

Use cards to group related information or actions in a visually distinct container, such as product details or summaries. Avoid overloading cards with excessive information.

## Behavior

The card itself has no padding. The header, the content and the footer do. By default, the header has left, right and top padding, the content has an all-around padding and the footer has a left, right and bottom padding.

Write the header, the content and the footer directly inside the card, where a content follows the card's corners. A flush content wrapped in another element, such as a `<form>` around the content and the footer, has square corners unless that element takes the card's corners too, with `rounded-[inherit]` or a side form such as `rounded-b-[inherit]`.

Add and remove an optional part with `x-if`, or hide it with `x-show` or the `hidden` attribute. Each of the three leaves the other parts spaced as if the part were not there. Don't hide a part with a class such as `hidden`, which can still change the spacing of the parts around it.

The card action holds one short item, such as an icon button, a button with a short label, a badge or a short value. It always stays beside the title and the description, so a wide action leaves them less room.

A header or a content written on a link or a button is clickable. It shows the pointer, a hover color, a pressed color and a focus ring. Both the header and content are a control of their own. While the part is hovered, pressed or selected, an `x-h-card-description` and an `x-h-text.muted` inside it take the color of the title. Other muted text in the part keeps its color. A clickable part draws no line and adds no space, so add `border-b` to a clickable header that has a part under it, and around a clickable content add `border-b` to the header and `border-t` to the footer. Without those lines the hover color ends right at the header's text and at the footer's buttons. A clickable part must not contain another button, link or form control, and it throws an error when it finds one. A `disabled` button part, or a link part with `aria-disabled="true"`, is dimmed and does not react to the pointer.

## Agent Notes

### Put a border between a clickable header or content and the parts beside it

A header or a content written on a link or a button fills with the hover color from edge to edge. Without a line, the color ends right at the header's text and at the footer's buttons. Add `border-b` to a header that is clickable or that sits above a clickable content, and `border-t` to a footer under a clickable content.

Wrong, the hover color touches the description and the button:

```html
<div x-h-card>
  <div x-h-card-header>
    <div x-h-card-title>Morning mist</div>
    <div x-h-card-description>Seen from the ridge</div>
  </div>
  <a x-h-card-content href="#">Fog fills the valleys at dawn and lifts by mid-morning.</a>
  <div x-h-card-footer>
    <button x-h-button>Share</button>
  </div>
</div>
```

Correct, `border-b` on the header and `border-t` on the footer:

```html
<div x-h-card>
  <div x-h-card-header class="border-b">
    <div x-h-card-title>Morning mist</div>
    <div x-h-card-description>Seen from the ridge</div>
  </div>
  <a x-h-card-content href="#">Fog fills the valleys at dawn and lifts by mid-morning.</a>
  <div x-h-card-footer class="border-t">
    <button x-h-button>Share</button>
  </div>
</div>
```

To scroll the content of a card, put `x-h-scroll-area` on the card content itself, not on an element inside it. Never give an element inside a card a radius class such as `rounded-b-xl` to match the card's corners. A card content takes them on its own, and so does the focus ring of a scroll area on it. The Agent Guidelines reference explains both rules.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-card`
- `x-h-card-header`
- `x-h-card-title`
- `x-h-card-description`
- `x-h-card-action`
- `x-h-card-content`
- `x-h-card-footer`

## API

### Attributes

#### x-h-card

| Attribute | Type     | Required | Description                                                                                                              |
| --------- | -------- | -------- | ------------------------------------------------------------------------------------------------------------------------ |
| data-type | `object` | false    | Tightens the header's and the footer's padding for a card whose flush content is a table, a list, calendar or an iframe. |

#### x-h-card-header

| Attribute    | Type    | Required | Description                                                   |
| ------------ | ------- | -------- | ------------------------------------------------------------- |
| aria-pressed | boolean | false    | On a button, `true` keeps the header in its pressed color.    |
| aria-current | boolean | false    | On a link or a button, keeps the header in its pressed color. |

#### x-h-card-content

| Attribute    | Type    | Required | Description                                                    |
| ------------ | ------- | -------- | -------------------------------------------------------------- |
| aria-pressed | boolean | false    | On a button, `true` keeps the content in its pressed color.    |
| aria-current | boolean | false    | On a link or a button, keeps the content in its pressed color. |

### Modifiers

#### x-h-card-content

| Modifier | Description                                                                                                                |
| -------- | -------------------------------------------------------------------------------------------------------------------------- |
| flush    | Removes the padding from the content, so that content like a table, a list or a calendar spans the full width of the card. |

### Data Slots

| Slot               | Element                |
| ------------------ | ---------------------- |
| `card`             | `x-h-card`             |
| `card-header`      | `x-h-card-header`      |
| `card-title`       | `x-h-card-title`       |
| `card-description` | `x-h-card-description` |
| `card-action`      | `x-h-card-action`      |
| `card-content`     | `x-h-card-content`     |
| `card-footer`      | `x-h-card-footer`      |

## Examples

### Action Card

```html
<div x-h-card>
  <div x-h-card-header>
    <div x-h-card-title>Random Bill</div>
    <div x-h-card-description>Billed to you</div>
    <div x-h-card-action>
      <div class="hbox items-start gap-1 text-positive">
        <span class="text-2xl">$256</span>
        <span class="text-sm" style="padding-top: 0.2rem">.16</span>
      </div>
    </div>
  </div>
  <div x-h-card-content class="vbox h-full gap-4">
    <textarea class="h-full" name="note-to-bill" x-h-textarea placeholder="Add note to bill"></textarea>
    <div class="flex items-center gap-2 pr-2">
      <span x-h-switch data-size="sm">
        <input type="checkbox" id="saveNoteSw" />
      </span>
      <label x-h-label for="saveNoteSw">Save note</label>
    </div>
  </div>
  <div x-h-card-footer class="hbox justify-end gap-2">
    <button x-h-button data-variant="link">Report</button>
    <button x-h-button>Reject</button>
    <button x-h-button data-variant="primary">Pay</button>
  </div>
</div>
```

### Login Form

```html
<div x-h-card class="w-full max-w-sm">
  <div x-h-card-header>
    <div x-h-card-title>Login to your account</div>
    <div x-h-card-description>Enter your email below to login to your account</div>
    <div x-h-card-action>
      <button x-h-button data-variant="link">Sign Up</button>
    </div>
  </div>
  <form x-h-card-content id="login-form" @submit.prevent>
    <div class="flex flex-col gap-6">
      <div class="grid gap-2">
        <label x-h-label for="email">Email</label>
        <input x-h-input id="email" type="email" placeholder="user@example.com" required />
      </div>
      <div class="grid gap-2">
        <div class="flex items-center">
          <label x-h-label for="password">Password</label>
          <a href="#" x-h-text.sm class="ml-auto hover:underline">Forgot your password?</a>
        </div>
        <input x-h-input id="password" type="password" required />
      </div>
    </div>
  </form>
  <div x-h-card-footer class="flex-col gap-2">
    <button x-h-button data-variant="primary" type="submit" form="login-form" class="w-full">Login</button>
    <button x-h-button class="w-full">Single sign-on</button>
  </div>
</div>
```

### Action Menu

Put two or more actions in a menu opened from an icon button, or in the footer.

```html
<div x-h-card class="w-full max-w-sm">
  <div x-h-card-header>
    <div x-h-card-title>Quarterly report</div>
    <div x-h-card-description>Shared with the finance team</div>
    <div x-h-card-action>
      <button x-h-button x-h-menu-trigger.dropdown data-variant="transparent" data-size="icon" aria-label="Report actions">
        <svg x-h-icon data-icon="ellipsis-vertical" role="presentation"></svg>
      </button>
      <ul x-h-menu data-align="bottom-end">
        <li x-h-menu-item>Rename</li>
        <li x-h-menu-item>Duplicate</li>
        <div x-h-menu-separator></div>
        <li x-h-menu-item data-variant="negative">Delete</li>
      </ul>
    </div>
  </div>
  <div x-h-card-content>
    <p class="text-sm">Revenue grew 12% over the previous quarter, led by the new subscription plans.</p>
  </div>
</div>
```

### Clickable Header

Each card holds one header, placed on a button element. `aria-pressed` marks the selected route and keeps its header in the pressed color.

```html
<div x-data="{ route: 'Ridge trail' }" role="group" aria-label="Route" class="grid w-full gap-4 sm:grid-cols-3">
  <template x-for="item in [{ name: 'Valley path', note: '4 km, easy' }, { name: 'Ridge trail', note: '9 km, moderate' }, { name: 'Summit route', note: '14 km, hard' }]" :key="item.name">
    <div x-h-card>
      <button x-h-card-header :aria-pressed="route === item.name" @click="route = item.name">
        <div x-h-card-title x-text="item.name"></div>
        <div x-h-card-description x-text="item.note"></div>
      </button>
    </div>
  </template>
</div>
```

### Clickable Content

For one click area, put everything that is clickable in the content. Here a flush link content holds the photo and the text, and the footer has `border-t`.

```html
<div x-h-card class="w-full max-w-sm">
  <a x-h-card-content.flush class="overflow-hidden" href="#clickable-content">
    <img src="/harmonia/photos/ignartonosbg-mountains.jpg" alt="Hills in the morning mist" class="aspect-video w-full object-cover" />
    <div class="vbox gap-2 px-6 py-4">
      <div x-h-text.lg>Morning mist</div>
      <p x-h-text.muted>Fog fills the valleys at dawn and lifts by mid-morning, so the view from the ridge lasts about two hours.</p>
    </div>
  </a>
  <div x-h-card-footer class="border-t">
    <button x-h-button>Share</button>
  </div>
</div>
```

### Separated Header

Add `border-b` to the header to draw a line under it. The header tightens its own bottom padding against the line.

```html
<div x-h-card class="w-full max-w-sm">
  <div x-h-card-header class="border-b">
    <div x-h-card-title>Storage</div>
    <div x-h-card-description>Across all your workspaces</div>
  </div>
  <div x-h-card-content class="vbox gap-2">
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Documents</span>
      <span x-h-text.muted class="tabular-nums">4.2 GB</span>
    </div>
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Images</span>
      <span x-h-text.muted class="tabular-nums">11.8 GB</span>
    </div>
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Backups</span>
      <span x-h-text.muted class="tabular-nums">2.1 GB</span>
    </div>
  </div>
</div>
```

### Separated Footer

Add `border-t` to the footer to draw a line above it. The footer tightens its vertical padding.

```html
<div x-h-card class="w-full max-w-sm">
  <div x-h-card-header>
    <div x-h-card-title>Storage</div>
    <div x-h-card-description>Across all your workspaces</div>
  </div>
  <div x-h-card-content class="vbox gap-2">
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Documents</span>
      <span x-h-text.muted class="tabular-nums">4.2 GB</span>
    </div>
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Images</span>
      <span x-h-text.muted class="tabular-nums">11.8 GB</span>
    </div>
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Backups</span>
      <span x-h-text.muted class="tabular-nums">2.1 GB</span>
    </div>
  </div>
  <div x-h-card-footer class="justify-end border-t">
    <button x-h-button data-variant="link">Manage storage</button>
  </div>
</div>
```

### Separated Header and Footer

Use both borders when the content between them is expected to scroll, so neither edge appears to run underneath it. Here the content is also a scroll area, so the list scrolls between the borders.

```html
<div x-h-card class="w-full max-w-sm">
  <div x-h-card-header class="border-b">
    <div x-h-card-title>Storage</div>
    <div x-h-card-description>Across all your workspaces</div>
  </div>
  <div x-h-card-content x-h-scroll-area aria-label="Storage by type" class="vbox gap-2" style="height: 5rem">
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Documents</span>
      <span x-h-text.muted class="tabular-nums">4.2 GB</span>
    </div>
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Images</span>
      <span x-h-text.muted class="tabular-nums">11.8 GB</span>
    </div>
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Backups</span>
      <span x-h-text.muted class="tabular-nums">2.1 GB</span>
    </div>
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Exports</span>
      <span x-h-text.muted class="tabular-nums">0.9 GB</span>
    </div>
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Trash</span>
      <span x-h-text.muted class="tabular-nums">0.4 GB</span>
    </div>
  </div>
  <div x-h-card-footer class="justify-end border-t">
    <button x-h-button data-variant="link">Manage storage</button>
  </div>
</div>
```

### Flush Content

Add the `flush` modifier and the `overflow-hidden` class to the content, so a table, a list, a calendar or an iframe that reaches the edges of the card gets clipped to the rounded corners. `data-type="object"` on the card brings the header and the footer closer to the object that fills it.

```html
<div x-h-card data-type="object">
  <div x-h-card-header>
    <div x-h-card-title>Recent orders</div>
    <div x-h-card-description>Your latest transactions</div>
  </div>
  <div x-h-card-content.flush class="overflow-hidden">
    <div x-h-table-container>
      <table x-h-table>
        <caption class="sr-only">
          Recent orders
        </caption>
        <thead x-h-table-header data-bordered="horizontal">
          <tr x-h-table-row>
            <th x-h-table-head scope="col">Customer</th>
            <th x-h-table-head scope="col">Status</th>
            <th x-h-table-head scope="col" class="text-right">Amount</th>
          </tr>
        </thead>
        <tbody x-h-table-body>
          <tr x-h-table-row data-hoverable="true">
            <td x-h-table-cell>Olivia Davis</td>
            <td x-h-table-cell><span x-h-badge data-variant="positive">Paid</span></td>
            <td x-h-table-cell class="text-right">$256.16</td>
          </tr>
          <tr x-h-table-row data-hoverable="true">
            <td x-h-table-cell>Noah Bennett</td>
            <td x-h-table-cell><span x-h-badge data-variant="warning">Pending</span></td>
            <td x-h-table-cell class="text-right">$1,024.00</td>
          </tr>
          <tr x-h-table-row data-hoverable="true">
            <td x-h-table-cell>Mia Fletcher</td>
            <td x-h-table-cell><span x-h-badge data-variant="negative">Refunded</span></td>
            <td x-h-table-cell class="text-right">$64.90</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</div>
```

### Interactive List

```html
<div x-h-card data-type="object" x-data="{ selected: 'Design' }">
  <div x-h-card-header class="border-b">
    <div x-h-card-title>Workspaces</div>
    <div x-h-card-description>Pick the one to open on start</div>
  </div>
  <div x-h-card-content.flush class="overflow-hidden">
    <ul x-h-list>
      <template x-for="name in ['Design', 'Engineering', 'Marketing']" :key="name">
        <li x-h-list-item>
          <button x-h-list-item-button :aria-current="selected === name" @click="selected = name" x-text="name"></button>
        </li>
      </template>
    </ul>
  </div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/card.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
