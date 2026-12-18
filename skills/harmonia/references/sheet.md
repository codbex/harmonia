# Sheet

The sheet component is a side panel that overlays the window content and is shown on one side of the screen. It can be used for displaying additional content like settings, input forms, cookie notices or other components like a Sidebar.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 22)
- Behavior (line 26)
- Directives (line 32)
- API (line 39)
  - Attributes (line 41)
  - Data Slots (line 55)
- Accessibility (line 62)
- Examples (line 72)
  - Sheet with sidebar (line 74)
  - Alignment (line 119)
  - Wide sheet (line 141)
- Notes (line 194)

## Usage

Use sheets to present supplementary information or interactive content without navigating away from the main interface. Avoid overloading sheets with too much content, as the available space is limited. For a decision or a confirmation the user must give before going on, use a Dialog.

## Behavior

A sheet at the top or bottom spans the width of the screen and is as tall as its content. A sheet on the left or right spans the height of the screen and is as wide as its content, up to 24rem from the `sm` breakpoint up.

While a sheet is open, the page behind it does not scroll, not even when a scroll inside the sheet reaches its end.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-sheet`
- `x-h-sheet-overlay`

## API

### Attributes

#### x-h-sheet-overlay

| Attribute | Type    | Required | Description                                                                                                            |
| --------- | ------- | -------- | ---------------------------------------------------------------------------------------------------------------------- |
| `self`    | boolean | true     | Expression holding the open state. The sheet is shown while it is true, and a click on the overlay sets it to `false`. |

#### x-h-sheet

| Attribute  | Type                                      | Required | Description                                                      |
| ---------- | ----------------------------------------- | -------- | ---------------------------------------------------------------- |
| data-align | `top`<br/>`right`<br/>`bottom`<br/>`left` | false    | Aligns the sheet to one side of the screen. Default is `bottom`. |

### Data Slots

| Slot            | Element             |
| --------------- | ------------------- |
| `sheet`         | `x-h-sheet`         |
| `sheet-overlay` | `x-h-sheet-overlay` |

## Accessibility

The sheet is exposed as `role="dialog"` with `aria-modal="true"`, so assistive technology treats the page behind it as inert. A `role` you set on it is kept. Name the sheet with `aria-label`, or with `aria-labelledby` pointing at a heading inside it.

When a sheet opens, focus moves to the control inside it marked with `autofocus`. Without one, focus goes to the first field or widget, or to the first button when there is none, or to the first link when there is neither. A sheet with nothing focusable inside takes focus itself, so a screen reader announces its name and a key press cannot reach the control that opened it.

While the sheet is open, `Tab` and `Shift+Tab` stay inside it. Closing it returns focus to the control that had it before, usually the button that opened it.

A click on the overlay closes the sheet. `Esc` does not, so close the sheet on `Esc` from your page, as the examples do.

## Examples

### Sheet with sidebar

A sheet that holds a Sidebar is a navigation drawer. Without a control marked `autofocus`, it opens with focus on the sidebar's current item, an `x-h-sidebar-menu-nav` with `data-active="true"`, or on the sidebar's first control when no item is current or the current one is hidden in a collapsed group or sub menu. Pick a destination and open the drawer again to see it start there. For a sidebar that is beside the content on a wide screen and in a sheet only on a narrow one, see Navigation drawer on narrow screens.

```html
<div x-data="{ isOpen: false, current: 'home' }" @keydown.escape.window="isOpen = false">
  <div x-h-sheet-overlay="isOpen">
    <div x-h-sheet data-align="left" aria-label="Navigation">
      <div x-h-sidebar>
        <div x-h-sidebar-content>
          <div x-h-sidebar-group>
            <div x-h-sidebar-group-label>Application</div>
            <div x-h-sidebar-group-content>
              <ul x-h-sidebar-menu>
                <li x-h-sidebar-menu-item>
                  <button x-h-sidebar-menu-nav :data-active="current === 'home'" @click="current = 'home'; isOpen = false">
                    <svg x-h-lucide role="presentation" data-lucide="house"></svg>
                    <span>Home</span>
                    <span x-h-sidebar-menu-badge>11</span>
                  </button>
                </li>
                <li x-h-sidebar-menu-item>
                  <button x-h-sidebar-menu-nav :data-active="current === 'documents'" @click="current = 'documents'; isOpen = false">
                    <svg x-h-lucide role="presentation" data-lucide="file-text"></svg>
                    <span>Documents</span>
                  </button>
                </li>
                <li x-h-sidebar-menu-item>
                  <button x-h-sidebar-menu-nav :data-active="current === 'extensions'" @click="current = 'extensions'; isOpen = false">
                    <svg x-h-lucide role="presentation" data-lucide="blocks"></svg>
                    <span>Extensions</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <button x-h-button @click="isOpen = true">Open Sheet</button>
