# Combobox

A list of options that belongs to a text field, filtered as the user types. Focus stays in the field, so the user can keep typing while the arrow keys move through the results and `Enter` picks one.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 25)
- Behavior (line 29)
- Directive (line 33)
- API (line 37)
  - Attributes (line 39)
  - Data Slots (line 48)
- Keyboard Handling (line 54)
- Accessibility (line 63)
- Examples (line 71)
  - Grouped options (line 89)
  - Popover variant (line 120)
  - Dropdown variant (line 140)
  - Inline variant (line 176)
  - Remote results (line 198)
- Notes (line 251)

## Usage

Use a combobox when there are too many choices to browse and the user narrows them down by typing, as in a search field, an autocomplete or a command palette in a Backdrop. For a list of actions opened from a button, use Menu. For a fixed set of choices to read through, use Listbox, and for a form control that works like a native `<select>`, use Select.

## Behavior

The options are a List. The combobox highlights and picks options, and you filter them and show or hide the panel. Picking an option with `Enter` clicks it, so one `@click` handler serves both the mouse and the keyboard. Clicking an option does not take focus from the text field.

## Directive

- `x-h-combobox`

## API

### Attributes

#### x-h-combobox

| Attribute      | Type                                                   | Required | Description                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------- | ------------------------------------------------------ | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `self`         | element                                                | true     | The text field that controls the combobox, such as `$refs.query`.                                                                                                                                                                                                                                                                                                                                                                                  |
| `data-variant` | `listbox`<br />`popover`<br />`dropdown`<br />`inline` | false    | The look of the panel. `listbox` (the default) is the bordered panel of a listbox. `popover` has the surface, shadow and rounded corners of a popover. `dropdown` has the same surface, is as wide as the field or the input group around it, and is placed below the field, or above it when it does not fit below and there is more room above. `inline` has no background, border, shadow or rounded corners, for use inside another component. |

### Data Slots

| Slot       | Element        |
| ---------- | -------------- |
| `combobox` | `x-h-combobox` |

## Keyboard Handling

Focus stays in the text field. While the panel has options, the combobox takes these keys:

- `Down` / `Up` - Highlights the next or previous option, wrapping around at the ends. The first press highlights the first or the last option.
- `Enter` - Clicks the highlighted option, unless it is disabled.

All other keys, including `Home` and `End`, stay with the text field. Until an arrow key highlights an option, `Enter` is left to the field, so you can bind your own handler, for example to pick the first result. The highlight is cleared when focus leaves the field and the panel.

## Accessibility

The text field gets the `combobox` role, an `aria-controls` that points at the panel and `aria-autocomplete="list"`, unless you set them yourself. `aria-activedescendant` on the field names the highlighted option, so a screen reader announces it while focus stays in the field.

Bind `aria-expanded` on the field to whether the panel is shown, and name the field with a `<label>` or an `aria-label`.

The combobox does not set `aria-selected`. To mark the chosen option, bind `aria-selected` on it, and it is styled as selected.

## Examples

Type to filter the options, use the arrow keys to highlight one and press `Enter` to pick it.

```html
<div x-data="{ query: '', picked: '', fruits: ['Apple', 'Apricot', 'Banana', 'Blackberry', 'Blueberry', 'Cherry', 'Peach'] }">
  <input x-h-input x-ref="fruit" type="text" placeholder="Search fruit..." aria-label="Search fruit" x-model="query" />
  <div x-h-combobox="$refs.fruit" class="mt-4">
    <ul x-h-list>
      <template x-for="fruit in fruits.filter((f) => f.toLowerCase().includes(query.toLowerCase()))" :key="fruit">
        <li x-h-list-item @click="picked = fruit" :aria-selected="picked === fruit" x-text="fruit"></li>
      </template>
    </ul>
  </div>
  <p x-h-text.sm.muted class="mt-4" x-text="picked ? 'Picked: ' + picked : 'Nothing picked yet'"></p>
</div>
```

