# Fieldset

A container that groups related form elements, including labels, controls, and helper text, to create accessible and organized input sections. Fieldsets improve the structure and clarity of complex forms.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 33)
- Behavior (line 37)
- Directives (line 45)
- API (line 59)
  - Attributes (line 61)
  - Modifiers (line 85)
  - Validation timing (line 93)
  - Data Slots (line 112)
- Accessibility (line 126)
- Examples (line 134)
  - Invalid field with error message (line 260)
  - Field with description and error message (line 278)
  - Error about several fields (line 297)
  - Responsive field (line 332)
  - Horizontal field (line 349)
  - Horizontal field with description and error message (line 366)
  - Disabled field with enabled input (line 385)
  - Disabled field with disabled input (line 402)
  - Checkbox and radio groups (line 419)
  - Checkbox with a description (line 476)
  - Switch with a description (line 498)
  - Selectable tile (line 530)
- Notes (line 548)

## Usage

Use fieldsets to logically group related inputs, such as multiple options within a survey or sections of a settings form. Each fieldset should include a descriptive legend or label to maintain accessibility and provide context for users navigating the form. For a choice where the whole box is the control, use a selectable Tile instead of a field.

## Behavior

A field holds at most one label, one description and one error. By default a field stacks its label above its control.

A field can work on its own, with no fieldset, field group or form around it. Only the responsive orientation needs a field group, whose width it follows.

A field error shows only inside a field, and only while a control in that field is invalid. A control is invalid when it has `aria-invalid="true"`, or when it fails a native constraint such as `required` (see Validation timing). For an error about several fields or the whole form, use a fieldset error.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-fieldset`
- `x-h-legend`
- `x-h-field-group`
- `x-h-field`
- `x-h-field-content`
- `x-h-field-title`
- `x-h-field-description`
- `x-h-field-error`
- `x-h-fieldset-error`

## API

### Attributes

> **Warning:**
> `x-h-field-title` is deprecated and will be removed in the next major version. Use `x-h-label` instead.

#### x-h-field-group

| Attribute | Values                 | Required | Description                                                                                 |
| --------- | ---------------------- | -------- | ------------------------------------------------------------------------------------------- |
| data-type | `checkbox`<br/>`radio` | false    | Tightens the spacing between fields when the group contains only checkboxes or only radios. |

#### x-h-field

| Attribute        | Values                                       | Required | Description                                                                                                                                                                      |
| ---------------- | -------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-disabled    | boolean                                      | false    | Applies a disabled style to the field and label. Does NOT disable inputs.                                                                                                        |
| data-orientation | `vertical`<br/>`horizontal`<br/>`responsive` | false    | Changes the alignment of the label and input. A vertical field gives every control its full width, except a checkbox, radio, switch or vertical range, which keeps its own size. |

#### x-h-field-description

| Attribute          | Values  | Required | Description                                                                                                        |
| ------------------ | ------- | -------- | ------------------------------------------------------------------------------------------------------------------ |
| data-hide-on-error | boolean | false    | When enabled, the description will be hidden when the input is invalid, and the error message will appear instead. |

### Modifiers

#### x-h-legend

| Modifier | Description                    |
| -------- | ------------------------------ |
| label    | Makes the legend text smaller. |

### Validation timing

By default a control with a failing native constraint (for example a `required` empty input) only shows its invalid styling after the user has interacted with it (edited and blurred it) or attempted to submit the form, not on page load. Set `data-validate` to change when native-constraint errors appear:

| Value         | Behavior                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------- |
| `interaction` | Default. Invalid styling appears only after user interaction or a submit attempt.           |
| `immediate`   | Invalid styling appears immediately, including on page load, while the constraint is unmet. |

Put `data-validate` on a field, a fieldset or any element around them, and it applies to every control inside:

```html
<fieldset x-h-fieldset data-validate="immediate">
  <!-- every control inside validates on load -->