</div>
```

### Alignment

`data-align` sets the side. The attribute is reactive, so you can switch the side even while the sheet is open.

```html
<div x-data="{ isOpen: false, side: 'left' }" @keydown.escape.window="isOpen = false">
  <div x-h-sheet-overlay="isOpen">
    <div x-h-sheet :data-align="side" aria-label="Alignment">
      <div class="flex flex-col gap-2 p-2">
        <button x-h-button @click="side = 'top'">Top</button>
        <button x-h-button @click="side = 'right'">Right</button>
        <button x-h-button @click="side = 'bottom'">Bottom</button>
        <button x-h-button @click="side = 'left'">Left</button>
        <button x-h-button @click="isOpen = false">Close</button>
      </div>
    </div>
  </div>

  <button x-h-button @click="isOpen = true">Open</button>
</div>
```

### Wide sheet

A `max-w-` class replaces the 24rem limit. A class with a breakpoint, such as `md:max-w-lg` from the extended utility classes, widens the sheet from that breakpoint up. With `w-full` beside the limit, the sheet is exactly as wide as the limit, or as wide as the screen when the screen is narrower, so a table that needs more room scrolls sideways inside the sheet instead of widening it.

```html
<div x-data="{ isOpen: false }" @keydown.escape.window="isOpen = false">
  <div x-h-sheet-overlay="isOpen">
    <div x-h-sheet data-align="right" class="vbox w-full max-w-lg" aria-labelledby="order-history-title">
      <h2 id="order-history-title" class="border-b p-4 text-lg font-semibold">Order history</h2>
      <div x-h-table-container>
        <table x-h-table data-borders="rows">
          <thead x-h-table-header>
            <tr x-h-table-row>
              <th x-h-table-head scope="col">Order</th>
              <th x-h-table-head scope="col">Placed</th>
              <th x-h-table-head scope="col">Status</th>
              <th x-h-table-head scope="col" class="text-right">Total</th>
            </tr>
          </thead>
          <tbody x-h-table-body>
            <tr x-h-table-row>
              <td x-h-table-cell>#20417</td>
              <td x-h-table-cell>March 4, 2027</td>
              <td x-h-table-cell>Delivered</td>
              <td x-h-table-cell class="text-right">$184.20</td>
            </tr>
            <tr x-h-table-row>
              <td x-h-table-cell>#20388</td>
              <td x-h-table-cell>February 11, 2027</td>
              <td x-h-table-cell>Returned</td>
              <td x-h-table-cell class="text-right">$42.00</td>
            </tr>
            <tr x-h-table-row>
              <td x-h-table-cell>#20301</td>
              <td x-h-table-cell>January 23, 2027</td>
              <td x-h-table-cell>Delivered</td>
              <td x-h-table-cell class="text-right">$316.75</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="hbox justify-end border-t p-4">
        <button x-h-button data-variant="outline" @click="isOpen = false">Close</button>
      </div>
    </div>
  </div>

  <button x-h-button @click="isOpen = true">Show orders</button>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/sheet.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
