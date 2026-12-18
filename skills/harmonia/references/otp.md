# One-Time Password Input

`x-h-otp` turns a native input into one or more groups of single-character cells for entering a verification code or PIN. The inner input keeps carrying the value, the field name, and any native constraints, so the code submits and validates as one string.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 32)
- Behavior (line 36)
- Directives (line 42)
- API (line 50)
  - Attributes (line 52)
  - Model (line 70)
  - Events (line 74)
  - Validation timing (line 84)
  - Data Slots (line 88)
- Keyboard Handling (line 98)
- Accessibility (line 110)
- Examples (line 120)
  - Basic (line 122)
  - Grouped (line 131)
  - PIN (line 144)
  - Alphanumeric (line 153)
  - Small (line 164)
  - Binding a value (line 175)
  - Reacting to completion (line 189)
  - Disabled (line 201)
  - In a field (line 212)
- Notes (line 229)

## Usage

Use it for a one-time password or a verification code of a fixed length, such as a code sent by email or text message, or a PIN. For short text that is not a verification code or a PIN, use an Input.

## Behavior

The native input inside stays in the markup, visually hidden, and holds the joined code, the `name` submitted with the form and constraints such as `required`. The control matches the height of a standard Input.

A code is filled in order. Focus cannot pass the first empty cell, so a click or a tap on a later cell lands on the first empty one. The cells never hold a gap, because removing a character moves the ones after it one cell toward the start. A character typed in that cell right after the removal, is inserted before them, so a wrong character can be removed and the right one typed in its place.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-otp`
- `x-h-otp-group`
- `x-h-otp-separator`

## API

### Attributes

#### x-h-otp

| Attribute       | Type                          | Required | Description                                                                                                                                                                                  |
| --------------- | ----------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-type       | `numeric`<br />`alphanumeric` | false    | Characters the cells accept. Defaults to `numeric`.                                                                                                                                          |
| data-mask       | boolean                       | false    | Hides the entered characters, for a PIN.                                                                                                                                                     |
| data-value      | string                        | false    | Initial code. Falls back to the inner input's own value.                                                                                                                                     |
| data-cell-label | string                        | false    | Template for each cell's accessible name. `{index}` and `{length}` are substituted. Defaults to `Digit {index} of {length}`, or to `Character {index} of {length}` for an alphanumeric code. |
| data-size       | `sm`                          | false    | Renders smaller cells. Applies to every group.                                                                                                                                               |

#### x-h-otp-group

| Attribute   | Type   | Required | Description                    |
| ----------- | ------ | -------- | ------------------------------ |
| data-length | number | true     | Number of cells in this group. |

### Model

Bind a string with `x-model` on the inner input. The value is the concatenated code with no separators, and it updates on every character, paste, and clear. Setting it externally refills the cells, and characters outside the configured type are ignored.

### Events

Events are dispatched on the inner input, except `complete` which is dispatched on the root.

| Event    | Description                                                                              |
| -------- | ---------------------------------------------------------------------------------------- |
| input    | Fired on every change to the code.                                                       |
| change   | Fired alongside `input` when the user edits or pastes.                                   |
| complete | Fired once when the last empty cell is filled. The full code is in `event.detail.value`. |

### Validation timing

By default this control shows native-constraint errors only after the user attempts to submit the form, since the inner input is never edited directly. To validate on load instead, set `data-validate="immediate"` on a wrapping `x-h-fieldset`, `x-h-field`, or any ancestor element. Setting `aria-invalid="true"` on the inner input always shows the error immediately. See Fieldset for details.

### Data Slots

| Slot            | Element                                  |
| --------------- | ---------------------------------------- |
| `otp`           | `x-h-otp`                                |
| `otp-input`     | The native input inside `x-h-otp`        |
| `otp-group`     | `x-h-otp-group`                          |
| `otp-cell`      | Character box created by `x-h-otp-group` |
| `otp-separator` | `x-h-otp-separator`                      |

## Keyboard Handling

- `0-9` (and letters when alphanumeric) - Fill the focused cell and move to the next one.
- `Backspace` - Remove the character in the focused cell, or remove the previous one and move back when the focused cell is empty.
- `Delete` - Remove the character in the focused cell without moving.
- `Left` / `Right` - Move between cells, following the writing direction, as far as the first empty cell.
- `Home` - Jump to the first cell.
- `End` - Jump to the first empty cell, or to the last cell when the code is complete.
- `Tab` - Move out of the control, which is a single tab stop from the outside. Tabbing in lands on the first empty cell, or on the last cell when the code is complete.

Pasting a code, or picking one from the keyboard's suggestions on a phone, fills forward from the focused cell, so a partially entered code can be corrected without clearing it first.

## Accessibility

The cells are grouped in a `role="group"` labelled "One-time password" by default. Set an `aria-label` or `aria-labelledby` on the element to give it a more meaningful name, point a `<label for="...">` at the `id` of the inner input, or place it in an `x-h-field`, whose `x-h-label` then names the group without a `for`. A label that wraps the control does not name it and is not supported. Each cell gets its own label ("Digit 1 of 6") counting across every group, so screen readers announce the position in the whole code, and `data-cell-label` overrides the template. Separators are decorative and hidden from assistive technologies.

The inner input's `disabled`, `readonly`, `required`, and `aria-invalid` states are mirrored onto every cell, so the control announces and styles correctly without duplicating those attributes on the groups.

In an `x-h-field`, the field's description is linked to the cell where focus enters the code, so it is read once, when focus enters, and not again at every cell. While the code is invalid, every cell is linked to the error, and to the description if it still shows, so the error is read wherever focus lands.

A failed submit, and a click on a `<label for="...">` pointing at the `id` of the inner input, move focus to the first empty cell, or to the last cell when the code is complete.

## Examples

### Basic

```html
<div x-h-otp>
  <input name="code" />
  <div x-h-otp-group data-length="6"></div>
