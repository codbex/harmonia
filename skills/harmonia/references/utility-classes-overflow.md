# Overflow

CSS utility classes set overflow behaviour. For content that the user scrolls, use a scroll area, which the keyboard can also reach and scroll in every browser.

## Class names

| Class              | Description              |
| ------------------ | ------------------------ |
| overflow-auto      | `overflow: auto;`        |
| overflow-hidden    | `overflow: hidden;`      |
| overflow-visible   | `overflow: visible;`     |
| overflow-scroll    | `overflow: scroll;`      |
| overflow-x-scroll  | `overflow-x: scroll;`    |
| overflow-y-scroll  | `overflow-y: scroll;`    |
| overflow-x-visible | `overflow-x: visible;`   |
| overflow-y-visible | `overflow-y: visible;`   |
| overflow-x-auto    | `overflow-x: auto;`      |
| overflow-y-auto    | `overflow-y: auto;`      |
| overflow-x-hidden  | `overflow-x: hidden;`    |
| overflow-y-hidden  | `overflow-y: hidden;`    |
| scrollbar-none     | `scrollbar-width: none;` |

## Examples

### Scroll

```html
<div class="tile-sm overflow-scroll">
  <svg x-h-icon class="tile-lg" data-link="/harmonia/logo/harmonia-square.svg" role="presentation"></svg>
</div>
```

### Scroll (hidden scrollbars)

```html
<div class="tile-sm scrollbar-none overflow-scroll">
  <svg x-h-icon class="tile-lg" data-link="/harmonia/logo/harmonia-square.svg" role="presentation"></svg>
</div>
```

### Scroll horizontally

```html
<div class="tile-sm overflow-x-scroll overflow-y-hidden">
  <svg x-h-icon class="tile-lg" data-link="/harmonia/logo/harmonia-square.svg" role="presentation"></svg>
</div>
```

### Scroll vertically

```html
<div class="tile-sm overflow-x-hidden overflow-y-scroll">
  <svg x-h-icon class="tile-lg" data-link="/harmonia/logo/harmonia-square.svg" role="presentation"></svg>
</div>
```

### No scroll

```html
<div class="tile-sm overflow-hidden">
  <svg x-h-icon class="tile-lg" data-link="/harmonia/logo/harmonia-square.svg" role="presentation"></svg>
</div>
```

### Visible

```html
<div class="tile-sm overflow-visible">
  <svg x-h-icon class="tile-lg" data-link="/harmonia/logo/harmonia-square.svg" role="presentation"></svg>
</div>
```

Full docs: https://www.codbex.com/harmonia/utility-classes/overflow.html