### Grouped options

Split the options into several lists, each with a header, as in a listbox. The arrow keys move across the groups.

```html
<div
  x-data="{
    query: '',
    picked: '',
    groups: [
      { label: 'Fruit', items: ['Apple', 'Apricot', 'Banana', 'Cherry'] },
      { label: 'Vegetables', items: ['Artichoke', 'Broccoli', 'Carrot'] }
    ],
    match(items) { return items.filter((i) => i.toLowerCase().includes(this.query.toLowerCase())) }
  }"
>
  <input x-h-input x-ref="produce" type="text" placeholder="Search produce..." aria-label="Search produce" x-model="query" />
  <div x-h-combobox="$refs.produce" class="mt-4">
    <template x-for="group in groups.filter((g) => match(g.items).length)" :key="group.label">
      <ul x-h-list>
        <li x-h-list-header x-text="group.label"></li>
        <template x-for="item in match(group.items)" :key="item">
          <li x-h-list-item @click="picked = item" :aria-selected="picked === item" x-text="item"></li>
        </template>
      </ul>
    </template>
  </div>
  <p x-h-text.sm.muted class="mt-4" x-text="picked ? 'Picked: ' + picked : 'Nothing picked yet'"></p>
</div>
```

### Popover variant

The popover variant leaves placing the panel to you, here with a `relative` wrapper and an absolutely positioned panel that shows while there is text to search for. To have the panel placed for you, use the dropdown variant.

```html
<div x-data="{ query: '', picked: '', fruits: ['Apple', 'Apricot', 'Banana', 'Blackberry', 'Blueberry', 'Cherry', 'Peach'] }">
  <div class="relative">
    <input x-h-input x-ref="pofruit" type="text" placeholder="Search fruit..." aria-label="Search fruit" x-model="query" :aria-expanded="query !== ''" />
    <div x-h-combobox="$refs.pofruit" data-variant="popover" class="absolute z-50 mt-4 w-full" x-show="query">
      <ul x-h-list>
        <template x-for="fruit in fruits.filter((f) => f.toLowerCase().includes(query.toLowerCase()))" :key="fruit">
          <li x-h-list-item @click="picked = fruit; query = ''" :aria-selected="picked === fruit" x-text="fruit"></li>
        </template>
      </ul>
    </div>
  </div>
  <p x-h-text.sm.muted class="mt-4" x-text="picked ? 'Picked: ' + picked : 'Type to search'"></p>
</div>
```

### Dropdown variant

The dropdown variant places the panel against its text field and keeps it there as the page or the dialog's content scrolls, so here it floats over the dialog's footer instead of being cut off by the dialog's content. Do not wrap the field and the panel in a `relative` element, because inside a scrolling area such as the dialog's content, that element cuts the panel off again.

```html
<div x-data="{ open: false, query: '', assignee: '', contacts: ['Anna Petrova', 'Boris Ivanov', 'Boyana Georgieva', 'Bozhidar Kolev', 'Branimir Stoev', 'Diana Nikolova'] }">
  <button x-h-button @click="open = true">Assign</button>
  <div x-h-dialog-overlay :data-open="open">
    <div x-h-dialog>
      <div x-h-dialog-header class="border-b">
        <h2 x-h-dialog-title>Assign the order</h2>
      </div>
      <div x-h-dialog-content class="grid gap-4">
        <p>Order 1024, Thursday 4 June</p>
        <div x-h-field>
          <label x-h-label for="assignee">Contact</label>
          <input x-h-input id="assignee" x-ref="assignee" type="text" placeholder="Search by name..." autocomplete="off" x-model="query" :aria-expanded="query !== ''" />
          <div x-h-combobox="$refs.assignee" data-variant="dropdown" x-show="query">
            <ul x-h-list>
              <template x-for="name in contacts.filter((n) => n.toLowerCase().includes(query.toLowerCase()))" :key="name">
                <li x-h-list-item @click="assignee = name; query = ''" :aria-selected="assignee === name" x-text="name"></li>
              </template>
            </ul>
          </div>
        </div>
        <p x-h-text.sm.muted x-text="assignee ? 'Assigned to ' + assignee : 'Nobody assigned yet'"></p>
      </div>
      <div x-h-dialog-footer class="border-t">
        <button x-h-button data-variant="outline" @click="open = false">Cancel</button>
        <button x-h-button data-variant="primary" @click="open = false">Assign</button>
      </div>
    </div>
  </div>
</div>
```