</div>
```

### Grouped

Each group declares its own `data-length`, and the full code is the groups read left to right. An `x-h-otp-separator` between two groups shows a visual break with whatever text it holds.

```html
<div x-h-otp>
  <input name="grouped" />
  <div x-h-otp-group data-length="3"></div>
  <div x-h-otp-separator>-</div>
  <div x-h-otp-group data-length="3"></div>
</div>
```

### PIN

```html
<div x-h-otp data-mask aria-label="PIN">
  <input name="pin" />
  <div x-h-otp-group data-length="4"></div>
</div>
```

### Alphanumeric

```html
<div x-h-otp data-type="alphanumeric">
  <input name="serial" />
  <div x-h-otp-group data-length="4"></div>
  <div x-h-otp-separator>-</div>
  <div x-h-otp-group data-length="4"></div>
</div>
```

### Small

```html
<div x-h-otp data-size="sm">
  <input name="small" />
  <div x-h-otp-group data-length="3"></div>
  <div x-h-otp-separator>-</div>
  <div x-h-otp-group data-length="3"></div>
</div>
```

### Binding a value

```html
<div x-data="{ code: '587231' }">
  <div x-h-otp>
    <input name="verification" x-model="code" />
    <div x-h-otp-group data-length="3"></div>
    <div x-h-otp-separator>-</div>
    <div x-h-otp-group data-length="3"></div>
  </div>
  <p class="mt-4 text-sm text-muted-foreground">Code: <span x-text="code || 'empty'"></span></p>
</div>
```

### Reacting to completion

```html
<div x-data="{ status: 'Waiting for the full code' }">
  <div x-h-otp @complete="status = 'Submitted ' + $event.detail.value">
    <input name="confirm" />
    <div x-h-otp-group data-length="4"></div>
  </div>
  <p class="mt-4 text-sm text-muted-foreground" x-text="status"></p>
</div>
```

### Disabled

```html
<div x-h-otp data-value="4821">
  <input name="disabled-code" disabled />
  <div x-h-otp-group data-length="3"></div>
  <div x-h-otp-separator>-</div>
  <div x-h-otp-group data-length="3"></div>
</div>
```

### In a field

The field's label names the code, and its description is read when focus enters the code. The label's `for` points at the inner input, so a click on the label moves focus into the code. A `pattern` requires every digit, since `minlength` does not apply to a value the control writes.

```html
<div x-h-field>
  <label x-h-label for="verification-code">Verification code</label>
  <div x-h-otp>
    <input id="verification-code" name="required-code" required pattern="[0-9]{6}" />
    <div x-h-otp-group data-length="6"></div>
  </div>
  <p x-h-field-description>Enter the six-digit code we sent you.</p>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/otp.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
