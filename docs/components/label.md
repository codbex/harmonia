# Label

Provides an accessible caption for a user interface element, most commonly paired with input controls. Labels clarify the purpose of the associated element and improve usability and accessibility.

## Usage

Use labels to clearly describe form controls. Each label should be concise and descriptive. Avoid using visual cues alone to indicate the purpose of a control. For a choice where the whole box is the control, use a selectable [Tile](/components/tile#selectable) instead.

## Accessibility

The label names the control its `for` points to. For a [Select](/components/select), a [One-Time Password Input](/components/otp) and a [Range](/components/range), that is the `id` of their inner input, and inside a field the label names them without `for` too. A name the control carries itself wins over the label.

Screen readers do not read the required asterisk. They announce a control as required from its `required` attribute, so set that attribute on the control.

## API Reference

### Component attribute(s)

```
x-h-label
```

### Attributes

| Attribute      | Values            | Required | Description                                                                                                                                                                                                        |
| -------------- | ----------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| data-indicator | `start`<br/>`end` | false    | Shows a red asterisk before (`start`) or after (`end`) the label text. Inside an `x-h-field` it appears only while the field contains a control with the `required` attribute. It always appears, outside a field. |

### Data Slots

| Slot          | Element                        |
| ------------- | ------------------------------ |
| `label`       | `x-h-label`                    |
| `field-label` | `x-h-label` inside `x-h-field` |

## Examples

<LiveExample>

```html
<div x-h-field>
  <label x-h-label for="labelExmpl">Name</label>
  <input x-h-input id="labelExmpl" name="name" placeholder="Ivan Strashimechkarov" />
</div>
```

</LiveExample>

### Required indicator

Set `data-indicator` to mark a required field with a red asterisk. The Nickname field below holds no required control, so its label shows none.

<LiveExample>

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

</LiveExample>

### Select, One-Time Password Input and Range

These controls hide their native input. Point the label's `for` at the `id` of that input, and the label names the control and moves focus to it on a click.

<LiveExample>

```html
<div class="vbox gap-3">
  <label x-h-label for="labelBrightness">Brightness</label>
  <div x-h-range data-value="70">
    <input type="text" id="labelBrightness" name="brightness" />
  </div>
</div>
```

</LiveExample>
