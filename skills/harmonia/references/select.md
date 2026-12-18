# Select

Allows users to choose one or more items from a predefined list of options. This component provides a compact way to present choices without overwhelming the interface.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 35)
- Behavior (line 39)
- Directives (line 43)
- API (line 58)
  - Attributes (line 60)
  - Modifiers (line 99)
  - Model (line 107)
  - Validation timing (line 113)
  - Data Slots (line 117)
- Keyboard Handling (line 135)
- Accessibility (line 151)
- Examples (line 171)
  - With a label (line 173)
  - Labels written in the markup (line 193)
  - With model (line 212)
  - With descriptions and icons (line 260)
  - Clearable (line 286)
  - Multiple (line 303)
  - With a number model (line 353)
  - No model (line 376)
  - Invalid (line 393)
  - Disabled (line 410)
  - With groups (line 437)
  - With a custom action (line 461)
- Notes (line 504)

## Usage

Use the Select component without a search option when there are a limited number of options, ideally 12 or fewer. For longer lists, enable the search feature. For a single choice from a list that stays open on the page, use a Listbox.

## Behavior

A label that comes from data is given as the option's expression, such as `x-h-select-option="option.label"`. `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` and `x-h-include` replace everything inside their element, the option's label and check mark included, so on the `x-h-select-option` element itself they throw an error.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-select`
- `x-h-select-input`
- `x-h-select-content`
- `x-h-select-search`
- `x-h-select-list`
- `x-h-select-group`
- `x-h-select-label`
- `x-h-select-option`
- `x-h-select-separator`
- `x-h-select-action`

## API

### Attributes

#### x-h-select

| Attribute      | Type               | Required | Description                                                                                                                                                            |
| -------------- | ------------------ | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-size      | `sm`<br/>`default` | false    | Changes the size of the select button.                                                                                                                                 |
| data-clearable | boolean            | false    | When set to `true`, allows the current selection to be cleared by clicking the already-selected option again. By default, re-clicking a selected option has no effect. |

#### x-h-select-input

| Attribute | Type   | Required | Description                                                                                                                                                               |
| --------- | ------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-id   | string | false    | Sets the `id` of the select trigger, so it can be referenced by a `<label for="...">` or reached programmatically. Not to be confused with the `id` of the input element. |

#### x-h-select-content

| Attribute  | Type                                                                                                                                                                          | Required | Description                                     |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------- |
| data-align | `bottom-start`<br/>`bottom`<br/>`bottom-end`<br/>`right-start`<br/>`right`<br/>`right-end`<br/>`left-start`<br/>`left`<br/>`left-end`<br/>`top-start`<br/>`top`<br/>`top-end` | false    | Aligns the select body relative to the trigger. |

#### x-h-select-option

| Attribute        | Type    | Required | Description                                                                                                                                                                                                         |
| ---------------- | ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `self`           | string  | false    | Sets the label of the option. Expects a string literal or a reference to a variable. Replaces the text written inside the option, which is the label when the expression is missing or gives `null` or `undefined`. |
| data-value       | string  | false    | Sets the value of the option.                                                                                                                                                                                       |
| data-description | string  | false    | Sets a secondary line of text shown under the label in a muted color. Included in the search only when the search opts in.                                                                                          |
| aria-disabled    | boolean | false    | Marks the option unavailable while keeping it focusable and announced.                                                                                                                                              |

To show a leading icon or image, place an `<svg>` or `<img>` element directly inside the option. It is always positioned first, before the label. Set the appropriate accessibility attributes on it yourself (an empty `alt` for a decorative image, or an `aria-label` for a meaningful one).

#### x-h-select-search

| Attribute         | Type                                                           | Required | Description                                                                                                                                                                                     |
| ----------------- | -------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-filter       | `starts-with`<br />`contains`<br />`contains-each`<br />`none` | false    | Defines the search matching strategy. Use `none` to disable built-in filtering and implement custom search behavior. With the 'contains-each' filter, search terms are separated using space.   |
| data-include-desc | boolean                                                        | false    | When set to `true`, the option descriptions are also matched against the search. Applies to the `contains` and `contains-each` filters. The `starts-with` filter always matches the label only. |

### Modifiers

#### x-h-select

| Modifier | Description                                                                                         |
| -------- | --------------------------------------------------------------------------------------------------- |
| table    | Required when the control is inside a table cell. See Table. |

### Model

Bind the selected value with `x-model` on the `x-h-select-input` input. The model holds the `data-value` of the chosen option. When the model holds an array, the select becomes a multiple select and the array holds the `data-value` of every chosen option.

A model value is matched to an option by its string form, so a model holding a number, such as a record id from a JSON API, finds the option whose `data-value` is that number. A pick is written back as a string, just like a native `<select>` does, and a cleared selection as an empty string. With `x-model.number` a pick is written back as a number instead, with the conversion of Alpine's own modifier - a `data-value` that reads as a number is written as that number, any other stays a string, and a cleared selection is written as `null`.

### Validation timing

By default this control shows native-constraint errors (for example `required`) only after the user interacts with it or attempts to submit, not on page load. For a select, interacting means opening its list and closing it again. To validate on load instead, set `data-validate="immediate"` on a wrapping `x-h-fieldset`, `x-h-field`, or any ancestor element. Setting `aria-invalid="true"` yourself always shows the error immediately. See Fieldset for details.

### Data Slots

| Slot                  | Element                                      |
| --------------------- | -------------------------------------------- |
| `select`              | `x-h-select`                                 |
| `cell-input-select`   | `x-h-select.table`                           |
| `select-native-input` | `x-h-select-input`                           |
| `select-input`        | Trigger button created by `x-h-select-input` |
| `select-content`      | `x-h-select-content`                         |
| `select-search`       | `x-h-select-search`                          |
| `select-search-input` | Search input created by `x-h-select-search`  |
| `select-list`         | `x-h-select-list`                            |
| `select-group`        | `x-h-select-group`                           |
| `select-label`        | `x-h-select-label`                           |
| `select-option`       | `x-h-select-option`                          |
| `select-separator`    | `x-h-select-separator`                       |
| `select-action`       | `x-h-select-action`                          |

## Keyboard Handling

The user can use the following keyboard shortcuts in order to navigate through the select:

- `Up` / `Down` - Moves focus to the previous or next option.
- `Home` / `Page Up` - Moves focus to the first option.
- `End` / `Page Down` - Moves focus to the last option.
- `Enter` / `Space` - Selects the focused option. If the list is closed, opens it.
- `Esc` - Closes the list without changing the current selection.
- `Tab` / `Shift+Tab` - Closes the list and moves focus to the next or previous focusable element.
- `Character keys (A-Z)` - Moves focus to the next option starting with the typed character, cycling through the matches when the same character is repeated. When the select has a search, the character goes to the search input instead.

Options the search has filtered out are skipped, since they are not on screen. Disabled options stay reachable and are announced as unavailable, but they cannot be chosen.

A custom action (`x-h-select-action`) is the last stop in the arrow order. `Down` from the last option moves to it and `Up` from the first option wraps to it. `Enter` / `Space` on the action activate it and leave the list open.

## Accessibility

The select follows the WAI-ARIA listbox pattern. The trigger is a button exposed as a `combobox` that reports its popup state through `aria-haspopup` and `aria-expanded`, the list is a `listbox`, and each option is an `option` whose accessible name comes from its label. A roving tab stop moves between the options while the list is open. Groups are exposed as `role="group"` named by their label, and a multiple select marks the list `aria-multiselectable`.

The native input is kept out of the accessibility tree, so the trigger is the element assistive technologies see, and what you set on the input for naming and state is applied to the trigger for you. The `disabled`, `required` and `aria-invalid` attributes are mirrored onto the trigger, so the select is announced as disabled, required or invalid. A failed submit moves focus to the trigger.

Give the select a name in one of three ways:

- `aria-label` or `aria-labelledby` on the `x-h-select-input` input. It wins over both labels below.
- A `<label for="...">` pointing at the `id` of that input. A click on the label moves focus to the trigger.
- An `x-h-label` in the same `x-h-field`, which needs no `for`. The field's description and error are linked to the trigger too.

To have a click on a label open the list, set `data-id` on the input and point the label's `for` at that value. `data-id` becomes the `id` of the trigger. Prefer `aria-labelledby` for the name, since it is honoured more consistently than a `<label>` pointing at a button.

The search is its own `combobox`, named "Search" by default. Set an `aria-label` on the `x-h-select-search` element to name it something else.

An option disabled with `aria-disabled="true"` keeps its place in the arrow order so screen readers announce it as unavailable, but it cannot be selected by keyboard or by mouse.

A custom action is a `<button>` placed outside the listbox, so it is announced as a button when the arrow keys reach it. Set `aria-busy="true"` on it while it loads.

## Examples

### With a label

Inside an `x-h-field`, an `x-h-label` names the select automatically. Point its `for` at the `data-id` of the trigger as well, and clicking the label opens the list.

```html
<div x-h-field>
  <label x-h-label for="fruit-trigger">Fruit</label>
  <div x-h-select>
    <input x-h-select-input data-id="fruit-trigger" placeholder="Select" />
    <div x-h-select-content>
      <div x-h-select-list>
        <div x-h-select-option="'Apple'" data-value="apple"></div>
        <div x-h-select-option="'Banana'" data-value="banana"></div>
        <div x-h-select-option="'Grapes'" data-value="grapes"></div>
      </div>
    </div>
  </div>
