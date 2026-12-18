# Responsive

A behavior-only directive that adds or removes classes based on the element's **own** width. Unlike Tailwind's viewport prefixes (`md:`, `lg:`), which react to the size of the viewport, responsive reacts to the size of the element itself, so a component can adapt to the space it is actually given (a narrow sidebar, a resized panel, a grid cell) without every combination needing a prefixed class in the bundle.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 21)
- Behavior (line 25)
- Directive (line 29)
- API (line 33)
  - Arguments (line 35)
  - Modifiers (line 47)
- Examples (line 53)
  - Row vs column (line 55)
  - Hiding content in tight spaces (line 79)
  - Reacting with a callback (line 103)
- Notes (line 126)

## Usage

Use it to change an element by its own width rather than the width of the screen, for example a card that changes layout inside a narrow column. To react to the width of the screen, use the Breakpoint Listener.

## Behavior

The element's width is watched as it grows or shrinks. While it satisfies a condition, that condition's classes are applied, and they are removed when it no longer does. Only the listed classes are touched. Conditions are independent, so more than one can match at the same time and all of their classes apply.

## Directive

- `x-h-responsive`

## API

### Arguments

| Attribute    | Type                                         | Required | Description                                                                        |
| ------------ | -------------------------------------------- | -------- | ---------------------------------------------------------------------------------- |
| `expression` | `Array<{ op, width, classes?, callback? }>`  | true     | The list of width conditions. Each entry describes how to react at a given width.  |
| `op`         | `'>='` \| `'>'` \| `'<'` \| `'<='` \| `'=='` | true     | How the element's width is compared against `width`. `>` and `<` are strict.       |
| `width`      | number                                       | true     | The breakpoint in pixels. Must be a number.                                        |
| `classes`    | string[]                                     | false    | The classes to apply while the condition matches.                                  |
| `callback`   | function                                     | false    | Called with a boolean when the condition's match state changes, and once on mount. |

Each condition must have at least one of `classes` or `callback`.

### Modifiers

| Modifier | Description                                                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `parent` | Measure the width of the element's parent instead of the element itself. Use it when a toggled class collapses the element's own box (`hidden`). |

## Examples

### Row vs column

Below a width of 400px the container stacks its items vertically with a larger gap. At or above 400px it lays them out in a row. Drag the slider to resize the container and watch the layout switch.

```html
<div x-data="{ w: 500 }" class="vbox gap-4">
  <div x-h-range x-model.number="w" data-min="200" data-max="600" data-label="Width">
    <input type="text" name="volume" />
  </div>
  <div
    class="rounded-md border p-4"
    :style="`width: ${w}px;`"
    x-h-responsive="[
      { op: '>=', width: 400, classes: ['hbox', 'gap-2'] },
      { op: '<',  width: 400, classes: ['vbox', 'gap-1'] }
    ]"
  >
    <button x-h-button data-variant="primary">Save</button>
    <button x-h-button data-variant="outline">Cancel</button>
    <button x-h-button data-variant="transparent">Reset</button>
  </div>
</div>
```

### Hiding content in tight spaces

A heading grows as more room becomes available and disappears entirely once the container gets too narrow. Because `hidden` collapses the heading's own box, the `parent` modifier is used so the container's width keeps driving the conditions and the heading reappears when there is room again.

```html
<div x-data="{ w: 500 }" class="vbox gap-4">
  <div x-h-range x-model.number="w" data-min="200" data-max="600" data-label="Width">
    <input type="text" name="volume" />
  </div>
  <div class="rounded-md border p-4" :style="`width: ${w}px;`">
    <span
      class="text-base"
      x-h-responsive.parent="[
        { op: '>=', width: 480, classes: ['text-xl'] },
        { op: '<',  width: 320, classes: ['hidden'] }
      ]"
    >
      Dashboard overview
    </span>
  </div>
  <p class="text-sm">The heading grows past 480px and disappears entirely below 320px.</p>
</div>
```

### Reacting with a callback

Instead of toggling classes, a condition can run a `callback` when its match state changes. Here the callback records whether the container is wide, so the label below reflects the current layout without needing a class for it. It updates once on load and once each time the 400px breakpoint is crossed.

```html
<div x-data="{ w: 500, wide: true }" class="vbox gap-4">
  <div x-h-range x-model.number="w" data-min="200" data-max="600" data-label="Width">
    <input type="text" name="volume" />
  </div>
  <div
    class="rounded-md border p-4"
    :style="`width: ${w}px;`"
    x-h-responsive="[
      { op: '>=', width: 400, callback: (matched) => wide = matched }
    ]"
  >
    <span x-text="wide ? 'Wide layout' : 'Narrow layout'"></span>
  </div>
</div>
```

Full docs: https://www.codbex.com/harmonia/utilities/responsive.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
