# Tooltip

A small pop-up that provides additional information or context about an interface element, displayed on hover. Tooltips offer brief guidance without taking up permanent space in the layout.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Usage

Use tooltips to clarify controls, explain icons, or provide contextual hints. Keep the content concise and relevant, and avoid placing critical information exclusively in tooltips, as they may be inaccessible on touch devices or overlooked by users.

## Behavior

The tooltip shows above its trigger, or below it when there is no room above, and moves sideways to stay inside the visible width of the page. Its text wraps at 20rem, or sooner on a narrow screen. Its arrow points at the trigger, and is left out when the tooltip has to move so far that the arrow cannot reach it.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-tooltip`
- `x-h-tooltip-trigger`

## API

### Modifiers

#### x-h-tooltip-trigger

| Modifier  | Description                                                                                   |
| --------- | --------------------------------------------------------------------------------------------- |
| truncated | Shows the tooltip only while the text of the trigger, or of an element inside it, is cut off. |

### Data Slots

| Slot      | Element       |
| --------- | ------------- |
| `tooltip` | `x-h-tooltip` |

## Keyboard Handling

The tooltip is shown when the trigger is hovered or receives focus, so keyboard users reach it by tabbing to the trigger. Moving focus away (or the pointer leaving) hides it again.

- `Esc` - Dismisses the tooltip while the trigger keeps focus.

## Accessibility

The trigger is linked to the tooltip through `aria-describedby`, so assistive technologies announce the tooltip content as a description of the trigger. A trigger with the `truncated` modifier is not linked to its tooltip, since screen readers already read its full text. The tooltip itself has `role="tooltip"`. Its show and hide transitions respect the user's `prefers-reduced-motion` setting.

## Examples

### Default

```html
<button x-h-button x-h-tooltip-trigger>Button</button>
<div x-h-tooltip>
  Buttons are clickable
  <div x-h-tag-group>
    <div x-h-tag>Ctrl</div>
    <span>+</span>
    <div x-h-tag>B</div>
  </div>
</div>
```

### Truncated text

With the `truncated` modifier, the tooltip shows only while the trigger's text is cut off, so in a narrow column only the shortened values show their full text. A trigger that is not a control takes `tabindex="0"`, so keyboard users can reach the tooltip too.

```html
<div x-h-table-container data-border="true">
  <table x-h-table data-borders="both">
    <thead x-h-table-header>
      <tr x-h-table-row>
        <th x-h-table-head scope="col">Name</th>
        <th x-h-table-head scope="col">Size</th>
      </tr>
    </thead>
    <tbody x-h-table-body>
      <tr x-h-table-row>
        <td x-h-table-cell>
          <span x-h-tooltip-trigger.truncated class="block max-w-3xs truncate" tabindex="0">Field survey of the coastal wetlands, spring season.pdf</span>
          <div x-h-tooltip>Field survey of the coastal wetlands, spring season.pdf</div>
        </td>
        <td x-h-table-cell>4.2 MB</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-cell>
          <span x-h-tooltip-trigger.truncated class="block max-w-3xs truncate" tabindex="0">Station map.png</span>
          <div x-h-tooltip>Station map.png</div>
        </td>
        <td x-h-table-cell>860 KB</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-cell>
          <span x-h-tooltip-trigger.truncated class="block max-w-3xs truncate" tabindex="0">Bird counts.csv</span>
          <div x-h-tooltip>Bird counts.csv</div>
        </td>
        <td x-h-table-cell>38 KB</td>
      </tr>
    </tbody>
  </table>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/tooltip.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