</div>
```

### Labels written in the markup

A page rendered on the server can write each label inside its option. The second option's expression gives `null`, so it shows the written label.

```html
<div x-data="{ pearLabel: null }">
  <div x-h-select>
    <input x-h-select-input placeholder="Select" aria-label="Fruit" />
    <div x-h-select-content>
      <div x-h-select-list>
        <div x-h-select-option data-value="apple">Apple</div>
        <div x-h-select-option="pearLabel" data-value="pear">Pear</div>
        <div x-h-select-option data-value="plum">Plum</div>
      </div>
    </div>
  </div>
</div>
```

### With model

```html
<div x-data="selectData">
  <div x-h-select>
    <input x-h-select-input :placeholder="placeholder" x-model="selected" aria-label="Fruit" />
    <div x-h-select-content>
      <div x-h-select-search></div>
      <div x-h-select-list>
        <div x-h-select-group>
          <div x-h-select-label>Fruits</div>
          <template x-for="option in items">
            <div x-h-select-option="option.label" :data-value="option.value"></div>
          </template>
        </div>
      </div>
    </div>
  </div>
</div>
<script>
  Alpine.data('selectData', () => ({
    getOriginalItems() {
      return [
        { label: 'Apple', value: 'apple' },
        { label: 'Banana', value: 'banana' },
        { label: 'Blueberry', value: 'blueberry' },
        { label: 'Grapes', value: 'grapes' },
        { label: 'Pineapple', value: 'pineapple' },
        { label: 'Jamaican tangelo', value: 'jamaicanTangelo' },
      ];
    },
    selected: 'banana',
    placeholder: 'Select',
    items: [],
    addFromSearch(event) {
      let nItems = this.getOriginalItems();
      nItems.forEach((element) => {
        element.label = `${event.target.value}${element.label}`;
      });
      this.items = nItems;
    },
    init() {
      this.items = this.getOriginalItems();
    },
  }));
