# Polar Area Chart

`x-h-chart-polar-area` draws a polar area chart from a single reactive configuration object. Every slice spans an equal angle and its value sets how far it reaches from the center. Charts inherit the active theme colors and adapt to light and dark mode automatically.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 23)
- Behavior (line 27)
- Directive (line 31)
- API (line 35)
  - Attributes (line 37)
  - Events (line 43)
  - Configuration (line 47)
  - Data Slots (line 68)
- Accessibility (line 84)
- Examples (line 88)
  - Basic (line 90)
  - Without grid rings (line 108)
- Notes (line 130)

## Usage

Use a polar area chart to compare magnitudes across categories in a compact circular layout. To show parts of a whole use a Pie Chart, and to compare categories along an axis use a Bar Chart.

## Behavior

The chart fills its parent, so give the container an explicit height.

## Directive

- `x-h-chart-polar-area`

## API

### Attributes

| Attribute      | Type                                 | Required | Description                                                                                       |
| -------------- | ------------------------------------ | -------- | ------------------------------------------------------------------------------------------------- |
| data-font-size | `xs`<br />`sm`<br />`base`<br />`lg` | false    | Changes the size of all chart text, such as labels, axis ticks, and the legend. Defaults to `xs`. |

### Events

When `tooltip` is enabled, hovering and clicking slices emit bubbling `CustomEvent`s on the chart element - `chart-hover`, `chart-leave`, and `chart-click`. See the events reference for the shared `detail` shape.

### Configuration

| Key           | Type                              | Default                       | Description                                                                                             |
| ------------- | --------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------- |
| `slices`      | `{ label, value, color? }[]`      | required                      | The slices to draw. Only positive values are shown. For `color` values, see Colors.          |
| `series`      | `{ data: number[] }[]` + `labels` | required                      | Alternative to `slices`. The first series' values become slices, named by `labels`.                     |
| `legend`      | boolean                           | `true`                        | Show the color/label key.                                                                               |
| `axes`        | boolean                           | `true`                        | Show the numeric tick labels along the vertical.                                                        |
| `gridlines`   | boolean                           | `true`                        | Show the concentric grid rings.                                                                         |
| `tooltip`     | boolean                           | `true`                        | Show a tooltip on hover and emit interaction events.                                                    |
| `dataLabels`  | boolean                           | `true`                        | Draw each slice's value on the slice (hidden for small slices).                                         |
| `tickCount`   | number                            | `5`                           | Target number of grid rings.                                                                            |
| `valueFormat` | `(value) => string`               | number in the page's language | Formats values in tooltips, tick labels, and data labels.                                               |
| `palette`     | string[]                          | `color-1` to `color-9`        | Chart colors cycled for slices without an explicit `color`. See Colors for more information. |
| `tableLabels` | `{ segment?, value? }`            | `Segment`, `Value`            | Column headers of the hidden data table read by screen readers.                                         |
| `emptyLabel`  | string                            | `No data`                     | Text shown when there is nothing to draw.                                                               |

#### Colors

A slice `color` (and the `palette` entries) is one of the chart colors `color-1` to `color-12`. They paint with the theme's `--chart-color-1` to `--chart-color-12` variables (see Theme Customization). By default, they map to blue, red, green, orange, purple, teal, pink, indigo, yellow, gray, white and black. The standard color names (`red`, `orange`, `yellow`, `green`, `teal`, `blue`, `indigo`, `purple`, `pink`, `gray`, `white` and `black`) are deprecated. They still work but they will be removed in the next major version.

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

## Accessibility

The chart is exposed to assistive technologies as a `figure` with a visually-hidden data table of its segments and values, so screen-reader users get the underlying numbers (the visual slices, rings, and legend are marked decorative). It defaults to the accessible name "Polar area chart". Set an `aria-label` or `aria-labelledby` on the element to give it a more meaningful name.

## Examples

### Basic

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

### Without grid rings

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

Full docs: https://www.codbex.com/harmonia/charts/polar-area.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
