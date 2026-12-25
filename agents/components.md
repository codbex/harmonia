# Components

Read this before adding a component, directive, part or opt-in plugin, dispatching an event from a render, working on a floating panel or menu, choosing a new `data-slot` value, or changing the build entry points.

## Build and plugins

- **Two build entry points / four bundles** (`scripts/build.cjs`): `src/index.js` → `harmonia.js` / `.min.js` (browser, `CDN:true`, auto-registers on the `alpine:init` event); `src/module.js` → `harmonia.esm.js` / `.min.js` (neutral platform, for consumers who register components manually).
- **Opt-in plugins** live in `src/plugins/*` and must NOT load by default (pattern: `src/plugins/lucide.js`). Each gets a browser entry that self-registers on `alpine:init` (`src/lucide.js`) with its own bundle in `scripts/build.cjs` (`dist/harmonia-lucide.js` / `.min.js`), plus a named export in `src/module.js` (`lucide as Lucide`) that stays OUT of `registerComponents`. `src/index.js` never imports them. A plugin may depend on an external global (`window.lucide`) and must not bundle it. Its docs live under `docs/plugins/`.

## Compound components

- **Registering parts.** `unregister` clears a part only while it is still the registered one, since an `x-if` swap can mount the new part first. A part that is also used on its own (a label outside a field, a sidebar outside a sheet) registers only when it finds the parent. A part the page may move after it was initialized follows its own place with a `MutationObserver` and registers again, since Alpine does not initialize a moved element a second time (a sidebar moved into a sheet, `sidebar.js`).
- **Consumer-composed over built-in chrome.** When a component renders controls a consumer might want to rearrange, expose behaviour-only child directives and let the consumer compose existing components (`x-h-button`, `x-h-toolbar`, `x-h-icon`). No auto-rendered fallback. Build an optional internal element only when the control that needs it registers.

## Created elements

- **An element added beside the user's text needs a guard.** When a directive adds an element of its own (an arrow, a check mark, a chevron, etc.) to a host that also holds the user's text, it first calls `rejectContentDirectives(Alpine, el, original)` from `src/common/content.js`. `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` and `x-h-include` replace the whole content of their element, so on that host they would remove the added element. The helper throws an error that says to bind the text on an element inside. State the rule in the doc page, add the page to `REFUSES_CONTENT_DIRECTIVES` in `tests/docs-structure.test.js`, and assert the error in the component's unit test. Never put a removed element back with an observer.

## Events

- **Render-driven events dispatch in a microtask.** Wrap every event a render dispatches in `queueMicrotask` and dedupe against the last value sent (see `announceRange` in `src/components/slot-picker.js`). Dispatched synchronously, it misses an `@event` written after the directive on the same element, and a handler's write to the configuration is silently dropped, which only an e2e test with real Alpine reproduces.

## Floating panels

- **Floating panels are `absolute`, menus and the tooltip are `fixed`.** Panels (popover, select list, pickers, time picker) use floating-ui's default `absolute` strategy with `autoUpdate`. Menus use `fixed` because they also open at pointer coordinates, and the tooltip because it takes no focus and shows from cells and containers that clip their content. A `fixed` panel follows a scroll only through `autoUpdate`, and one shown while an ancestor is still scaling in is placed again when that transition ends, since the ancestor holds it in its own box until then (see the submenu in `menu.js` and `tooltip.js`). Never move a panel that moves focus into itself to `fixed`: `focus()` / `scrollIntoView()` scroll the ancestors and a fixed panel does not follow, so the page scrolls away from under the input (issue #132). Keep a panel's ancestors unpositioned, inside the library too: an `absolute` panel anchors to the nearest positioned ancestor and is clipped by any overflow between (the select root is unpositioned on purpose, see its source note). A `transform`, `translate` or `filter` on an ancestor has the same effect. Never mask an element that can hold a panel: a mask (`mask-image`, `fade-*`) hides everything inside it past its edges, whatever the positioning. Fade such an element with the overlay fade in `src/common/edge-fade.js`, which `x-h-fade`, the tab list and the breadcrumb share.
- **A panel with a `size` step is placed with `computePanelPosition`** (`src/common/panel-position.js`), never with floating-ui's `computePosition` directly. It takes the `max-width` and `max-height` of the last placement off before the panel is measured, so `flip` chooses the side from the panel's full size, and puts back the scroll positions inside the panel. The tooltip limits only its width and takes that limit off itself.

## Data slots

- Add-on directives that sit on an element another component owns (`h-menu-trigger`, `h-tooltip-trigger`, `h-table-group`, ...) and behaviour utilities (`h-focus`, `h-template`, ...) set no slot. They are listed in `NO_DATA_SLOT` in `tests/docs-structure.test.js`.
- Pick a new value so it cannot accidentally match an existing substring selector (`[data-slot|=table]`, `|=tag`, `|=sidebar-menu`, `|=cell-input`, `[data-slot$="label"]`) or the `a:not([data-slot])` link rule.
- Styling from slots inside the library is encouraged (`[&_[data-slot=card-title]]:...`).
