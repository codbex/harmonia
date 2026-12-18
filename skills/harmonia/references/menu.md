# Menu

A structured list of options, optionally including headers, used to create navigational menus, context menus, or dropdowns. Menus organize actions or links in a clear and accessible way.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 26)
- Behavior (line 30)
- Directives (line 36)
- API (line 50)
  - Attributes (line 52)
  - Modifiers (line 97)
  - Model (line 112)
  - Data Slots (line 116)
- Keyboard Handling (line 129)
- Accessibility (line 143)
- Examples (line 149)
  - Dropdown (line 151)
  - Disabled items (line 176)
  - Contextmenu (line 201)
  - Open at a point (line 246)
- Notes (line 264)

## Usage

Use menus to present a set of related actions or navigation links. Menu items should be clearly labeled and grouped logically. For the commands of an application under several menus in a bar, use a Menubar, and for the main navigation of a site, a Navigation Menu.

## Behavior

A text that comes from data is bound on an element inside an `x-h-menu-checkbox-item`, such as a `<span>`. `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` and `x-h-include` replace everything inside their element, the item's check mark included, so on the `x-h-menu-checkbox-item` element itself they throw an error.

The text of an `x-h-menu-sub` is bound on an element inside it as well. `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` and `x-h-include` replace everything inside their element, the item's chevron and its submenu included, so on the `x-h-menu-sub` element itself they throw an error.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-menu`
- `x-h-menu-trigger`
- `x-h-menu-item`
- `x-h-menu-sub`
- `x-h-menu-item-secondary`
- `x-h-menu-separator`
- `x-h-menu-label`
- `x-h-menu-checkbox-item`
- `x-h-menu-radio-item`

## API

### Attributes

#### x-h-menu

| Attribute        | Type                                                                                                                                                                          | Required | Description                                                                                                                                                                                                                                                                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `self`           | object                                                                                                                                                                        | false    | Opens the menu at a point without a trigger. Expects a variable holding `{ x, y }` in viewport coordinates, as reported by `clientX` and `clientY`. Setting it opens the menu there, a new point moves the open menu, and `null` closes it. The menu writes `null` back when it closes itself. Requires `aria-label` or `aria-labelledby`. |
| data-align       | `bottom-start`<br/>`bottom`<br/>`bottom-end`<br/>`right-start`<br/>`right`<br/>`right-end`<br/>`left-start`<br/>`left`<br/>`left-end`<br/>`top-start`<br/>`top`<br/>`top-end` | false    | Aligns the menu relative to the cursor or relative to the trigger if in dropdown mode.                                                                                                                                                                                                                                                     |
| data-innerclicks | boolean                                                                                                                                                                       | false    | Keeps the menu open on a click inside it (or when an item is activated with `Enter` or `Space`).<br/>Each menu and submenu takes its own value, and nested submenus do not inherit it. A pick in a menu without it closes that menu and the menus above it, up to the first one that has it.                                               |

#### x-h-menu-item

| Attribute     | Type       | Required | Description                                                                                                         |
| ------------- | ---------- | -------- | ------------------------------------------------------------------------------------------------------------------- |
| data-variant  | `negative` | false    | Semantic color of the item.                                                                                         |
| aria-disabled | boolean    | false    | Marks the item unavailable while keeping it focusable and announced.                                                |
| data-inset    | boolean    | false    | Adds padding to the item in order to align it with ones which have an icon.                                         |
| data-active   | boolean    | false    | Marks the item as active. Sets `aria-current="page"` and applies active styling. Use only inside a navigation menu. |

#### x-h-menu-sub

| Attribute     | Type    | Required | Description                                                                                        |
| ------------- | ------- | -------- | -------------------------------------------------------------------------------------------------- |
| aria-disabled | boolean | false    | Marks the subitem unavailable while keeping it focusable and announced. Its submenu will not open. |
| data-inset    | boolean | false    | Adds padding to the subitem in order to align it with ones which have an icon.                     |

#### x-h-menu-label

| Attribute  | Type    | Required | Description                                                                             |
| ---------- | ------- | -------- | --------------------------------------------------------------------------------------- |
| data-inset | boolean | false    | Adds padding to the label in order to align it with items and subitems that have icons. |

