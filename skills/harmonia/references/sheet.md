# Sheet

The sheet component is a side panel that overlays the window content and is shown on one side of the screen. It can be used for displaying additional content like settings, input forms, cookie notices or other components like a Sidebar.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Usage

Use sheets to present supplementary information or interactive content without navigating away from the main interface. Avoid overloading sheets with too much content, as the available space is limited.

## Behavior

A sheet on the left or right is as wide as its content, up to 24rem from the `sm` breakpoint up. A `max-w-` class on the sheet replaces that limit, and a class with a breakpoint, such as `md:max-w-lg` from the extended utility classes, applies from its breakpoint up and keeps the default limit below it.

While a sheet is open the page behind it does not scroll. A wheel or touch gesture over the overlay, a keyboard scroll, or a gesture that runs past the end of the sheet's own scrolling content leaves the page where it was, and scrolling returns once the sheet has closed.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-sheet`
- `x-h-sheet-overlay`

## API

### Attributes

#### x-h-sheet-overlay

| Attribute | Type    | Required | Description                                                                                                               |
| --------- | ------- | -------- | ------------------------------------------------------------------------------------------------------------------------- |
| `self`    | boolean | true     | Show/hide the sheet. This is a two-way bind. When the user clicks on the overlay, the sheet will be automatically hidden. |

#### x-h-sheet

| Attribute  | Type                                      | Required | Description                                                    |
| ---------- | ----------------------------------------- | -------- | -------------------------------------------------------------- |
| data-align | `top`<br/>`right`<br/>`bottom`<br/>`left` | false    | Aligns the sheet to one side of the screen. Default is bottom. |

### Data Slots

| Slot            | Element             |
| --------------- | ------------------- |
| `sheet`         | `x-h-sheet`         |
| `sheet-overlay` | `x-h-sheet-overlay` |

## Accessibility

The sheet is exposed as `role="dialog"` with `aria-modal="true"`, so assistive technology treats the page behind it as inert. Give it a name with `aria-label`, or with `aria-labelledby` pointing at a heading inside it. When a sheet opens, focus moves to a control inside it. A sheet that holds a Sidebar, as a navigation drawer does, starts on the sidebar's current navigation item, an `x-h-sidebar-menu-nav` marked `data-active="true"`, or on its first item when none is current. Any other sheet starts on the control marked with `autofocus` if there is one, otherwise on the first field or widget in the tab order, then on the first button, then on the first link. Fields that a component keeps behind its own interface are passed over. A sheet with nothing focusable inside takes focus itself, so a screen reader announces its name and no key press reaches the page behind.

While it is open the sheet keeps focus inside itself. `Tab` and `Shift+Tab` cycle through its own focusable content instead of reaching the page behind, and if focus is somewhere else when the user presses `Tab` it is brought back in. Closing hands focus back to whatever had it when the sheet opened, so a keyboard user returns to the button they came from.

A click on the overlay closes the sheet. Because the surrounding component owns the open state, closing on `Esc` is the page's job, for example with `@keydown.escape.window`.

## Examples

### Sheet with Sidebar

```html
<div x-data="SheetController">
  <div x-h-sheet-overlay="isOpen">
    <div x-h-sheet :data-align="side" aria-label="Navigation">
      <div x-h-sidebar>
        <div x-h-sidebar-content>
          <div x-h-sidebar-group>
            <div x-h-sidebar-group-label>Application</div>
            <div x-h-sidebar-group-content>
              <ul x-h-sidebar-menu>
                <li x-h-sidebar-menu-item>
                  <button x-h-sidebar-menu-nav data-active="false" @click="isOpen = false">
                    <svg x-h-lucide role="presentation" data-lucide="house"></svg>
                    <span>Home</span>
                    <span x-h-sidebar-menu-badge>11</span>
                  </button>
                </li>
                <li x-h-sidebar-menu-item>
                  <button x-h-sidebar-menu-nav data-active="false" @click="isOpen = false">
                    <svg x-h-lucide role="presentation" data-lucide="file-text"></svg>
                    <span>Documents</span>
                  </button>
                </li>
                <li x-h-sidebar-menu-item>
                  <button x-h-sidebar-menu-nav data-active="false" @click="isOpen = false">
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

  <button x-h-button @click="openSheet()">Open Sheet</button>
</div>

<script type="text/javascript">
  Alpine.data('SheetController', () => ({
    isOpen: false,
    side: 'left',
    openSheet() {
      this.isOpen = true;
    },
  }));
</script>
```

### Alignment

```html
<div x-data="{ isOpen: false, side: 'left' }">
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

A sheet holding a table takes a wider `max-w-` class (`max-w-lg` in this example) and the table spans it from edge to edge between the bordered title and actions. With `w-full` beside it the sheet fills a phone's screen and is exactly that wide on a larger one, so a table wider than the screen scrolls sideways inside it instead of widening the sheet.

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
