# Color

CSS utility classes to apply colors to border, elements, svgs and text.

## Contents

- Class names (line 25)
  - Background colors (line 27)
  - Text colors (line 51)
  - SVG/Icon fill colors (line 73)
  - SVG/Icon stroke colors (line 106)
  - Border colors (line 123)
  - Standard colors (line 148)
- Examples (line 182)
  - Standard colors (line 184)
  - Dark theme text (line 211)
  - Primary (line 228)
  - Negative (line 238)
  - Positive (line 248)
  - Warning (line 258)
  - Information (line 268)
  - Muted (line 278)
  - Sidebar (line 287)

## Class names

### Background colors

| Class            | Description                                                |
| ---------------- | ---------------------------------------------------------- |
| bg-background    | Background color.                                          |
| bg-card          | Set card color as background color.                        |
| bg-foreground    | Set foreground color as background color.                  |
| bg-primary       | Set primary color as background color..                    |
| bg-primary/5     | Set primary color as background color with 5% opacity.     |
| bg-secondary     | Set secondary color as background color.                   |
| bg-muted         | Set muted color as background color.                       |
| bg-negative      | Set negative color as background color.                    |
| bg-negative/5    | Set negative color as background color with 5% opacity.    |
| bg-positive      | Set positive color as background color.                    |
| bg-positive/5    | Set positive color as background color with 5% opacity.    |
| bg-warning       | Set warning color as background color.                     |
| bg-warning/5     | Set warning color as background color with 5% opacity.     |
| bg-information   | Set information color as background color.                 |
| bg-information/5 | Set information color as background color with 5% opacity. |
| bg-sidebar       | Set sidebar color as background color.                     |
| bg-input-inner   | Set input background color as background color.            |

`bg-muted` is also available with the `hover:` variant (`hover:bg-muted`) for interactive surfaces such as list rows and menu items.

### Text colors

| Class                       | Description                                     |
| --------------------------- | ----------------------------------------------- |
| text-background             | Set background color as text color.             |
| text-foreground             | Set foreground color as text color.             |
| text-primary                | Set primary color as text color.                |
| text-primary-foreground     | Set primary foreground color as text color.     |
| text-secondary              | Set secondary color as text color.              |
| text-secondary-foreground   | Set secondary foreground color as text color.   |
| text-muted                  | Set muted color as text color.                  |
| text-muted-foreground       | Set muted foreground color as text color.       |
| text-negative               | Set negative color as text color.               |
| text-negative-foreground    | Set negative foreground color as text color.    |
| text-positive               | Set positive color as text color.               |
| text-positive-foreground    | Set positive foreground color as text color.    |
| text-warning                | Set warning color as text color.                |
| text-warning-foreground     | Set warning foreground color as text color.     |
| text-information            | Set information color as text color.            |
| text-information-foreground | Set information foreground color as text color. |
| text-sidebar-foreground     | Set sidebar foreground color as text color.     |

### SVG/Icon fill colors

| Class                       | Description                                     |
| --------------------------- | ----------------------------------------------- |
| fill-none                   | Removes fill (`fill: none`).                    |
| fill-current                | Set current color as fill color.                |
| fill-primary                | Set primary color as fill color.                |
| fill-primary-foreground     | Set primary foreground color as fill color.     |
| fill-secondary              | Set secondary color as fill color.              |
| fill-secondary-foreground   | Set secondary foreground color as fill color.   |
| fill-muted                  | Set muted color as fill color.                  |
| fill-muted-foreground       | Set muted foreground color as fill color.       |
| fill-negative               | Set negative color as fill color.               |
| fill-negative-foreground    | Set negative foreground color as fill color.    |
| fill-positive               | Set positive color as fill color.               |
| fill-positive-foreground    | Set positive foreground color as fill color.    |
| fill-warning                | Set warning color as fill color.                |
| fill-warning-foreground     | Set warning foreground color as fill color.     |
| fill-information            | Set information color as fill color.            |
| fill-information-foreground | Set information foreground color as fill color. |
| fill-chart-1                | Set chart color 1 as fill color.                |
| fill-chart-2                | Set chart color 2 as fill color.                |
| fill-chart-3                | Set chart color 3 as fill color.                |
| fill-chart-4                | Set chart color 4 as fill color.                |
| fill-chart-5                | Set chart color 5 as fill color.                |
| fill-chart-6                | Set chart color 6 as fill color.                |
| fill-chart-7                | Set chart color 7 as fill color.                |
| fill-chart-8                | Set chart color 8 as fill color.                |
| fill-chart-9                | Set chart color 9 as fill color.                |
| fill-chart-10               | Set chart color 10 as fill color.               |
| fill-chart-11               | Set chart color 11 as fill color.               |
| fill-chart-12               | Set chart color 12 as fill color.               |

### SVG/Icon stroke colors

