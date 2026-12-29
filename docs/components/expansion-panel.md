# Expansion Panel

The Expansion Panel is a container component that manages multiple collapsible panels within a layout. Unlike the [accordion](/components/accordion) component, expanded panels do not resize the container but instead fill the available space and become scrollable when needed.

## Usage

Suitable for embedded interactive content such as iframes and side panel/utility views.

## Behavior

A title that comes from data is given as the header's expression, such as `x-h-exp-panel-trigger="panel.title"`. `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` and `x-h-include` replace everything inside their element, the button the header holds included, so on the `x-h-exp-panel-trigger` element itself they throw an error.

## Keyboard Handling

`Tab` skips the content of a collapsed panel and everything in it. While the content of an expanded panel can scroll, `Tab` moves focus to it after the panel's button and the arrow keys scroll it. A content that fits is not a tab stop.

## Accessibility

Each content is a region named after its header, so screen reader users can jump to an open panel. A `role` written on the content replaces it.

The content of a collapsed panel is hidden from assistive technology. When a panel collapses while focus is inside its content, focus moves to the panel's button.

## API Reference

### Component attribute(s)

```
x-h-exp-panel
x-h-exp-panel-item
x-h-exp-panel-trigger
x-h-exp-panel-content
```

### Attributes

#### x-h-exp-panel

| Attribute     | Type                          | Required | Description                                               |
| ------------- | ----------------------------- | -------- | --------------------------------------------------------- |
| data-size     | `default`<br />`md`<br />`sm` | false    | Height of the panel header items.                         |
| data-variant  | `default`<br />`transparent`  | false    | Transparent background color. Does not remove the border. |
| data-floating | boolean                       | false    | Floating style panels.                                    |

#### x-h-exp-panel-item

| Attribute | Type    | Required | Description                                                                                                                        |
| --------- | ------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `self`    | boolean | false    | Default expanded state. If a variable is provided, it will be bound both ways, so a click on the panel item button will update it. |

#### x-h-exp-panel-trigger

| Attribute | Type   | Required | Description                                                                                                                                                                                                       |
| --------- | ------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `self`    | string | false    | Sets the title of the item. Expects a string literal or a reference to a variable. Replaces the text written inside the header, which is the title when the expression is missing or gives `null` or `undefined`. |

### Data Slots

| Slot                | Element                                   |
| ------------------- | ----------------------------------------- |
| `exp-panel`         | `x-h-exp-panel`                           |
| `exp-panel-item`    | `x-h-exp-panel-item`                      |
| `exp-panel-header`  | `x-h-exp-panel-trigger`                   |
| `exp-panel-trigger` | Button created by `x-h-exp-panel-trigger` |
| `exp-panel-content` | `x-h-exp-panel-content`                   |

## Examples

### Default Panels

<LiveExample data-class="p-0" data-style="height:28rem">

```html
<div x-h-exp-panel>
  <div x-h-exp-panel-item="true">
    <h3 x-h-exp-panel-trigger="'Panel 1'"></h3>
    <div x-h-exp-panel-content>
      <div x-h-info-page>
        <div x-h-info-page-header>
          <div x-h-info-page-media.icon>
            <svg x-h-icon data-icon="circle-info" role="img" aria-label="information"></svg>
          </div>
          <div x-h-info-page-title>Panel 1</div>
          <div x-h-info-page-description>Just an empty panel</div>
        </div>
      </div>
    </div>
  </div>
  <div x-h-exp-panel-item>
    <h3 x-h-exp-panel-trigger="'Panel 2'"></h3>
    <div x-h-exp-panel-content>
      <div x-h-info-page>
        <div x-h-info-page-header>
          <div x-h-info-page-media.icon>
            <svg x-h-icon data-icon="circle-info" role="img" aria-label="information"></svg>
          </div>
          <div x-h-info-page-title>Panel 2</div>
          <div x-h-info-page-description>Just an empty panel</div>
        </div>
      </div>
    </div>
  </div>
  <div x-h-exp-panel-item>
    <h3 x-h-exp-panel-trigger="'Panel 3'"></h3>
    <div x-h-exp-panel-content>
      <div x-h-info-page>
        <div x-h-info-page-header>
          <div x-h-info-page-media.icon>
            <svg x-h-icon data-icon="circle-info" role="img" aria-label="information"></svg>
          </div>
          <div x-h-info-page-title>Panel 3</div>
          <div x-h-info-page-description>Just an empty panel</div>
        </div>
      </div>
    </div>
  </div>
</div>
```

</LiveExample>

### Title written in the markup

A page rendered on the server can write each title inside its header. The second panel's expression gives `null`, so its header shows the written title.

<LiveExample data-class="p-0" data-style="height:16rem">

```html
<div x-data="{ warrantyTitle: null }" x-h-exp-panel>
  <div x-h-exp-panel-item>
    <h3 x-h-exp-panel-trigger>Shipping</h3>
    <div x-h-exp-panel-content class="p-4">Orders leave the warehouse within two working days.</div>
  </div>
  <div x-h-exp-panel-item>
    <h3 x-h-exp-panel-trigger="warrantyTitle">Warranty</h3>
    <div x-h-exp-panel-content class="p-4">Every product carries a two-year warranty.</div>
  </div>
</div>
```