</script>
```

### With descriptions and icons

Give an option a secondary line of text with `data-description`, and a leading icon by placing an `<svg>` (or `<img>`) directly inside it. Set `data-include-desc="true"` on the search to match the descriptions as well as the labels. Try searching for "monthly" or "instant".

```html
<div x-data="{ plan: 'pro' }">
  <div x-h-select>
    <input x-h-select-input placeholder="Select a plan" x-model="plan" aria-label="Plan" />
    <div x-h-select-content>
      <div x-h-select-search data-filter="contains" data-include-desc="true"></div>
      <div x-h-select-list>
        <div x-h-select-option="'Free'" data-value="free" data-description="For personal projects">
          <svg x-h-icon data-icon="home" role="presentation"></svg>
        </div>
        <div x-h-select-option="'Pro'" data-value="pro" data-description="For small teams, billed monthly">
          <svg x-h-icon data-icon="star" role="presentation"></svg>
        </div>
        <div x-h-select-option="'Enterprise'" data-value="enterprise" data-description="Instant onboarding and priority support">
          <svg x-h-icon data-icon="bell" role="presentation"></svg>
        </div>
      </div>
    </div>
  </div>
</div>
```

### Clearable

```html
<div x-data="{ selected: 'opt-1' }">
  <div x-h-select data-clearable="true">
    <input x-h-select-input placeholder="Select" x-model="selected" aria-label="Option" />
    <div x-h-select-content>
      <div x-h-select-list>
        <div x-h-select-option="'Option 1'" data-value="opt-1"></div>
        <div x-h-select-option="'Option 2'" data-value="opt-2"></div>
        <div x-h-select-option="'Option 3'" data-value="opt-3"></div>
      </div>
    </div>
  </div>
