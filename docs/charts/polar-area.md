# Polar Area Chart

`x-h-chart-polar-area` draws a polar area chart from a single reactive configuration object. Every slice spans an equal angle and its value sets how far it reaches from the center. Charts inherit the active theme colors and adapt to light and dark mode automatically.

## Usage

Use a polar area chart to compare magnitudes across categories in a compact circular layout. To show parts of a whole use a [Pie Chart](/charts/pie), and to compare categories along an axis use a [Bar Chart](/charts/bar).

## Behavior

The chart fills its parent, so give the container an explicit height.

## Accessibility

The chart is exposed to assistive technologies as a `figure` with a visually-hidden data table of its segments and values, so screen-reader users get the underlying numbers (the visual slices, rings, and legend are marked decorative). It defaults to the accessible name "Polar area chart". Set an `aria-label` or `aria-labelledby` on the element to give it a more meaningful name.

## API Reference

### Component attribute(s)

```
x-h-chart-polar-area
```

### Attributes

| Attribute      | Type                                 | Required | Description                                                                                       |
| -------------- | ------------------------------------ | -------- | ------------------------------------------------------------------------------------------------- |
| data-font-size | `xs`<br />`sm`<br />`base`<br />`lg` | false    | Changes the size of all chart text, such as labels, axis ticks, and the legend. Defaults to `xs`. |

### Events

When `tooltip` is enabled, hovering and clicking slices emit bubbling `CustomEvent`s on the chart element - `chart-hover`, `chart-leave`, and `chart-click`. See [the events reference](/charts/pie#events) for the shared `detail` shape.

### Configuration

| Key           | Type                              | Default                       | Description                                                                                             |
| ------------- | --------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------- |
| `slices`      | `{ label, value, color? }[]`      | required                      | The slices to draw. Only positive values are shown. For `color` values, see [Colors](#colors).          |
| `series`      | `{ data: number[] }[]` + `labels` | required                      | Alternative to `slices`. The first series' values become slices, named by `labels`.                     |
| `legend`      | boolean                           | `true`                        | Show the color/label key.                                                                               |
| `axes`        | boolean                           | `true`                        | Show the numeric tick labels along the vertical.                                                        |
| `gridlines`   | boolean                           | `true`                        | Show the concentric grid rings.                                                                         |
| `tooltip`     | boolean                           | `true`                        | Show a tooltip on hover and emit interaction events.                                                    |
| `dataLabels`  | boolean                           | `true`                        | Draw each slice's value on the slice (hidden for small slices).                                         |
| `tickCount`   | number                            | `5`                           | Target number of grid rings.                                                                            |
| `valueFormat` | `(value) => string`               | number in the page's language | Formats values in tooltips, tick labels, and data labels.                                               |
| `palette`     | string[]                          | `color-1` to `color-9`        | Chart colors cycled for slices without an explicit `color`. See [Colors](#colors) for more information. |
| `tableLabels` | `{ segment?, value? }`            | `Segment`, `Value`            | Column headers of the hidden data table read by screen readers.                                         |
| `emptyLabel`  | string                            | `No data`                     | Text shown when there is nothing to draw.                                                               |

#### Colors

A slice `color` (and the `palette` entries) is one of the chart colors `color-1` to `color-12`. They paint with the theme's `--chart-color-1` to `--chart-color-12` variables (see [Theme Customization](/custom-themes#colors)). By default, they map to blue, red, green, orange, purple, teal, pink, indigo, yellow, gray, white and black. The standard color names (`red`, `orange`, `yellow`, `green`, `teal`, `blue`, `indigo`, `purple`, `pink`, `gray`, `white` and `black`) are deprecated. They still work but they will be removed in the next major version.

### Data Slots

| Slot                  | Element                                   |
| --------------------- | ----------------------------------------- |
| `chart`               | `x-h-chart-polar-area`                    |
| `chart-svg`           | The chart drawing                         |
| `chart-polar-slice`   | A slice                                   |
| `chart-ring`          | A grid ring                               |
| `chart-tick`          | A scale label                             |
| `chart-label`         | A value label                             |
| `chart-legend`        | The legend                                |
| `chart-legend-swatch` | A legend color swatch                     |
| `chart-tooltip`       | The hover tooltip                         |
| `chart-table`         | The data table for assistive technologies |
| `chart-empty`         | The message shown when there is no data   |

## Examples

### Basic

<LiveExample>

```html
<div
  class="aspect-square h-full"
  style="max-height: 20rem"
  x-h-chart-polar-area="{
    slices: [
      { label: 'Sales', value: 14 },
      { label: 'Marketing', value: 8 },
      { label: 'Support', value: 11 },
      { label: 'Engineering', value: 16 },
      { label: 'Design', value: 6 }
    ]
  }"
></div>
```

</LiveExample>

### Without grid rings

<LiveExample data-exclude="generator">

```html
<div
  class="aspect-square h-full"
  style="max-height: 20rem"
  x-h-chart-polar-area="{
    gridlines: false,
    axes: false,
    slices: [
      { label: 'Sales', value: 14 },
      { label: 'Marketing', value: 8 },
      { label: 'Support', value: 11 },
      { label: 'Engineering', value: 16 },
      { label: 'Design', value: 6 }
    ]
  }"
></div>
```

</LiveExample>