| Class           | Description                         |
| --------------- | ----------------------------------- |
| stroke-chart-1  | Set chart color 1 as stroke color.  |
| stroke-chart-2  | Set chart color 2 as stroke color.  |
| stroke-chart-3  | Set chart color 3 as stroke color.  |
| stroke-chart-4  | Set chart color 4 as stroke color.  |
| stroke-chart-5  | Set chart color 5 as stroke color.  |
| stroke-chart-6  | Set chart color 6 as stroke color.  |
| stroke-chart-7  | Set chart color 7 as stroke color.  |
| stroke-chart-8  | Set chart color 8 as stroke color.  |
| stroke-chart-9  | Set chart color 9 as stroke color.  |
| stroke-chart-10 | Set chart color 10 as stroke color. |
| stroke-chart-11 | Set chart color 11 as stroke color. |
| stroke-chart-12 | Set chart color 12 as stroke color. |

### Border colors

| Class                         | Description                                           |
| ----------------------------- | ----------------------------------------------------- |
| border-border                 | Set the theme's default border color as border color. |
| border-input                  | Set input border color as border color.               |
| border-current                | Set the border color to the current text color.       |
| border-background             | Set background color as border color.                 |
| border-foreground             | Set foreground color as border color.                 |
| border-primary                | Set primary color as border color.                    |
| border-primary/50             | Set primary color as border color with 50 opacity.    |
| border-primary-foreground     | Set primary foreground color as border color.         |
| border-secondary              | Set secondary color as border color.                  |
| border-secondary-foreground   | Set secondary foreground color as border color.       |
| border-muted                  | Set muted color as border color.                      |
| border-muted-foreground       | Set muted foreground color as border color.           |
| border-negative               | Set negative color as border color.                   |
| border-negative-foreground    | Set negative foreground color as border color.        |
| border-positive               | Set positive color as border color.                   |
| border-positive-foreground    | Set positive foreground color as border color.        |
| border-warning                | Set warning color as border color.                    |
| border-warning-foreground     | Set warning foreground color as border color.         |
| border-information            | Set information color as border color.                |
| border-information-foreground | Set information foreground color as border color.     |

### Standard colors

A subset of the standard color palette is available as `bg-`, `text-`, `fill-`, and `stroke-` utilities for general-purpose use. The chromatic colors are provided at the `500` step, while `white` and `black` have no step. The `fill-` and `stroke-` classes paint SVG content, such as icons or custom vector graphics.

| Color  | Background class | Text class      | Fill class      | Stroke class      |
| ------ | ---------------- | --------------- | --------------- | ----------------- |
| White  | bg-white         | text-white      | fill-white      | stroke-white      |
| Black  | bg-black         | text-black      | fill-black      | stroke-black      |
| Red    | bg-red-500       | text-red-500    | fill-red-500    | stroke-red-500    |
| Orange | bg-orange-500    | text-orange-500 | fill-orange-500 | stroke-orange-500 |
| Yellow | bg-yellow-500    | text-yellow-500 | fill-yellow-500 | stroke-yellow-500 |
| Green  | bg-green-500     | text-green-500  | fill-green-500  | stroke-green-500  |
| Teal   | bg-teal-500      | text-teal-500   | fill-teal-500   | stroke-teal-500   |
| Blue   | bg-blue-500      | text-blue-500   | fill-blue-500   | stroke-blue-500   |
| Indigo | bg-indigo-500    | text-indigo-500 | fill-indigo-500 | stroke-indigo-500 |
| Purple | bg-purple-500    | text-purple-500 | fill-purple-500 | stroke-purple-500 |
| Pink   | bg-pink-500      | text-pink-500   | fill-pink-500   | stroke-pink-500   |
| Gray   | bg-gray-500      | text-gray-500   | fill-gray-500   | stroke-gray-500   |

A few further steps are available as background and text classes. The `400` text classes are available only with the `dark:` variant, for a lighter text in the dark theme.

| Color  | Background class | Text classes                                                   |
| ------ | ---------------- | -------------------------------------------------------------- |
| Red    | bg-red-600       | text-red-700<br />dark:text-red-400                            |
| Orange | bg-orange-700    | text-orange-700<br />dark:text-orange-400                      |
| Yellow | bg-yellow-300    | text-yellow-700<br />text-yellow-950<br />dark:text-yellow-400 |
| Green  | bg-green-700     | text-green-700<br />dark:text-green-400                        |
| Teal   | bg-teal-700      | text-teal-700<br />dark:text-teal-400                          |
| Blue   | bg-blue-600      | text-blue-700<br />dark:text-blue-400                          |
| Indigo | bg-indigo-600    | text-indigo-700<br />dark:text-indigo-400                      |
| Purple | bg-purple-600    | text-purple-700<br />dark:text-purple-400                      |
| Pink   | bg-pink-600      | text-pink-700<br />dark:text-pink-400                          |
| Gray   | bg-gray-600      | text-gray-700<br />dark:text-gray-400                          |

