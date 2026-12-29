# Scroll Area

A directive that makes an element scroll the content you put in it, and that the keyboard can reach and scroll in every browser.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 25)
- Behavior (line 29)
- Agent Notes (line 35)
  - Scroll content of your own with `x-h-scroll-area` (line 37)
- Directive (line 46)
- API (line 50)
  - Attributes (line 52)
- Keyboard Handling (line 60)
- Accessibility (line 64)
- Examples (line 70)
  - Vertical (line 72)
  - Horizontal (line 93)
  - Inside a card (line 132)
  - With a fade (line 174)
- Notes (line 193)

## Usage

Use a scroll area for content of your own that is taller or wider than the room it gets, such as a list of messages, a long text or a row of cards. A popover, the content of a dialog, a sidebar or an expansion panel and the container of a table scroll on their own and can be reached from the keyboard, so they do not need a scroll area. You can also add a fade to a scroll area whose scrollbar is hidden or easy to miss, to show that there is more to scroll to.

## Behavior

By default the area scrolls in whichever direction its content overflows. Its size comes from your layout. Give it a height or a maximum height, or let it take the room left in a column, and its content scrolls once it no longer fits.

To scroll a part of a component that does not scroll on its own, such as a card content, put the area on that part, not on an element inside it. The part keeps its own `data-slot`, since the area sets none, and on a card content the area's focus ring follows the card's corners. The card example puts the area on a card content.

## Agent Notes

### Scroll content of your own with `x-h-scroll-area`

An element that scrolls through an `overflow-*` class or a style of its own cannot be reached with `Tab` in every browser, and inside a dialog or a sheet it can keep `Tab` from the controls after it. Parts that already scroll, such as `x-h-dialog-content`, `x-h-sidebar-content`, `x-h-popover` and `x-h-table-container`, need no scroll area.

- Wrong: `<div class="overflow-y-auto" style="height: 12rem">`
- Correct: `<div x-h-scroll-area aria-label="Messages" style="height: 12rem">`

Put `x-h-scroll-area` on a card content that scrolls, not on an element inside it, and never give an element inside a card a radius class to match the card's corners. The Agent Guidelines reference shows the wrong and the correct form.

## Directive

- `x-h-scroll-area`

## API

### Attributes

#### x-h-scroll-area

| Attribute        | Type                         | Required | Description                                                                                                                                       |
| ---------------- | ---------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-orientation | `horizontal`<br />`vertical` | false    | The only direction the area scrolls in. Content that overflows in the other direction is cut off. Without it the area scrolls in both directions. |

## Keyboard Handling

While the area can scroll, `Tab` moves focus to it, ahead of the controls inside it, and the arrow keys scroll it. An area with nothing to scroll is not a tab stop.

## Accessibility

A scroll area on a `div` has the `group` role. A `role` you set on it is kept, and so is the role of a component on the same element, such as the list of an `x-h-tile-group`. Any other element, such as a list or a `main` element, keeps its own role. Name an area that scrolls with `aria-label`, or with `aria-labelledby` and the `id` of its heading, so a screen reader says what the focused area holds.

A dialog or a sheet never opens with focus on a scroll area, and `Tab` passes through an area inside one in the order of the page.

## Examples

### Vertical

An area with a fixed height scrolls the list inside it. With `data-orientation="vertical"` it scrolls only up and down. The border and the rounded corners are classes on the area, and the focus ring follows them.

```html
<div x-h-scroll-area data-orientation="vertical" aria-label="Departures from Harbor Street" class="w-full max-w-xs rounded-md border" style="height: 12rem">
  <ul x-h-list>
    <li x-h-list-item>06:40 Line 4 to Old Town</li>
    <li x-h-list-item>06:55 Line 11 to University</li>
    <li x-h-list-item>07:10 Line 4 to Old Town</li>
    <li x-h-list-item>07:20 Line 7 to Riverside</li>
    <li x-h-list-item>07:25 Line 11 to University</li>
    <li x-h-list-item>07:40 Line 4 to Old Town</li>
    <li x-h-list-item>07:50 Line 7 to Riverside</li>
    <li x-h-list-item>07:55 Line 11 to University</li>
    <li x-h-list-item>08:10 Line 4 to Old Town</li>
    <li x-h-list-item>08:20 Line 7 to Riverside</li>
  </ul>
</div>
```

