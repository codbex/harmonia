# Code Block

A bordered surface for code, terminal output, logs and diffs. A header holds a title such as a file name and actions such as a copy button. The content scrolls or wraps, lines can be numbered, highlighted or marked as added and removed, and a footer takes a control such as a "Show more" button.

Part of the Harmonia Alpine.js component library. Every directive uses the `x-h-` prefix.

## Contents

- Usage (line 31)
- Behavior (line 35)
- Directives (line 41)
- API (line 54)
  - Attributes (line 56)
  - Data Slots (line 86)
- Keyboard Handling (line 102)
- Accessibility (line 106)
- Examples (line 112)
  - Basic (line 114)
  - Title and copy (line 126)
  - Floating actions (line 150)
  - Line numbers (line 166)
  - Diff (line 183)
  - Changing lines (line 202)
  - Wrap (line 222)
  - Show more (line 239)
  - Size (line 263)
  - Negative (line 276)
  - Highlighted markup (line 292)
- Notes (line 309)

## Usage

Use a code block for a snippet with a title or actions, for output that needs copying, for a diff or for a log. For a bare block of code with nothing around it, use the `code` modifier of the Text component, and for code inside a sentence, use the `code-inline` modifier.

## Behavior

The content keeps every space and line break, so start plain text right after the opening `<code>` tag and end it right before the closing one. Lines marked with `x-h-code-block-line` are the exception. When the `code` element holds only such lines, or templates that render them, the whitespace between them is dropped, so each line can sit on its own source line.

Add and remove a header or a footer with `x-if`. One that is only hidden, such as with `x-show`, still changes the padding and the corners of the content.

## Directives

These directives make up one component. Arrange them as the Examples show:

- `x-h-code-block`
- `x-h-code-block-header`
- `x-h-code-block-title`
- `x-h-code-block-actions`
- `x-h-code-block-footer`
- `x-h-code-block-content`
- `x-h-code-block-line`
- `x-h-code-block-copy`

## API

### Attributes

#### x-h-code-block

| Attribute    | Type       | Required | Description                                                                                    |
| ------------ | ---------- | -------- | ---------------------------------------------------------------------------------------------- |
| data-variant | `negative` | false    | Colors the borders and the content's text for error output. Can be bound with `:data-variant`. |
| data-size    | `sm`       | false    | Smaller text and tighter paddings for tool output.                                             |

#### x-h-code-block-content

| Attribute         | Type    | Required | Description                                                                                                                                                                                                  |
| ----------------- | ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| data-wrap         | boolean | false    | Wraps long lines instead of scrolling. Can be bound with `:data-wrap`.                                                                                                                                       |
| data-line-numbers | boolean | false    | Shows a line number before each line. Can be bound with `:data-line-numbers`. Plain text gets numbers only when the attribute is `true` as the block initializes, since that is when it is split into lines. |
| data-start-line   | number  | false    | The number of the first line. Defaults to 1. It is read once, when the block initializes.                                                                                                                    |

#### x-h-code-block-line

| Attribute    | Type                                      | Required | Description                                                                                                |
| ------------ | ----------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------- |
| data-variant | `highlighted`<br />`added`<br />`removed` | false    | Tints the line. `added` and `removed` also show a plus or minus marker. Can be bound with `:data-variant`. |

#### x-h-code-block-copy

| Attribute         | Type    | Required | Description                                                                                                                                     |
| ----------------- | ------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `self`            | boolean | false    | A property that receives the copied state, such as `copied`. It is set to `true` after a successful copy and back to `false` two seconds later. |
| data-copied-label | string  | false    | The text announced after a copy. Defaults to `Copied`.                                                                                          |

### Data Slots

| Slot                      | Element                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------- |
| `code-block`              | `x-h-code-block`                                                                                        |
| `code-block-header`       | `x-h-code-block-header`                                                                                 |
| `code-block-title`        | `x-h-code-block-title`                                                                                  |
| `code-block-actions`      | `x-h-code-block-actions`                                                                                |
| `code-block-content`      | `x-h-code-block-content`                                                                                |
| `code-block-code`         | The `code` element inside `x-h-code-block-content`                                                      |
| `code-block-line`         | `x-h-code-block-line`, and each line a numbered block splits plain text into                            |
| `code-block-line-number`  | The gutter cell `x-h-code-block-line` adds before the text, holding the line number and the diff marker |
| `code-block-line-content` | The wrapper `x-h-code-block-line` adds around the text                                                  |
| `code-block-copy-status`  | The visually hidden element `x-h-code-block-copy` adds after its button to announce a copy              |
| `code-block-footer`       | `x-h-code-block-footer`                                                                                 |

## Keyboard Handling

