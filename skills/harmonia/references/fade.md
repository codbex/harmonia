# Fade

A behavior-only directive that fades the edges of a scrolling area to show that there is more content to scroll to. A list, menu, picker or popover opened from inside the area is never covered by the fade.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Usage

Use a fade on a scrolling area whose scrollbar is hidden or easy to miss, such as a dialog body, a side panel or a row of filters (especially on one that holds a select, a menu, a picker or a popover). To fade an element's own background or an image instead, use the mask utilities.

## Behavior

Each edge fades only while there is more content beyond it, so a fade appears and disappears as the area scrolls. Content under a fade stays clickable.

The fade paints the edge in the color of the surface behind the area. Cards, sidebars, popovers, dialogs, sheets, toolbars and tab bars provide their own background color, and anywhere else the page background is used. A container with a background of its own sets the color itself, as the custom surface example shows.

A fade works on an area that scrolls vertically as a block or a flex column, or horizontally as a flex row. A grid is not supported. The fade is drawn with the area's `::before` and `::after` pseudo-elements , so the area cannot use them for anything else.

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

## Examples

### Vertical

The body of the card scrolls and fades at the bottom while more of it lies below, and at the top once scrolled. The list of the select opens over the faded edge.

```html
<div x-h-card class="w-full max-w-sm" x-data="{ fruit: '' }">
  <div x-h-card-header>
    <h3 x-h-card-title>Delivery report</h3>
  </div>
  <div x-h-card-content x-h-fade class="vbox gap-4 overflow-y-auto" style="height: 11rem">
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

A row that scrolls sideways fades its left and right edges.

```html
<div x-h-fade data-orientation="horizontal" class="hbox w-full max-w-sm scrollbar-none gap-2 overflow-x-auto">
  <button x-h-button data-variant="outline" class="shrink-0">All fruit</button>
  <button x-h-button data-variant="outline" class="shrink-0">Apples</button>
  <button x-h-button data-variant="outline" class="shrink-0">Bananas</button>
  <button x-h-button data-variant="outline" class="shrink-0">Citrus</button>
  <button x-h-button data-variant="outline" class="shrink-0">Berries</button>
  <button x-h-button data-variant="outline" class="shrink-0">Stone fruit</button>
  <button x-h-button data-variant="outline" class="shrink-0">Tropical</button>
</div>
```

### Custom surface

A container with a background of its own sets `--fade-color` to that background, here `var(--muted)`, so the edges fade into it.

```html
<div x-h-fade class="vbox w-full max-w-sm gap-1 overflow-y-auto rounded-md bg-muted p-4 text-sm" style="height: 6rem; --fade-size: 2rem; --fade-color: var(--muted)">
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
