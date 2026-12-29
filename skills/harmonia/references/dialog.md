# Dialog

A modal container that appears in response to a user action, temporarily interrupting the current workflow to request information or confirmation. Dialogs require users to make a decision before they can continue interacting with the underlying interface.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 28)
- Behavior (line 32)
- Agent Notes (line 44)
  - Give a dialog one way to dismiss it (line 46)
- Directives (line 54)
- API (line 67)
  - Attributes (line 69)
  - Modifiers (line 77)
  - Data Slots (line 85)
- Keyboard Handling (line 98)
- Accessibility (line 102)
- Examples (line 114)
  - Basic dialog (line 116)
  - Separated header and footer (line 147)
  - Wide dialog (line 182)
  - Fullscreen dialog (line 239)
  - Full-bleed body (line 323)
- Notes (line 348)

## Usage

Use dialogs to capture critical decisions, confirmations, or inputs that demand immediate attention. Avoid overusing dialogs for non-essential interactions, as frequent interruptions can disrupt the user experience. For extra content in a panel at one side of the screen, use a Sheet, and for help or options next to an element, a Popover.

## Behavior

A dialog is a centered window that never grows past the screen, in width or in height. From the `sm` breakpoint up it is 32rem wide.

Wrapping the body of a dialog in `x-h-dialog-content` makes it the only scrolling part, so the header and the footer stay in place while the content scrolls between them. Without it the dialog has no scrolling part, so wrap the body whenever it may grow taller than the screen.

The footer stacks its actions on a narrow screen. On a wider one it lines them up at its end and wraps the ones that do not fit in one row.

Add and remove an optional part with `x-if`. A part that is only hidden, such as with `x-show`, can still affect the spacing of the parts around it.

While a dialog is open, the page behind it does not scroll, not even when a scroll inside the dialog reaches its end.

## Agent Notes

### Give a dialog one way to dismiss it

An `x-h-dialog-close` button in the header and a `Cancel` or `Close` button in the footer do the same thing, so a dialog has one of them, never both. The header button suits a dialog without footer actions best, such as one that only informs.

- Wrong: `x-h-dialog-close` in the header and `Cancel` in the footer
- Correct: `Cancel` and `Save` in the footer, and no `x-h-dialog-close`
- Correct: `x-h-dialog-close` in the header, and only `Save` in the footer

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-dialog-overlay`
- `x-h-dialog`
- `x-h-dialog-header`
- `x-h-dialog-title`
- `x-h-dialog-close`
- `x-h-dialog-description`
- `x-h-dialog-content`
- `x-h-dialog-footer`

## API

### Attributes

#### x-h-dialog

| Attribute       | Type               | Required | Description                                                                                                              |
| --------------- | ------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------ |
| data-fullscreen | `true`<br/>`false` | false    | Makes the dialog fill the entire viewport. Default is `false`. Can be bound to an expression to switch modes at runtime. |

### Modifiers

#### x-h-dialog-content

| Modifier | Description                                                                                                               |
| -------- | ------------------------------------------------------------------------------------------------------------------------- |
| flush    | Removes the padding from the body, so that content like a calendar, a table or a list spans the full width of the dialog. |

### Data Slots

| Slot                 | Element                  |
| -------------------- | ------------------------ |
| `dialog-overlay`     | `x-h-dialog-overlay`     |
| `dialog`             | `x-h-dialog`             |
| `dialog-header`      | `x-h-dialog-header`      |
| `dialog-title`       | `x-h-dialog-title`       |
| `dialog-close`       | `x-h-dialog-close`       |
| `dialog-description` | `x-h-dialog-description` |
| `dialog-content`     | `x-h-dialog-content`     |
| `dialog-footer`      | `x-h-dialog-footer`      |

## Keyboard Handling

While an `x-h-dialog-content` can scroll, `Tab` moves focus to it and the arrow keys scroll it. A content that fits is not a tab stop.

## Accessibility

The dialog is exposed as `role="dialog"` with `aria-modal="true"`, so assistive technology treats the page behind it as inert. A `role` you set on it is kept, such as `alertdialog` for a dialog that asks the user to confirm an action.

When a dialog opens, focus moves to the control inside it marked with `autofocus`. Without one, focus goes to the first field or widget, or to the first button when there is none, or to the first link when there is neither. A dialog with nothing focusable inside, such as one that only shows progress, takes focus itself, so a screen reader announces its title and a key press cannot reach the control that opened it. Focus never starts on a content that scrolls.

An `x-h-dialog-content` has the `group` role, and a `role` you set on it is kept. Name one that scrolls with `aria-label`, so a screen reader says what the focused content holds.

While the dialog is open, `Tab` and `Shift+Tab` stay inside it. Closing it returns focus to the control that had it before, usually the button that opened it.

The dialog does not close itself, so close it from your page, for example on `Esc`.

## Examples

### Basic dialog

```html
<div x-data="{ showDialog: false }">
  <button x-h-button @click="showDialog = !showDialog">Show</button>

  <div x-h-dialog-overlay :data-open="showDialog">
    <div x-h-dialog>
      <div x-h-dialog-header>
        <h2 x-h-dialog-title>Edit profile</h2>
        <p x-h-dialog-description>Make changes to your profile and click save.</p>
      </div>
      <div x-h-dialog-content class="grid gap-4">
        <div class="grid gap-3">
          <label x-h-label for="name-1">Name</label>
          <input x-h-input id="name-1" name="name" value="Olivia Davis" />
        </div>
        <div class="grid gap-3">
          <label x-h-label for="username-1">Username</label>
          <input x-h-input id="username-1" name="username" value="@olivia-davis" />
        </div>
      </div>
      <div x-h-dialog-footer>
        <button x-h-button data-variant="outline" @click="showDialog = false">Cancel</button>
        <button x-h-button data-variant="primary" @click="showDialog = false">Save</button>
      </div>
    </div>
  </div>
