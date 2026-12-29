# End-to-end tests (Playwright)

Read this before writing or running a Playwright test.

## Running

- `npm run test:e2e` runs `tests/e2e/**/*.spec.js` (Chromium locally, CI adds Firefox and WebKit). `npm run test:e2e:ui` opens the Playwright UI. A local WebKit failure is not by itself evidence of a bug, because Playwright's bundled WebKit often fails on current Linux distributions.
- Build first: `node scripts/build.cjs && npm run tailwind`. The suite tests `dist/harmonia.js` and `dist/harmonia.css`, not `src/`. The fixture server (`scripts/e2e-server.cjs`) exits with instructions when `dist/` is missing.

## Fixtures and helpers

- Fixtures are plain HTML files in `tests/e2e/fixtures/`, served over http from the repo root (never `file://` - the fixtures load everything by absolute path, and an opaque origin has no localStorage, so a seeded color scheme and stored split sizes are not read). Load `/dist/harmonia.css`, `/dist/harmonia.js`, then `/node_modules/alpinejs/dist/cdn.min.js` with `defer`. `<body>` must carry `x-data` or Alpine initializes nothing, silently.
- Use `tests/e2e/helpers.js`:
  - `gotoFixture` waits for Alpine and a rendered directive.
  - `nextTick(page)` waits until Alpine has run the `nextTick` callbacks queued so far. A panel adds its outside-click listener in one after an open, a menu also its pick listener, and nothing in the DOM marks it. Focus moves into a panel in the step that opens it, so a key needs no tick before it.
  - `animationsDone(target)` waits until every transition and animation that has an end has ended, on the page or inside a locator. Wait for the state change first, since a transition that has not started yet is not seen.
  - `seedColorScheme` seeds a theme before navigation, and `drag` makes real pointer drags.

## Waiting

- Never wait a fixed time (`page.waitForTimeout`, a sleep). CI is slower than a local machine, so a wait that is long enough on a local machine fails there. ESLint rejects `waitForTimeout` in `tests/e2e/`.
- Wait for the condition the test checks - a retrying assertion (`toBeFocused`, `toHaveCSS`, `toHaveAttribute`, `toHaveCount`), `expect.poll`, or `expect(...).toPass()` where the read can throw (`expect.poll` does not retry a throw). A relation that also holds partway through a transition (a box inside its bounds while still scaled down) is read after an end value (`opacity` `1`, `scale` `none`) or `animationsDone`.
- A value that is stored and compared later is read once its state is reached and `animationsDone` has resolved.
- A check that something does not happen first waits for an event that comes after the change would have.
  - When the change would be synchronous, that is the click or key itself. A close sets `aria-expanded` at once, while `toBeVisible()` still passes during the fade.
  - A pending tick is covered by `nextTick(page)`.
  - For scrolling, wait for a flag the test sets on the input event, then two animation frames.
- A page `setTimeout` may only order after a component's own timer (set after it, with the same delay). Timers of one page fire in order.
- A test that needs a page the user has not touched yet (blocked audio) reads only console messages before its first click, since `evaluate`, `waitForFunction` and locator waits count as a user interaction.

## Assertions

- Popover-like content is attached but hidden until opened, so locate it with `state: 'attached'`. Use `page.clock.setFixedTime()` for date components, never `clock.install()` (it freezes the setTimeout-driven transitions). Locate Harmonia elements by `data-slot`, scoped to a fixture id, and assert on `data-slot`, `data-state`, `aria-*` and computed styles at the end of their transitions. `el.matches(':hover')` is false under automation even when hover styles apply. No screenshot baselines.
- Put a scroller at its end by setting `scrollTop`, then send one wheel. Firefox moves at most one page per wheel event and keeps the following wheels on the same scroller, so one large wheel does not reach the end and a second wheel cannot show scroll chaining.