</LiveExample>

### Transparent Panels

<LiveExample data-class="p-0" data-style="height:16rem">

```html
<div x-h-exp-panel data-variant="transparent">
  <div x-h-exp-panel-item>
    <h3 x-h-exp-panel-trigger="'Panel 1'"></h3>
    <div x-h-exp-panel-content>Panel content</div>
  </div>
  <div x-h-exp-panel-item>
    <h3 x-h-exp-panel-trigger="'Panel 2'"></h3>
    <div x-h-exp-panel-content>Panel content</div>
  </div>
</div>
```

</LiveExample>

### Floating Panels

<LiveExample data-style="height:16rem">

```html
<div x-h-exp-panel data-floating="true">
  <div x-h-exp-panel-item>
    <h3 x-h-exp-panel-trigger="'Panel 1'"></h3>
    <div x-h-exp-panel-content>Panel content</div>
  </div>
  <div x-h-exp-panel-item>
    <h3 x-h-exp-panel-trigger="'Panel 2'"></h3>
    <div x-h-exp-panel-content>Panel content</div>
  </div>
</div>
```

</LiveExample>

### Transparent Floating Panels

<LiveExample data-style="height:16rem">

```html
<div x-h-exp-panel data-variant="transparent" data-floating="true">
  <div x-h-exp-panel-item>
    <h3 x-h-exp-panel-trigger="'Panel 1'"></h3>
    <div x-h-exp-panel-content>Panel content</div>
  </div>
  <div x-h-exp-panel-item>
    <h3 x-h-exp-panel-trigger="'Panel 2'"></h3>
    <div x-h-exp-panel-content>Panel content</div>
  </div>
</div>
```

</LiveExample>

### Medium Panels

<LiveExample data-class="p-0" data-style="height:10rem" data-exclude="generator">

```html
<div x-h-exp-panel data-size="md">
  <div x-h-exp-panel-item>
    <h3 x-h-exp-panel-trigger="'Panel 1'"></h3>
    <div x-h-exp-panel-content>Panel content</div>
  </div>
  <div x-h-exp-panel-item>
    <h3 x-h-exp-panel-trigger="'Panel 2'"></h3>
    <div x-h-exp-panel-content>Panel content</div>
  </div>
</div>
```

</LiveExample>

### Small Panels

<LiveExample data-class="p-0" data-style="height:10rem" data-exclude="generator">

```html
<div x-h-exp-panel data-size="sm">
  <div x-h-exp-panel-item>
    <h3 x-h-exp-panel-trigger="'Panel 1'"></h3>
    <div x-h-exp-panel-content>Panel content</div>
  </div>
  <div x-h-exp-panel-item>
    <h3 x-h-exp-panel-trigger="'Panel 2'"></h3>
    <div x-h-exp-panel-content>Panel content</div>
  </div>
</div>
```

</LiveExample>

### Two-Way Binding And Watching For Changes

In cases where the expanded state must be monitored and/or persisted, the `$watch` magic function can be used.

It can be used both inline and in a component object.

- #### Inline

<LiveExample data-class="p-0" data-style="height:16rem" data-exclude="generator">

```html
<div x-h-exp-panel x-data="{ panelOneOpen: true }">
  <div x-h-exp-panel-item="panelOneOpen" x-init="$watch('panelOneOpen', (value, oldValue) => console.log('Old value:', value, 'New value', oldValue))">
    <h3 x-h-exp-panel-trigger="'Panel 1'"></h3>
    <div x-h-exp-panel-content>
      <div x-h-info-page>
        <div x-h-info-page-header>
          <div x-h-info-page-media.icon>
            <svg x-h-icon data-icon="circle-info" role="img" aria-label="information"></svg>
          </div>
          <div x-h-info-page-title>Panel 1</div>
          <div x-h-info-page-description>Just an empty panel</div>
        </div>
      </div>
    </div>
  </div>
</div>
```

</LiveExample>

- #### Component Object

<LiveExample data-class="p-0" data-style="height:16rem" data-exclude="generator">

```html
<div x-h-exp-panel x-data="twoWayPanel">
  <div x-h-exp-panel-item="panelOneOpen">
    <h3 x-h-exp-panel-trigger="'Panel 1'"></h3>
    <div x-h-exp-panel-content>
      <div x-h-info-page>
        <div x-h-info-page-header>
          <div x-h-info-page-media.icon>
            <svg x-h-icon data-icon="circle-info" role="img" aria-label="information"></svg>
          </div>
          <div x-h-info-page-title>Panel 1</div>
          <div x-h-info-page-description>Just an empty panel</div>
        </div>
      </div>
    </div>
  </div>
</div>
<script>
  Alpine.data('twoWayPanel', () => ({
    panelOneOpen: true,
    init() {
      this.$watch('panelOneOpen', (value, oldValue) => {
        console.log('Old value:', value, 'New value', oldValue);
      });
    },
  }));
</script>
```

</LiveExample>

## Agent Notes

An expansion panel without `data-floating="true"` is docked and drawn to span its box from edge to edge. Place it in a box without padding, or set `data-floating="true"` on it in a box with padding. The [Agent Guidelines](/agent-guidelines) reference shows both forms with a toolbar.
