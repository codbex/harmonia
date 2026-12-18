# Activity

A vertical list of the steps a process took. Each step is a line with an icon, a title and, when needed, a description and a status. A line can be plain text, a link, a button, or the trigger that shows and hides more detail or nested steps.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 30)
- Behavior (line 34)
- Directives (line 40)
- API (line 53)
  - Attributes (line 55)
  - Data Slots (line 70)
- Keyboard Handling (line 83)
- Accessibility (line 87)
- Examples (line 91)
  - Lines (line 93)
  - Status (line 114)
  - Description (line 139)
  - Collapsible (line 163)
  - Open state (line 184)
  - Link (line 210)
  - Semantic list (line 229)
  - Dialog (line 257)
  - Nested steps (line 291)
  - Step levels (line 333)
- Notes (line 384)

## Usage

Use when you need to show the tool calls of an AI agent, the jobs of a pipeline, the entries of an audit log, etc.

## Behavior

A title that does not fit is cut to one line with an ellipsis. The description is never cut. A line written as a link or a button shows the pointer cursor and a focus ring, and its title is underlined while the pointer is over it.

A text that comes from data is bound on an element inside an `x-h-activity-trigger`, such as its `x-h-activity-title`. `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` and `x-h-include` replace everything inside their element, the trigger's chevron included, so on the `x-h-activity-trigger` element itself they throw an error.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-activity`
- `x-h-activity-line`
- `x-h-activity-icon`
- `x-h-activity-title`
- `x-h-activity-description`
- `x-h-activity-item`
- `x-h-activity-trigger`
- `x-h-activity-content`

## API

### Attributes

#### x-h-activity-line

| Attribute    | Type                                                         | Required | Description                                                                                                   |
| ------------ | ------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------- |
| data-variant | `positive`<br />`negative`<br />`warning`<br />`information` | false    | Semantic color state. Can be bound with `:data-variant` to follow a value.                                    |
| data-status  | `running`<br />`pending`                                     | false    | The state of the work the line reports. Leave it out for work that is done. Can be bound with `:data-status`. |

#### x-h-activity-item

| Attribute | Type    | Required | Description                                                                                                                                                                                                                                                   |
| --------- | ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `self`    | boolean | false    | Expression holding the open state. A literal `true` or `false` sets only the initial state. Any other expression must be a property that can be assigned to, such as `step.open`. The item follows it, and a click on the trigger writes the new state to it. |

### Data Slots

| Slot                   | Element                                                        |
| ---------------------- | -------------------------------------------------------------- |
| `activity`             | `x-h-activity`                                                 |
| `activity-line`        | `x-h-activity-line`                                            |
| `activity-icon`        | `x-h-activity-icon`                                            |
| `activity-title`       | `x-h-activity-title`                                           |
| `activity-description` | `x-h-activity-description`                                     |
| `activity-item`        | `x-h-activity-item`                                            |
| `activity-chevron`     | The chevron `x-h-activity-trigger` adds at the end of its line |
| `activity-content`     | `x-h-activity-content`                                         |

## Keyboard Handling

`Tab` reaches a line that is a link or a button, and the element keeps its own keys. On a trigger, `Enter` or `Space` shows or hides the content. Any other line is not a tab stop.

## Accessibility

The list and its lines have no ARIA role. A line is announced as what it is written as, which is text, a link or a button. To have the steps announced as a list, write the list as a `<ul role="list">` and each step as an `<li>`. A trigger tells assistive technology whether its content is shown. Icons and the chevron are decorative, so a step is announced by its title and its description. Make the title a complete statement of what happened, not just the name of a file or a tool. The variant and the status are shown only through color and the shimmer, so the title has to convey it's state well. The shimmer and the open and close animation are skipped for users who ask for reduced motion. When a link opens a new tab, say so in the title with an `sr-only` span.

## Examples

### Lines

The icon before the title names the action.

```html
<div x-h-activity class="max-w-sm">
  <span x-h-activity-line>
    <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="receipt"></svg></span>
    <span x-h-activity-title>Read the receipt from Hotel Marchetti, Bologna, 12 to 14 May</span>
  </span>
  <span x-h-activity-line>
    <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="calculator"></svg></span>
    <span x-h-activity-title>Converted 184.00 EUR at the rate of 12 May</span>
  </span>
  <span x-h-activity-line>
    <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="file-check"></svg></span>
    <span x-h-activity-title>Filed the expense under travel</span>
  </span>
</div>
```

### Status

`data-variant` colors a line. `data-status="running"` shimmers the title of a step in progress, and `data-status="pending"` grays out a step that has not started.