</fieldset>
```

This affects only native constraint validation (`:invalid`). Setting `aria-invalid="true"` yourself always shows the invalid styling immediately, in either mode - use it for programmatic or server-side errors.

### Data Slots

| Slot                | Element                        |
| ------------------- | ------------------------------ |
| `fieldset`          | `x-h-fieldset`                 |
| `legend`            | `x-h-legend`                   |
| `field-group`       | `x-h-field-group`              |
| `field`             | `x-h-field`                    |
| `field-content`     | `x-h-field-content`            |
| `field-title`       | `x-h-field-title` (deprecated) |
| `field-description` | `x-h-field-description`        |
| `field-error`       | `x-h-field-error`              |
| `fieldset-error`    | `x-h-fieldset-error`           |

## Accessibility

Screen readers read a field's description and error with its control, but only while they are shown. The control is the one the field's label points to with `for`. A Select, a One-Time Password Input and a Range need no `for`, and the field's label names them unless they have a name of their own. Ids you add to the control's `aria-describedby` yourself are kept.

A description outside a field, such as one under a legend, is not linked to anything. To have screen readers read it with the legend, add its `id` to the fieldset's `aria-describedby`.

A field error is not announced when it appears. It is read when its control takes focus, for example after a failed submit, when the browser moves focus to the first invalid control. A fieldset error has `role="alert"` unless you set another role, so screen readers announce it when it appears.

## Examples

```html
<form>
  <div x-h-field-group>
    <fieldset x-h-fieldset>
      <legend x-h-legend>Card Payment</legend>
      <p x-h-field-description>Enter your card and billing information</p>
      <div x-h-field-group>
        <div x-h-field>
          <label x-h-label for="formCardName" data-indicator="end">Name on Card</label>
          <input x-h-input id="formCardName" placeholder="John Doe" required />
        </div>
        <div x-h-field>
          <label x-h-label for="formCardNumber" data-indicator="end">Card Number</label>
          <input x-h-input type="text" id="formCardNumber" placeholder="2141 9614 2401 7895" required />
          <p x-h-field-error>Enter your 16-digit card number</p>
          <p x-h-field-description data-hide-on-error="true">This is just a demo. Do NOT enter your real card number.</p>
        </div>
        <div class="grid grid-cols-3 gap-4">
          <div x-h-field>
            <label x-h-label for="formCardMonth" data-indicator="end">Month</label>
            <div x-h-select>
              <input data-id="formCardMonth" x-h-select-input placeholder="MM" required />
              <div x-h-select-content>
                <div x-h-select-list>
                  <div x-h-select-option="'01'" data-value="01"></div>
                  <div x-h-select-option="'02'" data-value="02"></div>
                  <div x-h-select-option="'03'" data-value="03"></div>
                  <div x-h-select-option="'04'" data-value="04"></div>
                  <div x-h-select-option="'05'" data-value="05"></div>
                  <div x-h-select-option="'06'" data-value="06"></div>
                  <div x-h-select-option="'07'" data-value="07"></div>
                  <div x-h-select-option="'08'" data-value="08"></div>
                  <div x-h-select-option="'09'" data-value="09"></div>
                  <div x-h-select-option="'10'" data-value="10"></div>
                  <div x-h-select-option="'11'" data-value="11"></div>
                  <div x-h-select-option="'12'" data-value="12"></div>
                </div>
              </div>
            </div>
          </div>
          <div x-h-field>
            <label x-h-label for="formCardYear" data-indicator="end">Year</label>
            <div x-h-select>
              <input data-id="formCardYear" x-h-select-input placeholder="YYYY" required />
              <div
                x-h-select-content
                x-data="{
                  years: (() => {
                    let year = new Date().getFullYear();
                    let allYears = [];
                    for (let y = 0; y <= 10; y++) allYears.push(year + y);
                    return allYears;
                  })(),
                }"
              >
                <div x-h-select-list>
                  <template x-for="year in years">
                    <div x-h-select-option="year" :data-value="year"></div>
                  </template>
                </div>
              </div>
            </div>
          </div>
          <div x-h-field>
            <label x-h-label for="formCVV" data-indicator="end">CVV</label>
            <input x-h-input id="formCVV" placeholder="123" required />
          </div>
        </div>
      </div>
    </fieldset>
    <div x-h-separator data-orientation="horizontal"></div>
    <fieldset x-h-fieldset>
      <legend x-h-legend>Delivery time</legend>
      <p x-h-field-description>The date and time when the package will be delivered to you</p>
      <div x-h-field-group>
        <div class="grid grid-cols-2 gap-4">
          <div x-h-field>
            <label x-h-label for="delivery-dp" data-indicator="end">Date</label>
            <div x-h-date-picker>
              <input type="text" id="delivery-dp" required />
              <button x-h-date-picker-trigger aria-label="Choose date"></button>
              <div x-h-date-picker-popup></div>
            </div>
          </div>
          <div x-h-field>
            <label x-h-label for="delivery-tp" data-indicator="end">Time</label>
            <div x-h-time-picker>
              <input type="text" id="delivery-tp" x-h-time-picker-input required />
              <div x-h-time-picker-popup></div>
            </div>
          </div>
        </div>
      </div>
    </fieldset>
    <div x-h-separator data-orientation="horizontal"></div>
    <fieldset x-h-fieldset>
      <legend x-h-legend>Billing Address</legend>
      <p x-h-field-description>The billing address associated with your payment method</p>
      <div x-h-field-group>
        <div x-h-field data-orientation="horizontal">
          <span x-h-checkbox>
            <input type="checkbox" id="formShippingCheckbox" checked />
          </span>
          <label x-h-label for="formShippingCheckbox" class="font-normal">Same as shipping address</label>
        </div>
      </div>
    </fieldset>
    <fieldset x-h-fieldset>
      <div x-h-field-group>
        <div x-h-field>
          <label x-h-label for="formComments">Comments</label>
          <textarea x-h-textarea id="formComments" placeholder="Add any additional comments" class="resize-none"></textarea>
        </div>
      </div>
    </fieldset>
    <div x-h-field data-orientation="horizontal">
      <span class="flex-1"></span>
      <button x-h-button data-variant="primary" type="submit">Submit</button>
      <button x-h-button data-variant="outline" type="button">Cancel</button>
    </div>
  </div>