## Examples

### Standard colors

```html
<p class="border bg-white p-4 text-black">white</p>
<p class="bg-black p-4 text-white">black</p>
<p class="bg-red-500 p-4 text-white">red-500</p>
<p class="bg-red-600 p-4 text-white">red-600</p>
<p class="bg-orange-500 p-4 text-white">orange-500</p>
<p class="bg-orange-700 p-4 text-white">orange-700</p>
<p class="bg-yellow-300 p-4 text-yellow-950">yellow-300</p>
<p class="bg-yellow-500 p-4 text-black">yellow-500</p>
<p class="bg-green-500 p-4 text-white">green-500</p>
<p class="bg-green-700 p-4 text-white">green-700</p>
<p class="bg-teal-500 p-4 text-white">teal-500</p>
<p class="bg-teal-700 p-4 text-white">teal-700</p>
<p class="bg-blue-500 p-4 text-white">blue-500</p>
<p class="bg-blue-600 p-4 text-white">blue-600</p>
<p class="bg-indigo-500 p-4 text-white">indigo-500</p>
<p class="bg-indigo-600 p-4 text-white">indigo-600</p>
<p class="bg-purple-500 p-4 text-white">purple-500</p>
<p class="bg-purple-600 p-4 text-white">purple-600</p>
<p class="bg-pink-500 p-4 text-white">pink-500</p>
<p class="bg-pink-600 p-4 text-white">pink-600</p>
<p class="bg-gray-500 p-4 text-white">gray-500</p>
<p class="bg-gray-600 p-4 text-white">gray-600</p>
```

### Dark theme text

A text with a `dark:` class takes that color in the dark theme, and `border-current` draws its border in the text color.

```html
<p class="border border-current p-4 text-red-700 dark:text-red-400">Red</p>
<p class="border border-current p-4 text-orange-700 dark:text-orange-400">Orange</p>
<p class="border border-current p-4 text-yellow-700 dark:text-yellow-400">Yellow</p>
<p class="border border-current p-4 text-green-700 dark:text-green-400">Green</p>
<p class="border border-current p-4 text-teal-700 dark:text-teal-400">Teal</p>
<p class="border border-current p-4 text-blue-700 dark:text-blue-400">Blue</p>
<p class="border border-current p-4 text-indigo-700 dark:text-indigo-400">Indigo</p>
<p class="border border-current p-4 text-purple-700 dark:text-purple-400">Purple</p>
<p class="border border-current p-4 text-pink-700 dark:text-pink-400">Pink</p>
<p class="border border-current p-4 text-gray-700 dark:text-gray-400">Gray</p>
```

### Primary

```html
<p class="bg-primary p-4 text-primary-foreground">Primary</p>
<p class="bg-primary/5 p-4 text-primary">Primary</p>
<p class="p-4 text-primary">Primary</p>
<svg x-h-icon class="size-8 bg-primary fill-primary-foreground" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
<svg x-h-icon class="size-8 fill-primary" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
```

### Negative

```html
<p class="bg-negative p-4 text-negative-foreground">Negative</p>
<p class="bg-negative/5 p-4 text-negative">Negative</p>
<p class="p-4 text-negative">Negative</p>
<svg x-h-icon class="size-8 bg-negative fill-negative-foreground" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
<svg x-h-icon class="size-8 fill-negative" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
```

### Positive

```html
<p class="bg-positive p-4 text-positive-foreground">Positive</p>
<p class="bg-positive/5 p-4 text-positive">Positive</p>
<p class="p-4 text-positive">Positive</p>
<svg x-h-icon class="size-8 bg-positive fill-positive-foreground" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
<svg x-h-icon class="size-8 fill-positive" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
```

### Warning

```html
<p class="bg-warning p-4 text-warning-foreground">Warning</p>
<p class="bg-warning/5 p-4 text-warning">Warning</p>
<p class="p-4 text-warning">Warning</p>
<svg x-h-icon class="size-8 bg-warning fill-warning-foreground" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
<svg x-h-icon class="size-8 fill-warning" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
```

### Information

```html
<p class="bg-information p-4 text-information-foreground">Information</p>
<p class="bg-information/5 p-4 text-information">Information</p>
<p class="p-4 text-information">Information</p>
<svg x-h-icon class="size-8 bg-information fill-information-foreground" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
<svg x-h-icon class="size-8 fill-information" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
```

### Muted

```html
<p class="bg-muted p-4 text-muted-foreground">Muted</p>
<p class="p-4 text-muted">Muted</p>
<svg x-h-icon class="size-8 bg-muted fill-muted-foreground" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
<svg x-h-icon class="size-8 fill-muted" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
```

### Sidebar

```html
<p class="bg-sidebar p-4 text-sidebar-foreground">Sidebar</p>
```

Full docs: https://www.codbex.com/harmonia/utility-classes/color.html
