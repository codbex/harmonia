# Agent Guidelines

Rules for building pages with Harmonia that are not tied to one component, each with its reason and the wrong and the correct form. A rule about a single component is in that component's own reference.

## Place docked toolbars, tab bars and expansion panels flush with their box

A toolbar, a tab bar and an expansion panel are docked by default, drawn to span their box from edge to edge. In a box with padding they look cut off. Leave the padding off the box and pad the content beside them, or set `data-floating="true"` on them, which gives them a border and rounded corners of their own.

Wrong, a docked toolbar in a padded box:

<LiveExample>

```html
<main class="vbox border p-2">
  <div x-h-toolbar>
    <span x-h-toolbar-title>Orders</span>
  </div>
  <div>Some content</div>
</main>
```

</LiveExample>

Correct, the padding moved to the content:

<LiveExample>

```html
<main class="vbox border">
  <div x-h-toolbar>
    <span x-h-toolbar-title>Orders</span>
  </div>
  <div class="px-2.5 py-2">Some content</div>
</main>
```

</LiveExample>

Correct, a floating toolbar in the padded box:

<LiveExample>

```html
<main class="vbox gap-2 border p-2">
  <div x-h-toolbar data-floating="true">
    <span x-h-toolbar-title>Orders</span>
  </div>
  <div>Some content</div>
</main>
```

</LiveExample>

## Never let two borders touch

A border that runs along the border of a parent or of a sibling reads as one thick line. Leave the border off one of the two, or put a gap or padding between them.

- Wrong: `data-border="true"` on a table container that fills a box with a border of its own

Correct, the inner border left off:

<LiveExample>

```html
<main class="vbox border">
  <div x-h-toolbar>
    <span x-h-toolbar-title>Stock</span>
  </div>
  <div x-h-table-container>
    <table x-h-table data-borders="both" data-fixed="true">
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

</LiveExample>

Correct, padding between the two borders:

<LiveExample>

```html
<main class="vbox gap-2 border">
  <div x-h-toolbar>
    <span x-h-toolbar-title>Stock</span>
  </div>
  <div class="px-2 pb-2">
    <div x-h-table-container data-border="true">
      <table x-h-table data-borders="both" data-fixed="true">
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
  </div>
</main>
```

</LiveExample>

## Give a table in a padded box a border all around it or around its header

A table header has a background of its own, so in a box with padding a table without a closed border looks detached from the layout. Set `data-border="true"` on `x-h-table-container` or `data-bordered="true"` on `x-h-table-header`. Row borders and a top and bottom header border stop short of the edges of the box, so they do not close the table. The same holds for any element that has a background of its own and is not floating. In a box with padding it needs a border all around it.

- Wrong: no border at all, only `data-borders="rows"` on the table, or only `data-bordered="horizontal"` on the header

Correct, a border around the table:

<LiveExample data-class="p-0">

```html
<main class="p-4">
  <div x-h-table-container data-border="true">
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

</LiveExample>

Correct, a border around the header:

<LiveExample data-class="p-0">

```html
<main class="p-4">
  <table x-h-table data-fixed="true">
    <thead x-h-table-header data-bordered="true">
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
</main>
```

</LiveExample>