</div>
```

### Multiple

The input automatically switches modes based on the model. If you want to select multiple items, pass an array as the model.

```html
<div x-data="selectMultipleData">
  <div x-h-select>
    <input x-h-select-input :placeholder="placeholder" x-model="selected" aria-label="Fruits" />
    <div x-h-select-content>
      <div x-h-select-search></div>
      <div x-h-select-list>
        <div x-h-select-group>
          <div x-h-select-label>Fruits</div>
          <template x-for="option in items">
            <div x-h-select-option="option.label" :data-value="option.value"></div>
          </template>
        </div>
      </div>
    </div>
  </div>
</div>
<script>
  Alpine.data('selectMultipleData', () => ({
    getOriginalItems() {
      return [
        { label: 'Apple', value: 'apple' },
        { label: 'Banana', value: 'banana' },
        { label: 'Blueberry', value: 'blueberry' },
        { label: 'Grapes', value: 'grapes' },
        { label: 'Pineapple', value: 'pineapple' },
        { label: 'Jamaican tangelo', value: 'jamaicanTangelo' },
      ];
    },
    selected: ['apple', 'banana'],
    placeholder: 'Select',
    items: [],
    addFromSearch(event) {
      let nItems = this.getOriginalItems();
      nItems.forEach((element) => {
        element.label = `${event.target.value}${element.label}`;
      });
      this.items = nItems;
    },
    init() {
      this.items = this.getOriginalItems();
    },
  }));
</script>
```

### With a number model

A model holding a number shows its option without anything extra. Add `x-model.number` so a pick is written back as a number too, instead of a string.

```html
<div x-data="{ locationId: 2, locations: [{ id: 1, name: 'North clinic' }, { id: 2, name: 'South clinic' }] }" class="flex flex-col gap-2">
  <div x-h-field>
    <label x-h-label for="location-trigger">Location</label>
    <div x-h-select>
      <input x-h-select-input data-id="location-trigger" placeholder="Select a location" x-model.number="locationId" />
      <div x-h-select-content>
        <div x-h-select-list>
          <template x-for="location in locations" :key="location.id">
            <div x-h-select-option="location.name" :data-value="location.id"></div>
          </template>
        </div>
      </div>
    </div>
  </div>
  <p>Model: <span x-text="JSON.stringify(locationId)"></span></p>
</div>
```

### No model

```html
<div x-h-select>
  <input x-h-select-input placeholder="Select" aria-label="Option" />
  <div x-h-select-content>
    <div x-h-select-list>
      <div x-h-select-option="'Option 1'" data-value="1"></div>
      <div x-h-select-option="'Option 2'" data-value="2"></div>
      <div x-h-select-option="'Option 3'" data-value="3"></div>
      <div x-h-select-option="'Option 4'" data-value="4" aria-disabled="true"></div>
      <div x-h-select-option="'Option 5'" data-value="5"></div>
    </div>
  </div>