```html
<div x-h-activity class="max-w-sm">
  <span x-h-activity-line>
    <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="circle-check"></svg></span>
    <span x-h-activity-title>Read 1,243 rows from customers.csv</span>
  </span>
  <span x-h-activity-line data-variant="negative">
    <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="circle-alert"></svg></span>
    <span x-h-activity-title>Failed to geocode 3 addresses</span>
  </span>
  <span x-h-activity-line data-status="running">
    <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="loader-circle" class="animate-spin"></svg></span>
    <span x-h-activity-title>Matching rows to existing customers</span>
  </span>
  <span x-h-activity-line data-status="pending">
    <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="circle"></svg></span>
    <span x-h-activity-title>Send the import summary</span>
  </span>
</div>
```

### Description

A description after the title holds a short value, such as a duration, a count or the size of a change.

```html
<div x-h-activity class="max-w-sm">
  <span x-h-activity-line>
    <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="file-pen"></svg></span>
    <span x-h-activity-title>Edited src/invoice/totals.js</span>
    <span x-h-activity-description class="font-mono">+9 -4</span>
  </span>
  <span x-h-activity-line>
    <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="database"></svg></span>
    <span x-h-activity-title>Migrated the orders table</span>
    <span x-h-activity-description>2.3s</span>
  </span>
  <span x-h-activity-line>
    <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="users"></svg></span>
    <span x-h-activity-title>Found customers with an unpaid invoice</span>
    <span x-h-activity-description>17 results</span>
  </span>
</div>
```

### Collapsible

For a step with detail, put an `x-h-activity-item` in the list. Inside it, write the line as a `<button>` with `x-h-activity-trigger` added, and put an `x-h-activity-content` after it. The trigger adds a chevron at the end of the line and shows or hides the content.

```html
<div x-h-activity class="max-w-sm">
  <div x-h-activity-item>
    <button x-h-activity-line x-h-activity-trigger>
      <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="hard-drive"></svg></span>
      <span x-h-activity-title>Checked the free space on the backup disk</span>
    </button>
    <div x-h-activity-content>
      <pre class="font-mono text-xs whitespace-pre-wrap">
$ df -h /mnt/backup
Filesystem  Size  Used  Avail  Use%
/dev/sdb1   1.8T  1.1T   640G   64%</pre>
    </div>
  </div>
</div>
```

### Open state

The first item starts open because it is set to `true`. The second is bound to the `open` property, so the button under the list, which flips `open`, shows and hides it. A click on the trigger writes the new state to `open`, so the button's text stays correct.

```html
<div x-data="{ open: false }" class="flex max-w-sm flex-col items-start gap-4">
  <div x-h-activity>
    <div x-h-activity-item="true">
      <button x-h-activity-line x-h-activity-trigger>
        <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="languages"></svg></span>
        <span x-h-activity-title>Detected the source language</span>
      </button>
      <div x-h-activity-content>German, with 98% confidence.</div>
    </div>
    <div x-h-activity-item="open">
      <button x-h-activity-line x-h-activity-trigger>
        <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="file-text"></svg></span>
        <span x-h-activity-title>Translated the product description</span>
      </button>
      <div x-h-activity-content>Handmade dining table, six seats.</div>
    </div>
  </div>
  <button x-h-button data-variant="outline" @click="open = !open" x-text="open ? 'Hide translation' : 'Show translation'"></button>
</div>
```

### Link

For a step that leads somewhere, write the line as a link. An icon at the end of the line works as an indicator, here the arrow of a link that opens a new tab.

```html
<div x-h-activity class="max-w-sm">
  <a x-h-activity-line href="https://alpinejs.dev/" target="_blank" rel="noopener">
    <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="globe"></svg></span>
    <span x-h-activity-title>Alpine.js documentation<span class="sr-only"> (opens in a new tab)</span></span>
    <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="arrow-up-right"></svg></span>
  </a>
  <a x-h-activity-line href="https://tailwindcss.com/" target="_blank" rel="noopener">
    <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="globe"></svg></span>
    <span x-h-activity-title>Tailwind CSS documentation<span class="sr-only"> (opens in a new tab)</span></span>
    <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="arrow-up-right"></svg></span>
  </a>
</div>
```

### Semantic list

For a list that screen readers announce as one, write it as a `<ul role="list">`. A plain line and an item can be the `<li>` itself, and a link or a button goes inside one. The `role` keeps the list announced in Safari, which drops it from a list without bullets.

```html
<ul x-h-activity role="list" class="max-w-sm">
  <li x-h-activity-line>
    <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="shopping-cart"></svg></span>
    <span x-h-activity-title>Created order 1042</span>
  </li>
  <li x-h-activity-item>
    <button x-h-activity-line x-h-activity-trigger>
      <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="credit-card"></svg></span>
      <span x-h-activity-title>Charged the card</span>
      <span x-h-activity-description>49.00 EUR</span>
    </button>
    <div x-h-activity-content>Approved by the bank on the first attempt.</div>
  </li>
  <li>
    <a x-h-activity-line href="#semantic-list">
      <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="mail"></svg></span>
      <span x-h-activity-title>Sent the confirmation email</span>
      <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="chevron-right"></svg></span>
    </a>
  </li>
</ul>
```

