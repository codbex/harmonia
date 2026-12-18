# Radio

A single-choice input that allows users to select one option from a set.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 19)
- Directive (line 23)
- API (line 27)
  - Data Slots (line 29)
- Examples (line 35)
  - Invalid (line 60)
  - Disabled (line 73)
  - Selectable tiles (line 92)
- Notes (line 121)

## Usage

Use radio buttons when users must choose only one option from a group. All options must be clearly labeled and grouped logically. Avoid using radio buttons for independent yes/no choices as checkboxes are more appropriate in that case.

## Directive

- `x-h-radio`

## API

### Data Slots

| Slot    | Element     |
| ------- | ----------- |
| `radio` | `x-h-radio` |

## Examples

```html
<form class="flex flex-col gap-3">
  <div x-h-field data-orientation="horizontal">
    <span x-h-radio>
      <input type="radio" name="size" id="r_small" value="small" checked />
    </span>
    <label x-h-label for="r_small">Small</label>
  </div>
  <div x-h-field data-orientation="horizontal">
    <span x-h-radio>
      <input type="radio" name="size" id="r_medium" value="medium" />
    </span>
    <label x-h-label for="r_medium">Medium</label>
  </div>
  <div x-h-field data-orientation="horizontal">
    <span x-h-radio>
      <input type="radio" name="size" id="r_large" value="large" />
    </span>
    <label x-h-label for="r_large">Large</label>
  </div>
</form>
```

### Invalid

```html
<form class="flex flex-col gap-3">
  <div x-h-field data-orientation="horizontal">
    <span x-h-radio>
      <input type="radio" name="invalid_state" id="r_invalid" value="invalid" checked aria-invalid="true" />
    </span>
    <label x-h-label for="r_invalid">Invalid</label>
  </div>
</form>
```

### Disabled

```html
<form class="flex flex-col gap-3">
  <div x-h-field data-orientation="horizontal">
    <span x-h-radio>
      <input type="radio" name="plan" id="r_basic" value="basic" checked disabled />
    </span>
    <label x-h-label for="r_basic">Basic</label>
  </div>
  <div x-h-field data-orientation="horizontal">
    <span x-h-radio>
      <input type="radio" name="plan" id="r_pro" value="pro" disabled />
    </span>
    <label x-h-label for="r_pro">Pro</label>
  </div>
</form>
```

### Selectable tiles

Selectable tiles with radios of the same `name` make a single choice. See the Tile page for the group roles.

```html
<div x-h-tile-group role="radiogroup" aria-label="Tier" class="flex flex-col gap-2">
  <label x-h-tile>
    <span x-h-radio>
      <input type="radio" name="tier" value="starter" checked />
    </span>
    <div x-h-tile-content>
      <div x-h-tile-title>Starter</div>
      <p x-h-tile-description>For individuals getting started</p>
    </div>
  </label>
  <label x-h-tile>
    <span x-h-radio>
      <input type="radio" name="tier" value="pro" />
    </span>
    <div x-h-tile-content>
      <div x-h-tile-title>Pro</div>
      <p x-h-tile-description>For growing teams</p>
    </div>
  </label>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/radio.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
