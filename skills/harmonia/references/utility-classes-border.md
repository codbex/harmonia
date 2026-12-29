# Border

Classes for adding a border or border radius to an element.

## Contents

- Border (line 20)
  - Class names (line 22)
  - Examples (line 40)
- Divide (line 69)
  - Class names (line 73)
  - Examples (line 88)
- Ring (line 132)
  - Class names (line 136)
  - Examples (line 145)
- Border Radius (line 160)
  - Class names (line 162)
  - Examples (line 184)

## Border

### Class names

| Class          | Description                                              |
| -------------- | -------------------------------------------------------- |
| box-border     | `box-sizing: border-box`                                 |
| border         | Border on all 4 sides, 1px.                              |
| border-0       | No border.                                               |
| border-`2..12` | Border width from 2 to 12px. `border-width: <number>px;` |
| border-x       | Left and right side border.                              |
| border-y       | Top and bottom side border.                              |
| border-t       | Top border.                                              |
| border-r       | Right border.                                            |
| border-b       | Bottom border.                                           |
| border-l       | Left border.                                             |
| border-solid   | Solid line border.                                       |
| border-dotted  | Dotted line border.                                      |
| border-dashed  | Dashed line border.                                      |

### Examples

#### Border Side

```html
<div class="grid grid-cols-3 gap-5">
  <div class="border text-center">Border</div>
  <div class="border-x text-center">Left & Right</div>
  <div class="border-y text-center">Top & Bottom</div>
  <div class="border-l text-center">Left</div>
  <div class="border-t text-center">Top</div>
  <div class="border-b text-center">Bottom</div>
  <div class="border-r text-center">Right</div>
</div>
```

#### Border Size

```html
<div class="grid grid-cols-3 gap-5 md:grid-cols-6">
  <div class="border text-center">border</div>
  <div class="border-2 text-center">border-2</div>
  <div class="border-4 text-center">border-4</div>
  <div class="border-6 text-center">border-6</div>
  <div class="border-8 text-center">border-8</div>
  <div class="border-12 text-center">border-12</div>
</div>
```

## Divide

Adds a border between child elements by applying a border to all children except the last one.

### Class names

| Class                   | Description                                                                    |
| ----------------------- | ------------------------------------------------------------------------------ |
| divide-x                | Vertical dividers between horizontally stacked children (border on left side). |
| divide-y                | Horizontal dividers between vertically stacked children (border on top side).  |
| divide-x-reverse        | Adjusts `divide-x` for reversed flex row direction (`flex-row-reverse`).       |
| divide-y-reverse        | Adjusts `divide-y` for reversed flex column direction (`flex-col-reverse`).    |
| divide-x-0 / divide-y-0 | Removes the divider width.                                                     |
| divide-x-`2..12`        | Sets the horizontal divider width from 2 to 12px.                              |
| divide-y-`2..12`        | Sets the vertical divider width from 2 to 12px.                                |
| divide-solid            | Solid divider line style.                                                      |
| divide-dashed           | Dashed divider line style.                                                     |
| divide-dotted           | Dotted divider line style.                                                     |

### Examples

#### Divide X

```html
<div class="flex divide-x">
  <div class="px-4 text-center">First</div>
  <div class="px-4 text-center">Second</div>
  <div class="px-4 text-center">Third</div>
</div>
```

#### Divide Y

```html
<div class="flex flex-col divide-y">
  <div class="py-2 text-center">First</div>
  <div class="py-2 text-center">Second</div>
  <div class="py-2 text-center">Third</div>
</div>
```

#### Divide Style

```html
<div class="hbox gap-4">
  <div class="vbox divide-y divide-solid">
    <div class="px-4">Solid</div>
    <div class="px-4">Solid</div>
    <div class="px-4">Solid</div>
  </div>
  <div class="vbox divide-y-2 divide-dashed">
    <div class="px-4">Dashed</div>
    <div class="px-4">Dashed</div>
    <div class="px-4">Dashed</div>
  </div>
  <div class="vbox divide-y-2 divide-dotted">
    <div class="px-4">Dotted</div>
    <div class="px-4">Dotted</div>
    <div class="px-4">Dotted</div>
  </div>
</div>
```

## Ring

Draws a solid ring outside the element's border. The ring takes no space in the layout, follows the border radius and has the element's text color.

### Class names

| Class  | Description |
| ------ | ----------- |
| ring-0 | No ring.    |
| ring-1 | 1px ring.   |
| ring-2 | 2px ring.   |
| ring-4 | 4px ring.   |

### Examples

