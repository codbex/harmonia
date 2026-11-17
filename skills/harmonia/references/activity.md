# Activity

A vertical list of what something did, step by step. Each step is a line with an icon and a title, and when needed a description and a status. On its own a line is plain text. Wrapped in a control it expands into detail or nested steps, opens a page or opens a dialog.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Usage

Use when you need to show the tool calls of an AI agent, the jobs of a pipeline, the entries of an audit log, etc.

The icon before the title names the action, an icon at the end of the line works as an indicator, such as the arrow on a link that opens a new tab or the chevron on a row that opens a dialog. The title is cut to one line with an ellipsis, while the description is never cut.

A line gets its behavior from the element around it. For a step with detail, put an `x-h-activity-item` in the list, with an `x-h-activity-trigger` button around the line and an `x-h-activity-content` after it. The trigger adds a chevron and opens the content, and the content takes any markup, including another list, so a summary opens into its steps and a step into its output. For a step that leads somewhere, wrap the line in a link. For a step whose content cannot or shouldn't fit inline, wrap it in a button that opens a dialog or a sheet.

Set `data-status` on a line to `running` while its work is in progress or `pending` when it has not started. Leave it out for work that is done.

## Directives

`x-h-activity` is the root. The directives compose one component and must be nested as shown in the Examples below (the library throws at runtime when a required ancestor is missing):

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
| data-variant | `positive`<br />`negative`<br />`warning`<br />`information` | false    | Semantic color state. Can be bound with `:data-status` to follow a value.                                     |
| data-status  | `running`<br />`pending`                                     | false    | The state of the work the line reports. Leave it out for work that is done. Can be bound with `:data-status`. |

#### x-h-activity-item

| Attribute | Type | Required | Description                                                                                                                                                                                             |
| --------- | ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `self`    | any  | false    | Expression holding the open state. A literal `true` or `false` only sets the initial state. Any other expression is read and written back, so the row follows it and a click on the trigger updates it. |

### Data Slots

| Slot                   | Element                                                |
| ---------------------- | ------------------------------------------------------ |
| `activity`             | `x-h-activity`                                         |
| `activity-line`        | `x-h-activity-line`                                    |
| `activity-icon`        | `x-h-activity-icon`                                    |
| `activity-title`       | `x-h-activity-title`                                   |
| `activity-description` | `x-h-activity-description`                             |
| `activity-item`        | `x-h-activity-item`                                    |
| `activity-trigger`     | `x-h-activity-trigger`                                 |
| `activity-chevron`     | The chevron `x-h-activity-trigger` adds after the line |
| `activity-content`     | `x-h-activity-content`                                 |

## Keyboard Handling

The trigger is a native button, so `Tab` reaches it, and `Enter` or `Space` toggles the content. A line wrapped in a link or in a dialog button takes the keyboard behavior of that element. A bare line is not a tab stop.

## Accessibility

Harmonia adds no ARIA roles to the list. What a line is to assistive technology depends on its wrapper. Text is treated as text, a button as a button, a link as a link, etc. Icons and the chevron are decorative, so a step is announced by its text, the title and the description. Make the title a complete statement of what happened, not just the name of a file or a tool. The status is only visible, through color and the shimmer, so the title has to say it as well. The shimmer is not played for readers who ask for reduced motion. When a link opens a new tab, say so in the title with a `sr-only` span.

## Examples

### Lines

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

```html
<div x-h-activity class="max-w-sm">
  <div x-h-activity-item>
    <button x-h-activity-trigger>
      <span x-h-activity-line>
        <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="hard-drive"></svg></span>
        <span x-h-activity-title>Checked the free space on the backup disk</span>
      </span>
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

The first row starts open because its item is set to `true`. The second is bound to a property, the button flips the property and the row follows. A click on the trigger writes the new state back, which is why the button's label stays right.

```html
<div x-data="{ open: false }" class="flex max-w-sm flex-col items-start gap-4">
  <div x-h-activity>
    <div x-h-activity-item="true">
      <button x-h-activity-trigger>
        <span x-h-activity-line>
          <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="languages"></svg></span>
          <span x-h-activity-title>Detected the source language</span>
        </span>
      </button>
      <div x-h-activity-content>German, with 98% confidence.</div>
    </div>
    <div x-h-activity-item="open">
      <button x-h-activity-trigger>
        <span x-h-activity-line>
          <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="file-text"></svg></span>
          <span x-h-activity-title>Translated the product description</span>
        </span>
      </button>
      <div x-h-activity-content>Handmade dining table, six seats.</div>
    </div>
  </div>
  <button x-h-button data-variant="outline" @click="open = !open" x-text="open ? 'Hide the translation' : 'Show the translation'"></button>