### Dialog

For a step whose detail does not fit in the list, write the line as a button and open a dialog from it. The chevron at the end of the line hints that the step opens something. When the dialog closes, focus returns to the button.

```html
<div x-data="{ showDialog: false }">
  <div x-h-activity class="max-w-sm">
    <button x-h-activity-line @click="showDialog = true">
      <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="truck"></svg></span>
      <span x-h-activity-title>Compared 3 shipping quotes</span>
      <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="chevron-right"></svg></span>
    </button>
  </div>
  <div x-h-dialog-overlay :data-open="showDialog" @keydown.escape.window="showDialog = false">
    <div x-h-dialog>
      <div x-h-dialog-header>
        <h2 x-h-dialog-title>Shipping quotes</h2>
        <p x-h-dialog-description>The cheapest quote that arrives before Friday was picked.</p>
      </div>
      <div x-h-dialog-content>
        <ul x-h-list>
          <li x-h-list-item>City Courier, 19.00 EUR, Wednesday</li>
          <li x-h-list-item>Speedy Post, 14.90 EUR, Thursday</li>
          <li x-h-list-item>Nordic Freight, 11.20 EUR, Monday</li>
        </ul>
      </div>
      <div x-h-dialog-footer>
        <button x-h-button data-variant="outline" @click="showDialog = false">Close</button>
      </div>
    </div>
  </div>
</div>
```

### Nested steps

The content of an item can be a list of its own. The outer line sums up the steps inside, so give it the status and the wording of the whole task.

```html
<div x-h-activity class="max-w-sm">
  <div x-h-activity-item="true">
    <button x-h-activity-line x-h-activity-trigger data-status="running">
      <span x-h-activity-title>Reviewing the pull request</span>
    </button>
    <div x-h-activity-content>
      <div x-h-activity>
        <div x-h-activity-item>
          <button x-h-activity-line x-h-activity-trigger>
            <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="file-diff"></svg></span>
            <span x-h-activity-title>Read the diff</span>
          </button>
          <div x-h-activity-content>
            <div class="flex flex-wrap gap-2">
              <span x-h-badge data-variant="outline">src/cart.js</span>
              <span x-h-badge data-variant="outline">tests/cart.test.js</span>
            </div>
          </div>
        </div>
        <a x-h-activity-line href="#nested-steps">
          <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="file-text"></svg></span>
          <span x-h-activity-title>Read the contributing guide</span>
          <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="chevron-right"></svg></span>
        </a>
        <div x-h-activity-item>
          <button x-h-activity-line x-h-activity-trigger data-status="running">
            <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="flask-conical"></svg></span>
            <span x-h-activity-title>Running the test suite</span>
          </button>
          <div x-h-activity-content>212 of 230 tests passed so far.</div>
        </div>
      </div>
    </div>
  </div>
</div>
```

### Step levels

Lists nest as deep as the work goes. Here a failed job opens into its steps, the upload step opens into its two archives, and the archive that failed opens into its error.

```html
<div x-h-activity class="max-w-sm">
  <div x-h-activity-item="true">
    <button x-h-activity-line x-h-activity-trigger data-variant="negative">
      <span x-h-activity-title>Nightly backup failed after 6m 12s</span>
    </button>
    <div x-h-activity-content>
      <div x-h-activity>
        <div x-h-activity-item>
          <button x-h-activity-line x-h-activity-trigger data-variant="positive">
            <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="database"></svg></span>
            <span x-h-activity-title>Dumped the orders database</span>
            <span x-h-activity-description>4m 50s</span>
          </button>
          <div x-h-activity-content>orders-2026-11-17.sql.gz, 1.2 GB</div>
        </div>
        <div x-h-activity-item="true">
          <button x-h-activity-line x-h-activity-trigger data-variant="information">
            <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="cloud-upload"></svg></span>
            <span x-h-activity-title>Uploaded 1 of 2 archives</span>
          </button>
          <div x-h-activity-content>
            <div x-h-activity>
              <span x-h-activity-line>
                <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="cloud-upload"></svg></span>
                <span x-h-activity-title>Uploaded orders-2026-11-17.sql.gz</span>
              </span>
              <div x-h-activity-item>
                <button x-h-activity-line x-h-activity-trigger data-variant="negative">
                  <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="cloud-upload"></svg></span>
                  <span x-h-activity-title>Failed to upload media-2026-11-17.tar</span>
                </button>
                <div x-h-activity-content>
                  <pre class="font-mono text-xs whitespace-pre-wrap text-negative">413 Payload Too Large: the archive is 5.4 GB, the limit is 5 GB</pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/activity.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
