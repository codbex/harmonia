# Contributing to Harmonia

Harmonia is a UI component library for [Alpine.js](https://alpinejs.dev/), built with Tailwind CSS v4 and bundled with esbuild.

This guide covers everything you need to report a problem, open a pull request, and write code that fits the rest of the library.

Taking part in the project, whether through an issue, a pull request, or a review, means agreeing to the [Code of Conduct](CODE_OF_CONDUCT.md). Unacceptable behaviour can be reported to support@codbex.com, and reports are handled confidentially.

## Reporting issues

Issues go to the [issue tracker](https://github.com/codbex/harmonia/issues). There are no templates to fill in, so a good report is simply one that lets someone else see what you saw.

Please include:

- **What you expected to happen** and **what actually happened**.
- **A minimal reproduction.** The smallest piece of markup that shows the problem. The live examples on the [documentation site](https://codbex.github.io/harmonia/) are the easiest starting point - copy one, cut it down until only the problem is left, and paste the result.
- **Versions.** The Harmonia version, the Alpine.js version, and whether you are using the browser build or the ESM build.
- **Your browser and operating system.** Especially if the problem looks visual or is about focus, scrolling, or touch.

If something is only wrong in the documentation, say so in the issue. Documentation fixes are welcome as pull requests too.

## Pull requests

Branch off `main` and name the branch after what it does, using a `feat/` or `fix/` prefix:

```
feat/chat-component
fix/select-close-on-select
```

Commit messages should be short and on-point. When a commit closes an issue, reference it:

```
Fixed #115
Added horizontal borders to the table header
Resolved #105 and #106
```

Harmonia does not use Conventional Commits, so there are no `feat:` or `chore:` prefixes in commit subjects. Signing off your commits with `git commit -s` is strongly preferred but nothing will block your pull request if you forget.

Before you open a pull request, run:

```bash
npm run lint
npm run format:check
npm test
npm run build
```

Two notes about the build command:

- It regenerates the `skills/` directory, which **is** committed to the repository, so include those changes in your pull request.
- It writes to `dist/`, which is **not** committed, so you can ignore whatever appears there.

Continuous integration runs the unit suite and the end-to-end suite on every pull request to `main`. The end-to-end suite runs on Chromium, Firefox, and WebKit in CI, while locally it runs on Chromium only.

## Versioning

Harmonia follows [semantic versioning](https://semver.org/) strictly, with no exceptions.

- **MAJOR** (`4.0.0`) always carries breaking changes, usually a set of them across the library. It is the only release that may break existing usage.
- **MINOR** (`3.2.0`) adds components and features. It never breaks existing usage.
- **PATCH** (`3.1.3`) is fixes only. It never breaks existing usage.

So a breaking change forces a major bump. There is no backwards-incompatible change small enough to ride along in a minor. If a change cannot be made backwards compatible, it waits for the next major. [tests/versioning.test.js](tests/versioning.test.js) enforces this against `CHANGELOG.md`.

A breaking change is always recorded in `CHANGELOG.md` with the `- **Breaking: ...**` prefix described under [Changelog](#changelog), and the release intro paragraph says what breaks.

Only documented usage is public API. Removing styling or behaviour for a combination that no documentation page, template or example ever showed is not a breaking change.

A version containing `alpha`, `beta` or `rc` is published to npm under the `next` tag rather than `latest`, so a prerelease never reaches consumers installing `@codbex/harmonia` by default.

## Support policy

Only the current major is fully supported. The major before it receives guaranteed security fixes, plus bug-fix backports where the change is small enough to be worth carrying across. It stays supported for as long as it remains the previous major, and for at least 12 months after its successor was released. Anything older receives nothing.

Bug fixes land in the current major first, and moving to it is the expected route to a fix. The full policy, including how to report a vulnerability, is in [SECURITY.md](SECURITY.md) and on the [Versioning and Support](https://codbex.github.io/harmonia/versioning-and-support) page.

## Browser support

Harmonia's baseline is MDN's [Baseline Widely available](https://developer.mozilla.org/en-US/docs/Glossary/Baseline/Compatibility). A web platform feature may be used only once it has a consistent history of support in each of the Baseline browsers for at least 2.5 years. The Baseline browsers are Chrome (desktop and mobile), Edge, Firefox (desktop and mobile) and Safari (macOS and iOS). In practice Harmonia works in every release of those browsers from the last two and a half years. The window moves forward with time, so there is no fixed minimum version to maintain.

Check it on every change, not once. Before a change relies on a platform feature (a CSS selector or property, a DOM API, an HTML attribute), read the Baseline banner on its MDN page or on [Can I use](https://caniuse.com/). "Widely available" means it can be used. "Newly available" and "Limited availability" mean it waits, however many engines happen to ship it. Two examples, as of November 2026:

- `:has()` is widely available (across browsers since December 2023), and the library relies on it.
- The Popover API (`popover`, `showPopover()`) is newly available (across browsers since January 2025) and becomes widely available in mid 2027, so it is not used.

Tailwind CSS v4, which the stylesheet is built with, names Chrome 111, Safari 16.4 and Firefox 128 as the versions its core depends on.

Other browsers built on the same engines, and other engines that implement the same standards, are expected to work, so use only what the standard guarantees and never a vendor's own extension.

## Writing components

Every component in Harmonia is an Alpine plugin. One file in `src/components/` default-exports a function that receives `Alpine` and registers one or more directives:

```js
export default function (Alpine) {
  Alpine.directive('h-badge', (el, { expression }, { cleanup }) => {
    // ...
  });
}
```

Consumers then write `x-h-badge` in their markup.

### Register it in both entry points

Harmonia ships two builds, and a new component has to be wired into both:

- `src/index.js` is the browser and CDN build. It calls `Alpine.plugin(...)` and registers everything automatically.
- `src/module.js` is the ESM build. It needs a named PascalCase export such as `Accordion` **and** a line in `registerComponents`.

Forgetting one of the two silently breaks that build target for everyone using it, so [tests/entry-points.test.js](tests/entry-points.test.js) compares what the two entry points register and `npm test` fails when they disagree.

### Sharing state between a parent and its children

Compound components (an accordion and its items, a select and its options) communicate through a state object that the parent attaches to its own element, named `_h_<component>`:

```js
el._h_accordion = Alpine.reactive({ openItem: null });
```

Children look up the nearest ancestor carrying that object with the shared helper in [src/common/ancestor.js](src/common/ancestor.js):

```js
const state = findAncestorState(Alpine, el, '_h_accordion');
```

Use the helper rather than writing the lookup by hand and throw a clear error when nothing is found, so a misplaced child produces a useful message instead of a confusing crash.

When a parent needs one of its children, the child registers itself. The parent never searches for it with `querySelector`. The child calls `register` on the parent's object when it initialises and `unregister` in its `cleanup`. The parent forgets a child only while it is still the registered one, because an `x-if` that swaps one child for another can add the new one first. See the slides in [src/components/carousel.js](src/components/carousel.js), or the label, description and error of a field in [src/components/fieldset.js](src/components/fieldset.js). A child that is also used on its own, such as a label outside a field, registers only when it finds the parent. A child that a page may move after it was initialised follows its own place with a `MutationObserver` and registers again, because Alpine does not initialise a moved element a second time. A sidebar moved into a sheet is one such example. See [src/components/sidebar.js](src/components/sidebar.js).

These `_h_*` objects are for internal use only. They are not part of the public API and must never be referenced from markup or documentation. When a consumer needs to drive a component from outside, give the directive an expression that names the other element (such as `x-h-combobox="$refs.fruit"`), or let the component attach its own listeners or dispatch events.

### Composing rather than building in

When a component shows controls a consumer might want to arrange differently, prefer small behaviour-only directives that the consumer combines with existing components such as `x-h-button`, `x-h-toolbar` and `x-h-icon`. Do not render a fallback automatically when the consumer leaves those controls out, and only create an optional internal element once the control that needs it is present.

### Dispatching events

An event that a directive dispatches while rendering must be sent from a `queueMicrotask` callback, and only when its value differs from the last one sent (see `announceRange` in `src/components/slot-picker.js`). Sent synchronously, it is missed by an `@event` listener written after the directive on the same element, and a handler that updates the component's configuration has no effect. The unit-test helpers do not reproduce the second problem, so cover it with an end-to-end test.

### Resize observers

Do the work that a `ResizeObserver` report asks for in the callback itself. The report comes after layout and right before the frame is painted, so work that waits for `requestAnimationFrame` leaves that frame painted with the old state. The chart draws in its report for that reason (`src/components/chart.js`).

Wait for a frame only when the work changes the size of an element that a `ResizeObserver` watches, or starts a `ResizeObserver` on an element. It makes no difference which observer watches that element, the one whose callback does the work or any other on the page. The browser may report either as an error on `window`, depending on what else it reports in the same frame, and it then reports the element a frame later. An element inside the one the report is about needs no frame, since the browser always reports it in the same frame. `x-h-responsive` waits for a frame, since the classes it sets change the size of the element that its own observer watches (see `src/utils/responsive.js`). The combobox waits for a frame, since placing its panel starts Floating UI's observer on the panel the report is about (see `src/components/combobox.js`).

### Building the DOM

Build elements with `createElement` and set text with `textContent`. Never use `innerHTML` or template strings containing markup, and never accept HTML from a consumer.

When a directive adds an element of its own (an arrow, a check mark, a chevron, etc.) to an element that also holds the consumer's text, it first calls `rejectContentDirectives(Alpine, el, original)` from [src/common/content.js](src/common/content.js). `x-text`, `x-html`, `x-h-translate`, `x-h-date-format` and `x-h-include` replace the whole content of their element, so on such an element they would remove what the directive added. The helper throws an error that says to bind the text on an element inside. State the rule in the doc page, add the page to `REFUSES_CONTENT_DIRECTIVES` in [tests/docs-structure.test.js](tests/docs-structure.test.js), and assert the error in the component's unit test. Never put a removed element back with an observer.

Icons are the SVG files in `icons/`. The build turns them into `src/common/icon-data.js`, which is generated and must not be edited by hand. Use `createSvg({ icon: 'chevron-down', classes, attrs })` from [src/common/icons.js](src/common/icons.js) instead of writing SVG markup inline. Other shared helpers live in `src/common/` (calendar maths, class lists, input sizing) and `src/utils/` (`uuid`, theming, breakpoint listeners, focus handling).

### Alpine's prefix

A page can replace Alpine's `x-` prefix with `Alpine.prefix()`, so never write `x-` in a component. Name another directive with `Alpine.prefixed('h-tabs')` and the directive itself with its `original`. Find a bound model with `findModelAttribute` from [src/common/model.js](src/common/model.js), which also reads one written with modifiers. In the unit test, mount with the `prefix` option of `mountDirective` and assert the name the page wrote.

### Styling

Styling is driven from JavaScript, not from hand-written CSS. Directives add Tailwind utility classes with `classList.add(...)` and set `data-slot` and `data-size` attributes, which lets children adapt to an ancestor's size through selectors like `[[data-size=sm]_&]:h-8`.

Design tokens (the oklch color variables for light and dark mode) live in [src/styles/globals.css](src/styles/globals.css). Prefer `bg-<token>` and `text-<token>` utilities over raw CSS variables, and reach for `var(--primary)` only in an inline style where no utility will do.

There are two things that are not immediately obvious:

- **Tailwind only scans `src/`.** A class name that appears solely in documentation, tests, or a comment elsewhere will not exist in the built stylesheet.
- **Dynamically composed class names are invisible to the scanner.** Something like `` `bg-${token}` `` needs a literal safelist entry in a scanned file, or the class is never generated.

Use `rem` rather than `px` everywhere, including inline styles set from JavaScript, unless `rem` isn't an option or pixels are a better fit. When you measure something with `getBoundingClientRect`, convert the result before applying it.

A few more rules keep the styling consistent:

- **Classes before inline styles in docs and templates.** When a shipped class covers a value (`text-right`, `w-12`), use it, and keep inline styles for values no class covers. Inside `src/`, a one-off value for a single element becomes an inline style rather than a new class.
- **A theme variable that needs a utility gets a named class.** Add it with `@utility` in `src/styles/harmonia.css` (as `opacity-disabled` is) rather than writing `opacity-(--opacity-disabled)` in a component.
- **One transition class for color and focus ring.** Use `transition-[color,box-shadow]`. Putting `transition-colors` and `transition-shadow` on the same element silently loses one of them.
- **Siblings that draw nothing still count as siblings.** Alpine leaves its `<template>` elements in place, and an element hidden with `x-show` or the `hidden` attribute stays in the document, so `:last-child`, `last:` and `divide-y` see them. Use the `first-rendered` and `last-rendered` variants from `globals.css` (for example `*:last-rendered:border-b-0`), which skip both.
- **A long run of siblings is filtered by removing them.** `last-rendered` on every row, as the list's dividers use it, gets slow in Firefox and WebKit when many rows are hidden at once, because those browsers check the rows again for each one hidden. The doc page of a component whose children can be many, such as the list, must tell the user to filter the array that `x-for` iterates instead of hiding the rows.
- **A part that is not shown must not change the layout or the styling, and the doc page says which ways of leaving it out do that.** An optional part is one a page may leave out, such as the header of a code block, an addon of an input group or the action of a list row. `x-if` always works, since it removes the element. An element hidden with `x-show` or the `hidden` attribute stays in the document, so a selector that asks whether the part is there, such as `has-[>svg]` or `[[data-slot=code-block-header]~&]`, still finds it, unless the component skips hidden parts as the next rule describes. Where the component does not skip them, the doc page tells the user to add and remove the part with `x-if` and says what a hidden part still changes, as the pages of the code block and the input group do. Where it does, the page recommends `x-show` and the `hidden` attribute alongside `x-if` and names what does not work, such as a class like `hidden`, as the card page does.
- **A component can skip hidden parts.** Use the `first-rendered` or `last-rendered` variant, or a layout that leaves hidden elements out by itself. An element with `display: none` makes no box, so a `gap` beside it and a grid column that only it would fill go away with it. When neither works, write the check as a rule in the component's stylesheet in `src/styles/`, as `src/styles/card.css` does for the card footer. Don't write such a check into a class name in the directive, where the selector for hidden elements makes the class list hard to read. Don't make it a custom variant either. A custom variant must suit any element, because every `@custom-variant` is copied into `dist/harmonia-extend.css` for pages to use in their own classes. Each part that may then be hidden gets a case in `tests/e2e/hidden-parts.spec.js`, which checks that the part looks the same hidden as when removed.
- **`aria-current` has a variant of its own.** Style an element marked with `aria-current` through the `aria-current:` variant from `globals.css` (for example `aria-current:bg-secondary-active`). Tailwind has none, and this one leaves out the value `false`, which says the element is not the current one.
- **A part at a component's edge takes the component's corners.** Give it `[inherit]` corners, such as `first-rendered:rounded-t-[inherit]` and `last-rendered:rounded-b-[inherit]` as the card content has, never a radius class of its own such as `rounded-b-xl`. The radius comes from the theme and a page can change it, so a copied one stops matching.
- **`:has()` cannot be nested**, not even inside `:not()`. Browsers drop the whole rule without a warning. Write the base rule and override it with a later, more specific one.
- **Text is readable by default.** Primary text and icons use `text-foreground`. `text-muted-foreground` is for secondary parts such as descriptions, and never with an extra opacity.

If you add, rename, or remove a CSS variable in `globals.css`, mirror the change in the `colorVars`, `shadowVars`, `fontVars`, or `othersVars` arrays in [docs/public/theming/generator.html](docs/public/theming/generator.html). A variable missing from those arrays falls through to a generic text input in the theme generator, so a color would lose its color picker.

### Floating panels

A menu, popover, select list, picker popup or tooltip is positioned next to its trigger with [floating-ui](https://floating-ui.com/) and kept in place with `autoUpdate`. Panels use floating-ui's default `absolute` strategy. Menus and the tooltip are the exceptions and use `fixed`. Menus use it because they also open at pointer coordinates as context menus, and the tooltip because it takes no focus and shows from cells and containers that clip their content. Six things to keep in mind:

- **A `fixed` panel is placed again after an ancestor's transition.** An ancestor that is scaling in, as a popover does while it opens, holds a fixed panel in its own box until that transition ends. A panel shown meanwhile takes its position again once the transition has ended, as the submenu and the tooltip do.
- **Do not move a panel that moves focus into itself to `fixed`.** `focus()` and `scrollIntoView()` scroll every scrollable ancestor to reveal the element, and a fixed panel does not follow, so the page scrolled away from under the input while the popup stayed put. That is why the date and time picker popups went from `fixed` to `absolute` in version 0.9.1 (commit `8736297`), and the calendar overflow popover showed the same symptom when it went back to `fixed` (issue #132).
- **Keep the ancestors of a panel unpositioned.** An `absolute` panel anchors to the nearest positioned ancestor and is clipped by any `overflow` container between the two. The select root is deliberately not positioned for this reason.
- **A transform counts as positioning.** Any `transform`, `translate` or `filter` on an ancestor creates a containing block and a stacking context for the panel. The `transform-gpu` class on form fields once trapped every dropdown inside its own field (v2.3.1).
- **Never mask an element that can hold a panel.** A mask (`mask-image`, the `fade-*` classes) hides everything inside the element past its edges, a panel opened from inside it too, whatever its positioning. Fade the edges of such an element with the overlay fade in `src/common/edge-fade.js`, which `x-h-fade`, the tab list and the breadcrumb share.
- **Move focus into a panel, and add its key listeners, in the step that opens it.** `Alpine.nextTick` and `setTimeout` run a task later, and the browser handles a key that is already waiting before that task. An `Esc` pressed right after the opening key would be lost, and a second `Enter` would close the panel and leave focus on the page. Move focus where the panel is placed, the `then` of `computePosition`, so it does not scroll toward the panel's old place. Only the outside-click listener, and a menu's pick listener, are added in `Alpine.nextTick`, since the click that opened the panel is still on its way to the document and would close it again.

### Data slots

`data-slot` is public API. Developers select Harmonia elements by it in their tests, scripts and stylesheets (see the [Testing](https://codbex.github.io/harmonia/testing) page), so renaming or removing a value is a breaking change and waits for the next major.

- Every component directive sets `data-slot` on its element. The value is the directive name without the `h-` prefix, so `x-h-card-title` sets `card-title`.
- An element the directive creates is named `<component>-<part>`, for example `accordion-trigger` or `split-gutter`. Give it a slot too, at least when a test would want to find it.
- A directive that only adds behaviour to an element another component owns, such as `x-h-menu-trigger` on an `x-h-button`, sets no slot. Neither do utilities such as `x-h-focus`. Both kinds are listed in `NO_DATA_SLOT` in [tests/docs-structure.test.js](tests/docs-structure.test.js).
- Choose a new value so it cannot accidentally match an existing substring selector, such as `[data-slot|=table]`, `|=tag`, `|=sidebar-menu`, `|=cell-input` or `[data-slot$="label"]`, or the `a:not([data-slot])` link rule.
- Styling from slots inside the library is encouraged.
- Assert the slot in the component's unit test, and list every value the component produces in the `### Data Slots` table of its documentation page.

### Cleaning up

Every event listener a directive adds must be removed in its `cleanup` callback. No listener may outlive the directive that created it. A directive keeps the id that `requestAnimationFrame` returns, lets one frame wait at a time, and cancels it in `cleanup` too. A browser runs no frames in a background tab, so a waiting callback keeps a removed element in memory until the tab is shown again. A timer that is still waiting is cancelled in `cleanup` when its callback adds a listener or draws, because it would otherwise run for an element that is gone. An `Alpine.nextTick` or `queueMicrotask` callback cannot be cancelled, so it reads a flag that `cleanup` sets. A directive/component must always clean up after itself.

### Accessibility

Accessibility is a requirement. Components need correct ARIA roles and states, full keyboard operability, and an accessible name. Follow the existing pattern of setting a sensible default `aria-label` only when the author has not already provided one.

Keep an attribute the author set only when it has several meaningful values to choose from, such as `aria-label`, `role` or `id`. An `id` on an element the author wrote is never replaced, including one bound with `:id` that changes later. Give such an element its id through `followId` in `src/common/follow-id.js`, which keeps the author's id, follows a later change and uses a generated id only while the element has none. The part that points at the element, through `aria-controls` for example, writes that attribute in an effect so it follows the id. When the component's purpose fixes the value, set it every time - a decorative icon is always `aria-hidden="true"`, and a trigger that only toggles something is always `type="button"`. An `<svg>` or `<img>` that the consumer placed inside a component is theirs to label, so never add `aria-hidden` or `alt` to it.

Do not read `input.labels` to find the labels of a control. After a label's `for` or the input's `id` changes, Firefox keeps returning the list it had before, until a node is added or removed somewhere on the page. WebKit does the same after an `id` change, until it discards the list, so the wrong result comes and goes, making it even worse. Every read also makes the browser walk the whole tree. Ask each label for its `control` instead, which is current in every browser. `followLabels` in `src/common/stand-in.js` follows the labels of a hidden input this way, and the time picker's `nameDialog` reads them once when its popup opens. The unit test of a component that reads labels asserts that the `labels` getter is never called. An end-to-end test for a bound `for` or `id` changes only that attribute, because a node added or removed in the same step makes the browser read the list again and hides the problem. Firefox is the browser that shows it every time.

When a state can be expressed with an `aria-*` attribute (`aria-pressed`, `aria-expanded`, `aria-selected`, `aria-checked`, `aria-disabled`, and so on), use that attribute and style from it. Do not add a `data-*` attribute for the same state.

Do NOT hardcode user-facing text. A default string such as `'Today'` is fine, as long as a consumer can override it (`el.getAttribute('data-today-label') || 'Today'`). A page that switches language binds these attributes, so the component applies a changed or removed label attribute at once. A `MutationObserver` with an `attributeFilter` of the label attributes writes the text again, and `cleanup` disconnects it. When the directive already observes that element, the label attributes join that observer's `attributeFilter` instead of adding a second observer. A validation message a label attribute sets is replaced only while the control still shows the previous text, so a message the page set with `setCustomValidity` is kept. The component's unit test changes each label attribute after mounting and asserts the new text.

Anything that formats a date, a time or a number without a locale set takes the page's language from `<html lang>` through `resolveLocale` (`src/utils/language.js`), and it follows a later change of it too. It watches the language with `observeDocumentLanguage`, and `cleanup` stops it. One observer serves the whole page and calls back only when `lang` really changed. The callback does nothing when the locale it resolves is unchanged, as with a configured `locale`, and it changes only the words, while the month shown, the view and text the user typed stay. The unit test changes `lang` after mounting and asserts the new format.

### Opt-in plugins

Anything that should not load by default belongs in `src/plugins/`. These get their own browser entry point and their own bundle, so CDN users add an extra `<script>` tag to opt in. They may depend on an external global, and they must stay out of `src/index.js` and out of `registerComponents`. See `src/plugins/lucide.js` for the pattern.

### Before you finish

Run `npm run build` after changing anything under `src/`. Without it, the built output, the stylesheet, and the generated skill files all go stale.

The split component is the most complicated piece of the library and it has its own guide in [SPLIT.md](SPLIT.md). Read it before touching the split layout.

## Coding style

Formatting is enforced by ESLint and Prettier, so the fastest way to match the house style is to let the tools do it:

```bash
npm run lint          # check
npm run lint:fix      # check and fix what can be fixed
npm run format        # reformat
npm run format:check  # verify formatting without changing files
```

The settings that come up most often:

- Single quotes, semicolons, two-space indentation, LF line endings.
- A 240-character print width, so lines wrap far later than you may be used to.
- Unused variables are only allowed with a leading underscore (`_unused`).
- `console` is limited to `console.warn` and `console.error`.
- `rem` rather than `px`, as described above.

Avoid reformatting or improving code your change does not need to touch. If you spot an unrelated problem or dead code, create a new issue and handle it in a separate PR.

## Documentation

Documentation lives in `docs/` and is built with [VitePress](https://vitepress.dev/). Every user-facing change should come with a documentation update in the same pull request.

Documentation is written for the people using the component, so describe what it does and how to use it, not how it works internally. Behaviour a user can observe ("adapts to light and dark mode automatically") belongs in the docs. Implementation detail does not.

Every statement has to be true. The sentence that introduces an example, and every sentence under Usage, Behavior or Accessibility, must describe what the example beside it and the component actually do. If it does not, change the example or remove the sentence.

Public files (the documentation, `README.md`, this guide and `SECURITY.md`) state the rule as it stands now, not the reasoning or history behind a change.

### Page structure

Every page follows the same structure and [tests/docs-structure.test.js](tests/docs-structure.test.js) will fail if it does not:

```
# Title
One-paragraph description
## Usage
## Installation        (optional, opt-in plugins only)
## Behavior            (optional)
## Keyboard Handling   (optional)
## Accessibility       (optional)
## API Reference
## Examples
## Agent Notes         (optional, for coding agents, not published)
```

`## Usage` is a short summary of when to use the component and optionally, when to use another one instead, if the component is similar or easily confused with another. Link the other component's page there. The skill's `SKILL.md` lists every Usage sentence that links another page under "Choosing between similar components", so write such a sentence to make sense on its own. `## Usage` does not explain markup, attributes or code, and the structure test fails when it contains a code block, an `x-h-` directive or a `data-` attribute. `## Installation` exists only on opt-in plugin pages and holds the steps that load the plugin.

`## Behavior` describes how the component behaves in general, for example what it does on its own when its content overflows. A detail that only concerns one variant, attribute, option or pattern goes in the sentence that introduces the example showing it. If no example shows it yet, add one. Requirements for assistive technology go under `## Accessibility` and keys under `## Keyboard Handling`. Do not repeat what an API table or an example already says.

Under `## API Reference`, sections appear in a fixed order - `### Component attribute(s)`, then optionally `### Attributes`, `### Modifiers`, `### Model`, `### Events`, `### Configuration`, `### CSS Variables` and `### Data Slots`. The Data Slots table (`| Slot | Element |`) lists every `data-slot` value the page's directives produce, and it is required on every page that documents a directive with a slot of its own. Native HTML attributes such as `disabled`, `readonly` or `required` do not get rows in the Attributes tables. Show them in an example instead. Example variants are `###` subsections under the single `## Examples` heading.

Run `npx vitest run tests/docs-structure.test.js` after editing documentation.

### Notes for coding agents

A page may end with a `## Agent Notes` section, always as its last section. It holds what a coding agent tends to get wrong with the component or additional agent-only information. The section ships in the component's reference in `skills/` and is left out of the built site. `npm run docs:dev` shows it under a "Not published" notice, so you can preview its examples, and `npm run docs:build` drops it from the pages and the search index.

A rule that concerns several components or none in particular goes in `docs/agent-guidelines.md`, a page that ships in the skill only. The page of each component it names gets a short paragraph in its Agent Notes that states the rule for that component and names the Agent Guidelines reference. The dev server serves the page at `/harmonia/agent-guidelines`.

Write each rule as one entry:

```markdown
### Keep button labels to one or two words

The card, list or dialog around a button already says what it acts on, so a longer label repeats it and clutters the page.

- Wrong: `Add a new vegetable`, `Remove all vegetables`
- Correct: `Add`, `Remove all`
```

- The heading is the rule itself, written as what to do and not as the name of the mistake. Use `###` in Agent Notes and `##` in `docs/agent-guidelines.md`. The skill's `SKILL.md` lists every such heading under "Rules", so the heading must make sense on its own.
- One or two sentences say why, or when the rule applies.
- The wrong and the correct form follow. When they fit in a phrase, write them as a list as above. Otherwise give each a `<LiveExample>`, introduced by a line that starts with "Wrong" or "Correct" and trimmed to the elements that carry the rule, without the page around them. A correct form that the page's examples already show needs no second example.

### Runnable examples

Write every runnable example as a `<LiveExample>` wrapping exactly one ` ```html ` fence:

````markdown
<LiveExample>

```html
<button x-h-button>Click me</button>
```

</LiveExample>
````

The fence is the single source of truth. VitePress highlights it for display, and `LiveExample` reads the same text and runs it live, so the code shown and the demo running can never drift apart.

Examples render inside a shadow DOM and are subject to the same Tailwind scanning rule as everything else, so they can only use classes that already exist in `src/`. A class an example uses must also be in the safelist of `src/styles/harmonia.css`, since the skill tells agents that only those classes ship. For a one-off need such as a fixed height, use an inline `style` attribute.

The example templates in `docs/public/templates/` are not the place to show off a new feature. Update them only to fix an error, to replace a deprecated value or to remove a workaround that a release made unnecessary, without changing how they look, and demonstrate the feature with one example on the documentation page where it fits best.

### Generated files

Two sets of files are generated from the documentation and must never be hand-edited:

- **`skills/`** is the agent-facing transcription of the docs, rebuilt by `npm run agent-docs:generate` (and by `npm run build`). It covers the component, chart, layout, utility and plugin pages, the main guides (installation, dark mode, theming, testing, extending utility classes), the utility class pages and the notes for coding agents. A reference longer than 100 lines opens with a contents list of its sections and examples, each with the line it starts on, so an agent that reads only part of it still sees every example. `references/utility-classes.txt` lists every class the safelist ships, one per line, and `references/directives.txt` every directive with its reference. The skill's check script reads both lists, and `scripts/utility-names.txt`, the names of every Tailwind and Harmonia utility with the values each takes, which the generator takes from the installed Tailwind CSS with Harmonia's theme so the script reports only classes shaped like a utility (`h-80`, never `text-brand`). Its source is `scripts/skill/check-markup.cjs`, which the generator copies to `skills/harmonia/scripts/`. [tests/agent-docs.test.js](tests/agent-docs.test.js) fails when `skills/` is stale, and when a directive the code registers is missing from every `Component attribute(s)` block. [tests/skill-check-markup.test.js](tests/skill-check-markup.test.js) fails when an example in a reference uses a class or a directive that is not in the lists. To change agent-facing content, edit the source documentation and regenerate.
- **The check script reports only what is certainly a mistake.** A coding agent fixes every line the script prints, so a wrong line becomes a wrong edit.
  - Where the script cannot know, it reports nothing, which leaves the agent with the class list alone. It checks no class in a project with a stylesheet that Tailwind compiles, and says so.
  - What it cannot read and cannot stay silent about, a stylesheet from another server, it names, and the skill tells the agent to turn the class check off with `--no-classes`.
  - A change never adds a report the script cannot be sure of, and each new report comes with a test for the nearest case that must stay unreported.
  - The script reads another kind of input (a template language, a stylesheet dialect, an attribute) only for a measured need: a page under `evals/results` or a user's report in which the gap led to a wrong class.
  - No check writes Alpine's prefix. It comes from `--prefix=`, since a project can change it with `Alpine.prefix()`, and the unit test runs each new check with another prefix.
- **The theme generator fragments** in `docs/public/theming/` are rebuilt by `npm run theming:generate`. They are gitignored build artifacts, produced fresh during deployment. Any component documentation page with live examples is picked up automatically, except for the examples of its `## Agent Notes` section. If the example should not be included in the theme generator, add `data-exclude="generator"` to the `LiveExample` element.

The Claude Code plugin is the `skills/harmonia/` folder alone. Its entry in `.claude-plugin/marketplace.json` names that folder as the plugin's source and serves as its manifest, so the plugin has no `plugin.json`, and everything in that folder ships in the plugin while nothing outside it does. The build also writes the version from `package.json` into that entry, so it never needs a manual bump.

### Skill evals

`evals/` measures how often a coding agent breaks the rules of the agent skill, the "Rules" list in `skills/harmonia/SKILL.md`. It runs five page-building requests with two versions of the skill, such as the last commit and your working tree, renders the pages the agents write, and counts the rule breaks of each version side by side. [evals/README.md](evals/README.md) explains how to run it and how to read the report.

Run it by hand, and only when you decide a change calls for it, such as a new rule or a reworked workflow in the skill. Do not run it for every change. It is not part of `npm test` or of any workflow. A full run starts 30 agent sessions that each build a whole page, so it takes a while and uses a lot of tokens.

### Changelog

Any changes to the library itself, must be recorded in the `CHANGELOG.md` file. Changes to the GitHub workflows, documentation, etc. must not be mentioned there, unless they somehow affect the library itself. An entry says what changed, not how to use it. Usage belongs in the documentation.

When a change breaks existing usage, record it in `CHANGELOG.md` with this exact bullet prefix:

```markdown
- **Breaking: ...**
```

The migration guide shipped to consumers and coding agents is generated from those bullets, so a breaking change written any other way will not appear in it.

When something is deprecated instead of removed, so that a minor release stays compatible, note its planned removal in three places:

- documentation ("deprecated and will be removed in the next major version")
- a `- **Deprecated: ...**` changelog bullet
- a code comment where the old value is still accepted (`Deprecated in X.Y.Z: ... Remove this branch in the next major version.`, see `resolveColor` in `src/common/chart.js`).

## Tests

Run the unit suite with:

```bash
npm test                 # run once
npm run test:watch       # watch mode
npm run test:coverage    # with coverage
npx vitest run tests/components/accordion.test.js   # a single file
npx vitest run -t "name substring"                  # a single test
```

Unit tests use Vitest with happy-dom, and mirror the layout of `src/` under `tests/`. Directives are tested **without** real Alpine. [tests/test-utils.js](tests/test-utils.js) provides `mountDirective`, `createMockAlpine`, and `createMockContext` (a small reactivity stand-in). Mount your directive with those helpers and assert on the DOM, the attributes, and the state it produces. Every component test asserts the `data-slot` its directive sets.

A rule that has to hold for every component is checked the same way, with an assertion in each component's own test (plus a check in `tests/docs-structure.test.js` that the documentation covers it), never with a test that searches the source code.

### End-to-end tests

End-to-end tests use Playwright and live in `tests/e2e/`:

```bash
node scripts/build.cjs && npm run tailwind   # build first
npm run test:e2e                             # run tests headless
npm run test:e2e:ui                          # interactive UI
```

The build step is required, because the suite exercises the built `dist/` output rather than `src/`. Fixtures are plain HTML files served over http, never opened from disk.

Write an end-to-end test only for what a unit test cannot see - real Alpine initialisation and `x-model` use, real CSS and layout, floating element positioning, focus and tab order, CSS transitions, pointer dragging, and theme switching. Everything else stays as a unit test.

Locate Harmonia elements by their `data-slot`, scoped to an id in the fixture, rather than by class names or DOM position.

To test what happens at the end of a scrolling area, set its `scrollTop` and then send one wheel. Firefox scrolls at most one page per wheel event and keeps the wheels that follow on the same area, so one large wheel does not reach the end and a second wheel does not move on to the page.

Locally the suite runs on Chromium. CI adds Firefox and WebKit. You can try all three locally with `CI=1 npx playwright test`, but the results are only really dependable inside the CI containers. WebKit in particular usually fails on an up-to-date machine, because Playwright's bundled WebKit build is not compatible with the newer system libraries shipped with most Linux distributions. A WebKit failure on your own machine is therefore not, by itself, evidence of a bug.

## Legal

Harmonia is released under the [MIT License](LICENSE), Copyright 2026 codbex.

By submitting a contribution you agree that your work is released under that same license, and you confirm that you have the right to submit it. That means the code is yours to give - you wrote it, or you have permission from whoever did, and it is not covered by an agreement with an employer or a client that would prevent you contributing it.

If your contribution includes third-party code, it must carry a license compatible with MIT, and you must say where it came from so it can be attributed properly.

## AI coding assistants

Authors are responsible for 100% of the code they submit. Do not send a patch you cannot explain, and do not send one you have not built and tested yourself.

Write your own commit messages and pull request descriptions.

Respond to review comments yourself. If you cannot discuss your own patch with a reviewer, it will not be merged.

Everything in the Legal section applies unchanged. You are the one certifying that the contribution can be released under MIT. A tool cannot certify that for you.

Large machine-generated pull requests that no human has reviewed line by line will be closed.

If you direct a coding agent at this repository, the rules it has to follow are in the [AGENTS.md](AGENTS.md) file and the files in [agents/](agents/) that it points to. `CLAUDE.md` just links to `AGENTS.md`.

## Keeping this file in sync

`CONTRIBUTING.md` and [AGENTS.md](AGENTS.md), together with the files in [agents/](agents/) that it points to, describe the same conventions for two different audiences. This file for people, `AGENTS.md` and `agents/` for coding agents. They are maintained separately and duplicate each other on purpose, because each is written in the form its reader needs.

That only works if they stay in agreement. **When you change a convention on one side, make the matching change on the other, in the same pull request.** A rule that exists on one side and contradicts the other is a bug.

The exception is instructions that only make sense as constraints on a coding agent. Those stay in `AGENTS.md` or `agents/` alone and have no counterpart here.
