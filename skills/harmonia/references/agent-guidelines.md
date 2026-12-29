# Agent Guidelines

Rules for building pages with Harmonia that are not tied to one component, each with its reason and the wrong and the correct form. A rule about a single component is in that component's own reference.

## Contents

- Place docked toolbars, tab bars and expansion panels flush with their box (line 14)
- Place the calendar and the slot picker flush with their box (line 51)
- Never let two borders touch (line 87)
- Give a table in a padded box a border all around it or around its header (line 147)
- Put a scroll area on the card content, not inside it (line 199)
- Leave the corners at a component's edge to the component (line 206)

## Place docked toolbars, tab bars and expansion panels flush with their box

A toolbar, a tab bar and an expansion panel are docked by default, drawn to span their box from edge to edge. In a box with padding they look cut off. Leave the padding off the box and pad the content beside them, or set `data-floating="true"` on them, which gives them a border and rounded corners of their own.

Wrong, a docked toolbar in a padded box:

```html
<main class="vbox border p-2">
  <div x-h-toolbar>
    <span x-h-toolbar-title>Orders</span>
  </div>
  <div>Some content</div>
</main>
```

Correct, the padding moved to the content:

```html
<main class="vbox border">
  <div x-h-toolbar>
    <span x-h-toolbar-title>Orders</span>
  </div>
  <div class="px-2.5 py-2">Some content</div>
</main>
```

Correct, a floating toolbar in the padded box:

```html
<main class="vbox gap-2 border p-2">
  <div x-h-toolbar data-floating="true">
    <span x-h-toolbar-title>Orders</span>
  </div>
  <div>Some content</div>
</main>
```

## Place the calendar and the slot picker flush with their box

The calendar and the slot picker have no border around them, so in a box with padding they look detached from the layout, and their toolbar and column lines stop short of the box's edges. Let them reach the edges of their box or of the components beside them, and give the padding to the elements around them. In a card, use `x-h-card-content.flush` so they reach the sides of the card. A border around them, or on some of their sides, is a rare last resort.

Where one fills the rest of a column, give it `flex-1 min-h-0` so it reaches the bottom of its box too. Without a height, a slot picker ends under its last slot and leaves the rest of the column empty.

Wrong, a slot picker in a padded box:

```html
<main class="vbox gap-1 p-2" style="height: 24rem">
  <div class="hbox justify-end">
    <button x-h-button data-variant="outline">New slot</button>
  </div>
  <div x-h-slot-picker="{ start: '09:00', end: '12:00', step: 60 }">
    <div x-h-toolbar data-variant="transparent">
      <div x-h-slot-picker-title></div>
    </div>
  </div>
</main>
```

Correct, the padding moved to the row above the picker, which fills the height left:

```html
<main class="vbox gap-1" style="height: 24rem">
  <div class="hbox justify-end px-2 pt-2">
    <button x-h-button data-variant="outline">New slot</button>
  </div>
  <div x-h-slot-picker="{ start: '09:00', end: '12:00', step: 60 }" class="min-h-0 flex-1">
    <div x-h-toolbar data-variant="transparent">
      <div x-h-slot-picker-title></div>
    </div>
  </div>
</main>
```

## Never let two borders touch

A border that runs along the border of a parent or of a sibling reads as one thick line. Leave the border off one of the two, or put a gap or padding between them.

- Wrong: `data-border="true"` on a table container that fills a box with a border of its own

Correct, the inner border left off:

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

Correct, padding between the two borders:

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

## Give a table in a padded box a border all around it or around its header

A table header has a background of its own, so in a box with padding a table without a closed border looks detached from the layout. Set `data-border="true"` on `x-h-table-container` or `data-bordered="true"` on `x-h-table-header`. Row borders and a top and bottom header border stop short of the edges of the box, so they do not close the table. The same holds for any element that has a background of its own and is not floating. In a box with padding it needs a border all around it. When the table is the only content of its box, leave the padding off and place it flush with the box instead, as the Table reference explains.

- Wrong: no border at all, only `data-borders="rows"` on the table, or only `data-bordered="horizontal"` on the header

Correct, a border around the table:

```html
<main class="vbox gap-2 p-4">
  <h2 class="text-lg font-semibold">Stock</h2>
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

Correct, a border around the header:

```html
<main class="vbox gap-2 p-4">
  <h2 class="text-lg font-semibold">Stock</h2>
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

## Put a scroll area on the card content, not inside it

A card content does not scroll on its own. `x-h-scroll-area` on the content makes it scroll, and the content keeps its slot, its padding and the card's corners. An area on an element inside the content is a second box, which has to repeat the content's padding and the card's corners.

- Wrong: `<div x-h-card-content.flush><div x-h-scroll-area aria-label="Activity">`
- Correct: `<div x-h-card-content.flush x-h-scroll-area aria-label="Activity">`

## Leave the corners at a component's edge to the component

A component's corners come from the theme and from the component, and a page can change them with a class on the component. A radius class repeated on an element inside it stops matching them then. Put what reaches the edge in the part made for it, which takes the corners on its own. A flush card content with `overflow-hidden` clips what it holds to the card's corners, and a scroll area on a card content draws its focus ring along them. An element of your own that has to follow the curve itself takes it from its parent with `rounded-[inherit]`, or a side form such as `rounded-t-[inherit]`.

- Wrong: `<div x-h-card-content.flush><div x-h-scroll-area aria-label="Activity" class="rounded-b-xl">`
- Correct: `<div x-h-card-content.flush x-h-scroll-area aria-label="Activity">`
- Correct, an element of your own at the top of a card: `<div x-h-card><div class="rounded-t-[inherit] bg-muted p-6">`
