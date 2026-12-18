# Doughnut Chart

`x-h-chart-doughnut` draws a doughnut chart (a pie with a hole in the middle) from a single reactive configuration object. Charts inherit the active theme colors and adapt to light and dark mode automatically.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 23)
- Behavior (line 27)
- Directive (line 31)
- API (line 35)
  - Attributes (line 37)
  - Events (line 43)
  - Configuration (line 47)
  - Data Slots (line 67)
- Accessibility (line 81)
- Examples (line 85)
  - Basic (line 87)
  - Thinner ring (line 104)
- Notes (line 124)

## Usage

A doughnut reads the same as a Pie Chart. Use it when you prefer the lighter ring style or want to leave the center open. To compare discrete categories use a Bar Chart, and for trends over an ordered sequence use a Line Chart.

## Behavior

The chart fills its parent, so give the container an explicit height.

## Directive

- `x-h-chart-doughnut`

## API

### Attributes

| Attribute      | Type                                 | Required | Description                                                                                       |
| -------------- | ------------------------------------ | -------- | ------------------------------------------------------------------------------------------------- |
| data-font-size | `xs`<br />`sm`<br />`base`<br />`lg` | false    | Changes the size of all chart text, such as labels, axis ticks, and the legend. Defaults to `xs`. |

### Events

When `tooltip` is enabled, hovering and clicking slices emit bubbling `CustomEvent`s on the chart element. See the events reference for the shared `detail` shape.

### Configuration

| Key             | Type                              | Default                       | Description                                                                                             |
| --------------- | --------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------- |
| `slices`        | `{ label, value, color? }[]`      | required                      | The slices to draw. Only positive values are shown. For `color` values, see Colors.          |
| `series`        | `{ data: number[] }[]` + `labels` | required                      | Alternative to `slices`. The first series' values become slices, named by `labels`.                     |
| `cutout`        | number                            | `0.6`                         | Hole size as a fraction of the radius (clamped to `0.2`-`0.9`).                                         |
| `legend`        | boolean                           | `true`                        | Show the color/label key.                                                                               |
| `tooltip`       | boolean                           | `true`                        | Show a tooltip on hover and emit interaction events.                                                    |
| `dataLabels`    | boolean                           | `true`                        | Draw each slice's percentage on the ring (hidden for slices under 5%).                                  |
| `labelPosition` | `'inside'` \| `'outside'`         | `'inside'`                    | Place the percentage labels on the ring or just outside the edge.                                       |
| `valueFormat`   | `(value) => string`               | number in the page's language | Formats values in tooltips.                                                                             |
| `palette`       | string[]                          | `color-1` to `color-9`        | Chart colors cycled for slices without an explicit `color`. See Colors for more information. |
| `tableLabels`   | `{ segment?, value? }`            | `Segment`, `Value`            | Column headers of the hidden data table read by screen readers.                                         |
| `emptyLabel`    | string                            | `No data`                     | Text shown when there is nothing to draw.                                                               |

#### Colors

A slice `color` (and the `palette` entries) is one of the chart colors `color-1` to `color-12`. They paint with the theme's `--chart-color-1` to `--chart-color-12` variables (see Theme Customization). By default, they map to blue, red, green, orange, purple, teal, pink, indigo, yellow, gray, white and black. The standard color names (`red`, `orange`, `yellow`, `green`, `teal`, `blue`, `indigo`, `purple`, `pink`, `gray`, `white` and `black`) are deprecated. They still work but they will be removed in the next major version.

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

## Accessibility

The chart is exposed to assistive technologies as a `figure` with a visually-hidden data table of its segments and values, so screen-reader users get the underlying numbers (the visual ring and legend are marked decorative). It defaults to the accessible name "Doughnut chart". Set an `aria-label` or `aria-labelledby` on the element to give it a more meaningful name.

## Examples

### Basic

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

### Thinner ring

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

Full docs: https://www.codbex.com/harmonia/charts/doughnut.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