While the content can scroll, `Tab` moves focus to the block and the arrow keys scroll it. A block whose content fits is not a tab stop. The copy button and any toggle in the header or the footer are native buttons, so `Enter` or `Space` activates them.

## Accessibility

Line numbers are hidden from screen readers and are never part of a selection or of the copied text. An added or removed line shows a plus or minus marker in addition to its color. Screen readers do not read the marker, so write an added line as an `ins` element and a removed line as a `del` element, which expose the change to them. A successful copy is announced to screen readers.

Name the title after the file or the output it shows. Give the copy button a name, for example with `aria-label="Copy"`. Set `aria-pressed` on a wrap toggle, and `aria-expanded` with `aria-controls` on a "Show more" button, as the examples do.

## Examples

### Basic

```html
<div x-h-code-block>
  <pre x-h-code-block-content><code>location /api/ {
  proxy_pass http://127.0.0.1:8080/;
  proxy_set_header Host $host;
  proxy_read_timeout 60s;
}</code></pre>
</div>
```

### Title and copy

The copy button is an ordinary icon button with `x-h-code-block-copy`. A click copies the text without the line numbers. For two seconds after a successful copy the button carries `data-copied="true"` and `copied` is `true`, which swaps the icon here. Browsers allow copying only on pages served over HTTPS or from localhost.

```html
<div x-h-code-block x-data="{ copied: false }">
  <div x-h-code-block-header>
    <svg x-h-lucide role="presentation" data-lucide="terminal"></svg>
    <span x-h-code-block-title>backup.sh</span>
    <div x-h-code-block-actions>
      <button x-h-button x-h-code-block-copy="copied" x-h-tooltip-trigger data-variant="transparent" data-size="icon-sm" aria-label="Copy">
        <svg x-h-lucide role="presentation" data-lucide="copy" x-show="!copied"></svg>
        <svg x-h-lucide role="presentation" data-lucide="check" x-show="copied"></svg>
      </button>
      <div x-h-tooltip>Copy</div>
    </div>
  </div>
  <pre x-h-code-block-content><code>#!/usr/bin/env sh
set -eu
pg_dump --format=custom orders > "backups/orders-$(date +%F).dump"
find backups -name 'orders-*.dump' -mtime +14 -delete</code></pre>
</div>
```

### Floating actions

Actions placed directly in the block, with no header around them, float over the top right corner of the content. They show while the pointer is over the block or focus is inside it, and always on touch screens. An outline button stays readable over the code.

```html
<div x-h-code-block x-data="{ copied: false }">
  <pre x-h-code-block-content><code>curl --fail --silent --show-error --max-time 5 "https://api.example.test/health?verbose=true" | jq '.checks[] | select(.status != "ok")'</code></pre>
  <div x-h-code-block-actions>
    <button x-h-button x-h-code-block-copy="copied" data-variant="outline" data-size="icon-sm" aria-label="Copy">
      <svg x-h-lucide role="presentation" data-lucide="copy" x-show="!copied"></svg>
      <svg x-h-lucide role="presentation" data-lucide="check" x-show="copied"></svg>
    </button>
  </div>
</div>
```

### Line numbers

Plain text is split into numbered lines when the block initializes. The numbers stay in view while the long second line scrolls.

```html
<div x-h-code-block>
  <div x-h-code-block-header>
    <span x-h-code-block-title>invoice/totals.js</span>
  </div>
  <pre x-h-code-block-content data-line-numbers="true" data-start-line="42"><code>export function total(reallyLongLines, taxRate) {
  const net = reallyLongLines.reduce((sum, line) => sum + line.quantityProperty * line.priceProperty, 0);
  const tax = Math.round(net * taxRate * 100) / 100;
  return { net, tax, gross: net + tax };
}</code></pre>
</div>
```

### Diff

Each line is marked with `x-h-code-block-line`, so it can carry a variant. The removed and added lines are `del` and `ins` elements, which expose the change to assistive technology.

```html
<div x-h-code-block>
  <div x-h-code-block-header>
    <span x-h-code-block-title>.github/workflows/test.yml</span>
  </div>
  <pre x-h-code-block-content data-line-numbers="true" data-start-line="12"><code>
    <span x-h-code-block-line>      - uses: actions/setup-node@v4</span>
    <span x-h-code-block-line data-variant="highlighted">        with:</span>
    <del x-h-code-block-line data-variant="removed">          node-version: 18</del>
    <ins x-h-code-block-line data-variant="added">          node-version: 22</ins>
    <span x-h-code-block-line>      - run: npm ci</span>
  </code></pre>
</div>
```

### Changing lines

Text bound with `x-text` on the `code` element is shown as plain text, without line numbers or line variants. To number or mark lines that change, render one line per entry with `x-for`, as here. Bind each line's text on an element inside the line. `x-text` or `x-html` on the line itself throws an error.

