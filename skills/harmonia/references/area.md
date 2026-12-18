# Area Chart

`x-h-chart-area` draws an area chart from a single reactive configuration object. Each series is a line with the space beneath it filled in, and multiple series are overlaid on a shared axis. Charts inherit the active theme colors and adapt to light and dark mode automatically.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 23)
- Behavior (line 27)
- Directive (line 31)
- API (line 35)
  - Attributes (line 37)
  - Events (line 43)
  - Configuration (line 47)
  - Data Slots (line 69)
- Accessibility (line 86)
- Examples (line 90)
  - Basic (line 92)
  - Multiple series (line 98)
- Notes (line 115)

## Usage

Use an area chart to show a trend across an ordered sequence while emphasizing the magnitude beneath it. For the trend alone without the fill use a Line Chart, and to compare discrete categories use a Bar Chart.

## Behavior

The chart fills its parent, so give the container an explicit height. The value axis always includes zero, so the filled region reads as the area under the curve.

## Directive

- `x-h-chart-area`

## API

### Attributes

| Attribute      | Type                                 | Required | Description                                                                                       |
| -------------- | ------------------------------------ | -------- | ------------------------------------------------------------------------------------------------- |
| data-font-size | `xs`<br />`sm`<br />`base`<br />`lg` | false    | Changes the size of all chart text, such as labels, axis ticks, and the legend. Defaults to `xs`. |

### Events

When `tooltip` is enabled, hovering and clicking points emit bubbling `CustomEvent`s on the chart element - `chart-hover`, `chart-leave`, and `chart-click`. See the events reference for the shared `detail` shape.

### Configuration

| Key           | Type                                  | Default                       | Description                                                                                             |
| ------------- | ------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------- |
| `series`      | `{ name?, color?, data: number[] }[]` | `[]`                          | One entry per area. Multiple series are overlaid. For `color` values, see Colors.            |
| `labels`      | string[]                              | `[]`                          | Label for each data index.                                                                              |
| `legend`      | boolean                               | `true`                        | Show the color/label key.                                                                               |
| `axes`        | boolean                               | `true`                        | Show the numeric axis ticks and labels.                                                                 |
| `gridlines`   | boolean                               | `true`                        | Show gridlines behind the areas.                                                                        |
| `tooltip`     | boolean                               | `true`                        | Show a tooltip on hover and emit interaction events.                                                    |
| `dataLabels`  | boolean                               | `false`                       | Draw each point's value next to it.                                                                     |
| `tickCount`   | number                                | `5`                           | Target number of numeric axis ticks.                                                                    |
| `valueFormat` | `(value) => string`                   | number in the page's language | Formats values in tooltips and numeric axis ticks.                                                      |
| `palette`     | string[]                              | `color-1` to `color-9`        | Chart colors cycled for series without an explicit `color`. See Colors for more information. |
| `seriesLabel` | string                                | `Series {index}`              | Template naming a series that has no `name`. `{index}` is substituted.                                  |
| `tableLabels` | `{ category? }`                       | `Category`                    | Column headers of the hidden data table read by screen readers.                                         |
| `emptyLabel`  | string                                | `No data`                     | Text shown when there is nothing to draw.                                                               |

#### Colors

A series `color` (and the `palette` entries) is one of the chart colors `color-1` to `color-12`. They paint with the theme's `--chart-color-1` to `--chart-color-12` variables (see Theme Customization). By default, they map to blue, red, green, orange, purple, teal, pink, indigo, yellow, gray, white and black. The standard color names (`red`, `orange`, `yellow`, `green`, `teal`, `blue`, `indigo`, `purple`, `pink`, `gray`, `white` and `black`) are deprecated. They still work but they will be removed in the next major version.

### Data Slots

| Slot                  | Element                                   |
| --------------------- | ----------------------------------------- |
| `chart`               | `x-h-chart-area`                          |
| `chart-svg`           | The chart drawing                         |
| `chart-plot`          | The plot area                             |
| `chart-area`          | The filled area of a series               |
| `chart-segment`       | The line of a series                      |
| `chart-point`         | A data point                              |
| `chart-label`         | A value label                             |
| `chart-legend`        | The legend                                |
| `chart-legend-swatch` | A legend color swatch                     |
| `chart-tooltip`       | The hover tooltip                         |
| `chart-table`         | The data table for assistive technologies |
| `chart-empty`         | The message shown when there is no data   |

## Accessibility

The chart is exposed to assistive technologies as a `figure` with a visually-hidden data table of its values, so screen-reader users get the underlying numbers (the visual areas, axes, and legend are marked decorative). It defaults to the accessible name "Area chart". Set an `aria-label` or `aria-labelledby` on the element to give it a more meaningful name.

## Examples

### Basic

```html
<div style="height: 20rem" x-h-chart-area="{ labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], series: [{ name: 'Visitors', data: [120, 200, 150, 280, 240] }] }"></div>
```

### Multiple series

```html
<div
  style="height: 20rem"
  x-h-chart-area="{
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    series: [
      { name: 'Visitors', data: [120, 200, 150, 280, 240] },
      { name: 'Signups', data: [40, 60, 55, 90, 80] }
    ]
  }"
></div>
```

Full docs: https://www.codbex.com/harmonia/charts/area.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
