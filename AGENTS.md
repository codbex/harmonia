# AGENTS.md

Harmonia is a modern UI component library for [Alpine.js](https://alpinejs.dev/), built with Tailwind CSS v4 and bundled with esbuild.

**Keep this file and the files in `agents/` in sync with [CONTRIBUTING.md](CONTRIBUTING.md).** That file is the human-facing counterpart of these, covering the same conventions in plain language for people. When you change a convention here or in `agents/`, make the matching change there in the same commit, and vice versa. The only exception is an instruction that exists purely to constrain a coding agent (the em dash rule below, for example), which stays here alone.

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

## Read before you start

The rules in this file are the ones most tasks need. The rest live in the files below, which are not loaded automatically. Read every file whose row matches the task before you plan or write anything, and again when the task grows into another row.

| The task involves                                                                                                                                                                          | Read first                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------- |
| A new component, directive, part or opt-in plugin, an event dispatched from a render, a `ResizeObserver` report, a floating panel or menu, a new `data-slot` value, the build entry points | `agents/components.md`    |
| Adding or changing classes, selectors, transitions, CSS or theme variables, in `src/`, a docs example or a template                                                                        | `agents/styling.md`       |
| An `id`, a label, an `aria-*` attribute, or an `<svg>` or `<img>` the consumer wrote                                                                                                       | `agents/accessibility.md` |
| Writing or running a Playwright test                                                                                                                                                       | `agents/e2e.md`           |
| Editing `docs/**`, a `<LiveExample>`, the theme generator, the generated `skills/` or the skill evals in `evals/`                                                                          | `agents/docs.md`          |
| A `CHANGELOG.md` entry, a breaking change, a deprecation, a version bump, the support policy, whether a platform feature may be used                                                       | `agents/versioning.md`    |
| Split layout, drag or persistence (`src/components/split.js`)                                                                                                                              | `SPLIT.md`                |

## Architecture

- **Component = Alpine plugin.** Each file in `src/components/*.js` default-exports `function (Alpine) { ... }` registering one or more `Alpine.directive('h-<name>', ...)` directives. New components must be wired into **both** `src/index.js` (browser/CDN build, calls `Alpine.plugin(...)`) and `src/module.js` (ESM build: a named PascalCase export such as `Accordion` + a line in `registerComponents`). Forgetting one silently breaks that build target, so `tests/entry-points.test.js` compares the plugins the two entry points register and fails when they disagree. The theme generator and the agent skill pick a new component up from its doc page automatically.
- **Parent/child directives communicate via `el._h_<name>` objects.** A component attaches state to its host element as e.g. `el._h_accordion` (often `Alpine.reactive({...})`); child directives locate the ancestor with the shared `findAncestorState(Alpine, el, '_h_accordion')` helper (`src/common/ancestor.js`) and throw a descriptive `Error` when it returns undefined. Follow this pattern for new compound components (use the helper rather than re-inlining the `Alpine.findClosest(... hasOwnProperty ...)` call). A parent that needs one of its parts never looks it up with `querySelector`. The part calls `register` on the parent's object and `unregister` in its `cleanup`, as the carousel's slides and the field's label, description and error do (`carousel.js`, `fieldset.js`). These objects are internal, so never reference them from markup, docs or templates. A consumer drives a component through a directive expression naming the other element (`x-h-combobox="$refs.fruit"`, evaluated in a `queueMicrotask`), the component's own listeners, or events. Registration details are in `agents/components.md`.
- **Styling is class-driven from JS.** Directives push Tailwind utility classes via `el.classList.add(...)` and set `data-slot` / `data-size` attributes; arbitrary-variant selectors like `[[data-size=sm]_&]:h-8` let children adapt to an ancestor's size. There is little hand-written CSS; `src/styles/globals.css` defines the design tokens (oklch CSS vars for light + `.dark`, exposed to Tailwind v4 via `@theme inline`) and imports a few component CSS files.
  - **Tailwind only scans `src/**`.** A utility class is in the shipped `dist/harmonia.css` only if it appears somewhere under `src/`. Two consequences: (1) classes composed dynamically (e.g. `` `bg-${token}` ``) need a literal safelist comment in a scanned file or they won't be generated, and (2) docs examples can only use classes in the safelist of `src/styles/harmonia.css` (its `@source inline(...)` list), which `tests/skill-check-markup.test.js` enforces, so for one-off needs like a fixed height, use an inline `style` instead of a class like `h-80` (which won't exist).
