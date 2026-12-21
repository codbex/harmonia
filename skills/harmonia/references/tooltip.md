# Tooltip

A small pop-up that provides additional information or context about an interface element, shown while the element is hovered or focused. Tooltips offer brief guidance without taking up permanent space in the layout.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 25)
- Behavior (line 29)
- Directives (line 33)
- API (line 40)
  - Modifiers (line 42)
  - Data Slots (line 51)
- Keyboard Handling (line 57)
- Accessibility (line 63)
- Examples (line 67)
  - Default (line 69)
  - Width (line 83)
  - Bound text (line 92)
  - Truncated text (line 105)
  - Truncated text in every cell (line 145)
- Notes (line 180)

## Usage

Use tooltips to clarify controls, explain icons, or provide contextual hints. Keep the content concise and relevant, and avoid placing critical information exclusively in tooltips, as they may be inaccessible on touch devices or overlooked by users. For content the user interacts with, such as links or buttons, use a Popover.

## Behavior

The tooltip shows above its trigger, or below it when there is no room above, and moves sideways to stay inside the visible width of the page. It follows its trigger while the page or a container scrolls, and is not cut off by a table cell or a scrolling table that clips its content. While its trigger is scrolled out of view, the tooltip is hidden. When its content changes while it shows, the tooltip repositions itself. Its text wraps at 20rem, or sooner on a narrow screen, and a word longer than a line is broken. Its arrow points at the trigger, and is left out when the tooltip has to move so far that the arrow cannot reach it. The tooltip of a trigger with `auto` is in the page only while it shows. It is added at the end of the page, or at the end of the shadow root, the `<dialog>`, the element with a `popover` attribute or the fullscreen element that holds the trigger, and it takes the light or dark scheme of the area its trigger is in.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-tooltip`
- `x-h-tooltip-trigger`

## API

### Modifiers

#### x-h-tooltip-trigger

| Modifier  | Description                                                                                                                                                                                                                                                                                                           |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| truncated | Shows the tooltip only while the trigger, or an element inside it, cuts off its text, as the `truncate` and `line-clamp-` classes do. Lines of text hidden by `overflow-hidden` on an element with a fixed height do not count. Cannot be used on an `<input>`, `<textarea>` or `<select>`, where it throws an error. |
| auto      | With `truncated`, the trigger shows its own text in a tooltip it adds itself, so no `x-h-tooltip` is needed and the trigger can be a table cell. Throws an error without `truncated`, or when an `x-h-tooltip` follows the trigger.                                                                                   |

### Data Slots

| Slot      | Element                                                |
| --------- | ------------------------------------------------------ |
| `tooltip` | `x-h-tooltip`, or the tooltip of a trigger with `auto` |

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

### Width

A `max-w-` class on the tooltip replaces the default limit of 20rem. The tooltip still never gets wider than the screen.

```html
<button x-h-button x-h-tooltip-trigger>Readings</button>
<div x-h-tooltip class="max-w-3xs">Each station sends a reading every ten minutes, and the readings of a day are checked the following morning.</div>
```

### Bound text

A text that comes from data is bound on an element inside the tooltip, such as a `<span>`. `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` and `x-h-include` replace everything inside their element, the tooltip's arrow included, so on the `x-h-tooltip` element itself they throw an error.

```html
<div x-data="{ reading: 'Last reading at 09:40' }">
  <button x-h-button x-h-tooltip-trigger>Harbor station</button>
  <div x-h-tooltip>
    <span x-text="reading"></span>
  </div>
</div>
```

### Truncated text

With the `truncated` modifier, the tooltip shows only while the trigger's text is cut off, so of the values in a table column only the shortened ones get a tooltip. The full text is written in the tooltip. A trigger that is not a control is a tab stop while its text is cut off and leaves the tab order while it fits, so `Tab` reaches the tooltips without stopping at every value. A trigger with a `tabindex` of its own keeps it, whether its text is cut off or not.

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
          <span x-h-tooltip-trigger.truncated class="block max-w-3xs truncate">Field survey of the coastal wetlands, spring season.pdf</span>
          <div x-h-tooltip>Field survey of the coastal wetlands, spring season.pdf</div>
        </td>
        <td x-h-table-cell>4.2 MB</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-cell>
          <span x-h-tooltip-trigger.truncated class="block max-w-3xs truncate">Station map.png</span>
          <div x-h-tooltip>Station map.png</div>
        </td>
        <td x-h-table-cell>860 KB</td>
      </tr>
      <tr x-h-table-row>
        <td x-h-table-cell>
          <span x-h-tooltip-trigger.truncated class="block max-w-3xs truncate">Bird counts.csv</span>
          <div x-h-tooltip>Bird counts.csv</div>
        </td>
        <td x-h-table-cell>38 KB</td>
      </tr>
    </tbody>
  </table>
</div>
```

### Truncated text in every cell

In a table where any value may be cut off, put `x-h-tooltip-trigger.truncated.auto` on the cells themselves. Each cell then shows its own text, and a tooltip is added only while a cell whose text is cut off is hovered or focused, so a long table holds no tooltip elements until one is needed. A `max-w-` class limits a cell only while the table has no width to spare, so the last column takes the rest of the width with `w-full`.

```html
<div
  x-data="{ reports: [
    { name: 'Maintenance schedule for the harbour cranes and loading ramps', owner: 'Port authority' },
    { name: 'Ferry timetable', owner: 'Ferry office' },
    { name: 'Inspection notes from the lighthouse on the northern breakwater', owner: 'Coast guard' }
  ] }"
>
  <div x-h-table-container data-border="true">
    <table x-h-table data-borders="both">
      <thead x-h-table-header>
        <tr x-h-table-row>
          <th x-h-table-head scope="col">Report</th>
          <th x-h-table-head scope="col" class="w-full">Owner</th>
        </tr>
      </thead>
      <tbody x-h-table-body>
        <template x-for="report in reports" :key="report.name">
          <tr x-h-table-row>
            <td x-h-table-cell x-h-tooltip-trigger.truncated.auto class="max-w-3xs truncate" x-text="report.name"></td>
            <td x-h-table-cell x-text="report.owner"></td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/tooltip.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