</div>
```

### Invalid

Reacts to the native invalid state or to the `aria-invalid` attribute.

```html
<div x-h-select>
  <input x-h-select-input placeholder="Select" aria-label="Option" aria-invalid="true" />
  <div x-h-select-content>
    <div x-h-select-list>
      <div x-h-select-option="'Option 1'" data-value="1"></div>
      <div x-h-select-option="'Option 2'" data-value="2"></div>
      <div x-h-select-option="'Option 3'" data-value="3"></div>
    </div>
  </div>
</div>
```

### Disabled

Set the native `disabled` attribute on the `x-h-select-input` input to disable the whole select. To disable a single option, use `aria-disabled="true"` on it instead. A disabled option is dimmed and cannot be chosen, but the arrow keys still reach it so screen readers announce it as unavailable.

```html
<div x-h-select>
  <input x-h-select-input placeholder="Select" aria-label="Disabled select" disabled />
  <div x-h-select-content>
    <div x-h-select-list>
      <div x-h-select-option="'Option 1'" data-value="1"></div>
      <div x-h-select-option="'Option 2'" data-value="2"></div>
      <div x-h-select-option="'Option 3'" data-value="3"></div>
    </div>
  </div>
</div>
<div x-h-select>
  <input x-h-select-input placeholder="Select" aria-label="Option" />
  <div x-h-select-content>
    <div x-h-select-list>
      <div x-h-select-option="'Option 1'" data-value="1"></div>
      <div x-h-select-option="'Option 2'" data-value="2" aria-disabled="true"></div>
      <div x-h-select-option="'Option 3'" data-value="3"></div>
    </div>
  </div>
</div>
```

### With groups

```html
<div x-h-select>
  <input x-h-select-input placeholder="Select" aria-label="Option" />
  <div x-h-select-content>
    <div x-h-select-list>
      <div x-h-select-group>
        <div x-h-select-label>First two options</div>
        <div x-h-select-option="'Option 1'" data-value="1"></div>
        <div x-h-select-option="'Option 2'" data-value="2"></div>
      </div>
      <div x-h-select-group>
        <div x-h-select-label>The rest</div>
        <div x-h-select-option="'Option 3'" data-value="3"></div>
        <div x-h-select-option="'Option 4'" data-value="4"></div>
        <div x-h-select-separator></div>
        <div x-h-select-option="'Option 5'" data-value="5"></div>
      </div>
    </div>
  </div>
</div>
```

### With a custom action

An `x-h-select-action` on a `<button>` adds a custom action below the options, such as loading the next page of a long list, refreshing the options or adding a new one. Place the button inside `x-h-select-content`, after `x-h-select-list`. It stays in view while the options scroll, and activating it leaves the list open. Remove it with `x-if` when it is not needed, since an action hidden with `x-show` or the `hidden` attribute still leaves its dividing line under the options.

```html
<div
  x-data="{
    selected: '',
    items: Array.from({ length: 6 }, (_, i) => ({ value: `item-${i + 1}`, label: `Item ${i + 1}` })),
    total: 12,
    loading: false,
    loadMore() {
      if (this.loading) return;
      this.loading = true;
      setTimeout(() => {
        const from = this.items.length;
        for (let i = from + 1; i <= from + 6; i++) this.items.push({ value: `item-${i}`, label: `Item ${i}` });
        this.loading = false;
      }, 1000);
    },
  }"
>
  <div x-h-select>
    <input x-h-select-input placeholder="Select an item" x-model="selected" aria-label="Item" />
    <div x-h-select-content>
      <div x-h-select-list>
        <template x-for="item in items" :key="item.value">
          <div x-h-select-option="item.label" :data-value="item.value"></div>
        </template>
      </div>
      <template x-if="items.length < total">
        <button x-h-select-action :aria-busy="loading" @click="loadMore()">
          <span x-h-spinner x-show="loading" aria-hidden="true"></span>
          <span x-text="loading ? 'Loading...' : 'Load more'"></span>
        </button>
      </template>
    </div>
  </div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/select.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
