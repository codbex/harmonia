# Fade

A directive that fades the edges of a scrolling area to show that there is more content to scroll to. A select list, a menu, a picker or a popover opened from inside the area is drawn over the fade and is not cut off at the area's edge.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 22)
- Behavior (line 26)
- Directive (line 34)
- API (line 38)
  - Attributes (line 40)
  - CSS Variables (line 48)
- Accessibility (line 55)
- Examples (line 59)
  - Vertical (line 61)
  - Horizontal (line 92)
  - Custom surface and size (line 108)
- Notes (line 124)

## Usage

Use a fade on a scrolling area whose scrollbar is hidden or easy to miss, such as a dialog body, a side panel or a row of filters. Use it instead of a mask whenever the area holds a select, a menu, a picker or a popover, since a mask hides the part of them that reaches past the area's edge. A mask is the right choice for fading an element together with its own background, such as an image.

## Behavior

Each edge fades only while there is more content beyond it, so a fade appears and disappears as the area scrolls. Content under a fade stays clickable.

The fade is painted in the color of the surface behind the area. That is the page background by default, and the component's own background inside a card, a sidebar, a popover, a dialog, a sheet, a toolbar or a tab bar. On any other background, set `--fade-color` to that background, as the custom surface example shows.

The area must be a block or a flex column to fade vertically, and a flex row to fade horizontally. A grid, a reversed flex direction and items spread with `justify-between`, `justify-around` or `justify-evenly` are not supported on the area itself, so put such a layout in an element inside the area. The fade is drawn with the area's `::before` and `::after` pseudo-elements, so the area cannot use them for anything else.

## Directive

- `x-h-fade`

## API

### Attributes

#### x-h-fade

| Attribute        | Values                      | Required | Description                                                |
| ---------------- | --------------------------- | -------- | ---------------------------------------------------------- |
| data-orientation | `vertical`<br/>`horizontal` | false    | The direction the area scrolls in. Defaults to `vertical`. |

### CSS Variables

| Variable     | Default             | Description                                                                                     |
| ------------ | ------------------- | ----------------------------------------------------------------------------------------------- |
| --fade-color | `var(--background)` | The color each edge fades into. Set it on the area or an ancestor with a background of its own. |
| --fade-size  | `1rem`              | The length of each fade. Set it on the area.                                                    |

## Accessibility

An element that scrolls through a class of its own cannot be scrolled from the keyboard in every browser. Put the fade on a scroll area, which is a tab stop while it scrolls, and give the area a name, as the examples do.

## Examples

### Vertical

The content of the card is also a scroll area. It fades at the bottom while more of it lies below, and at the top once scrolled. The list of the select opens over the faded edge.

```html
<div x-h-card class="w-full max-w-sm" x-data="{ fruit: '' }">
  <div x-h-card-header>
    <h3 x-h-card-title>Delivery report</h3>
  </div>
  <div x-h-card-content x-h-scroll-area x-h-fade aria-label="Delivery report" class="vbox gap-4" style="height: 11rem">
    <div x-h-field>
      <label x-h-label for="fadeFruit">Missing fruit</label>
      <div x-h-select>
        <input x-h-select-input data-id="fadeFruit" placeholder="Select a fruit" x-model="fruit" />
        <div x-h-select-content>
          <div x-h-select-list>
            <div x-h-select-option="'Apple'" data-value="apple"></div>
            <div x-h-select-option="'Banana'" data-value="banana"></div>
            <div x-h-select-option="'Grapes'" data-value="grapes"></div>
            <div x-h-select-option="'Mango'" data-value="mango"></div>
          </div>
        </div>
      </div>
    </div>
    <p class="text-sm">The box arrived on time, but one of the ordered fruits was not inside.</p>
    <p class="text-sm">The rest of the order was complete and in good condition.</p>
    <p class="text-sm">A replacement can be sent with the next delivery or refunded.</p>
  </div>
</div>
```

### Horizontal

With `data-orientation="horizontal"`, a row that scrolls sideways fades its left and right edges. On a scroll area the same attribute also keeps the area from scrolling up and down. The padding of the row leaves room for the focus ring of its buttons, which the scrolling row would cut off otherwise.

```html
<div x-h-scroll-area x-h-fade data-orientation="horizontal" aria-label="Fruit filters" class="hbox w-full max-w-sm scrollbar-none gap-2 p-1">
  <button x-h-button data-variant="outline" class="shrink-0">All fruit</button>
  <button x-h-button data-variant="outline" class="shrink-0">Apples</button>
  <button x-h-button data-variant="outline" class="shrink-0">Bananas</button>
  <button x-h-button data-variant="outline" class="shrink-0">Citrus</button>
  <button x-h-button data-variant="outline" class="shrink-0">Berries</button>
  <button x-h-button data-variant="outline" class="shrink-0">Stone fruit</button>
  <button x-h-button data-variant="outline" class="shrink-0">Tropical</button>
</div>
```

### Custom surface and size

This area has a background of its own, `bg-muted`, so it sets `--fade-color` to `var(--muted)` and its edges fade into that background. It also lengthens its fades to 2rem with `--fade-size`. It holds only text, and since it is a scroll area the keyboard can still reach and scroll it in every browser.

```html
<div x-h-scroll-area x-h-fade aria-label="Fruit deliveries this week" class="vbox w-full max-w-sm gap-1 rounded-md bg-muted p-4 text-sm" style="height: 6rem; --fade-size: 2rem; --fade-color: var(--muted)">
  <p>Monday: apples and pears.</p>
  <p>Tuesday: bananas.</p>
  <p>Wednesday: grapes and plums.</p>
  <p>Thursday: oranges.</p>
  <p>Friday: mangoes and kiwis.</p>
</div>
```

Full docs: https://www.codbex.com/harmonia/utilities/fade.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
