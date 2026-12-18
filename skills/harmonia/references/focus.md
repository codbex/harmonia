# Focus

A behavior-only directive that programmatically sets focus on an element based on a specified condition. Focus helps guide user interaction and improves accessibility by controlling which elements receive input or attention.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Usage

Use the focus directive to move focus to an element when the page changes, such as to a field that was just shown. A Dialog, a Sheet and a Backdrop move focus into themselves when they open, so they do not need this directive. Avoid shifting focus unnecessarily, as this can disrupt the user experience and accessibility.

## Directive

- `x-h-focus`

## API

### Arguments

| Attribute | Type    | Required | Description                          |
| --------- | ------- | -------- | ------------------------------------ |
| `self`    | boolean | true     | When true, the element gets focused. |

## Examples

### Focus an input with a delay

```html
<div x-data="app">
  <input x-h-input x-h-focus="focusInput" />
</div>
<script>
  document.addEventListener('alpine:init', () => {
    Alpine.data('app', () => ({
      focusInput: false,
      init() {
        setTimeout(() => {
          this.focusInput = true;
        }, 2000);
      },
    }));
  });
</script>
```

### Focus a field when it is shown

The search field is hidden until the button is pressed, and takes focus as it appears, so the user can type right away. A hidden field cannot take focus, so the directive moves focus only after the page has updated.

```html
<div x-data="{ searching: false, query: '' }" class="hbox items-center gap-2">
  <button x-h-button data-variant="outline" :aria-expanded="searching" @click="searching = !searching">Search orders</button>
  <input x-show="searching" x-h-input x-h-focus="searching" x-model="query" aria-label="Order number" placeholder="Order number" />
</div>
```

Full docs: https://www.codbex.com/harmonia/utilities/focus.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
