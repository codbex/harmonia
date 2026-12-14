# Styling

Read this before adding or changing classes, selectors, transitions, CSS or theme variables, in `src/`, a docs example or a template.

## What Tailwind ships

- **The scan of `src/**` is enforced by `source(none)`** on `globals.css`'s `@import "tailwindcss"`, which turns off the CLI's automatic detection (it would pick up class names from comments and markdown anywhere in the repo) and leaves the single explicit `@source` glob, which resolves to `src/` because it is relative to `src/styles/`. Do not drop `source(none)` without re-adding `@source not` lines for `docs/`, `skills/`, `tests/` and `scripts/`.
- **The safelist is the public subset, not everything shipped.** `harmonia.css`'s `@source inline(...)` list is what consumers are documented to have; `dist/harmonia.css` is that plus every class the scan of `src/` turns up (~1500 more, including the arbitrary-variant ones). Keep both in mind when reasoning about what exists at runtime.
- **`dist/harmonia-extend.css`** lets consumers compile the classes Harmonia does not ship in their own Tailwind build (see `docs/extend-utility-classes.md`). `scripts/generate-extend-css.cjs` builds it from `src/styles/globals.css` on `npm run build:prod` only, so never hand-edit it. The script header explains what is copied and what is blocklisted, and `tests/extend-css.test.js` asserts the result. A Harmonia token (e.g. `--spacing`) appearing in a consumer's compiled output is expected, not a leak.

## Classes and selectors

- **Class over inline style in docs and templates.** When an allowlisted class exists (`text-right`, `w-12`, `w-3xs`), use it. An inline `style` is for values no class covers. Inside `src/`, a one-off value for a single element's geometry is an inline style rather than a new class.
- **Transitions**: use `transition-[color,box-shadow]`, never `transition-colors` together with `transition-shadow` (both set `transition-property`, so one is silently lost). A lone `transition-colors` is fine.
- **Selectors that must ignore siblings that draw nothing** use the `first-rendered` / `last-rendered` custom variants from `globals.css` (`*:last-rendered:border-b-0`). They skip an Alpine `<template>` and an element hidden with `x-show` or the `hidden` attribute. `:last-child`, `last:` and `divide-y` count both.
- **Optional parts are added and removed with `x-if`.** A presence check (`has-[>svg]`, `[[data-slot=code-block-header]~&]`) still counts a part hidden with `x-show` or the `hidden` attribute, and the doc pages say so. Never write a hidden-state selector into a class name to change that. Where a hidden part must not shape the layout, use `first-rendered` / `last-rendered`, or let the layout decide. The card header has one explicit column and the action's own `col-start-2` adds the second only while the action is rendered. `tests/e2e/hidden-parts.spec.js` compares a hidden part with a removed one for every case that holds.
- **Never nest `:has()`**, not even through `:not()`. The selector is invalid and the browser silently drops the whole rule. Write the base rule unconditionally and override it with a later, more specific rule.
- **Primary text and icons default to `text-foreground`.** `text-muted-foreground` is for secondary parts such as descriptions and counts, and never takes an opacity modifier.

## Theme variables

- **Theme color variables**: Harmonia semantic tokens are `var(--primary)`, `var(--negative)`, etc. with no `--color-` prefix (they are `@theme inline`, so the `--color-*` form is not emitted at runtime). The standard palette does carry the prefix: `var(--color-red-500)`, `var(--color-white)`. Prefer `bg-<token>` / `text-<token>` utilities; use the raw CSS var only for inline styles (e.g. the chart pie's `conic-gradient`).
- **A theme variable that needs a utility gets a named `@utility`** in `src/styles/harmonia.css` (`opacity-disabled`), never paren or arbitrary syntax like `opacity-(--opacity-disabled)` in a component.
- **Every add, change, or rename of a CSS variable** in `src/styles/globals.css` must be mirrored in the `colorVars` / `shadowVars` / `fontVars` / `othersVars` arrays of `docs/public/theming/generator.html`. A variable left out falls into the generic "Others" text input (a color would lose its color picker), and a removed or renamed one must be deleted or updated there too.