</div>
```

### Link

```html
<div x-h-activity class="max-w-sm">
  <a href="https://alpinejs.dev/" target="_blank" rel="noopener">
    <span x-h-activity-line>
      <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="globe"></svg></span>
      <span x-h-activity-title>Alpine.js documentation<span class="sr-only"> (opens in a new tab)</span></span>
      <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="arrow-up-right"></svg></span>
    </span>
  </a>
  <a href="https://tailwindcss.com/" target="_blank" rel="noopener">
    <span x-h-activity-line>
      <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="globe"></svg></span>
      <span x-h-activity-title>Tailwind CSS documentation<span class="sr-only"> (opens in a new tab)</span></span>
      <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="arrow-up-right"></svg></span>
    </span>
  </a>
</div>
```

### Dialog

A plain button around a line is styled as a row, and what it opens is up to the page. Here it opens a dialog. The page owns the open state, so the Close button and `Escape` both clear it, and when the dialog closes it hands focus back to where it was, which puts a keyboard user back on the row again.

```html
<div x-data="{ showDialog: false }">
  <div x-h-activity class="max-w-sm">
    <button type="button" @click="showDialog = true">
      <span x-h-activity-line>
        <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="truck"></svg></span>
        <span x-h-activity-title>Compared 3 shipping quotes</span>
        <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="chevron-right"></svg></span>
      </span>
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

The content of an item can be a list of its own. The outer line sums up the steps inside, so give it the status and the wording of the whole thing.

```html
<div x-h-activity class="max-w-sm">
  <div x-h-activity-item="true">
    <button x-h-activity-trigger>
      <span x-h-activity-line data-status="running">
        <span x-h-activity-title>Reviewing the pull request</span>
      </span>
    </button>
    <div x-h-activity-content>
      <div x-h-activity>
        <div x-h-activity-item>
          <button x-h-activity-trigger>
            <span x-h-activity-line>
              <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="file-diff"></svg></span>
              <span x-h-activity-title>Read the diff</span>
            </span>
          </button>
          <div x-h-activity-content>
            <div class="flex flex-wrap gap-2">
              <span x-h-badge data-variant="outline">src/cart.js</span>
              <span x-h-badge data-variant="outline">tests/cart.test.js</span>
            </div>
          </div>
        </div>
        <a href="#nested-steps">
          <span x-h-activity-line>
            <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="file-text"></svg></span>
            <span x-h-activity-title>Read the contributing guide</span>
            <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="chevron-right"></svg></span>
          </span>
        </a>
        <div x-h-activity-item>
          <button x-h-activity-trigger>
            <span x-h-activity-line data-status="running">
              <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="flask-conical"></svg></span>
              <span x-h-activity-title>Running the test suite</span>
            </span>
          </button>
          <div x-h-activity-content>212 of 230 tests passed so far.</div>
        </div>
      </div>
    </div>
  </div>
</div>
```

### Three levels

Lists nest as deep as the work goes. Here a job opens into its steps, and the step that failed opens into the archives it handled, down to the error of the one that did not get through.

```html
<div x-h-activity class="max-w-sm">
  <div x-h-activity-item="true">
    <button x-h-activity-trigger>
      <span x-h-activity-line data-variant="negative">
        <span x-h-activity-title>Nightly backup failed after 6m 12s</span>
      </span>
    </button>
    <div x-h-activity-content>
      <div x-h-activity>
        <div x-h-activity-item>
          <button x-h-activity-trigger>
            <span x-h-activity-line data-variant="positive">
              <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="database"></svg></span>
              <span x-h-activity-title>Dumped the orders database</span>
              <span x-h-activity-description>4m 50s</span>
            </span>
          </button>
          <div x-h-activity-content>orders-2026-11-17.sql.gz, 1.2 GB</div>
        </div>
        <div x-h-activity-item="true">
          <button x-h-activity-trigger>
            <span x-h-activity-line data-variant="information">
              <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="cloud-upload"></svg></span>
              <span x-h-activity-title>Uploaded 1 of 2 archives</span>
            </span>
          </button>
          <div x-h-activity-content>
            <div x-h-activity>
              <span x-h-activity-line>
                <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="cloud-upload"></svg></span>
                <span x-h-activity-title>Uploaded orders-2026-11-17.sql.gz</span>
              </span>
              <div x-h-activity-item>
                <button x-h-activity-trigger>
                  <span x-h-activity-line data-variant="negative">
                    <span x-h-activity-icon><svg x-h-lucide role="presentation" data-lucide="cloud-upload"></svg></span>
                    <span x-h-activity-title>Failed to upload media-2026-11-17.tar</span>
                  </span>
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