</div>
```

### Separated header and footer

A `border-b` on the header and a `border-t` on the footer draw a line between them and a body that is expected to scroll. Both adjust their own padding to the line.

```html
<div x-data="{ showDialog: false }">
  <button x-h-button @click="showDialog = !showDialog">Show bordered</button>

  <div x-h-dialog-overlay :data-open="showDialog">
    <div x-h-dialog style="max-height: min(24rem, 100% - 2rem)">
      <div x-h-dialog-header class="border-b">
        <h2 x-h-dialog-title>Lorem Ipsum</h2>
        <p x-h-dialog-description>The dialog body scrolls.</p>
      </div>
      <div x-h-dialog-content aria-label="Lorem ipsum text">
        Lorem ipsum dolor sit amet consectetur adipiscing elit. Quisque faucibus ex sapien vitae pellentesque sem placerat. In id cursus mi pretium tellus duis convallis. Tempus leo eu aenean sed diam urna tempor. Pulvinar vivamus fringilla
        lacus nec metus bibendum egestas. Iaculis massa nisl malesuada lacinia integer nunc posuere. Ut hendrerit semper vel class aptent taciti sociosqu. Ad litora torquent per conubia nostra inceptos himenaeos. Lorem ipsum dolor sit amet
        consectetur adipiscing elit. Quisque faucibus ex sapien vitae pellentesque sem placerat. In id cursus mi pretium tellus duis convallis. Tempus leo eu aenean sed diam urna tempor. Pulvinar vivamus fringilla lacus nec metus bibendum
        egestas. Iaculis massa nisl malesuada lacinia integer nunc posuere. Ut hendrerit semper vel class aptent taciti sociosqu. Ad litora torquent per conubia nostra inceptos himenaeos. Lorem ipsum dolor sit amet consectetur adipiscing
        elit. Quisque faucibus ex sapien vitae pellentesque sem placerat. In id cursus mi pretium tellus duis convallis. Tempus leo eu aenean sed diam urna tempor. Pulvinar vivamus fringilla lacus nec metus bibendum egestas. Iaculis massa
        nisl malesuada lacinia integer nunc posuere. Ut hendrerit semper vel class aptent taciti sociosqu. Ad litora torquent per conubia nostra inceptos himenaeos. Lorem ipsum dolor sit amet consectetur adipiscing elit. Quisque faucibus ex
        sapien vitae pellentesque sem placerat. In id cursus mi pretium tellus duis convallis. Tempus leo eu aenean sed diam urna tempor. Pulvinar vivamus fringilla lacus nec metus bibendum egestas. Iaculis massa nisl malesuada lacinia
        integer nunc posuere. Ut hendrerit semper vel class aptent taciti sociosqu. Ad litora torquent per conubia nostra inceptos himenaeos. Lorem ipsum dolor sit amet consectetur adipiscing elit. Quisque faucibus ex sapien vitae
        pellentesque sem placerat. In id cursus mi pretium tellus duis convallis. Tempus leo eu aenean sed diam urna tempor. Pulvinar vivamus fringilla lacus nec metus bibendum egestas. Iaculis massa nisl malesuada lacinia integer nunc
        posuere. Ut hendrerit semper vel class aptent taciti sociosqu. Ad litora torquent per conubia nostra inceptos himenaeos.
      </div>
      <div x-h-dialog-footer class="border-t">
        <button x-h-button data-variant="outline" @click="showDialog = false">Cancel</button>
        <button x-h-button data-variant="primary" @click="showDialog = false">OK</button>
      </div>
    </div>
  </div>
