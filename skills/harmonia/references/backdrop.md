# Backdrop

A full-screen overlay that dims the page and animates its content in and out. Use it as the scrim behind transient surfaces such as command palettes, custom modals, or any panel that should sit above the rest of the interface.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Usage

Use a backdrop behind a surface you build yourself, such as a command palette. For a modal dialog use a Dialog, and for a side panel a Sheet, since both bring their own overlay.

## Behavior

The backdrop shows while its `data-open` attribute is `true`. It fades in and scales its direct children up, and animates back out and hides when the value turns false. A child marked with `x-h-backdrop-item` moves in step with the scrim, while any other child changes abruptly.

While a backdrop is open the page behind it does not scroll. A wheel or touch gesture over the overlay, a keyboard scroll, or a gesture that runs past the end of the backdrop's own scrolling content leaves the page where it was, and scrolling returns once the backdrop has closed.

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

When a backdrop opens, focus moves to a control inside it. Focus goes to the control marked with `autofocus` if there is one. Otherwise it goes to the first field or widget in the tab order, then to the first button, then to the first link. Fields that a component keeps behind its own interface are passed over. A backdrop with nothing focusable inside takes focus itself, so no key press reaches the control that opened it.

While it is open the backdrop keeps focus inside itself. `Tab` and `Shift+Tab` cycle through its own focusable content instead of reaching the page behind, and if focus is somewhere else when the user presses `Tab` it is brought in. Closing hands focus back to whatever had it when the backdrop opened, so a keyboard user returns to the button they came from.

The show and hide transitions respect the user's `prefers-reduced-motion` setting. Because the surrounding component owns the open state, wire up your own dismissal (for example closing on a click of the scrim or on `Esc`) to match your use case.

The backdrop stays a scrim rather than a dialog, so it sets no `role` or `aria-modal` of its own. If the content you put inside is a modal dialog, give that content the dialog semantics.

## Examples

A command palette where a button opens the backdrop and the scrim closes it. The results come from a Combobox, so typing filters them, the arrow keys move through them, and picking one closes the palette. `Enter` before any arrow key runs the first match.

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
    <input
      class="max-w-xl"
      x-h-input
      x-h-backdrop-item
      x-ref="query"
      type="text"
      placeholder="Type a command..."
      aria-label="Type a command"
      :aria-expanded="open"
      x-model="query"
      x-h-focus="open"
      @keydown.enter.prevent="if (matches.length) open = false"
    />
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