- **Icons** are the SVG files in `icons/`. `scripts/generate-icons.cjs` turns them into the committed `src/common/icon-data.js` on every build (or `npm run icons:generate`), so never hand-edit that file. Build an SVG with `createSvg({ icon: 'chevron-down', classes, attrs })` from `src/common/icons.js` rather than inlining markup. Other shared non-directive helpers live in `src/common/` (calendar math, class-list, input-size, ...). Cross-cutting utilities (`uuid`, `theme`, `breakpoint-listener`, ...) live in `src/utils/`, and `focus`, `template`, `include`, `responsive` and `date-format` among them also register directives as Alpine plugins.

## Testing

- **happy-dom** environment; `tests/setup.js` patches `innerText`.
- Directives are tested **without real Alpine**. `tests/test-utils.js` provides `mountDirective(plugin, 'h-name', el, bindings, ctxOverrides)` plus `createMockAlpine` / `createMockContext`, a minimal Proxy-based `reactive`/`effect` implementation. Use these helpers and assert on the DOM, attributes, and `el._h_*` state the directive produces. Every component directive's test asserts the `data-slot` it sets on its host. Mirror the `src/` layout under `tests/` (`tests/components`, `tests/common`, `tests/utils`).
- Enforce a rule that must hold across components with an assertion in each component's own unit test (plus a docs-presence check in `tests/docs-structure.test.js`), never with a test that regex-scans `src/`.

### End-to-end tests (Playwright)

- Write an e2e test only for what the unit suite cannot see: real Alpine init and `x-model`, real CSS and layout, floating-ui positioning, focus and Tab order, CSS transitions, pointer drag, theme switching. Everything else stays a vitest unit test.
- Read `agents/e2e.md` before writing or running one.

## Conventions

- ESLint flat config (`eslint.config.js`): browser globals + `Alpine` readonly for `src`; unused vars allowed only with a `_` prefix; `console` limited to `warn`/`error`. Prettier enforces formatting (with organize-imports + tailwindcss plugins).
- **Never use an em dash or en dash** anywhere (prose, docs, code comments, commit messages, markdown tables, numeric ranges). Always use a plain hyphen (e.g. `0.2-0.9`) or reword.
- **Use `rem`, not `px`** in styles, including inline styles set from JS, unless rem isn't possible or pixels are a better fit. Convert measured pixel values (`getBoundingClientRect`) to rem.
- **Build DOM with `createElement` / `textContent`, never HTML strings.** No `innerHTML` or template-string markup, and components must not accept HTML from consumers.
- **Never write Alpine's `x-` prefix.** A page can set another with `Alpine.prefix()`. Name another directive with `Alpine.prefixed('h-tabs')`, the directive itself with its `original`, and find a bound model with `findModelAttribute` (`src/common/model.js`), which also reads one with modifiers. The unit test mounts with the `prefix` option of `mountDirective` and asserts the name the page wrote.
- **All components must be accessible** to users with disabilities: proper ARIA roles/states, keyboard operability, and accessible names (follow the existing pattern of setting a sensible default `aria-label` only when the author has not already set one). More in `agents/accessibility.md`.
- **Prefer `aria-*` over a `data-*` twin.** When a state can be expressed with an `aria-*` attribute (`aria-pressed`, `aria-expanded`, `aria-selected`, `aria-checked`, `aria-disabled`, ...), use that attribute and style from it. Do not add a `data-*` attribute for the same state, since the two would then have to be kept in sync.
- **`data-slot` is public API.** Consumers select Harmonia elements by it in tests, scripts and CSS (see `docs/testing.md`), so renaming or removing a value is a breaking change and waits for a major.
  - Every component directive sets `data-slot` on its host element. The value is the directive name without the `h-` prefix (`x-h-card-title` sets `card-title`). An element the directive creates is named `<component>-<part>` (`accordion-trigger`, `split-gutter`) and should carry a slot too, at least when a test would target it.
  - Assert the host slot in the component's unit test, and list every value the component produces in its doc page's `### Data Slots` table.
