# Label

Provides an accessible caption for a user interface element, most commonly paired with input controls. Labels clarify the purpose of the associated element and improve usability and accessibility.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Usage

Use labels to clearly describe form controls. Each label should be concise and descriptive. Avoid using visual cues alone to indicate the purpose of a control. For a choice where the whole box is the control, use a selectable Tile instead.

## Directive

- `x-h-label`

## API

### Attributes

| Attribute      | Values            | Required | Description                                                                                                                                                                                                        |
| -------------- | ----------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| data-indicator | `start`<br/>`end` | false    | Shows a red asterisk before (`start`) or after (`end`) the label text. Inside an `x-h-field` it appears only while the field contains a control with the `required` attribute. It always appears, outside a field. |

### Data Slots

| Slot          | Element                        |
| ------------- | ------------------------------ |
| `label`       | `x-h-label`                    |
| `field-label` | `x-h-label` inside `x-h-field` |

## Accessibility

The label names the control its `for` points to. For a Select, a One-Time Password Input and a Range, that is the `id` of their inner input, and inside a field the label names them without `for` too. A name the control carries itself wins over the label.

Screen readers do not read the required asterisk. They announce a control as required from its `required` attribute, so set that attribute on the control.

## Examples

```html
<div x-h-field>
  <label x-h-label for="labelExmpl">Name</label>
  <input x-h-input id="labelExmpl" name="name" placeholder="Ivan Strashimechkarov" />
</div>
```

### Required indicator

Set `data-indicator` to mark a required field with a red asterisk. The Nickname field below holds no required control, so its label shows none.

```html
<div x-h-field-group>
  <div x-h-field>
    <label x-h-label for="indicatorName" data-indicator="end">Name</label>
    <input x-h-input id="indicatorName" name="name" placeholder="Ivan Strashimechkarov" required />
  </div>
  <div x-h-field>
    <label x-h-label for="indicatorEmail" data-indicator="start">Email</label>
    <input x-h-input id="indicatorEmail" type="email" name="email" placeholder="ivan@example.com" required />
  </div>
  <div x-h-field>
    <label x-h-label for="indicatorNickname" data-indicator="end">Nickname</label>
    <input x-h-input id="indicatorNickname" name="nickname" placeholder="Vanko" />
  </div>
</div>
```

### Select, One-Time Password Input and Range

These controls hide their native input. Point the label's `for` at the `id` of that input, and the label names the control and moves focus to it on a click.

```html
<div class="vbox gap-3">
  <label x-h-label for="labelBrightness">Brightness</label>
  <div x-h-range data-value="70">
    <input type="text" id="labelBrightness" name="brightness" />
  </div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/label.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