#### x-h-menu-checkbox-item

| Attribute     | Type    | Required | Description                                                          |
| ------------- | ------- | -------- | -------------------------------------------------------------------- |
| aria-disabled | boolean | false    | Marks the item unavailable while keeping it focusable and announced. |

#### x-h-menu-radio-item

| Attribute     | Type    | Required | Description                                                               |
| ------------- | ------- | -------- | ------------------------------------------------------------------------- |
| `self`        | any     | true     | Sets the value of the radio item. Expects a string literal or a variable. |
| aria-disabled | boolean | false    | Marks the item unavailable while keeping it focusable and announced.      |

### Modifiers

#### x-h-menu-trigger

| Modifier | Description                                              |
| -------- | -------------------------------------------------------- |
| dropdown | Activates dropdown mode.                                 |
| chevron  | Rotates the last icon inside the trigger at 180 degrees. |

#### x-h-menu

| Modifier | Description                    |
| -------- | ------------------------------ |
| sub      | Menu will behave as a submenu. |

### Model

Bind a boolean with `x-model` on `x-h-menu-checkbox-item`. On a set of `x-h-menu-radio-item`s, bind the same variable on every item, and it holds the value of the selected one. `x-model`'s event modifiers (`.lazy`, `.change`, `.blur`, `.enter`) are not supported and log an error, the model always updates immediately.

### Data Slots

| Slot                  | Element                   |
| --------------------- | ------------------------- |
| `menu`                | `x-h-menu`                |
| `menu-item`           | `x-h-menu-item`           |
| `menu-sub`            | `x-h-menu-sub`            |
| `menu-item-secondary` | `x-h-menu-item-secondary` |
| `menu-separator`      | `x-h-menu-separator`      |
| `menu-label`          | `x-h-menu-label`          |
| `menu-checkbox-item`  | `x-h-menu-checkbox-item`  |
| `menu-radio-item`     | `x-h-menu-radio-item`     |

## Keyboard Handling

The user can use the following keyboard shortcuts in order to navigate through the menu:

- `Up` / `Down` - Moves focus to the previous or next menu item.
- `Right` - Opens a submenu (if present) and moves focus to its first item.
- `Left` - Closes the current submenu and moves focus to its parent item.
- `Home` / `PageUp` - Moves focus to the first item in the menu.
- `End` / `PageDown` - Moves focus to the last item in the menu.
- `Enter` / `Space` - Activates the focused menu item.
- `Esc` - Closes the menu or submenu and returns focus to the controlling element.
- `Tab` - Closes the menu and submenus and sets focus to the next element.
- `Character keys (A-Z)` - Moves focus to the next item whose label starts with the typed character.

## Accessibility

A dropdown menu takes its accessible name from its trigger. A context menu and a menu opened at a point have no trigger to borrow a name from, so give them an `aria-label` or `aria-labelledby` attribute.

Picking an item or pressing `Esc` closes the dropdown menu and focus goes back to its trigger. When a pick closes only a submenu, focus goes to the item that opened it. A context menu and a menu opened at a point, hands back focus to the element that had focus when it opened. When an item opens a dialog, focus goes to that same trigger or element once the dialog closes.

## Examples

### Dropdown

```html
<button x-h-button x-h-menu-trigger.dropdown>Dropdown</button>
<ul x-h-menu>
  <div x-h-menu-label>Profile</div>
  <li x-h-menu-item>Set yourself as away</li>
  <li x-h-menu-sub>
    <span>Pause notifications</span>
    <ul x-h-menu.sub>
      <li x-h-menu-item>15 minutes</li>
      <li x-h-menu-item>30 minutes</li>
      <li x-h-menu-item>1 hour</li>
      <li x-h-menu-item>2 hours</li>
      <li x-h-menu-item>4 hours</li>
      <li x-h-menu-item>1 day</li>
    </ul>
  </li>
  <div x-h-menu-label>Team</div>
  <li x-h-menu-item>Invite users</li>
  <div x-h-menu-separator></div>
  <li x-h-menu-item data-variant="negative">Log out</li>
</ul>
```

### Disabled items