- **Every event listener added inside a directive must be removed in its `cleanup`** (the function passed to Alpine's `cleanup(() => ...)`). No listener may outlive the directive's lifecycle. A directive keeps the id that `requestAnimationFrame` returns, lets one frame wait at a time, and cancels it in `cleanup` too. A browser runs no frames in a background tab, so a waiting callback keeps a removed element in memory until the tab is shown again. A timer that is still waiting is cancelled in `cleanup` when its callback adds a listener or draws, since it would run for an element that is gone. An `Alpine.nextTick` or `queueMicrotask` callback cannot be cancelled, so it reads a flag that `cleanup` sets.
- **No hardcoded user-facing titles/labels in components.** A default fallback string is fine, but there must always be a way for the consumer to override the text (e.g. `el.getAttribute('data-today-label') || 'Today'`).
  - A page that switches language binds these attributes, so a changed or removed label attribute applies at once. A `MutationObserver` with an `attributeFilter` of the label attributes writes the text again, and `cleanup` disconnects it. When the directive already observes that element, the label attributes join that observer's `attributeFilter` instead of adding a second observer. The component's unit test changes each label attribute after mounting and asserts the new text.
  - A validation message a label attribute sets is replaced only while the control still shows the previous text, so a message the page set with `setCustomValidity` is kept.
- **Formats follow a later change of `<html lang>`.** Anything that formats with `resolveLocale` (`src/utils/language.js`) falls back to `<html lang>` when no locale is set, so it watches it with `observeDocumentLanguage`, and `cleanup` stops it. One observer serves the whole page and calls back only when `lang` really changed. The callback does nothing when the locale it resolves is unchanged, as with a configured `locale`, and it changes only the words, while the month shown, the view and text the user typed stay. The unit test changes `lang` after mounting and asserts the new format.
- **Generated files are never hand-edited**: `src/common/icon-data.js`, `skills/`, `dist/harmonia-extend.css`, and the theming fragments with their `sections.json`. Change the source they are generated from.

## Documentation

- Component docs (`docs/**`) stay user-facing: describe what a component does and how to use it, not implementation internals (e.g. do not write "drawn with HTML/CSS, no SVG"). Small user-relevant behaviors (e.g. "adapts to light and dark mode automatically") are fine.
- **Every statement must hold.** Each lead-in and each Usage, Behavior or Accessibility sentence must be true of the example beside it and of `src/`. Make the example do what the text says, or cut the claim.
- **Public files state the current rule.** In `docs/**`, `README.md`, `CONTRIBUTING.md` and `SECURITY.md`, write the rule as it stands, not the internal reasoning or the history behind a change.
- **Every doc page follows one canonical structure, enforced by `tests/docs-structure.test.js`**: `# Title` -> one-paragraph description -> `## Usage` -> optional `## Installation` (opt-in plugin pages only, holding the loading steps) -> optional `## Behavior` / `## Keyboard Handling` / `## Accessibility` -> `## API Reference` -> `## Examples` -> optional `## Agent Notes` (for coding agents, shipped in the skill and left out of the built site). The order under API Reference and the format of an agent note are in `agents/docs.md`. Run `npx vitest run tests/docs-structure.test.js` after editing docs.

## Versioning

Strict semantic versioning, no exceptions. **MAJOR** is the only release that may break existing usage. **MINOR** adds components and features and never breaks. **PATCH** is fixes only and never breaks. A breaking change therefore forces a major bump. There is no backwards-incompatible change small enough to ride along in a minor, and an earlier deviation permitting exactly that has been withdrawn. `tests/versioning.test.js` enforces this against `CHANGELOG.md` from v3.1.1 onward (the releases before it predate the rule). If a change cannot be made backwards compatible, it waits for the next major.

Library changes are recorded in `CHANGELOG.md`. Changes to workflows, docs or tooling are not, unless they affect the library. A bullet says what changed, never how to use it (that belongs in the docs).

### Browser support

Harmonia's baseline is MDN's Baseline Widely available (https://developer.mozilla.org/en-US/docs/Glossary/Baseline/Compatibility): a platform feature may be used only once it has had consistent support for at least 2.5 years in each Baseline browser (Chrome desktop and Android, Edge, Firefox desktop and Android, Safari macOS and iOS). The window moves with time, so check on every change by reading the Baseline banner on the feature's MDN page or on Can I use. "Widely available" can be used, "Newly available" and "Limited availability" wait, whatever engines ship it. Current examples and minimum versions are in `agents/versioning.md`.