### Horizontal

A row of items that do not shrink is wider than the area. With `data-orientation="horizontal"` the area scrolls only sideways.

```html
<div x-h-scroll-area data-orientation="horizontal" aria-label="Lunch menu of the week" class="hbox w-full max-w-md gap-4 p-1 pb-3">
  <div x-h-card class="shrink-0" style="width: 11rem">
    <div x-h-card-header>
      <div x-h-card-title>Monday</div>
      <div x-h-card-description>Lentil soup with flatbread</div>
    </div>
  </div>
  <div x-h-card class="shrink-0" style="width: 11rem">
    <div x-h-card-header>
      <div x-h-card-title>Tuesday</div>
      <div x-h-card-description>Baked aubergine and rice</div>
    </div>
  </div>
  <div x-h-card class="shrink-0" style="width: 11rem">
    <div x-h-card-header>
      <div x-h-card-title>Wednesday</div>
      <div x-h-card-description>Mushroom risotto</div>
    </div>
  </div>
  <div x-h-card class="shrink-0" style="width: 11rem">
    <div x-h-card-header>
      <div x-h-card-title>Thursday</div>
      <div x-h-card-description>Chickpea curry with naan</div>
    </div>
  </div>
  <div x-h-card class="shrink-0" style="width: 11rem">
    <div x-h-card-header>
      <div x-h-card-title>Friday</div>
      <div x-h-card-description>Potato gratin and salad</div>
    </div>
  </div>
</div>
```

### Inside a card

To scroll the content of a card, put the area on the card content. The content keeps its padding, and the header and the footer stay in place while the entries scroll between them.

```html
<div x-h-card class="w-full max-w-sm">
  <div x-h-card-header class="border-b">
    <div x-h-card-title id="signInsTitle">Sign-in history</div>
    <div x-h-card-description>The last sign-ins to your account</div>
  </div>
  <div x-h-card-content x-h-scroll-area aria-labelledby="signInsTitle" class="vbox gap-2" style="height: 8rem">
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Today, 09:12</span>
      <span x-h-text.muted>Lisbon</span>
    </div>
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Yesterday, 18:47</span>
      <span x-h-text.muted>Lisbon</span>
    </div>
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Monday, 08:30</span>
      <span x-h-text.muted>Porto</span>
    </div>
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Sunday, 21:05</span>
      <span x-h-text.muted>Lisbon</span>
    </div>
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Saturday, 11:18</span>
      <span x-h-text.muted>Madrid</span>
    </div>
    <div class="flex items-center justify-between">
      <span x-h-text.sm>Friday, 07:56</span>
      <span x-h-text.muted>Lisbon</span>
    </div>
  </div>
  <div x-h-card-footer class="justify-end border-t">
    <button x-h-button data-variant="link">Sign out everywhere</button>
  </div>
</div>
```

### With a fade

With a fade on the same element, each edge fades while more of the text lies beyond it. Here the scrollbar is hidden with `scrollbar-none`, so the fade is what shows that the area scrolls.

```html
<div x-h-scroll-area x-h-fade aria-label="House rules" class="vbox w-full max-w-xs scrollbar-none gap-2 rounded-md border p-4 text-sm" style="height: 9rem">
  <p>Quiet hours run from ten to seven.</p>
  <p>Book the laundry room at its door.</p>
  <p>Bicycles go in the shed.</p>
  <p>Glass is collected on Tuesdays.</p>
  <p>The roof terrace is shared.</p>
  <p>Guests park in the green spaces.</p>
  <p>Report a leak to the caretaker.</p>
  <p>Keep the front door closed at night.</p>
</div>
```

Full docs: https://www.codbex.com/harmonia/utilities/scroll-area.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