</form>
```

### Invalid field with error message

When you type something in the input below, it will no longer be invalid and the error message will disappear.

```html
<form>
  <fieldset x-h-fieldset data-validate="immediate">
    <div x-h-field-group>
      <div x-h-field>
        <label x-h-label for="errorMessage">Invalid</label>
        <input x-h-input id="errorMessage" placeholder="Input invalid" required />
        <p x-h-field-error>The input cannot be empty</p>
      </div>
    </div>
  </fieldset>
</form>
```

### Field with description and error message

When you type something in the input below, the error message will disappear and the description will be shown.

```html
<form>
  <fieldset x-h-fieldset data-validate="immediate">
    <div x-h-field-group>
      <div x-h-field>
        <label x-h-label for="descError">Word</label>
        <input x-h-input id="descError" placeholder="Something" required />
        <p x-h-field-error>Must not be empty!</p>
        <p x-h-field-description data-hide-on-error="true">This field holds random text.</p>
      </div>
    </div>
  </fieldset>
</form>
```

### Error about several fields

A fieldset error holds a message about several fields or the whole form, such as a check across two fields or an answer from the server. It is always shown, so add and remove it with `x-if`. Add its `id` to the `aria-describedby` of each control it is about, so screen readers read it with them. Lower the minimum below the maximum and the error disappears.

```html
<form
  x-data="{
    min: 80,
    max: 40,
    get reversed() {
      return typeof this.min === 'number' && typeof this.max === 'number' && this.min > this.max;
    },
  }"
