# Doughnut Chart

`x-h-chart-doughnut` draws a doughnut chart (a pie with a hole in the middle) from a single reactive configuration object. Charts inherit the active theme colors and adapt to light and dark mode automatically.

## Usage

A doughnut reads the same as a [Pie Chart](/charts/pie). Use it when you prefer the lighter ring style or want to leave the center open. To compare discrete categories use a [Bar Chart](/charts/bar), and for trends over an ordered sequence use a [Line Chart](/charts/line).

## Behavior

The chart fills its parent, so give the container an explicit height.

## Accessibility

The chart is exposed to assistive technologies as a `figure` with a visually-hidden data table of its segments and values, so screen-reader users get the underlying numbers (the visual ring and legend are marked decorative). It defaults to the accessible name "Doughnut chart". Set an `aria-label` or `aria-labelledby` on the element to give it a more meaningful name.

## API Reference

### Component attribute(s)

```
x-h-chart-doughnut
```

### Attributes

| Attribute      | Type                                 | Required | Description                                                                                       |
| -------------- | ------------------------------------ | -------- | ------------------------------------------------------------------------------------------------- |
| data-font-size | `xs`<br />`sm`<br />`base`<br />`lg` | false    | Changes the size of all chart text, such as labels, axis ticks, and the legend. Defaults to `xs`. |

### Events

When `tooltip` is enabled, hovering and clicking slices emit bubbling `CustomEvent`s on the chart element. See [the events reference](/charts/pie#events) for the shared `detail` shape.

### Configuration

| Key             | Type                              | Default                       | Description                                                                                             |
| --------------- | --------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------- |
| `slices`        | `{ label, value, color? }[]`      | required                      | The slices to draw. Only positive values are shown. For `color` values, see [Colors](#colors).          |
| `series`        | `{ data: number[] }[]` + `labels` | required                      | Alternative to `slices`. The first series' values become slices, named by `labels`.                     |
| `cutout`        | number                            | `0.6`                         | Hole size as a fraction of the radius (clamped to `0.2`-`0.9`).                                         |
| `legend`        | boolean                           | `true`                        | Show the color/label key.                                                                               |
| `tooltip`       | boolean                           | `true`                        | Show a tooltip on hover and emit interaction events.                                                    |
| `dataLabels`    | boolean                           | `true`                        | Draw each slice's percentage on the ring (hidden for slices under 5%).                                  |
| `labelPosition` | `'inside'` \| `'outside'`         | `'inside'`                    | Place the percentage labels on the ring or just outside the edge.                                       |
| `valueFormat`   | `(value) => string`               | number in the page's language | Formats values in tooltips.                                                                             |
| `palette`       | string[]                          | `color-1` to `color-9`        | Chart colors cycled for slices without an explicit `color`. See [Colors](#colors) for more information. |
| `tableLabels`   | `{ segment?, value? }`            | `Segment`, `Value`            | Column headers of the hidden data table read by screen readers.                                         |
| `emptyLabel`    | string                            | `No data`                     | Text shown when there is nothing to draw.                                                               |

#### Colors

A slice `color` (and the `palette` entries) is one of the chart colors `color-1` to `color-12`. They paint with the theme's `--chart-color-1` to `--chart-color-12` variables (see [Theme Customization](/custom-themes#colors)). By default, they map to blue, red, green, orange, purple, teal, pink, indigo, yellow, gray, white and black. The standard color names (`red`, `orange`, `yellow`, `green`, `teal`, `blue`, `indigo`, `purple`, `pink`, `gray`, `white` and `black`) are deprecated. They still work but they will be removed in the next major version.

### Data Slots

| Slot                  | Element                                   |
| --------------------- | ----------------------------------------- |
| `chart`               | `x-h-chart-doughnut`                      |
| `chart-svg`           | The chart drawing                         |
| `chart-pie`           | A slice                                   |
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
  x-h-chart-doughnut="{
    slices: [
      { label: 'Direct', value: 4120 },
      { label: 'Referral', value: 2580 },
      { label: 'Social', value: 2060 },
      { label: 'Other', value: 1540 }
    ]
  }"
></div>
```

</LiveExample>

### Thinner ring

<LiveExample data-exclude="generator">

```html
<div
  class="aspect-square h-full"
  style="max-height: 20rem"
  x-h-chart-doughnut="{
    cutout: 0.8,
    slices: [
      { label: 'Direct', value: 40 },
      { label: 'Referral', value: 25 },
      { label: 'Social', value: 20 },
      { label: 'Other', value: 15 }
    ]
  }"
></div>
```

</LiveExample>
