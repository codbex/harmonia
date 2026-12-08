# AGENTS.md

Harmonia is a modern UI component library for [Alpine.js](https://alpinejs.dev/), built with Tailwind CSS v4 and bundled with esbuild.

**Keep this file in sync with [CONTRIBUTING.md](CONTRIBUTING.md).** That file is the human-facing counterpart of this one, covering the same conventions in plain language for people. When you change a convention here, make the matching change there in the same commit, and vice versa. The only exception is an instruction that exists purely to constrain a coding agent (the em dash rule below, for example), which stays here alone.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:

- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:

- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:

- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:

- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:

```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

## Commands

- **Build library**: `npm run build` regenerates the icon data, runs the esbuild bundles and the Tailwind CLI, regenerates the agent docs, syncs the plugin manifest version, and copies `dist/` into the docs site. `npm run build:prod` does the same plus `dist/harmonia-extend.css`, without the docs copy.
- **Before you finish**: run `npm run build` after any change under `src/` (unit tests import `src/` and pass without it, but `dist/`, the docs copy and `skills/` stay stale), then `npm run lint`, `npm run format:check` and `npm test`. `skills/` is committed, `dist/` is not.
- **Tailwind only**: `npm run tailwind` (one-shot) / `npm run tailwind:watch`.
- **Tests**: `npm test` (vitest run), `npm run test:watch`, `npm run test:coverage`.
- **Single test file**: `npx vitest run tests/components/accordion.test.js`. Single test by name: `npx vitest run -t "name substring"`.
- **Lint / format**: `npm run lint` / `npm run lint:fix`, `npm run format` / `npm run format:check`.
- **Docs** (VitePress): first run `npm run docs:install`, then **rebuild the library** (`npm run build`) so the freshly built dist is copied into the docs site, then `npm run docs:dev` (live) or `docs:build` + `docs:preview`.

## Architecture

- **Component = Alpine plugin.** Each file in `src/components/*.js` default-exports `function (Alpine) { ... }` registering one or more `Alpine.directive('h-<name>', ...)` directives. New components must be wired into **both** `src/index.js` (browser/CDN build, calls `Alpine.plugin(...)`) and `src/module.js` (ESM build: named `XxxComponent` export + a line in `registerComponents`). Forgetting one silently breaks that build target, so `tests/entry-points.test.js` compares the plugins the two entry points register and fails when they disagree. The theme generator and the agent skill pick a new component up from its doc page automatically.
- **Two build entry points / four bundles** (`scripts/build.cjs`): `src/index.js` → `harmonia.js` / `.min.js` (browser, `CDN:true`, auto-registers on the `alpine:init` event); `src/module.js` → `harmonia.esm.js` / `.min.js` (neutral platform, for consumers who register components manually).
- **Opt-in plugins** live in `src/plugins/*` and must NOT load by default (pattern: `src/plugins/lucide.js`). Each gets a browser entry that self-registers on `alpine:init` (`src/lucide.js`) with its own bundle in `scripts/build.cjs` (`dist/harmonia-lucide.js` / `.min.js`), plus a named export in `src/module.js` (`lucide as Lucide`) that stays OUT of `registerComponents`. `src/index.js` never imports them. A plugin may depend on an external global (`window.lucide`) and must not bundle it. Its docs live under `docs/plugins/`.
- **Parent/child directives communicate via `el._h_<name>` objects.** A component attaches state to its host element as e.g. `el._h_accordion` (often `Alpine.reactive({...})`); child directives locate the ancestor with the shared `findAncestorState(Alpine, el, '_h_accordion')` helper (`src/common/ancestor.js`) and throw a descriptive `Error` when it returns undefined. Follow this pattern for new compound components (use the helper rather than re-inlining the `Alpine.findClosest(... hasOwnProperty ...)` call). A parent that needs one of its parts never looks it up with `querySelector`. The part calls `register` on the parent's object and `unregister` in its `cleanup`, as the carousel's slides and the field's label, description and error do (`carousel.js`, `fieldset.js`). `unregister` clears a part only while it is still the registered one, since an `x-if` swap can mount the new part first. A part that is also used on its own (a label outside a field, a sidebar outside a sheet) registers only when it finds the parent. A part the page may move after it was initialized follows its own place with a `MutationObserver` and registers again, since Alpine does not initialize a moved element a second time (a sidebar moved into a sheet, `sidebar.js`). These objects are internal, so never reference them from markup, docs or templates. A consumer drives a component through a directive expression naming the other element (`x-h-combobox="$refs.fruit"`, evaluated in a `queueMicrotask`), the component's own listeners, or events.
- **Consumer-composed over built-in chrome.** When a component renders controls a consumer might want to rearrange, expose behaviour-only child directives and let the consumer compose existing components (`x-h-button`, `x-h-toolbar`, `x-h-icon`). No auto-rendered fallback. Build an optional internal element only when the control that needs it registers.
- **Render-driven events dispatch in a microtask.** Wrap every event a render dispatches in `queueMicrotask` and dedupe against the last value sent (see `announceRange` in `src/components/slot-picker.js`). Dispatched synchronously, it misses an `@event` written after the directive on the same element, and a handler's write to the configuration is silently dropped, which only an e2e test with real Alpine reproduces.
- **Styling is class-driven from JS.** Directives push Tailwind utility classes via `el.classList.add(...)` and set `data-slot` / `data-size` attributes; arbitrary-variant selectors like `[[data-size=sm]_&]:h-8` let children adapt to an ancestor's size. There is little hand-written CSS; `src/styles/globals.css` defines the design tokens (oklch CSS vars for light + `.dark`, exposed to Tailwind v4 via `@theme inline`) and imports a few component CSS files.
  - **Tailwind only scans `src/**`** - enforced by `source(none)` on `globals.css`'s `@import "tailwindcss"`, which turns off the CLI's automatic detection (it would pick up class names from comments and markdown anywhere in the repo) and leaves the single explicit `@source` glob, which resolves to `src/` because it is relative to `src/styles/`. Do not drop `source(none)` without re-adding `@source not` lines for `docs/`, `skills/`, `tests/` and `scripts/`. A utility class is in the shipped `dist/harmonia.css` only if it appears somewhere under `src/`. Two consequences: (1) classes composed dynamically (e.g. `` `bg-${token}` ``) need a literal safelist comment in a scanned file or they won't be generated, and (2) docs examples can only use classes already present in `src/`, so for one-off needs like a fixed height, use an inline `style` instead of a class like `h-80` (which won't exist).
  - **The safelist is the public subset, not everything shipped.** `harmonia.css`'s `@source inline(...)` list is what consumers are documented to have; `dist/harmonia.css` is that plus every class the scan of `src/` turns up (~1500 more, including the arbitrary-variant ones). Keep both in mind when reasoning about what exists at runtime.
  - **`dist/harmonia-extend.css`** lets consumers compile the classes Harmonia does not ship in their own Tailwind build (see `docs/extend-utility-classes.md`). `scripts/generate-extend-css.cjs` builds it from `src/styles/globals.css` on `npm run build:prod` only, so never hand-edit it. The script header explains what is copied and what is blocklisted, and `tests/extend-css.test.js` asserts the result. A Harmonia token (e.g. `--spacing`) appearing in a consumer's compiled output is expected, not a leak.
- **Floating panels are `absolute`, menus are `fixed`.** Panels (popover, select list, pickers, time picker, tooltip) use floating-ui's default `absolute` strategy with `autoUpdate`. Menus use `fixed` because they also open at pointer coordinates. Never move a panel that moves focus into itself to `fixed`: `focus()` / `scrollIntoView()` scroll the ancestors and a fixed panel does not follow, so the page scrolls away from under the input (issue #132). Keep a panel's ancestors unpositioned, inside the library too: an `absolute` panel anchors to the nearest positioned ancestor and is clipped by any overflow between (the select root is unpositioned on purpose, see its source note). A `transform`, `translate` or `filter` on an ancestor has the same effect. Never mask an element that can hold a panel: a mask (`mask-image`, `fade-*`) hides everything inside it past its edges, whatever the positioning. Fade such an element with the overlay fade in `src/common/edge-fade.js`, which `x-h-fade`, the tab list and the breadcrumb share.
- **Icons** are the SVG files in `icons/`. `scripts/generate-icons.cjs` turns them into the committed `src/common/icon-data.js` on every build (or `npm run icons:generate`), so never hand-edit that file. Build an SVG with `createSvg({ icon: 'chevron-down', classes, attrs })` from `src/common/icons.js` rather than inlining markup. Other shared non-directive helpers live in `src/common/` (calendar math, class-list, input-size, ...). Cross-cutting utilities (`uuid`, `theme`, `breakpoint-listener`, ...) live in `src/utils/`, and `focus`, `template`, `include`, `responsive` and `date-format` among them also register directives as Alpine plugins.

## Testing

- **happy-dom** environment; `tests/setup.js` patches `innerText`.
- Directives are tested **without real Alpine**. `tests/test-utils.js` provides `mountDirective(plugin, 'h-name', el, bindings, ctxOverrides)` plus `createMockAlpine` / `createMockContext`, a minimal Proxy-based `reactive`/`effect` implementation. Use these helpers and assert on the DOM, attributes, and `el._h_*` state the directive produces. Every component directive's test asserts the `data-slot` it sets on its host. Mirror the `src/` layout under `tests/` (`tests/components`, `tests/common`, `tests/utils`).
- Enforce a rule that must hold across components with an assertion in each component's own unit test (plus a docs-presence check in `tests/docs-structure.test.js`), never with a test that regex-scans `src/`.

### End-to-end tests (Playwright)

- `npm run test:e2e` runs `tests/e2e/**/*.spec.js` (Chromium locally, CI adds Firefox and WebKit). `npm run test:e2e:ui` opens the Playwright UI. A local WebKit failure is not by itself evidence of a bug, because Playwright's bundled WebKit often fails on current Linux distributions.
- Build first: `node scripts/build.cjs && npm run tailwind`. The suite tests `dist/harmonia.js` and `dist/harmonia.css`, not `src/`. The fixture server (`scripts/e2e-server.cjs`) exits with instructions when `dist/` is missing.
- Write an e2e test only for what the unit suite cannot see: real Alpine init and `x-model`, real CSS and layout, floating-ui positioning, focus and Tab order, CSS transitions, pointer drag, theme switching. Everything else stays a vitest unit test.
- Fixtures are plain HTML files in `tests/e2e/fixtures/`, served over http from the repo root (never `file://` - the bundle reads localStorage at eval time and an opaque origin aborts it). Load `/dist/harmonia.css`, `/dist/harmonia.js`, then `/node_modules/alpinejs/dist/cdn.min.js` with `defer`. `<body>` must carry `x-data` or Alpine initializes nothing, silently.
- Use `tests/e2e/helpers.js`: `gotoFixture` waits for Alpine and a rendered directive; `settle(page)` waits out the 100-200ms transitions before reading styles or visibility; seed a theme with `seedColorScheme` before navigation; `drag` for real pointer drags.
- Popover-like content is attached but hidden until opened, so locate it with `state: 'attached'`. Use `page.clock.setFixedTime()` for date components, never `clock.install()` (it freezes the setTimeout-driven transitions). Locate Harmonia elements by `data-slot`, scoped to a fixture id, and assert on `data-slot`, `data-state`, `aria-*` and settled computed styles; `el.matches(':hover')` is false under automation even when hover styles apply. No screenshot baselines.
- Put a scroller at its end by setting `scrollTop`, then send one wheel. Firefox moves at most one page per wheel event and keeps the following wheels on the same scroller, so one large wheel does not reach the end and a second wheel cannot show scroll chaining.

## Conventions

- ESLint flat config (`eslint.config.js`): browser globals + `Alpine` readonly for `src`; unused vars allowed only with a `_` prefix; `console` limited to `warn`/`error`. Prettier enforces formatting (with organize-imports + tailwindcss plugins).
- `SPLIT.md` documents the most intricate component (`src/components/split.js`); read it before touching split layout/drag/persistence logic.
- **Never use an em dash or en dash** anywhere (prose, docs, code comments, commit messages, markdown tables, numeric ranges). Always use a plain hyphen (e.g. `0.2-0.9`) or reword.
- **Use `rem`, not `px`** in styles, including inline styles set from JS, unless rem isn't possible or pixels are a better fit. Convert measured pixel values (`getBoundingClientRect`) to rem.
- **Class over inline style in docs and templates.** When an allowlisted class exists (`text-right`, `w-12`, `w-3xs`), use it. An inline `style` is for values no class covers. Inside `src/`, a one-off value for a single element's geometry is an inline style rather than a new class.
- **Build DOM with `createElement` / `textContent`, never HTML strings.** No `innerHTML` or template-string markup, and components must not accept HTML from consumers.
- **Theme color variables**: Harmonia semantic tokens are `var(--primary)`, `var(--negative)`, etc. with no `--color-` prefix (they are `@theme inline`, so the `--color-*` form is not emitted at runtime). The standard palette does carry the prefix: `var(--color-red-500)`, `var(--color-white)`. Prefer `bg-<token>` / `text-<token>` utilities; use the raw CSS var only for inline styles (e.g. the chart pie's `conic-gradient`).
- **A theme variable that needs a utility gets a named `@utility`** in `src/styles/harmonia.css` (`opacity-disabled`), never paren or arbitrary syntax like `opacity-(--opacity-disabled)` in a component.
- **Transitions**: use `transition-[color,box-shadow]`, never `transition-colors` together with `transition-shadow` (both set `transition-property`, so one is silently lost). A lone `transition-colors` is fine.
- **Selectors that must ignore siblings that draw nothing** use the `first-rendered` / `last-rendered` custom variants from `globals.css` (`*:last-rendered:border-b-0`). They skip an Alpine `<template>` and an element hidden with `x-show` or the `hidden` attribute. `:last-child`, `last:` and `divide-y` count both.
- **Optional parts are added and removed with `x-if`.** A presence check (`has-[>svg]`, `[[data-slot=code-block-header]~&]`) still counts a part hidden with `x-show` or the `hidden` attribute, and the doc pages say so. Never write a hidden-state selector into a class name to change that. Where a hidden part must not shape the layout, use `first-rendered` / `last-rendered`, or let the layout decide. The card header has one explicit column and the action's own `col-start-2` adds the second only while the action is rendered. `tests/e2e/hidden-parts.spec.js` compares a hidden part with a removed one for every case that holds.
- **Never nest `:has()`**, not even through `:not()`. The selector is invalid and the browser silently drops the whole rule. Write the base rule unconditionally and override it with a later, more specific rule.
- **Primary text and icons default to `text-foreground`.** `text-muted-foreground` is for secondary parts such as descriptions and counts, and never takes an opacity modifier.
- **All components must be accessible** to users with disabilities: proper ARIA roles/states, keyboard operability, and accessible names (follow the existing pattern of setting a sensible default `aria-label` only when the author has not already set one). Keep an author's attribute only when it has several meaningful values to choose from (`aria-label`, `role`, `id`). An `id` on an element the author wrote is never replaced, a bound one included. Give such an element its id through `followId` (`src/common/follow-id.js`), which keeps the author's id, follows a later change and falls back to a generated one, and write the attribute that points at it (`aria-controls`, ...) in an effect. A value the component's semantics fix is set unconditionally (a decorative icon's `aria-hidden="true"`, a toggle trigger's `type="button"`). Never add `aria-hidden` or `alt` to an `<svg>` or `<img>` the consumer authored. Labelling it is the author's call (`h-icon` throws rather than fixing it).
- **Never read `input.labels`.** Firefox keeps returning the list it had before a label's `for` or the input's `id` changed, until some node is added or removed. WebKit does the same after an `id` changed, until it discards the list, so there the wrong result comes and goes. Every read also makes the browser walk the whole tree. Ask each label for its `control`, which is current in every engine. `followLabels` (`src/common/stand-in.js`) follows the labels of a hidden input that way, and the time picker's `nameDialog` reads them once per open. The unit test of a component that reads labels asserts that the `labels` getter is never called. An e2e test for a bound `for` or `id` changes nothing but that attribute, since a node added or removed in the same step hides the stale list, and Firefox is the engine that shows it every time.
- **Prefer `aria-*` over a `data-*` twin.** When a state can be expressed with an `aria-*` attribute (`aria-pressed`, `aria-expanded`, `aria-selected`, `aria-checked`, `aria-disabled`, ...), use that attribute and style from it. Do not add a `data-*` attribute for the same state, since the two would then have to be kept in sync.
- **`data-slot` is public API.** Consumers select Harmonia elements by it in tests, scripts and CSS (see `docs/testing.md`), so renaming or removing a value is a breaking change and waits for a major.
  - Every component directive sets `data-slot` on its host element. The value is the directive name without the `h-` prefix (`x-h-card-title` sets `card-title`). An element the directive creates is named `<component>-<part>` (`accordion-trigger`, `split-gutter`) and should carry a slot too, at least when a test would target it.
  - Add-on directives that sit on an element another component owns (`h-menu-trigger`, `h-tooltip-trigger`, `h-table-group`, ...) and behaviour utilities (`h-focus`, `h-template`, ...) set no slot. They are listed in `NO_DATA_SLOT` in `tests/docs-structure.test.js`.
  - Pick a new value so it cannot accidentally match an existing substring selector (`[data-slot|=table]`, `|=tag`, `|=sidebar-menu`, `|=cell-input`, `[data-slot$="label"]`) or the `a:not([data-slot])` link rule.
  - Styling from slots inside the library is encouraged (`[&_[data-slot=card-title]]:...`).
  - Assert the host slot in the component's unit test, and list every value the component produces in its doc page's `### Data Slots` table.
- **Every event listener added inside a directive must be removed in its `cleanup`** (the function passed to Alpine's `cleanup(() => ...)`). No listener may outlive the directive's lifecycle.
- **No hardcoded user-facing titles/labels in components.** A default fallback string is fine, but there must always be a way for the consumer to override the text (e.g. `el.getAttribute('data-today-label') || 'Today'`).
- **Keep the theme generator in sync.** `docs/public/theming/generator.html` previews one fragment per doc page from `docs/public/theming/fragments/`, listed in `docs/public/theming/sections.json`.
  - **Fragments and `sections.json` are generated, gitignored, and never hand-edited or committed.** `npm run theming:generate` (`scripts/generate-theming-fragments.cjs`, not part of the build) rebuilds them from the `<LiveExample>` fences, and the GitHub Pages workflow runs it before building the docs. Run it locally only to use or test the generator. New `docs/components`, `docs/layouts` and `docs/charts` pages are discovered automatically. Only merged or skipped pages are configured, in the script's `COMBINED` and `EXCLUDE` maps, and its header explains the rest.
  - **`data-exclude` on a `<LiveExample>`**: `"generator"` keeps the example out of its fragment, `"skill"` out of the agent skill, `"all"` out of both. Do not set `data-exclude="generator"` on a new example unless the maintainer asks for it.
  - **Every add, change, or rename of a CSS variable** in `src/styles/globals.css` must be mirrored in `generator.html`'s `colorVars` / `shadowVars` / `fontVars` / `othersVars` arrays. A variable left out falls into the generic "Others" text input (a color would lose its color picker), and a removed or renamed one must be deleted or updated there too.

## Documentation

- Component docs (`docs/**`) stay user-facing: describe what a component does and how to use it, not implementation internals (e.g. do not write "drawn with HTML/CSS, no SVG"). Small user-relevant behaviors (e.g. "adapts to light and dark mode automatically") are fine.
- **Every statement must hold.** Each lead-in and each Usage, Behavior or Accessibility sentence must be true of the example beside it and of `src/`. Make the example do what the text says, or cut the claim.
- **Public files state the current rule.** In `docs/**`, `README.md`, `CONTRIBUTING.md` and `SECURITY.md`, write the rule as it stands, not the internal reasoning or the history behind a change.
- **Every doc page follows one canonical structure, enforced by `tests/docs-structure.test.js`**: `# Title` -> one-paragraph description -> `## Usage` -> optional `## Installation` (opt-in plugin pages only, holding the loading steps) -> optional `## Behavior` / `## Keyboard Handling` / `## Accessibility` -> `## API Reference` -> `## Examples`. Under API Reference: `### Component attribute(s)` (always, plural) then optional `### Attributes` (per-directive `#### x-h-<name>` sub-tables), `### Modifiers` (after Attributes), `### Model`, `### Events`, `### Configuration` (never `Config`), `### CSS Variables` (`| Variable | Default | Description |`, after Configuration) - for a component-scoped CSS custom property that ships a default but is deliberately not a global theme token (e.g. `--sidebar-width`, `--bg-bubble`). Such a variable must never be added to `src/styles/globals.css` or to the theme generator's `colorVars`/`shadowVars`/`fontVars`/`othersVars` buckets, which are reserved for actual theme tokens declared on `:root`/`.dark`. `### Data Slots` (`| Slot | Element |`) always comes last and lists every `data-slot` value the page's directives produce, including created elements and modifier variants. The test requires it on every page that documents a directive with a slot of its own. Native attributes (`disabled`, `readonly`, `required`, `multiple`, `accept`) never get rows in an `### Attributes` table. Show them in Examples instead. Example variants are `###` subsections under a single `## Examples`. Run `npx vitest run tests/docs-structure.test.js` after editing docs.
- **Usage says when, the rest says how.** `## Usage` is a short summary of when to use the component and optionally, when to reach for another one, if the component is similar or easily confused with another. It never explains markup, attributes, code or internals, and the docs-structure test fails on a code fence, an `x-h-` directive or a `data-` attribute in it. `## Behavior` holds only the component's general behavior (automatic scrolling, defaults, a rule every instance must follow). A detail that belongs to one variant, attribute, option or pattern goes in the lead-in of the example that shows it, and when no example does, add one. Requirements for assistive technology go in `## Accessibility`, keys in `## Keyboard Handling`. Never repeat what an API table or an example already says.
- **Write every runnable example with `<LiveExample>` wrapping ONE ```html fence.** The fence is the single source of truth: VitePress highlights it for display, and `LiveExample` (`docs/.vitepress/theme/LiveExample.vue`) reads that same text and runs it live inside a shadow-DOM `component-container`. So the shown code and the running demo can never drift. Inline the markup in the fence; only for a genuinely standalone artifact (e.g. a full-page template shown in an iframe) use `<<< @/public/...` to pull a file into the fence. Pass `data-class` / `data-style` on `<LiveExample>` to style the demo wrapper.
- **Alpine shorthands work inside a `LiveExample` fence, and `component-container` is internal.** VitePress compiles markdown through Vue, which hijacks `@event` / `:attr` shorthands and `{{ }}` in live markup before Alpine runs (`v-pre` cannot help, Vue strips it at compile time). A ```html fence is inert text Vue never compiles, so inside `LiveExample` write Alpine's normal `@click` / `:attr` / `{{ }}` directly (no `x-on:` / `x-bind:` long forms, no external `src` fragment). Never author `component-container` in a doc. It renders markup handed to its `_code` property and throws, on purpose, when written inline with children. For a bespoke live widget with no visible code, write a small Vue component that builds markup and assigns `_code` (see `IconGallery.vue`).
- **`docs/public/templates/*` are not feature demos.** Change them only to drop deprecated values, keeping their look. A new feature gets one `<LiveExample>` on its most representative doc page.
- **Agent docs are generated, never hand-edited.** `scripts/generate-agent-docs.cjs` transcribes the `docs/components`, `charts`, `layouts`, `utilities` and `plugins` pages, the guides in its `GUIDES` list and every `docs/utility-classes/*` page into `skills/harmonia/` (the `SKILL.md` router, `references/*.md` and `llms.txt`), which ships in the npm package and doubles as a Claude Code plugin (`.claude-plugin/`). `references/utility-classes.md` comes from the `src/styles/harmonia.css` safelist and `references/migration.md` from the `- **Breaking: ...**` bullets in `CHANGELOG.md`. It runs on every `npm run build` (or `npm run agent-docs:generate`), and `tests/agent-docs.test.js` fails when `skills/` is stale, a component lacks a reference, a directive page lost its `Component attribute(s)` block, or a changelog version mentions "breaking" without such a bullet. To change agent-facing content, edit the doc or the generator. `data-exclude="skill"` keeps an example out, and a `<!-- skill:ignore -->` ... `<!-- /skill:ignore -->` region keeps docs prose (e.g. a photo credit) out. The script header has the details.

## Versioning

Strict semantic versioning, no exceptions. **MAJOR** is the only release that may break existing usage. **MINOR** adds components and features and never breaks. **PATCH** is fixes only and never breaks. A breaking change therefore forces a major bump. There is no backwards-incompatible change small enough to ride along in a minor, and an earlier deviation permitting exactly that has been withdrawn. `tests/versioning.test.js` enforces this against `CHANGELOG.md` from v3.1.1 onward (the releases before it predate the rule). If a change cannot be made backwards compatible, it waits for the next major.

Every breaking change is recorded in `CHANGELOG.md` with the `- **Breaking: ...**` bullet prefix (see the Documentation section) and named in the release's intro paragraph. A version containing `alpha`, `beta` or `rc` publishes to npm under the `next` tag instead of `latest`.

Library changes are recorded in `CHANGELOG.md`. Changes to workflows, docs or tooling are not, unless they affect the library. A bullet says what changed, never how to use it (that belongs in the docs).

A deprecation, used instead of a removal so a minor stays compatible, records the planned removal in three places: the doc sentence ("deprecated and will be removed in the next major version"), a `- **Deprecated: ...**` changelog bullet, and a code comment at the branch that still accepts the old value (`Deprecated in X.Y.Z: ... Remove this branch in the next major version.`, see `resolveColor` in `src/common/chart.js`).

Only documented usage is public API. Dropping styling or behaviour for a pattern no doc page, template or example ever showed is not a breaking change and needs no changelog bullet.

`.claude-plugin/plugin.json` carries the package version. `npm run build` syncs it from `package.json` (`npm run plugin-version:sync`), and `tests/plugin-manifest.test.js` fails when it is stale.

### Support policy

The current major receives everything. The major before it receives guaranteed security fixes, and bug-fix backports only where the change is small enough to be worth it. It stays supported for as long as it remains the previous major, and for at least 12 months after its successor was released. Anything older receives nothing. The policy is published in `SECURITY.md` and `docs/versioning-and-support.md`, and those two plus `CONTRIBUTING.md` must agree.

### Browser support

Harmonia's baseline is MDN's Baseline Widely available (https://developer.mozilla.org/en-US/docs/Glossary/Baseline/Compatibility): a platform feature may be used only once it has had consistent support for at least 2.5 years in each Baseline browser (Chrome desktop and Android, Edge, Firefox desktop and Android, Safari macOS and iOS). The window moves with time, so check on every change by reading the Baseline banner on the feature's MDN page or on Can I use. "Widely available" can be used, "Newly available" and "Limited availability" wait, whatever engines ship it. As of November 2026, `:has()` is widely available and the library relies on it, while the Popover API becomes widely available only in mid 2027 and is not used. Tailwind CSS v4's core needs Chrome 111, Safari 16.4 and Firefox 128, and Firefox 128 stays the practical Firefox minimum until it passes the 2.5-year mark in January 2027. Use only what the standard guarantees, so other engines implementing it work too.