```html
<div x-h-code-block x-data="{ lines: ['$ npm ci', 'added 412 packages in 9s'] }">
  <div x-h-code-block-header>
    <span x-h-code-block-title>Terminal</span>
    <div x-h-code-block-actions>
      <button x-h-button data-variant="transparent" data-size="sm" @click="lines.push('$ npm test', 'Tests  41 passed (41)')" :disabled="lines.length > 2">Run tests</button>
    </div>
  </div>
  <pre x-h-code-block-content data-line-numbers="true"><code>
    <template x-for="(line, index) in lines" :key="index">
      <span x-h-code-block-line><span x-text="line"></span></span>
    </template>
  </code></pre>
</div>
```

### Wrap

The toggle in the header switches a bound `data-wrap`, so long lines wrap instead of scroll.

```html
<div x-h-code-block x-data="{ wrap: false }">
  <div x-h-code-block-header>
    <span x-h-code-block-title>worker.log</span>
    <div x-h-code-block-actions>
      <button x-h-button data-variant="transparent" data-size="icon-sm" :aria-pressed="wrap" @click="wrap = !wrap" aria-label="Wrap lines"><svg x-h-lucide role="presentation" data-lucide="wrap-text"></svg></button>
    </div>
  </div>
  <pre x-h-code-block-content :data-wrap="wrap"><code>2026-11-17T10:42:13Z WARN  worker-3 retrying job 8c1f after 3 attempts, last error: connection reset by peer while talking to queue.internal:5672
2026-11-17T10:42:14Z INFO  worker-3 job 8c1f done in 412ms</code></pre>
</div>
```

### Show more

A bound `max-height` limits the height of the content, which then scrolls. The button in the footer removes the limit.

```html
<div x-h-code-block x-data="{ expanded: false }">
  <div x-h-code-block-header>
    <span x-h-code-block-title>Stack trace</span>
  </div>
  <pre id="trace" x-h-code-block-content :style="expanded ? '' : 'max-height: 8rem'"><code>TypeError: Cannot read properties of undefined (reading 'amount')
    at total (invoice/totals.js:43:52)
    at Array.reduce
    at total (invoice/totals.js:43:25)
    at render (invoice/view.js:118:19)
    at Object.show (invoice/routes.js:27:9)
    at Layer.handle (node_modules/router/lib/layer.js:152:17)
    at next (node_modules/router/lib/route.js:157:13)
    at Route.dispatch (node_modules/router/lib/route.js:117:3)</code></pre>
  <div x-h-code-block-footer class="justify-center">
    <button x-h-button data-variant="transparent" data-size="sm" :aria-expanded="expanded" aria-controls="trace" @click="expanded = !expanded" x-text="expanded ? 'Show less' : 'Show more'"></button>
  </div>
</div>
```

### Size

```html
<div x-h-code-block data-size="sm">
  <div x-h-code-block-header>
    <span x-h-code-block-title>Tests</span>
  </div>
  <pre x-h-code-block-content><code>Test Files  3 passed (3)
     Tests  41 passed (41)
  Duration  612ms</code></pre>
</div>
```

### Negative

```html
<div x-h-code-block data-variant="negative">
  <div x-h-code-block-header>
    <svg x-h-lucide class="text-negative" role="presentation" data-lucide="circle-x"></svg>
    <span x-h-code-block-title>Build failed</span>
  </div>
  <pre x-h-code-block-content><code>src/invoice/totals.js:43:52 - error TS2532: Object is possibly 'undefined'.

43   const net = lines.reduce((sum, line) => sum + line.quantity * line.price, 0);
                                                        ~~~~~~~~~~~~~
Found 1 error.</code></pre>
</div>
```

### Highlighted markup

Put a syntax highlighter's markup inside the `code` element. For line numbers or line variants, wrap each line of its output in an element with `x-h-code-block-line`, for example in the highlighter's line transformer or in a loop of your own. The highlighter's elements stay inside the line.

```html
<div x-h-code-block>
  <pre x-h-code-block-content data-line-numbers="true"><code>
    <span x-h-code-block-line><span class="text-primary">import</span> { total } <span class="text-primary">from</span> <span class="text-muted-foreground">'./totals.js'</span>;</span>
    <span x-h-code-block-line></span>
    <span x-h-code-block-line data-variant="highlighted"><span class="text-primary">export const</span> rate = <span class="text-muted-foreground">0.2</span>;</span>
    <span x-h-code-block-line><span class="text-primary">export default</span> (lines) => total(lines, rate);</span>
  </code></pre>
</div>
```

Full docs: https://www.codbex.com/harmonia/components/code-block.html

## Notes

- Directive values are Alpine expressions, so quote string literals: `x-h-...="'Label'"`.
- Components render only after Alpine has registered Harmonia. See SKILL.md for setup.