</div>
```

### Wide dialog

A `max-w-` class replaces the default width, here `max-w-3xl` for a table, except while the dialog is fullscreen. A class with a breakpoint, such as `md:max-w-3xl` from the extended utility classes, widens the dialog from that breakpoint up. The table sits in a `flush` body, so it spans the dialog from edge to edge and scrolls sideways on a narrow screen.

```html
<div x-data="{ showDialog: false }">
  <button x-h-button @click="showDialog = !showDialog">Show rates</button>

  <div x-h-dialog-overlay :data-open="showDialog">
    <div x-h-dialog class="max-w-3xl">
      <div x-h-dialog-header class="border-b">
        <h2 x-h-dialog-title>Shipping rates</h2>
        <p x-h-dialog-description>Check the rates before they go live in the store.</p>
      </div>
      <div x-h-dialog-content.flush>
        <div x-h-table-container>
          <table x-h-table data-borders="rows">
            <thead x-h-table-header>
              <tr x-h-table-row>
                <th x-h-table-head scope="col">Region</th>
                <th x-h-table-head scope="col">Carrier</th>
                <th x-h-table-head scope="col">Delivery time</th>
                <th x-h-table-head scope="col" class="text-right">Rate</th>
              </tr>
            </thead>
            <tbody x-h-table-body>
              <tr x-h-table-row>
                <td x-h-table-cell>Domestic</td>
                <td x-h-table-cell>Northline Parcel</td>
                <td x-h-table-cell>2-3 business days</td>
                <td x-h-table-cell class="text-right">$6.50</td>
              </tr>
              <tr x-h-table-row>
                <td x-h-table-cell>Neighboring countries</td>
                <td x-h-table-cell>Northline Parcel</td>
                <td x-h-table-cell>4-6 business days</td>
                <td x-h-table-cell class="text-right">$14.00</td>
              </tr>
              <tr x-h-table-row>
                <td x-h-table-cell>Rest of the world</td>
                <td x-h-table-cell>Harbor Freight Air</td>
                <td x-h-table-cell>7-12 business days</td>
                <td x-h-table-cell class="text-right">$29.00</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div x-h-dialog-footer class="border-t">
        <button x-h-button data-variant="outline" @click="showDialog = false">Cancel</button>
        <button x-h-button data-variant="primary" @click="showDialog = false">Publish</button>
      </div>
    </div>
  </div>
