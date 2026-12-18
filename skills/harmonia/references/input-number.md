# Input Number

Allows users to enter numeric values with built-in validation and step controls.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 25)
- Behavior (line 29)
- Directive (line 35)
- API (line 39)
  - Attributes (line 41)
  - Modifiers (line 50)
  - Model (line 56)
  - Data Slots (line 60)
- Examples (line 71)
  - Number Input (line 73)
  - With a model (line 83)
  - Invalid (line 94)
  - Disabled (line 104)
  - Read-only (line 112)
- Notes (line 124)

## Usage

Use the number input when users need to enter a bounded numeric value, such as a quantity, age, or step-based setting. Always pair it with a label so the expected value is clear.

## Behavior

Which decimal separator is accepted depends on the browser and its language settings. A separator the browser does not accept is dropped without notice, so typing `12,5` could leave `125`. The input then shows as invalid and blocks form submission until the entry is changed, for example by deleting a digit. Typing more digits keeps it invalid. A thousands separator, such as the comma in `1,000`, is treated the same way, since number inputs do not accept one.

Scrolling over a focused input never changes its value. The value changes only by typing, with the arrow keys, or with the step controls.

## Directive

- `x-h-input-number`

## API

### Attributes

| Attribute           | Values             | Required | Description                                                                                                                      |
| ------------------- | ------------------ | -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| data-size           | `sm`<br/>`default` | false    | Changes the size of the input.                                                                                                   |
| data-invalid-label  | string             | false    | Message reported when a typed decimal separator is not recognized (Defaults to `A typed decimal separator was not recognized.`). |
| data-decrease-label | string             | false    | Accessible name of the decrease button (Defaults to `Decrease`).                                                                 |
| data-increase-label | string             | false    | Accessible name of the increase button (Defaults to `Increase`).                                                                 |

### Modifiers

| Modifier | Description                                                                                         |
| -------- | --------------------------------------------------------------------------------------------------- |
| table    | Required when the control is inside a table cell. See Table. |

### Model

Bind a number with `x-model.number` on the inner `<input>`. While the typed text is not a valid number yet, the model is `null` and the text stays in the field. While the field has focus, the model does not reformat what the user typed, so `1.0` keeps its zero on the way to `1.05`.

### Data Slots

| Slot                   | Element                                                         |
| ---------------------- | --------------------------------------------------------------- |
| `input-number`         | `x-h-input-number`                                              |
| `cell-input-number`    | `x-h-input-number.table`                                        |
| `input-number-control` | The number input inside `x-h-input-number`                      |
| `step-controls`        | Wrapper of the step buttons created by `x-h-input-number.table` |
| `step-down-trigger`    | Decrease button created by `x-h-input-number`                   |
| `step-up-trigger`      | Increase button created by `x-h-input-number`                   |

## Examples

### Number Input

`min`, `max` and `step` on the native input constrain the value and drive the increment and decrement controls.

```html
<div x-h-input-number>
  <input type="number" min="0" max="10" step="2" value="4" />
</div>
```

### With a model

```html
<div x-data="{ amount: 4 }" class="flex flex-col gap-3">
  <div x-h-input-number>
    <input type="number" min="0" max="10" x-model.number="amount" />
  </div>
  <span x-text="amount"></span>
</div>
```

### Invalid

Reacts to the native invalid state or to the `aria-invalid` attribute.

```html
<div x-h-input-number>
  <input type="number" min="0" max="10" step="2" value="12" aria-invalid="true" />
</div>
```

### Disabled

```html
<div x-h-input-number>
  <input type="number" min="0" max="10" step="2" value="4" disabled />
</div>
```

### Read-only

The value is shown with a muted background, and the step controls are hidden.

```html
<div x-h-input-number>
  <input type="number" min="0" max="10" step="2" value="4" readonly />
</div>
```

Full docs: https://www.codbex.com/harmonia/components/input-number.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