#### Ring Width

```html
<div class="grid grid-cols-2 gap-5 md:grid-cols-4">
  <div class="rounded-md p-3 text-center text-sm ring-1">ring-1</div>
  <div class="rounded-md p-3 text-center text-sm ring-2">ring-2</div>
  <div class="rounded-md p-3 text-center text-sm ring-4">ring-4</div>
  <div class="rounded-md p-3 text-center text-sm text-primary ring-2">text-primary</div>
</div>
```

---

## Border Radius

### Class names

| Class               | Description                                                            | `!` support |
| ------------------- | ---------------------------------------------------------------------- | ----------- |
| rounded-`size`      | Border radius on all 4 corners.                                        | No          |
| rounded-none        | Removes border radius on all 4 corners.                                | Yes         |
| rounded-control     | Applies the same border radius as the one found on buttons and inputs. | No          |
| max-sm:rounded-none | Removes border radius on viewports narrower than `sm`.                 | No          |
| max-md:rounded-none | Removes border radius on viewports narrower than `md`.                 | No          |
| max-lg:rounded-none | Removes border radius on viewports narrower than `lg`.                 | No          |
| max-xl:rounded-none | Removes border radius on viewports narrower than `xl`.                 | No          |
| rounded-t-`size`    | Border radius on the top-left and top-right corners.                   | No          |
| rounded-b-`size`    | Border radius on the bottom-left and bottom-right corners.             | No          |
| rounded-s-`size`    | Border radius on the start side (top-left and bottom-left in LTR).     | No          |
| rounded-e-`size`    | Border radius on the end side (top-right and bottom-right in LTR).     | No          |
| rounded-tl-`size`   | Border radius on the top-left corner only.                             | No          |
| rounded-tr-`size`   | Border radius on the top-right corner only.                            | No          |
| rounded-bl-`size`   | Border radius on the bottom-left corner only.                          | No          |
| rounded-br-`size`   | Border radius on the bottom-right corner only.                         | No          |

Available sizes: `xs`, `sm`, `md`, `lg`, `xl`, `2xl`, `3xl`, `4xl`, `none`, `full`, `[inherit]`. The `[inherit]` size takes the radius of the parent element.

### Examples

#### Border Radius Size

```html
<div class="grid grid-cols-3 gap-5 md:grid-cols-5">
  <div class="rounded-none border p-3 text-center text-sm">none</div>
  <div class="rounded-xs border p-3 text-center text-sm">xs</div>
  <div class="rounded-sm border p-3 text-center text-sm">sm</div>
  <div class="rounded-md border p-3 text-center text-sm">md</div>
  <div class="rounded-lg border p-3 text-center text-sm">lg</div>
  <div class="rounded-xl border p-3 text-center text-sm">xl</div>
  <div class="rounded-2xl border p-3 text-center text-sm">2xl</div>
  <div class="rounded-3xl border p-3 text-center text-sm">3xl</div>
  <div class="rounded-4xl border p-3 text-center text-sm">4xl</div>
  <div class="rounded-full border p-3 text-center text-sm">full</div>
</div>
```

#### Border Radius Side

```html
<div class="grid grid-cols-2 gap-5 md:grid-cols-4">
  <div class="rounded-xl border p-3 text-center text-sm">rounded-xl</div>
  <div class="rounded-t-xl border p-3 text-center text-sm">rounded-t-xl</div>
  <div class="rounded-b-xl border p-3 text-center text-sm">rounded-b-xl</div>
  <div class="rounded-s-xl border p-3 text-center text-sm">rounded-s-xl</div>
  <div class="rounded-e-xl border p-3 text-center text-sm">rounded-e-xl</div>
  <div class="rounded-tl-xl border p-3 text-center text-sm">rounded-tl-xl</div>
  <div class="rounded-tr-xl border p-3 text-center text-sm">rounded-tr-xl</div>
  <div class="rounded-bl-xl border p-3 text-center text-sm">rounded-bl-xl</div>
  <div class="rounded-br-xl border p-3 text-center text-sm">rounded-br-xl</div>
</div>
```

#### Border Radius Inherited

A child that reaches the edge of its parent takes the parent's corners with `[inherit]`, so it follows them when they change.

```html
<div class="vbox w-full max-w-xs rounded-xl border">
  <div class="rounded-t-[inherit] bg-muted p-3 text-sm">rounded-t-[inherit]</div>
  <div class="p-3 text-sm">The top strip takes the corners of the box around it.</div>
</div>
```

Full docs: https://www.codbex.com/harmonia/utility-classes/border.html
