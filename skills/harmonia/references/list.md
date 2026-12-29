# List

A container that displays a collection of related items in a structured format. Lists help organize content clearly and improve readability by grouping similar elements together.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 26)
- Behavior (line 30)
- Directives (line 36)
- API (line 46)
  - Attributes (line 48)
  - Data Slots (line 57)
- Keyboard Handling (line 67)
- Accessibility (line 74)
- Examples (line 80)
  - Interactive with disabled items (line 90)
  - With secondary text and icons (line 104)
  - Interactive with a row action (line 124)
  - As links (line 144)
  - With header (line 162)
  - With icons and buttons (line 173)
- Notes (line 198)

## Usage

Use lists to present multiple related items, such as options, tasks, or entries. Avoid using lists for grouping unrelated content.

## Behavior

An item is a container rather than a control, so a list becomes interactive through a real button or link inside the item. The list never marks the current row on its own.

To show only some of the rows, filter the array that `x-for` iterates, for example `x-for="item in items.filter((item) => item.done)"`. Rows hidden with `x-show`, the `hidden` attribute or an `x-if` inside the `x-for` also keep the dividers between the rows shown, but in a long list they are slow and hiding most of a thousand rows can take more than a second. Don't hide a row with a class such as `hidden`, which can leave a line under the last row shown.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-list`
- `x-h-list-item`
- `x-h-list-item-button`
- `x-h-list-secondary`
- `x-h-list-header`

## API

### Attributes

#### x-h-list-item-button

| Attribute     | Type    | Required | Description                                                                                                                            |
| ------------- | ------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| aria-current  | string  | false    | Marks the row as the current one, which highlights it. Use `page` in a list of destinations, or bind a boolean elsewhere.              |
| aria-disabled | boolean | false    | Marks the control unavailable while keeping it focusable and announced. On a button, `disabled` removes it from the tab order instead. |

### Data Slots

| Slot               | Element                                                                              |
| ------------------ | ------------------------------------------------------------------------------------ |
| `list`             | `x-h-list`                                                                           |
| `list-item`        | `x-h-list-item`                                                                      |
| `list-item-button` | `x-h-list-item-button`                                                               |
| `list-secondary`   | `x-h-list-secondary`, unless another component on the same element sets its own slot |
| `list-header`      | `x-h-list-header`                                                                    |

## Keyboard Handling

The row control is a native button or link, so it behaves like one and the list adds nothing of its own. Each control is a separate tab stop and the arrow keys are not used. For a group that `Tab` enters once and the arrow keys move through, use the Listbox component instead.

- `Tab` / `Shift+Tab` - Moves focus to the next or previous control, including any action button beside a row control.
- `Enter` / `Space` - Activates the focused button. A link activates on `Enter`.

## Accessibility

An item is always a list item, whether the list is interactive or not, so the list is announced as a list and with its item count. This is why the control goes inside the item rather than on it.

An item that holds only an icon needs an `aria-label` on its control, naming the row rather than the icon.

## Examples

```html
<ul x-h-list>
  <li x-h-list-item>List Item 1</li>
  <li x-h-list-item>List Item 2</li>
  <li x-h-list-item>List Item 3</li>
</ul>
```

### Interactive with disabled items

Put `x-h-list-item-button` on the control inside each item. Everything about the interaction (`@click`, `aria-current` and `disabled`) belongs on it. It fills the row, so the area that responds to a click is the area that lights up. A bound boolean `aria-current` marks the selected row.

```html
<ul x-h-list x-data="{ selected: 3 }">
  <template x-for="item in [1, 2, 3, 4, 5]" :key="item">
    <li x-h-list-item>
      <button x-h-list-item-button :aria-current="selected === item" @click="selected = item" :disabled="item === 4 || item === 2" x-text="'List Item ' + item"></button>
    </li>
  </template>
</ul>
```

### With secondary text and icons

The icon and the second line share the `x-h-list-secondary` slot, so both are muted and both stay readable on the current row. Use it instead of `text-muted-foreground` inside a list.

```html
<ul x-h-list x-data="{ selected: 2 }">
  <template x-for="item in [1, 2, 3]" :key="item">
    <li x-h-list-item>
      <button x-h-list-item-button class="items-center" :aria-current="selected === item" @click="selected = item">
        <svg x-h-lucide x-h-list-secondary class="size-5 shrink-0" role="presentation" data-lucide="file-text"></svg>
        <div class="vbox min-w-0 flex-1">
          <span x-text="'List Item ' + item"></span>
          <span x-h-list-secondary class="text-sm" x-text="'Secondary line for item ' + item"></span>
        </div>
      </button>
    </li>
  </template>
</ul>
```

### Interactive with a row action

A button for an action on the row, rather than the row itself, is an ordinary `x-h-button` beside `x-h-list-item-button`. It has its own hover, so the two never light up at once. Add and remove an optional action with `x-if`. An action that is only hidden, such as with `x-show`, still leaves a strip at the end of the row, which lights up with the row but does not respond to a click.

```html
<ul x-h-list x-data="{ selected: 1, saved: null }">
  <template x-for="item in [1, 2, 3]" :key="item">
    <li x-h-list-item>
      <button x-h-list-item-button>
        <svg x-h-icon class="size-6" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
        <span x-text="'List Item ' + item"></span>
      </button>
      <button x-h-button data-variant="outline" data-size="icon" :aria-label="'Save list item ' + item" @click="saved = item">
        <svg x-h-lucide role="presentation" data-lucide="save"></svg>
      </button>
    </li>
  </template>
</ul>
```

### As links

`aria-current="page"` marks the destination the reader is on.

```html
<ul x-h-list>
  <li x-h-list-item>
    <a x-h-list-item-button href="/harmonia/components/list.html" aria-current="page">List</a>
  </li>
  <li x-h-list-item>
    <a x-h-list-item-button href="/harmonia/components/listbox.html">Listbox</a>
  </li>
  <li x-h-list-item>
    <a x-h-list-item-button href="/harmonia/components/combobox.html">Combobox</a>
  </li>
</ul>
```

### With header

```html
<ul x-h-list>
  <li x-h-list-header>Group 1</li>
  <li x-h-list-item>List Item 1</li>
  <li x-h-list-item>List Item 2</li>
  <li x-h-list-item>List Item 3</li>
</ul>
```

### With icons and buttons

```html
<ul x-h-list>
  <li x-h-list-item>
    <svg x-h-icon class="size-6" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
    List Item 1
    <div class="flex-1"></div>
    <button x-h-button data-variant="outline" data-size="icon-sm" aria-label="Save button">
      <svg x-h-lucide role="presentation" data-lucide="save"></svg>
    </button>
  </li>
  <li x-h-list-item>
    <svg x-h-icon class="size-6" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
    List Item 2
  </li>
  <li x-h-list-item>
    <svg x-h-icon class="size-6" data-link="/harmonia/logo/harmonia-symbolic.svg" role="presentation"></svg>
    List Item 3
  </li>
</ul>
```

Full docs: https://www.codbex.com/harmonia/components/list.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
