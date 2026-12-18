# Flex Layout

Lays out items in a row or a column with flexbox, the Harmonia-only `hbox` and `vbox` included.

## Contents

- Class names (line 23)
  - Horizontal & Vertical Boxes (line 25)
  - Flex (line 32)
- Examples (line 53)
  - Horizontal box (line 55)
  - Vertical box (line 65)
  - Horizontal flex (line 75)
  - Reverse horizontal flex (line 85)
  - Vertical flex (line 95)
  - Reverse vertical flex (line 105)
  - Flex wrap (line 115)
  - Flex 1 (line 146)
  - Flex Auto (line 155)
  - Flex none (line 164)
  - Prevent shrinking (line 173)

## Class names

### Horizontal & Vertical Boxes

| Class | Description                    |
| ----- | ------------------------------ |
| vbox  | Combination of `flex flex-col` |
| hbox  | Combination of `flex flex-row` |

### Flex

| Class            | Description                                                                     |
| ---------------- | ------------------------------------------------------------------------------- |
| flex             | `display: flex;`                                                                |
| flex-row         | Horizontal flex.                                                                |
| flex-col         | Vertical flex.                                                                  |
| flex-row-reverse | Reverse order horizontal flex.                                                  |
| flex-col-reverse | Reverse order vertical flex.                                                    |
| flex-wrap        | Flex layout with wrapping items.                                                |
| flex-0           | `flex: 0;`                                                                      |
| flex-1           | `flex: 1;`                                                                      |
| flex-auto        | `flex: auto;`                                                                   |
| flex-none        | `flex: none;`                                                                   |
| shrink-0         | `flex-shrink: 0;` - prevents a flex item from shrinking below its content size. |

`flex-row-reverse` and `flex-col-reverse` also support responsive prefixes `sm:`, `md:`, `lg:`, and `xl:` (e.g. `md:flex-row-reverse`).

> **Note:** Flex classes
> The `flex-*` classes must be combined with the `flex` class.

## Examples

### Horizontal box

```html
<div class="hbox gap-1">
  <span class="bg-primary p-2 text-primary-foreground">1</span>
  <span class="bg-primary p-2 text-primary-foreground">2</span>
  <span class="bg-primary p-2 text-primary-foreground">3</span>
</div>
```

### Vertical box

```html
<div class="vbox gap-1">
  <span class="bg-primary p-2 text-primary-foreground">1</span>
  <span class="bg-primary p-2 text-primary-foreground">2</span>
  <span class="bg-primary p-2 text-primary-foreground">3</span>
</div>
```

### Horizontal flex

```html
<div class="flex flex-row gap-1">
  <span class="bg-primary p-2 text-primary-foreground">1</span>
  <span class="bg-primary p-2 text-primary-foreground">2</span>
  <span class="bg-primary p-2 text-primary-foreground">3</span>
</div>
```

### Reverse horizontal flex

```html
<div class="flex flex-row-reverse gap-1">
  <span class="bg-primary p-2 text-primary-foreground">1</span>
  <span class="bg-primary p-2 text-primary-foreground">2</span>
  <span class="bg-primary p-2 text-primary-foreground">3</span>
</div>
```

### Vertical flex

```html
<div class="flex h-full flex-col gap-1">
  <span class="bg-primary p-2 text-primary-foreground">1</span>
  <span class="bg-primary p-2 text-primary-foreground">2</span>
  <span class="bg-primary p-2 text-primary-foreground">3</span>
</div>
```

### Reverse vertical flex

```html
<div class="flex h-full flex-col-reverse gap-1">
  <span class="bg-primary p-2 text-primary-foreground">1</span>
  <span class="bg-primary p-2 text-primary-foreground">2</span>
  <span class="bg-primary p-2 text-primary-foreground">3</span>
</div>
```

### Flex wrap

```html
<div class="flex flex-row flex-wrap gap-1">
  <span class="bg-primary p-2 text-primary-foreground">1</span>
  <span class="bg-primary p-2 text-primary-foreground">2</span>
  <span class="bg-primary p-2 text-primary-foreground">3</span>
  <span class="bg-primary p-2 text-primary-foreground">4</span>
  <span class="bg-primary p-2 text-primary-foreground">5</span>
  <span class="bg-primary p-2 text-primary-foreground">6</span>
  <span class="bg-primary p-2 text-primary-foreground">7</span>
  <span class="bg-primary p-2 text-primary-foreground">8</span>
  <span class="bg-primary p-2 text-primary-foreground">9</span>
  <span class="bg-primary p-2 text-primary-foreground">10</span>
  <span class="bg-primary p-2 text-primary-foreground">11</span>
  <span class="bg-primary p-2 text-primary-foreground">12</span>
  <span class="bg-primary p-2 text-primary-foreground">13</span>
  <span class="bg-primary p-2 text-primary-foreground">14</span>
  <span class="bg-primary p-2 text-primary-foreground">15</span>
  <span class="bg-primary p-2 text-primary-foreground">16</span>
  <span class="bg-primary p-2 text-primary-foreground">17</span>
  <span class="bg-primary p-2 text-primary-foreground">18</span>
  <span class="bg-primary p-2 text-primary-foreground">19</span>
  <span class="bg-primary p-2 text-primary-foreground">20</span>
  <span class="bg-primary p-2 text-primary-foreground">21</span>
  <span class="bg-primary p-2 text-primary-foreground">22</span>
  <span class="bg-primary p-2 text-primary-foreground">23</span>
  <span class="bg-primary p-2 text-primary-foreground">24</span>
</div>
```

### Flex 1

```html
<div class="flex flex-row gap-1">
  <span class="bg-primary p-2 text-primary-foreground">Normal</span>
  <span class="flex-1 bg-primary p-2 text-primary-foreground">Flex 1</span>
</div>
```

### Flex Auto

```html
<div class="flex flex-row gap-1">
  <span class="flex-auto bg-primary p-2 text-primary-foreground">Auto</span>
  <span class="flex-auto bg-primary p-2 text-primary-foreground">Auto</span>
</div>
```

### Flex none

```html
<div class="flex flex-row gap-1">
  <span class="flex-none bg-primary p-2 text-primary-foreground">None</span>
  <span class="flex-none bg-primary p-2 text-primary-foreground">None</span>
</div>
```

### Prevent shrinking

```html
<div class="flex w-3xs flex-row gap-1">
  <span class="shrink-0 bg-primary p-2 text-primary-foreground">Does not shrink</span>
  <span class="bg-primary p-2 text-primary-foreground">Shrinks to fit the remaining space</span>
</div>
```

Full docs: https://www.codbex.com/harmonia/utility-classes/flex.html