</div>
```

### Fullscreen dialog

A fullscreen dialog fills the whole viewport, without rounded corners, border or shadow, which suits long forms and multi-step tasks, especially on small screens. Its `x-h-dialog-content` keeps the title and the actions visible at all times.

```html
<div x-data="{ showDialog: false, submitted: '' }">
  <button x-h-button @click="showDialog = !showDialog">Show</button>
  <p x-h-text.muted x-show="submitted">Reported: <span x-text="submitted"></span></p>

  <div x-h-dialog-overlay :data-open="showDialog">
    <div x-h-dialog data-fullscreen="true">
      <div x-h-dialog-header>
        <h2 x-h-dialog-title>New report</h2>
        <p x-h-dialog-description>Describe the issue and we will look into it.</p>
        <button x-h-dialog-close aria-label="Close button" @click="showDialog = false">
          <svg x-h-icon data-icon="close" role="presentation"></svg>
        </button>
      </div>
      <form x-h-dialog-content id="report-form" @submit.prevent="submitted = new FormData($el).get('title'); showDialog = false">
        <div x-h-field-group>
          <div x-h-field>
            <label x-h-label for="report-title">Title</label>
            <input x-h-input id="report-title" name="title" placeholder="Short summary" required />
            <p x-h-field-error>Give the report a title.</p>
          </div>
          <div x-h-field>
            <label x-h-label for="report-area">Area</label>
            <div x-h-select>
              <input x-h-select-input data-id="report-area" name="area" placeholder="Select an area" required />
              <div x-h-select-content>
                <div x-h-select-list>
                  <div x-h-select-option="'Billing'" data-value="billing"></div>
                  <div x-h-select-option="'Account'" data-value="account"></div>
                  <div x-h-select-option="'Other'" data-value="other"></div>
                </div>
              </div>
            </div>
            <p x-h-field-error>Pick the area the report belongs to.</p>
          </div>
          <div x-h-field>
            <label x-h-label for="report-steps">Steps to reproduce</label>
            <textarea x-h-textarea id="report-steps" name="steps" placeholder="What did you do?" required></textarea>
            <p x-h-field-error>Describe what you did.</p>
          </div>
          <div x-h-field>
            <label x-h-label for="report-expected">Expected result</label>
            <textarea x-h-textarea id="report-expected" name="expected" placeholder="What did you expect?"></textarea>
          </div>
          <div x-h-field>
            <label x-h-label for="report-notes">Additional notes</label>
            <textarea x-h-textarea id="report-notes" name="notes" placeholder="Anything else we should know?"></textarea>
          </div>
          <div x-h-field>
            <label x-h-label for="report-reference">Reference</label>
            <input x-h-input id="report-reference" name="reference" placeholder="Order or invoice number" />
          </div>
          <div x-h-field>
            <label x-h-label for="report-priority">Priority</label>
            <div x-h-select>
              <input x-h-select-input data-id="report-priority" name="priority" placeholder="Select a priority" />
              <div x-h-select-content>
                <div x-h-select-list>
                  <div x-h-select-option="'Low'" data-value="low"></div>
                  <div x-h-select-option="'Normal'" data-value="normal"></div>
                  <div x-h-select-option="'High'" data-value="high"></div>
                </div>
              </div>
            </div>
          </div>
          <div x-h-field>
            <label x-h-label for="report-contact">Contact email</label>
            <input x-h-input id="report-contact" name="contact" type="email" placeholder="you@example.com" required />
            <p x-h-field-error>Enter an email address we can reply to.</p>
          </div>
        </div>
      </form>
      <div x-h-dialog-footer>
        <button x-h-button data-variant="primary" type="submit" form="report-form">Submit</button>
      </div>
    </div>
  </div>
</div>
```

### Full-bleed body

```html
<div x-data="{ showDialog: false, date: '' }">
  <button x-h-button @click="showDialog = !showDialog">Show</button>

  <div x-h-dialog-overlay :data-open="showDialog">
    <div x-h-dialog>
      <div x-h-dialog-header>
        <h2 x-h-dialog-title>Pick a date</h2>
        <p x-h-dialog-description>Choose the day of your appointment.</p>
        <button x-h-dialog-close aria-label="Close button" @click="showDialog = false">
          <svg x-h-icon data-icon="close" role="presentation"></svg>
        </button>
      </div>
      <div x-h-dialog-content.flush>
        <div x-h-calendar-inline x-model="date" @change="showDialog = false"></div>
      </div>
    </div>
  </div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/dialog.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