>
  <fieldset x-h-fieldset>
    <legend x-h-legend>Price range</legend>
    <div x-h-field-group>
      <div class="grid grid-cols-2 gap-4">
        <div x-h-field>
          <label x-h-label for="priceMin">Minimum</label>
          <input x-h-input type="number" id="priceMin" x-model.number="min" :aria-invalid="reversed" aria-describedby="priceRangeError" />
        </div>
        <div x-h-field>
          <label x-h-label for="priceMax">Maximum</label>
          <input x-h-input type="number" id="priceMax" x-model.number="max" :aria-invalid="reversed" aria-describedby="priceRangeError" />
        </div>
      </div>
      <template x-if="reversed">
        <p x-h-fieldset-error id="priceRangeError">The minimum price must not be higher than the maximum.</p>
      </template>
    </div>
  </fieldset>
</form>
```

### Responsive field

`data-orientation="responsive"` switches the field from stacked to side by side once the field group is wide enough. _You may need to resize the window to see it switching between horizontal and vertical._

```html
<form>
  <fieldset x-h-fieldset>
    <div x-h-field-group>
      <div x-h-field data-orientation="responsive">
        <label x-h-label for="responsiveDemo">Word</label>
        <input x-h-input id="responsiveDemo" placeholder="Something" />
      </div>
    </div>
  </fieldset>
</form>
```

### Horizontal field

With `data-orientation="horizontal"` the label and the control sit side by side.

```html
<form>
  <fieldset x-h-fieldset>
    <div x-h-field-group>
      <div x-h-field data-orientation="horizontal">
        <label x-h-label for="horizontalDemo">Word</label>
        <input x-h-input id="horizontalDemo" placeholder="Something" />
      </div>
    </div>
  </fieldset>
</form>
```

### Horizontal field with description and error message

In horizontal orientation the label stays beside the input, while the error and description are shown below the input. When you type something in the input below, the error message will disappear and the description will be shown.

```html
<form>
  <fieldset x-h-fieldset data-validate="immediate">
    <div x-h-field-group>
      <div x-h-field data-orientation="horizontal">
        <label x-h-label for="horizontalDescError">Word</label>
        <input x-h-input id="horizontalDescError" placeholder="Something" required />
        <p x-h-field-error>Must not be empty!</p>
        <p x-h-field-description data-hide-on-error="true">This field holds random text.</p>
      </div>
    </div>
  </fieldset>
</form>
```

### Disabled field with enabled input

<br/>

```html
<form>
  <fieldset x-h-fieldset>
    <div x-h-field-group>
      <div x-h-field data-disabled="true">
        <label x-h-label for="visuallyDisabled">Label Disabled</label>
        <input x-h-input id="visuallyDisabled" placeholder="Input still active" />
      </div>
    </div>
  </fieldset>
</form>
```

### Disabled field with disabled input

<br/>

```html
<form>
  <fieldset x-h-fieldset>
    <div x-h-field-group>
      <div x-h-field data-disabled="true">
        <label x-h-label for="fullyDisabled">Label Disabled</label>
        <input x-h-input id="fullyDisabled" placeholder="Input inactive" disabled />
      </div>
    </div>
  </fieldset>
