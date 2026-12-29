# Table

Organizes data into rows and columns, with each row representing a single item and each column representing a specific attribute. Tables provide a structured way to display complex or tabular information clearly.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 39)
- Behavior (line 43)
- Agent Notes (line 47)
  - Place a table that is alone in its box flush with the box (line 51)
- Directives (line 80)
- API (line 99)
  - Attributes (line 101)
  - Modifiers (line 154)
  - CSS Variables (line 162)
  - Data Slots (line 168)
- Keyboard Handling (line 186)
- Accessibility (line 193)
- Examples (line 199)
  - Table with scroll (line 201)
  - Table with a pinned column (line 326)
  - Pinned column only in a wide table (line 377)
  - Sortable columns (line 421)
  - Wrapping cell text (line 499)
  - Table with caption (line 530)
  - Table with row borders (line 570)
  - Table with column borders (line 607)
  - Table with no borders (line 644)
  - Table with bordered header (line 681)
  - Table with inner borders and no container (line 720)
  - Table with cell button (line 755)
  - Table with inputs (line 780)
  - Grouped rows (line 864)
  - Collapse all groups (line 911)
- Notes (line 955)

## Usage

Use tables to present datasets, lists, or records where a clear relationship between rows and columns is important. Headers must be descriptive and for large datasets, consider features like sorting or filtering. Do NOT use tables for layout purposes.

## Behavior

A cell or header cell keeps its text on one line. A long value widens its column, or runs past its cell in a fixed layout, and the container scrolls sideways. A `whitespace-` class on the cell replaces that default.

## Agent Notes

Do not set `data-border="true"` on a container that sits against another border, such as the border of the box around it. When the table shares a padded box with other content, set `data-border="true"` on the container or `data-bordered="true"` on the header. The Agent Guidelines reference explains both rules.

### Place a table that is alone in its box flush with the box

When the table is the only content of a page, a layout pane or another box, the box already frames it, so padding around the table and a border on it only add an empty margin and a second frame. Leave both off, so the table reaches the edges of the box. In a card, put it in `x-h-card-content.flush` with the `overflow-hidden` class, so the card's rounded corners clip the table header. In a dialog, put it in `x-h-dialog-content.flush`. Give any other box with rounded corners `overflow-hidden` for the same reason.

- Wrong: a padded box whose only content is an `x-h-table-container` with `data-border="true"`

Correct, the table reaches the edges of its box:

```html
<main class="border">
  <div x-h-table-container>
    <table x-h-table data-fixed="true">
      <thead x-h-table-header>
        <tr x-h-table-row>
          <th x-h-table-head scope="col">Item</th>
          <th x-h-table-head scope="col">Type</th>
        </tr>
      </thead>
      <tbody x-h-table-body>
        <tr x-h-table-row>
          <td x-h-table-cell>Cucumber</td>
          <td x-h-table-cell>Vegetable</td>
        </tr>
      </tbody>
    </table>
  </div>
</main>
```

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-table-container`
- `x-h-table`
- `x-h-table-header`
- `x-h-table-head`
- `x-h-table-head-button`
- `x-h-table-cell`
- `x-h-table-cell-button`
- `x-h-table-body`
- `x-h-table-group`
- `x-h-table-group-row`
- `x-h-table-group-button`
- `x-h-table-row`
- `x-h-table-caption`
- `x-h-table-footer`

## API

### Attributes

#### x-h-table-container

| Attribute   | Type    | Required | Description                 |
| ----------- | ------- | -------- | --------------------------- |
| data-border | boolean | false    | Adds a border to the table. |

#### x-h-table

| Attribute    | Type                              | Required | Description                                        |
| ------------ | --------------------------------- | -------- | -------------------------------------------------- |
| data-borders | `rows`<br />`columns`<br />`both` | false    | Adds borders between rows, columns or both.        |
| data-fixed   | boolean                           | false    | Fixed table layout. Incompatible with scroll mode. |

#### x-h-table-header

| Attribute     | Type                     | Required | Description                                                       |
| ------------- | ------------------------ | -------- | ----------------------------------------------------------------- |
| data-bordered | `true`<br />`horizontal` | false    | Adds a border around the header, or only a top and bottom border. |

#### x-h-table-row

| Attribute      | Type       | Required | Description                       |
| -------------- | ---------- | -------- | --------------------------------- |
| data-state     | `selected` | false    | Sets a selected state to the row. |
| data-hoverable | boolean    | false    | Makes the row hoverable.          |
| data-activable | boolean    | false    | Makes the row activable.          |

#### x-h-table-head

| Attribute        | Type                                                               | Required | Description                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------- | ------------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| data-hoverable   | boolean                                                            | false    | Makes the header cell hoverable.                                                                                                                                                                                                                                                                                                                                                                                               |
| data-activable   | boolean                                                            | false    | Makes the header cell activable.                                                                                                                                                                                                                                                                                                                                                                                               |
| data-sticky      | `start`<br />`end`                                                 | false    | Pins the header cell to the start or end edge of the scrolling container. Mark the column's cells the same.                                                                                                                                                                                                                                                                                                                    |
| data-sticky-from | `xs`<br />`sm`<br />`md`<br />`lg`<br />`xl`<br />`2xl`<br />`3xl` | false    | Unpins the header cell while the table container is narrower than this size, whether `data-sticky` or a scrolling container pins it, so the cell scrolls with the others. The sizes are `xs` (20rem), `sm` (24rem), `md` (28rem), `lg` (32rem), `xl` (36rem), `2xl` (42rem), `3xl` (48rem). These sizes are fixed. They do not follow the `--container-*` values, so you cannot override them. Needs an `x-h-table-container`. |

#### x-h-table-cell

| Attribute        | Type                                                               | Required | Description                                                                                                                                                                                         |
| ---------------- | ------------------------------------------------------------------ | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data-hoverable   | boolean                                                            | false    | Makes the cell hoverable.                                                                                                                                                                           |
| data-activable   | boolean                                                            | false    | Makes the cell activable.                                                                                                                                                                           |
| data-sticky      | `start`<br />`end`                                                 | false    | Pins the cell to the start or end edge of the scrolling container, above the cells that scroll under it. It takes its row's hover, active and selected colors.                                      |
| data-sticky-from | `xs`<br />`sm`<br />`md`<br />`lg`<br />`xl`<br />`2xl`<br />`3xl` | false    | Unpins a `data-sticky` cell while the table container is narrower than this size, so the cell scrolls with the others. The sizes are listed under `x-h-table-head`. Needs an `x-h-table-container`. |

#### x-h-table-group

| Attribute | Type | Required | Description                                                                           |
| --------- | ---- | -------- | ------------------------------------------------------------------------------------- |
| `self`    | any  | false    | Expression holding the collapsed state. A literal `true` only sets the initial state. |

### Modifiers

#### x-h-table-container

| Modifier | Description                                                                                                                                                                                                                                                                                                                                                                 |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| scroll   | Adds scroll ability to the container. The header and footer stay in view while the body scrolls, and a row header (a `th` in the body) stays at the start edge while the columns scroll, together with the first cell of the top header row and a row header in the footer. In a header of several rows, set `data-sticky="start"` on any other cell above the row headers. |

### CSS Variables

| Variable        | Default             | Description                                                                                                                                                    |
| --------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| --table-surface | `var(--background)` | The background of a pinned (`data-sticky`) cell. A card and a popover set it to their own surface. Set it on the container when the table sits on another one. |

### Data Slots

| Slot                 | Element                  |
| -------------------- | ------------------------ |
| `table-container`    | `x-h-table-container`    |
| `table`              | `x-h-table`              |
| `table-header`       | `x-h-table-header`       |
| `table-head`         | `x-h-table-head`         |
| `table-head-button`  | `x-h-table-head-button`  |
| `table-cell`         | `x-h-table-cell`         |
| `cell-input-button`  | `x-h-table-cell-button`  |
| `table-body`         | `x-h-table-body`         |
| `table-group-row`    | `x-h-table-group-row`    |
| `table-group-button` | `x-h-table-group-button` |
| `table-row`          | `x-h-table-row`          |
| `table-caption`      | `x-h-table-caption`      |
| `table-footer`       | `x-h-table-footer`       |

## Keyboard Handling

Header buttons, cell buttons and group buttons are native buttons, and the table adds no keys of its own. While a table container can scroll, `Tab` moves focus to it before the controls in its table, and the arrow keys scroll it. A container whose table fits is not a tab stop.

- `Tab` / `Shift+Tab` - Moves focus to the next or previous button or other control in the table.
- `Enter` / `Space` - Activates the focused button. On a group button, it collapses or expands the group.

## Accessibility

A header cell is not a tab stop, so a sortable column takes a header button rather than a click handler on the cell. Set `aria-sort` to `ascending` or `descending` on the header cell of the column the rows are sorted by, and leave it off the other header cells, so screen readers announce the order with that column.

A table container has the `group` role, and a `role` you set on it is kept. Name one that scrolls with `aria-label`, or with `aria-labelledby` and the `id` of the table's caption, so a screen reader says which table the focused container holds.

## Examples

### Table with scroll

```html
<div x-h-table-container.scroll data-border="true" aria-labelledby="produce-caption" style="max-height: 688px">
  <table x-h-table data-borders="both" x-data="tableData">
    <caption x-h-table-caption id="produce-caption">
      Fruits & Vegetables
    </caption>
    <thead x-h-table-header>
      <tr x-h-table-row>
        <th x-h-table-head scope="col">Invoice Number</th>
        <th x-h-table-head scope="col">Invoice Date</th>
        <th x-h-table-head scope="col">Customer Name</th>
        <th x-h-table-head scope="col">Due Date</th>
        <th x-h-table-head scope="col">Amount Total</th>
        <th x-h-table-head scope="col">Status</th>
        <th x-h-table-head scope="col">Outstanding Balance</th>
        <th x-h-table-head scope="col">Created By</th>
        <th x-h-table-head scope="col">Last Sent</th>
        <th x-h-table-head scope="col">Tax Amount</th>
        <th x-h-table-head scope="col">Category</th>
        <th x-h-table-head scope="col">Currency</th>
      </tr>
    </thead>
    <tbody x-h-table-body>
      <template x-for="invoice in invoices">
        <tr x-h-table-row data-hoverable="true" data-activable="true">
          <th x-h-table-head x-text="invoice.invoiceNumber"></th>
          <td x-h-table-cell x-text="invoice.invoiceDate"></td>
          <td x-h-table-cell x-text="invoice.customerName"></td>
          <td x-h-table-cell x-text="invoice.dueDate"></td>
          <td x-h-table-cell x-text="invoice.amountTotal"></td>
          <td x-h-table-cell x-text="invoice.status"></td>
          <td x-h-table-cell x-text="invoice.outstandingBalance"></td>
          <td x-h-table-cell x-text="invoice.createdBy"></td>
          <td x-h-table-cell x-text="invoice.lastSent"></td>
          <td x-h-table-cell x-text="invoice.taxAmount"></td>
          <td x-h-table-cell x-text="invoice.category"></td>
          <td x-h-table-cell x-text="invoice.currency"></td>
        </tr>
      </template>
    </tbody>
    <tfoot x-h-table-footer>
      <tr x-h-table-row>
        <th x-h-table-head scope="row">Total Invoices</th>
        <td x-h-table-cell colspan="11" x-text="invoices.length"></td>
      </tr>
    </tfoot>
  </table>
