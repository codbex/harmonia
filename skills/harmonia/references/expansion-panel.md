# Expansion Panel

The Expansion Panel is a container component that manages multiple collapsible panels within a layout. Unlike the accordion component, expanded panels do not resize the container but instead fill the available space and become scrollable when needed.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 29)
- Behavior (line 33)
- Agent Notes (line 37)
- Directives (line 41)
- API (line 50)
  - Attributes (line 52)
  - Data Slots (line 74)
- Keyboard Handling (line 84)
- Accessibility (line 88)
- Examples (line 94)
  - Default Panels (line 96)
  - Title written in the markup (line 145)
  - Transparent Panels (line 162)
  - Floating Panels (line 177)
  - Transparent Floating Panels (line 192)
  - Medium Panels (line 207)
  - Small Panels (line 222)
  - Two-Way Binding And Watching For Changes (line 237)
- Notes (line 297)

## Usage

Suitable for embedded interactive content such as iframes and side panel/utility views.

## Behavior

A title that comes from data is given as the header's expression, such as `x-h-exp-panel-trigger="panel.title"`. `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` and `x-h-include` replace everything inside their element, the button the header holds included, so on the `x-h-exp-panel-trigger` element itself they throw an error.

## Agent Notes

An expansion panel without `data-floating="true"` is docked and drawn to span its box from edge to edge. Place it in a box without padding, or set `data-floating="true"` on it in a box with padding. The Agent Guidelines reference shows both forms with a toolbar.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-exp-panel`
- `x-h-exp-panel-item`
- `x-h-exp-panel-trigger`
- `x-h-exp-panel-content`

## API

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

## Keyboard Handling

`Tab` skips the content of a collapsed panel and everything in it. While the content of an expanded panel can scroll, `Tab` moves focus to it after the panel's button and the arrow keys scroll it. A content that fits is not a tab stop.

## Accessibility

Each content is a region named after its header, so screen reader users can jump to an open panel. A `role` written on the content replaces it.

The content of a collapsed panel is hidden from assistive technology. When a panel collapses while focus is inside its content, focus moves to the panel's button.

## Examples

### Default Panels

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

### Title written in the markup

A page rendered on the server can write each title inside its header. The second panel's expression gives `null`, so its header shows the written title.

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

### Transparent Panels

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

### Floating Panels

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

### Transparent Floating Panels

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

### Medium Panels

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

### Small Panels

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

### Two-Way Binding And Watching For Changes

In cases where the expanded state must be monitored and/or persisted, the `$watch` magic function can be used.

It can be used both inline and in a component object.

- #### Inline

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

- #### Component Object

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

Full docs: https://www.codbex.com/harmonia/components/expansion-panel.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