### Inline variant

The inline variant fits inside a component that draws its own frame, such as the popup of a command palette.

```html
<div x-data="{ query: '', picked: '', fruits: ['Apple', 'Apricot', 'Banana', 'Blackberry', 'Blueberry', 'Cherry', 'Peach'] }">
  <div class="overflow-hidden rounded-control border">
    <div class="p-2">
      <input x-h-input x-ref="infruit" type="text" placeholder="Search fruit..." aria-label="Search fruit" x-model="query" />
    </div>
    <div x-h-combobox="$refs.infruit" data-variant="inline">
      <ul x-h-list>
        <template x-for="fruit in fruits.filter((f) => f.toLowerCase().includes(query.toLowerCase()))" :key="fruit">
          <li x-h-list-item class="px-5" @click="picked = fruit" :aria-selected="picked === fruit" x-text="fruit"></li>
        </template>
      </ul>
    </div>
  </div>
  <p x-h-text.sm.muted class="mt-4" x-text="picked ? 'Picked: ' + picked : 'Nothing picked yet'"></p>
</div>
```

### Remote results

For results loaded from a server, `x-model.debounce` waits until the user pauses typing, so a request is not sent for every key, and a request counter keeps only the answer to the latest query. While a request runs, a spinner shows in the field and `aria-busy` on the panel tells screen readers that the results are updating. Here a stand-in server answers after a delay.

```html
<div
  x-data="{
    query: '',
    results: [],
    loading: false,
    request: 0,
    picked: '',
    cities: ['Amsterdam', 'Athens', 'Barcelona', 'Belgrade', 'Berlin', 'Bern', 'Bratislava', 'Brussels', 'Bucharest', 'Budapest', 'Copenhagen', 'Dublin', 'Lisbon', 'Madrid', 'Paris', 'Prague', 'Rome', 'Sofia', 'Vienna', 'Warsaw'],
    fetchCities(text) {
      return new Promise((resolve) => setTimeout(() => resolve(this.cities.filter((c) => c.toLowerCase().startsWith(text.toLowerCase()))), 600));
    },
    async search(text) {
      const request = ++this.request;
      if (!text) {
        this.results = [];
        this.loading = false;
        return;
      }
      this.loading = true;
      const found = await this.fetchCities(text);
      if (request !== this.request) return;
      this.results = found;
      this.loading = false;
    }
  }"
  x-init="$watch('query', (text) => search(text))"
>
  <div x-h-input-group>
    <input x-h-input.group x-ref="city" type="text" placeholder="Search cities..." aria-label="Search cities" autocomplete="off" x-model.debounce.300ms="query" :aria-expanded="results.length > 0" />
    <template x-if="loading">
      <div x-h-input-group-addon data-align="inline-end">
        <span x-h-spinner></span>
      </div>
    </template>
  </div>
  <div x-h-combobox="$refs.city" data-variant="dropdown" x-show="results.length" :aria-busy="loading">
    <ul x-h-list>
      <template x-for="city in results" :key="city">
        <li x-h-list-item @click="picked = city; query = ''" :aria-selected="picked === city" x-text="city"></li>
      </template>
    </ul>
  </div>
  <p x-h-text.sm.muted class="mt-4" x-text="picked ? 'Picked: ' + picked : 'Type to search'"></p>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/combobox.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