</form>
```

### Checkbox and radio groups

Set `data-type` on a field group that contains only checkboxes or only radios to tighten the spacing between its fields. Each fieldset names its description in `aria-describedby`.

```html
<form class="vbox gap-6">
  <fieldset x-h-fieldset aria-describedby="notifyHint">
    <legend x-h-legend>Notifications</legend>
    <p x-h-field-description id="notifyHint">Choose how you want to be notified</p>
    <div x-h-field-group data-type="checkbox">
      <div x-h-field data-orientation="horizontal">
        <span x-h-checkbox>
          <input type="checkbox" id="notifyEmail" checked />
        </span>
        <label x-h-label for="notifyEmail" class="font-normal">Email</label>
      </div>
      <div x-h-field data-orientation="horizontal">
        <span x-h-checkbox>
          <input type="checkbox" id="notifySms" />
        </span>
        <label x-h-label for="notifySms" class="font-normal">SMS</label>
      </div>
      <div x-h-field data-orientation="horizontal">
        <span x-h-checkbox>
          <input type="checkbox" id="notifyPush" checked />
        </span>
        <label x-h-label for="notifyPush" class="font-normal">Push notifications</label>
      </div>
    </div>
  </fieldset>
  <fieldset x-h-fieldset aria-describedby="planHint">
    <legend x-h-legend>Plan</legend>
    <p x-h-field-description id="planHint">Pick the plan that fits your team</p>
    <div x-h-field-group data-type="radio">
      <div x-h-field data-orientation="horizontal">
        <span x-h-radio>
          <input type="radio" name="plan" id="planFree" value="free" checked />
        </span>
        <label x-h-label for="planFree" class="font-normal">Free</label>
      </div>
      <div x-h-field data-orientation="horizontal">
        <span x-h-radio>
          <input type="radio" name="plan" id="planPro" value="pro" />
        </span>
        <label x-h-label for="planPro" class="font-normal">Pro</label>
      </div>
      <div x-h-field data-orientation="horizontal">
        <span x-h-radio>
          <input type="radio" name="plan" id="planTeam" value="team" />
        </span>
        <label x-h-label for="planTeam" class="font-normal">Team</label>
      </div>
    </div>
  </fieldset>
</form>
```

### Checkbox with a description

In a horizontal field, `x-h-field-content` groups a label and a description in a column beside a checkbox, radio or switch, and the control aligns with the first line of the label. With the control before it, the field reads as a consent line.

```html
<form>
  <fieldset x-h-fieldset>
    <div x-h-field-group>
      <div x-h-field data-orientation="horizontal">
        <span x-h-checkbox>
          <input type="checkbox" id="termsCheckbox" />
        </span>
        <div x-h-field-content>
          <label x-h-label for="termsCheckbox">Accept the terms and conditions</label>
          <p x-h-field-description>By checking this box you agree to the terms of service and the privacy policy.</p>
        </div>
      </div>
    </div>
  </fieldset>
</form>
```

### Switch with a description

With the switch after `x-h-field-content`, the field is a settings row with the switch at the end.

```html
<form>
  <fieldset x-h-fieldset>
    <legend x-h-legend>Security</legend>
    <div x-h-field-group>
      <div x-h-field data-orientation="horizontal">
        <div x-h-field-content>
          <label x-h-label for="mfaSwitch">Multi-factor authentication</label>
          <p x-h-field-description>Ask for a code from the authenticator app at every sign-in.</p>
        </div>
        <span x-h-switch>
          <input type="checkbox" id="mfaSwitch" checked />
        </span>
      </div>
      <div x-h-field data-orientation="horizontal">
        <div x-h-field-content>
          <label x-h-label for="alertsSwitch">Sign-in alerts</label>
          <p x-h-field-description>Send an email when a new device signs in.</p>
        </div>
        <span x-h-switch>
          <input type="checkbox" id="alertsSwitch" />
        </span>
      </div>
    </div>
  </fieldset>
</form>
```

### Selectable tile

A choice where the whole box is the control is a selectable tile. The Tile page shows checkbox and radio groups of them.

```html
<label x-h-tile>
  <span x-h-checkbox>
    <input type="checkbox" />
  </span>
  <div x-h-tile-content>
    <div x-h-tile-title>Same as billing address</div>
    <p x-h-tile-description>Click anywhere on the tile to check it</p>
  </div>
</label>
```

Full docs: https://www.codbex.com/harmonia/components/fieldset.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
