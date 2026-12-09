# End-to-end tests (Playwright)

Read this before writing or running a Playwright test.

## Running

- `npm run test:e2e` runs `tests/e2e/**/*.spec.js` (Chromium locally, CI adds Firefox and WebKit). `npm run test:e2e:ui` opens the Playwright UI. A local WebKit failure is not by itself evidence of a bug, because Playwright's bundled WebKit often fails on current Linux distributions.
- Build first: `node scripts/build.cjs && npm run tailwind`. The suite tests `dist/harmonia.js` and `dist/harmonia.css`, not `src/`. The fixture server (`scripts/e2e-server.cjs`) exits with instructions when `dist/` is missing.

## Fixtures and helpers

- Fixtures are plain HTML files in `tests/e2e/fixtures/`, served over http from the repo root (never `file://` - the fixtures load everything by absolute path, and an opaque origin has no localStorage, so a seeded color scheme and stored split sizes are not read). Load `/dist/harmonia.css`, `/dist/harmonia.js`, then `/node_modules/alpinejs/dist/cdn.min.js` with `defer`. `<body>` must carry `x-data` or Alpine initializes nothing, silently.
- Use `tests/e2e/helpers.js`: `gotoFixture` waits for Alpine and a rendered directive; `settle(page)` waits out the 100-200ms transitions before reading styles or visibility; seed a theme with `seedColorScheme` before navigation; `drag` for real pointer drags.

## Assertions

- Popover-like content is attached but hidden until opened, so locate it with `state: 'attached'`. Use `page.clock.setFixedTime()` for date components, never `clock.install()` (it freezes the setTimeout-driven transitions). Locate Harmonia elements by `data-slot`, scoped to a fixture id, and assert on `data-slot`, `data-state`, `aria-*` and settled computed styles; `el.matches(':hover')` is false under automation even when hover styles apply. No screenshot baselines.
- Put a scroller at its end by setting `scrollTop`, then send one wheel. Firefox moves at most one page per wheel event and keeps the following wheels on the same scroller, so one large wheel does not reach the end and a second wheel cannot show scroll chaining.
