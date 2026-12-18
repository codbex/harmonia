# Focus Indicator

Utility classes for the standard Harmonia focus indicator. `focus-ring` and `focus-outline` apply their styles only while the element has visible focus, so the indicator shows up during keyboard navigation without flashing on mouse clicks. They are the same classes Harmonia components use internally, letting custom focusable elements match the look of the built-in ones.

## Class names

| Class           | Description                                                                                                                                              |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| focus-ring      | Colors the element's border with the theme ring color and draws a translucent ring around it. Best for bordered controls such as inputs.                 |
| focus-outline   | Draws an outline around the element. It sets no color, so pair it with an outline color class such as `outline-ring/50`.                                 |
| outline-ring/50 | Colors the outline with the theme ring color at half opacity, for use with `focus-outline`.                                                              |
| outline-hidden  | Hides the outline of an element that only a script focuses, such as a container that takes focus after a page change. Forced colors mode still shows it. |

## Examples

Move focus with the Tab key to show the indicators.

```html
<button class="cursor-pointer rounded-md border focus-ring bg-input-inner px-4 py-2">Focus ring</button>
<button class="cursor-pointer rounded-md bg-primary px-4 py-2 text-primary-foreground focus-outline outline-ring/50">Focus outline</button>
```

Full docs: https://www.codbex.com/harmonia/utility-classes/focus-indicator.html