</div>
<script type="text/javascript">
  function randomChoice(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function randomFloat(min, max) {
    return Math.random() * (max - min) + min;
  }

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function formatDate(date) {
    const day = date.getDate().toString().padStart(2, '0');
    const month = date.toLocaleString('en-US', { month: 'long' });
    const year = date.getFullYear();
    return `${day} ${month} ${year}`;
  }

  function generateInvoices(names, categories, statuses) {
    const baseDate = new Date();
    const invoices = [];
    for (let i = 0; i < 50; i++) {
      const invoiceDate = new Date(baseDate.getTime());
      invoiceDate.setDate(invoiceDate.getDate() + randomInt(0, 240));

      const dueDate = new Date(invoiceDate.getTime());
      dueDate.setDate(dueDate.getDate() + 20);

      const amountTotal = parseFloat(randomFloat(500, 5000).toFixed(2));
      const taxAmount = parseFloat((amountTotal * 0.1).toFixed(2));

      const status = randomChoice(statuses);

      let outstandingBalance;
      if (status === 'partial') {
        outstandingBalance = parseFloat((amountTotal * randomFloat(0.1, 0.65)).toFixed(2));
      } else if (status === 'paid') {
        outstandingBalance = 0.0;
      } else {
        outstandingBalance = amountTotal;
      }

      const invoice = {
        invoiceNumber: `INV-${String(i + 1).padStart(2, '0')}`,
        invoiceDate: formatDate(invoiceDate),
        customerName: randomChoice(names),
        dueDate: formatDate(dueDate),
        amountTotal: amountTotal,
        status: status,
        outstandingBalance: outstandingBalance,
        createdBy: 'admin',
        lastSent: formatDate(invoiceDate),
        taxAmount: taxAmount,
        category: randomChoice(categories),
        currency: 'EUR',
      };

      invoices.push(invoice);
    }
    return invoices;
  }
  Alpine.data('tableData', () => ({
    statuses: ['paid', 'unpaid', 'overdue', 'partial'],
    categories: ['Consulting', 'Software', 'Design', 'Training', 'Marketing'],
    names: ['Ivan Strashimechkarov', 'Anna Petrova', 'John Doe', 'Maria Gonzalez', 'Liam Smith', 'Emma Johnson', 'Noah Brown', 'Olivia Davis', 'William Wilson', 'Sophia Moore'],
    invoices: undefined,
    init() {
      this.invoices = generateInvoices(this.names, this.categories, this.statuses);
    },
  }));
</script>
```

### Table with a pinned column

A `data-sticky="end"` column stays in view while the other columns scroll, which suits a column of row actions.

```html
<div x-h-table-container data-border="true" aria-label="Orders" style="max-width: 28rem">
  <table x-h-table data-borders="both">
    <thead x-h-table-header>
      <tr x-h-table-row>
        <th x-h-table-head scope="col">Order</th>
        <th x-h-table-head scope="col">Customer</th>
        <th x-h-table-head scope="col">Notes</th>
        <th x-h-table-head scope="col" data-sticky="end"><span class="sr-only">Actions</span></th>
      </tr>
    </thead>
    <tbody x-h-table-body>
      <tr x-h-table-row data-hoverable="true">
        <td x-h-table-cell>SO-1001</td>
        <td x-h-table-cell>Northwind Traders</td>
        <td x-h-table-cell>Deliver to the side entrance before noon</td>
        <td x-h-table-cell data-sticky="end">
          <button x-h-table-cell-button class="justify-center" aria-label="row actions">
            <svg x-h-icon data-icon="ellipsis-vertical" role="presentation"></svg>
          </button>
        </td>
      </tr>
      <tr x-h-table-row data-hoverable="true">
        <td x-h-table-cell>SO-1002</td>
        <td x-h-table-cell>Contoso Pharmaceuticals</td>
        <td x-h-table-cell>Keep refrigerated during transport</td>
        <td x-h-table-cell data-sticky="end">
          <button x-h-table-cell-button class="justify-center" aria-label="row actions">
            <svg x-h-icon data-icon="ellipsis-vertical" role="presentation"></svg>
          </button>
        </td>
      </tr>
      <tr x-h-table-row data-hoverable="true">
        <td x-h-table-cell>SO-1003</td>
        <td x-h-table-cell>Fabrikam Residences</td>
        <td x-h-table-cell>Call the site manager on arrival</td>
        <td x-h-table-cell data-sticky="end">
          <button x-h-table-cell-button class="justify-center" aria-label="row actions">
            <svg x-h-icon data-icon="ellipsis-vertical" role="presentation"></svg>
          </button>
        </td>
      </tr>
    </tbody>
  </table>
</div>
```

### Pinned column only in a wide table

Add `data-sticky-from` with a size to a pinned column to unpin it while the table container is narrower than that size, whatever the size of the screen, so a wide column does not cover a narrow table. Give the header cell and every cell of the column the same value. A table container with a `data-sticky-from` cell no longer grows to fit its table, so its width has to come from the layout around it. In normal page flow it fills its parent. In a flex row, give it `flex-1`, and in a column whose items do not stretch, give it `w-full`. Inside an element that is only as wide as its content, such as one with `w-fit`, it shrinks to nothing. Here the customer column is pinned from `lg` up. Drag the slider to narrow the table and see the column scroll with the others.

```html
<div x-data="{ width: 36 }" class="vbox gap-4">
  <div x-h-range x-model.number="width" data-min="20" data-max="40" data-label="Table width">
    <input type="text" name="tableWidth" />
  </div>
  <div x-h-table-container data-border="true" aria-label="Shipments" :style="`width: ${width}rem; max-width: 100%`">
    <table x-h-table data-borders="both">
      <thead x-h-table-header>
        <tr x-h-table-row>
          <th x-h-table-head scope="col" data-sticky="start" data-sticky-from="lg">Customer</th>
          <th x-h-table-head scope="col">Destination</th>
          <th x-h-table-head scope="col">Carrier</th>
          <th x-h-table-head scope="col" class="text-right">Pallets</th>
        </tr>
      </thead>
      <tbody x-h-table-body>
        <tr x-h-table-row>
          <td x-h-table-cell data-sticky="start" data-sticky-from="lg">Danube Agricultural Machinery</td>
          <td x-h-table-cell>Sofia Logistics Park, Block C</td>
          <td x-h-table-cell>Thracian Haulage</td>
          <td x-h-table-cell class="text-right">12</td>
        </tr>
        <tr x-h-table-row>
          <td x-h-table-cell data-sticky="start" data-sticky-from="lg">Balkan Timber and Building Supply</td>
          <td x-h-table-cell>Plovdiv Freight Terminal, Gate 4</td>
          <td x-h-table-cell>Struma Express</td>
          <td x-h-table-cell class="text-right">8</td>
        </tr>
        <tr x-h-table-row>
          <td x-h-table-cell data-sticky="start" data-sticky-from="lg">Rhodope Dairy Cooperative</td>
          <td x-h-table-cell>Varna Port, Warehouse 7</td>
          <td x-h-table-cell>Black Sea Cargo</td>
          <td x-h-table-cell class="text-right">21</td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
```

### Sortable columns

Put `x-h-table-head-button` directly inside the header cell of each sortable column. The button fills the cell, so the whole header responds to a click. The page sorts the rows in the button's `@click` handler and sets `aria-sort` on the header cell of the sorted column. The button draws no icon of its own, so the direction icon here comes from the page.

```html
<div x-h-table-container data-border="true" x-data="seedCatalogue">
  <table x-h-table data-borders="both">
    <thead x-h-table-header>
      <tr x-h-table-row>
        <th x-h-table-head scope="col" :aria-sort="ariaSort('variety')">
          <button x-h-table-head-button @click="sortBy('variety')">
            Variety
            <svg x-h-lucide role="presentation" :data-lucide="sortIcon('variety')"></svg>
          </button>
        </th>
        <th x-h-table-head scope="col" :aria-sort="ariaSort('crop')">
          <button x-h-table-head-button @click="sortBy('crop')">
            Crop
            <svg x-h-lucide role="presentation" :data-lucide="sortIcon('crop')"></svg>
          </button>
        </th>
        <th x-h-table-head scope="col" :aria-sort="ariaSort('days')">
          <button x-h-table-head-button @click="sortBy('days')">
            Days to harvest
            <svg x-h-lucide role="presentation" :data-lucide="sortIcon('days')"></svg>
          </button>
        </th>
      </tr>
    </thead>
    <tbody x-h-table-body>
      <template x-for="seed in sorted" :key="seed.variety">
        <tr x-h-table-row>
          <td x-h-table-cell x-text="seed.variety"></td>
          <td x-h-table-cell x-text="seed.crop"></td>
          <td x-h-table-cell x-text="seed.days"></td>
        </tr>
      </template>
    </tbody>
  </table>
</div>
<script type="text/javascript">
  Alpine.data('seedCatalogue', () => ({
    seeds: [
      { variety: 'Scarlet Nantes', crop: 'Carrot', days: 70 },
      { variety: 'Detroit Dark Red', crop: 'Beet', days: 60 },
      { variety: 'Sugar Ann', crop: 'Snap pea', days: 56 },
      { variety: 'Provider', crop: 'Bush bean', days: 50 },
      { variety: 'Cherokee Purple', crop: 'Tomato', days: 80 },
    ],
    sortKey: 'variety',
    sortDir: 'ascending',
    get sorted() {
      const dir = this.sortDir === 'ascending' ? 1 : -1;
      return [...this.seeds].sort((a, b) => {
        const left = a[this.sortKey];
        const right = b[this.sortKey];
        return (typeof left === 'number' ? left - right : left.localeCompare(right)) * dir;
      });
    },
    sortBy(key) {
      if (this.sortKey === key) {
        this.sortDir = this.sortDir === 'ascending' ? 'descending' : 'ascending';
      } else {
        this.sortKey = key;
        this.sortDir = 'ascending';
      }
    },
    ariaSort(key) {
      return this.sortKey === key ? this.sortDir : null;
    },
    sortIcon(key) {
      if (this.sortKey !== key) return 'chevrons-up-down';
      return this.sortDir === 'ascending' ? 'arrow-up' : 'arrow-down';
    },
  }));
</script>
```

### Wrapping cell text

Put `whitespace-normal` on every cell of a column whose values are sentences, so the column wraps instead of widening the table.

```html
<div x-h-table-container data-border="true" class="max-w-sm">
  <table x-h-table data-borders="rows">
    <thead x-h-table-header>
      <tr x-h-table-row>
        <th x-h-table-head scope="col">Item</th>
        <th x-h-table-head scope="col">Qty</th>
      </tr>
    </thead>
    <tbody x-h-table-body>
      <tr x-h-table-row>
        <td x-h-table-cell class="whitespace-normal">Stainless steel hex bolts, M8 x 40 mm, pack of 50 with matching washers</td>
        <td x-h-table-cell>3</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-cell class="whitespace-normal">Replacement filter cartridge for the workshop dust extractor, fine grade</td>
        <td x-h-table-cell>1</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-cell class="whitespace-normal">Oak veneer panel, 2440 x 1220 mm, sanded on both faces and ready to finish</td>
        <td x-h-table-cell>6</td>
      </tr>
    </tbody>
  </table>
</div>
```

### Table with caption

```html
<div x-h-table-container data-border="true">
  <table x-h-table data-borders="both" data-fixed="true">
    <caption x-h-table-caption>
      Fruits & Vegetables
    </caption>
    <thead x-h-table-header>
      <tr x-h-table-row>
        <th x-h-table-head scope="col">Item</th>
        <th x-h-table-head scope="col">Type</th>
      </tr>
    </thead>
    <tbody x-h-table-body>
      <tr x-h-table-row>
        <td x-h-table-head>Cucumber</td>
        <td x-h-table-cell>Vegetable</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Banana</td>
        <td x-h-table-cell>Fruit</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Asparagus</td>
        <td x-h-table-cell>Vegetable</td>
      </tr>
      <tr x-h-table-row data-state="selected">
        <td x-h-table-head>Onion</td>
        <td x-h-table-cell>Vegetable</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Apple</td>
        <td x-h-table-cell>Fruit</td>
      </tr>
    </tbody>
  </table>
</div>
```

### Table with row borders

```html
<div x-h-table-container data-border="true">
  <table x-h-table data-borders="rows" data-fixed="true">
    <thead x-h-table-header>
      <tr x-h-table-row>
        <th x-h-table-head scope="col">Item</th>
        <th x-h-table-head scope="col">Type</th>
      </tr>
    </thead>
    <tbody x-h-table-body>
      <tr x-h-table-row>
        <td x-h-table-head>Cucumber</td>
        <td x-h-table-cell>Vegetable</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Banana</td>
        <td x-h-table-cell>Fruit</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Asparagus</td>
        <td x-h-table-cell>Vegetable</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Onion</td>
        <td x-h-table-cell>Vegetable</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Apple</td>
        <td x-h-table-cell>Fruit</td>
      </tr>
    </tbody>
  </table>
</div>
```

### Table with column borders

```html
<div x-h-table-container data-border="true">
  <table x-h-table data-borders="columns" data-fixed="true">
    <thead x-h-table-header>
      <tr x-h-table-row>
        <th x-h-table-head scope="col">Item</th>
        <th x-h-table-head scope="col">Type</th>
      </tr>
    </thead>
    <tbody x-h-table-body>
      <tr x-h-table-row>
        <td x-h-table-head>Cucumber</td>
        <td x-h-table-cell>Vegetable</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Banana</td>
        <td x-h-table-cell>Fruit</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Asparagus</td>
        <td x-h-table-cell>Vegetable</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Onion</td>
        <td x-h-table-cell>Vegetable</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Apple</td>
        <td x-h-table-cell>Fruit</td>
      </tr>
    </tbody>
  </table>
</div>
```

### Table with no borders

```html
<div x-h-table-container>
  <table x-h-table data-fixed="true">
    <thead x-h-table-header>
      <tr x-h-table-row>
        <th x-h-table-head scope="col">Item</th>
        <th x-h-table-head scope="col">Type</th>
      </tr>
    </thead>
    <tbody x-h-table-body>
      <tr x-h-table-row>
        <td x-h-table-head>Cucumber</td>
        <td x-h-table-cell>Vegetable</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Banana</td>
        <td x-h-table-cell>Fruit</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Asparagus</td>
        <td x-h-table-cell>Vegetable</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Onion</td>
        <td x-h-table-cell>Vegetable</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Apple</td>
        <td x-h-table-cell>Fruit</td>
      </tr>
    </tbody>
  </table>
</div>
```

### Table with bordered header

Set `data-bordered="true"` on the header to outline the whole head row, or `data-bordered="horizontal"` to draw only a top and bottom border. Use it on its own, not together with the table's other border options.

```html
<div x-h-table-container>
  <table x-h-table data-fixed="true">
    <thead x-h-table-header data-bordered="true">
      <tr x-h-table-row>
        <th x-h-table-head scope="col">Item</th>
        <th x-h-table-head scope="col">Type</th>
      </tr>
    </thead>
    <tbody x-h-table-body>
      <tr x-h-table-row>
        <td x-h-table-head>Cucumber</td>
        <td x-h-table-cell>Vegetable</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Banana</td>
        <td x-h-table-cell>Fruit</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Asparagus</td>
        <td x-h-table-cell>Vegetable</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Onion</td>
        <td x-h-table-cell>Vegetable</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-head>Apple</td>
        <td x-h-table-cell>Fruit</td>
      </tr>
    </tbody>
  </table>
</div>
```

### Table with inner borders and no container

```html
<table x-h-table data-borders="both" data-fixed="true">
  <thead x-h-table-header>
    <tr x-h-table-row>
      <th x-h-table-head scope="col">Item</th>
      <th x-h-table-head scope="col">Type</th>
    </tr>
  </thead>
  <tbody x-h-table-body>
    <tr x-h-table-row>
      <td x-h-table-head>Cucumber</td>
      <td x-h-table-cell>Vegetable</td>
    </tr>
    <tr x-h-table-row>
      <td x-h-table-head>Banana</td>
      <td x-h-table-cell>Fruit</td>
    </tr>
    <tr x-h-table-row>
      <td x-h-table-head>Asparagus</td>
      <td x-h-table-cell>Vegetable</td>
    </tr>
    <tr x-h-table-row>
      <td x-h-table-head>Onion</td>
      <td x-h-table-cell>Vegetable</td>
    </tr>
    <tr x-h-table-row>
      <td x-h-table-head>Apple</td>
      <td x-h-table-cell>Fruit</td>
    </tr>
  </tbody>
</table>
```

### Table with cell button

The cell button can be used to trigger some action.

```html
<div x-h-table-container data-border="true">
  <table x-h-table data-borders="both" data-fixed="true">
    <thead x-h-table-header>
      <tr x-h-table-row>
        <th x-h-table-head scope="col">Header 1</th>
        <th x-h-table-head scope="col">Header 2</th>
      </tr>
    </thead>
    <tbody x-h-table-body>
      <tr x-h-table-row>
        <td x-h-table-cell>Normal cell</td>
        <td x-h-table-cell>
          <button x-h-table-cell-button>Cell button</button>
        </td>
      </tr>
    </tbody>
  </table>
</div>
```

### Table with inputs

An input inside a table cell always uses its `table` modifier. The modifier drops the control's own border and focus ring and lets it fill the cell. The plain variants are not meant for table cells.

```html
<div x-h-table-container.scroll data-border="true" aria-label="Text and choice inputs">
  <table x-h-table data-borders="both">
    <thead x-h-table-header>
      <tr x-h-table-row>
        <th x-h-table-head scope="col">Input</th>
        <th x-h-table-head scope="col">Dropdown</th>
        <th x-h-table-head scope="col">Select</th>
      </tr>
    </thead>
    <tbody x-h-table-body>
      <tr x-h-table-row>
        <td x-h-table-cell>
          <input x-h-input.table placeholder="Name" />
        </td>
        <td x-h-table-cell>
          <button x-h-table-cell-button x-h-menu-trigger.dropdown>
            <span>Dropdown</span>
            <svg x-h-icon data-icon="chevron-down" role="presentation"></svg>
          </button>
          <ul x-h-menu aria-label="dropdown">
            <li x-h-menu-item>Item 1</li>
            <li x-h-menu-item>Item 2</li>
            <li x-h-menu-item>Item 3</li>
          </ul>
        </td>
        <td x-h-table-cell>
          <div x-h-select.table>
            <input x-h-select-input placeholder="Select" />
            <div x-h-select-content>
              <div x-h-select-list>
                <div x-h-select-option="'Option 1'" data-value="1"></div>
                <div x-h-select-option="'Option 2'" data-value="2"></div>
                <div x-h-select-option="'Option 3'" data-value="3"></div>
              </div>
            </div>
          </div>
        </td>
      </tr>
    </tbody>
  </table>
</div>
```

```html
<div x-h-table-container.scroll data-border="true" aria-label="Number, date and time inputs">
  <table x-h-table data-borders="both">
    <thead x-h-table-header>
      <tr x-h-table-row>
        <th x-h-table-head scope="col">Number</th>
        <th x-h-table-head scope="col">Date</th>
        <th x-h-table-head scope="col">Time</th>
      </tr>
    </thead>
    <tbody x-h-table-body>
      <tr x-h-table-row>
        <td x-h-table-cell>
          <div x-h-input-number.table>
            <input type="number" min="0" max="10" step="2" value="4" />
          </div>
        </td>
        <td x-h-table-cell>
          <div x-h-date-picker.table x-data="{ date: new Date().toISOString() }">
            <input type="text" id="tableDate" />
            <button x-h-date-picker-trigger aria-label="Choose date"></button>
            <div x-h-date-picker-popup x-model="date"></div>
          </div>
        </td>
        <td x-h-table-cell>
          <div x-data="{ timeConfig: { is12Hour: true } }" x-h-time-picker.table="timeConfig">
            <input type="text" id="tableTime" x-h-time-picker-input />
            <div x-h-time-picker-popup></div>
          </div>
        </td>
      </tr>
    </tbody>
  </table>
</div>
```

### Grouped rows

Stack `x-h-table-group` on a `x-h-table-body` to turn that body into a collapsible group. Its first row is the group title. Give it `x-h-table-group-row`, a single `td` cell spanning all columns, and a `x-h-table-group-button` with the title as children (a `<span>` for example). `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` and `x-h-include` on the button itself would replace the collapse arrow, and throw an error. Set `x-h-table-group="true"` to start a group collapsed.

```html
<div x-h-table-container data-border="true">
  <table x-h-table data-borders="rows">
    <thead x-h-table-header>
      <tr x-h-table-row>
        <th x-h-table-head scope="col">Product</th>
        <th x-h-table-head scope="col">Stock</th>
      </tr>
    </thead>
    <tbody x-h-table-body x-h-table-group>
      <tr x-h-table-group-row>
        <td x-h-table-cell colspan="2">
          <button x-h-table-group-button><span>Fruits</span> <span class="text-xs font-normal text-muted-foreground">2 items</span></button>
        </td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-cell>Apples</td>
        <td x-h-table-cell>140</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-cell>Oranges</td>
        <td x-h-table-cell>72</td>
      </tr>
    </tbody>
    <tbody x-h-table-body x-h-table-group="true">
      <tr x-h-table-group-row>
        <td x-h-table-cell colspan="2">
          <button x-h-table-group-button><span>Vegetables</span> <span class="text-xs font-normal text-muted-foreground">2 items</span></button>
        </td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-cell>Carrots</td>
        <td x-h-table-cell>56</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-cell>Potatoes</td>
        <td x-h-table-cell>210</td>
      </tr>
    </tbody>
  </table>
</div>
```

### Collapse all groups

Bind the same expression to every group to drive them together, for example from a toolbar button. Clicking a group's own button still toggles just that group.

```html
<div x-data="{ allCollapsed: false }" class="vbox items-start gap-2">
  <button x-h-button @click="allCollapsed = !allCollapsed" x-text="allCollapsed ? 'Expand all' : 'Collapse all'"></button>
  <div x-h-table-container data-border="true">
    <table x-h-table data-borders="rows">
      <thead x-h-table-header>
        <tr x-h-table-row>
          <th x-h-table-head scope="col">Product</th>
          <th x-h-table-head scope="col">Stock</th>
        </tr>
      </thead>
      <tbody x-h-table-body x-h-table-group="allCollapsed">
        <tr x-h-table-group-row>
          <td x-h-table-cell colspan="2">
            <button x-h-table-group-button><span>Fruits</span></button>
          </td>
        </tr>
        <tr x-h-table-row>
          <td x-h-table-cell>Apples</td>
          <td x-h-table-cell>140</td>
        </tr>
      </tbody>
      <tbody x-h-table-body x-h-table-group="allCollapsed">
        <tr x-h-table-group-row>
          <td x-h-table-cell colspan="2">
            <button x-h-table-group-button><span>Vegetables</span></button>
          </td>
        </tr>
        <tr x-h-table-row>
          <td x-h-table-cell>Carrots</td>
          <td x-h-table-cell>56</td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/table.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