Every kind of item is disabled with `aria-disabled="true"`. It needs the explicit value, so an attribute bound to a false expression leaves the item usable. A disabled item is dimmed and cannot be clicked or activated, but the arrow keys and typeahead still reach it so screen readers announce it as unavailable. A disabled subitem is announced as a submenu that never opens.

```html
<button x-h-button x-h-menu-trigger.dropdown>Disabled items</button>
<ul x-h-menu x-data="{ checkbox: { autosave: true }, radioSelected: 'r1' }">
  <li x-h-menu-item>Rename</li>
  <li x-h-menu-item aria-disabled="true">Duplicate</li>
  <li x-h-menu-sub aria-disabled="true">
    <span>Move to</span>
    <ul x-h-menu.sub>
      <li x-h-menu-item>Archive</li>
    </ul>
  </li>
  <div x-h-menu-separator></div>
  <div x-h-menu-checkbox-item x-model="checkbox.autosave" aria-disabled="true">Auto-Save</div>
  <div x-h-menu-separator></div>
  <li x-h-menu-radio-item="'r1'" name="dg1" x-model="radioSelected">Everyone</li>
  <li x-h-menu-radio-item="'r2'" name="dg1" x-model="radioSelected" aria-disabled="true">Admins only</li>
  <div x-h-menu-separator></div>
  <li x-h-menu-item data-variant="negative" aria-disabled="true">Delete</li>
</ul>
```

### Contextmenu

```html
<div x-h-menu-trigger class="flex items-center justify-center p-12">Right click for context menu</div>
<ul x-h-menu aria-label="context menu" x-data="{ checkbox: { autosave: true }, radioItems: [{ label: 'Radio 1', value: 'r1' }, { label: 'Radio 2', value: 'r2' }], radioSelected: 'r1' }">
  <li x-h-menu-item>
    <svg x-h-lucide role="presentation" data-lucide="save"></svg>
    <span>Save</span>
    <span x-h-menu-item-secondary>Ctrl+S</span>
  </li>
  <li x-h-menu-item data-variant="negative">
    <svg x-h-lucide role="presentation" data-lucide="trash"></svg>
    <span>Delete</span>
    <span x-h-menu-item-secondary>Del</span>
  </li>
  <div x-h-menu-separator></div>
  <div x-h-menu-label data-inset="false">Other items</div>
  <li x-h-menu-item data-inset="true">Menu Item 1</li>
  <li x-h-menu-sub data-inset="true">
    <span>Submenu</span>
    <ul x-h-menu.sub>
      <li x-h-menu-item>Subitem 1</li>
      <li x-h-menu-item>Subitem 2</li>
      <li x-h-menu-item>Subitem 3</li>
      <li x-h-menu-sub>
        <span>Sub-submenu</span>
        <ul x-h-menu.sub>
          <li x-h-menu-item>Subitem 1</li>
          <li x-h-menu-item>Subitem 2</li>
          <li x-h-menu-item>Subitem 3</li>
        </ul>
      </li>
    </ul>
  </li>
  <div x-h-menu-separator></div>
  <div x-h-menu-label data-inset="true">Checkbox Items</div>
  <div x-h-menu-checkbox-item x-model="checkbox.autosave">Auto-Save</div>
  <div x-h-menu-separator></div>
  <div x-h-menu-label data-inset="true">Radio Items</div>
  <template x-for="radio in radioItems">
    <li x-h-menu-radio-item="radio.value" name="rg1" x-model="radioSelected" x-text="radio.label"></li>
  </template>
</ul>
```

### Open at a point

Bind a variable to `x-h-menu` to open the menu from code at a point, without a trigger. You can use the `clientX` and `clientY` coordinates from a context menu event.

```html
<div x-data="{ menuAt: null }">
  <div @contextmenu.prevent="menuAt = { x: $event.clientX, y: $event.clientY }" class="flex items-center justify-center p-12">Right click anywhere in this area</div>
  <ul x-h-menu="menuAt" aria-label="Slot actions">
    <li x-h-menu-item>Menu Item 1</li>
    <li x-h-menu-item>Menu Item 2</li>
    <div x-h-menu-separator></div>
    <li x-h-menu-item data-variant="negative">Cancel</li>
  </ul>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/menu.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
