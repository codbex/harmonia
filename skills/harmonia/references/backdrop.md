# Backdrop

A full-screen overlay that dims the page and animates its content in and out. Use it as the scrim behind transient surfaces such as command palettes, custom modals, or any panel that should sit above the rest of the interface.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Usage

Use a backdrop behind a surface you build yourself, such as a command palette. For a modal dialog use a Dialog, and for a side panel a Sheet, since both bring their own overlay.

## Behavior

The backdrop shows while its `data-open` attribute is `true`. It fades in and scales its direct children up, and animates back out and hides when the value turns false. A child marked with `x-h-backdrop-item` moves in step with the scrim, while any other child changes abruptly.

While a backdrop is open, the page behind it does not scroll, not even when a scroll inside the backdrop reaches its end.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-backdrop`
- `x-h-backdrop-item`

## API

### Data Slots

| Slot       | Element        |
| ---------- | -------------- |
| `backdrop` | `x-h-backdrop` |

## Accessibility

When a backdrop opens, focus moves to the control inside it marked with `autofocus`. Without one, focus goes to the first field or widget, or to the first button when there is none, or to the first link when there is neither. A backdrop with nothing focusable inside takes focus itself, so a key press cannot reach the control that opened it.

While the backdrop is open, `Tab` and `Shift+Tab` stay inside it. Closing it returns focus to the control that had it before, usually the button that opened it.

The animations follow the user's reduced motion setting. The backdrop does not close itself, so close it from your page, for example on `Esc` or on a click of the scrim.

The backdrop is a scrim, not a dialog, so it sets no `role` or `aria-modal`. If what you show in it is a modal dialog, add `role="dialog"`, `aria-modal="true"` and an `aria-label` yourself.

## Examples

A command palette where a button opens the backdrop and the scrim closes it. The results come from a Combobox, so typing filters them, the arrow keys move through them, and picking one closes the palette. `Enter` before any arrow key picks the first match.

```html
<div
  x-data="{
    open: false,
    query: '',
    commands: ['New File', 'Open Folder', 'Toggle Sidebar', 'Split Editor', 'Find in Files'],
    get matches() { return this.commands.filter((c) => c.toLowerCase().includes(this.query.toLowerCase())) }
  }"
>
  <button x-h-button @click="open = true">Open command palette</button>

  <div x-h-backdrop :data-open="open" @click.self="open = false" class="vbox items-center gap-4 p-4 sm:p-12">
    <input class="max-w-xl" x-h-input x-h-backdrop-item x-ref="query" type="text" placeholder="Type a command..." aria-label="Type a command" :aria-expanded="open" x-model="query" @keydown.enter.prevent="if (matches.length) open = false" />
    <div x-h-combobox="$refs.query" class="w-full max-w-xl" x-h-backdrop-item>
      <ul x-h-list>
        <template x-for="command in matches" :key="command">
          <li x-h-list-item @click="open = false" x-text="command"></li>
        </template>
      </ul>
    </div>
  </div>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/backdrop.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
