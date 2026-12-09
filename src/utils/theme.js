import { readStorage, writeStorage } from '../common/storage';

let colorSchemeKey = 'codbex.harmonia.colorMode';

const callbacks = [];

// The MediaQueryList the auto-mode handler is attached to, or null when auto mode is not
// active. `window.matchMedia()` returns a new object on every call, so the handler can only
// be detached from the exact object it was attached to, which means that object has to be
// kept rather than rebuilt.
let systemQuery = null;

// True only in a browser. Guarded so this module can be imported by a server
// bundle (Astro, Next, SvelteKit) without touching a browser API at load time.
const hasDom = () => typeof window !== 'undefined' && typeof document !== 'undefined';

const readSavedScheme = () => readStorage(colorSchemeKey);

// The selected mode when the browser refuses storage access (see `src/common/storage.js`).
// `getColorScheme()` falls back to it, so the mode selected on this page is still reported there.
// It is null whenever the mode is in storage.
let unsavedMode = null;

const saveScheme = (mode) => {
  unsavedMode = writeStorage(colorSchemeKey, mode) ? null : mode;
};

// The scheme and mode the listeners were last told about, seeded by initColorScheme with what
// the page loaded in, so a call that changes neither, such as selecting the active mode again, notifies no one.
let lastScheme = null;
let lastMode = null;

// `scheme` is what the document now shows, `mode` is what the user selected. The two differ
// only under `auto`, where the mode cannot be recovered from the scheme.
const onColorSchemeChange = (scheme, mode) => {
  if (scheme === lastScheme && mode === lastMode) return;
  lastScheme = scheme;
  lastMode = mode;
  // Runs over a copy, because a listener may remove itself or another listener while it is called.
  // Removing from the list being walked would move the next listener into the slot just visited, and it would miss this change.
  for (const callback of [...callbacks]) {
    // An earlier listener removed this one, so it must not be called anymore.
    if (!callbacks.includes(callback)) continue;
    callback(scheme, mode);
    // The listener changed the color scheme itself. That newer change has already been
    // reported to every listener, so reporting this older one to the rest would leave them
    // with a scheme and mode that are no longer current.
    if (scheme !== lastScheme || mode !== lastMode) return;
  }
};

// Attached only while the saved mode is `auto`, so a system-driven flip always changes the
// resolved scheme within an unchanged `auto` selection.
const colorSchemeChange = (event) => {
  if (event.matches) {
    document.documentElement.classList.add('dark');
    onColorSchemeChange('dark', 'auto');
  } else {
    document.documentElement.classList.remove('dark');
    onColorSchemeChange('light', 'auto');
  }
};

const watchSystem = () => {
  if (systemQuery || !window.matchMedia) return;
  systemQuery = window.matchMedia('(prefers-color-scheme: dark)');
  systemQuery.addEventListener('change', colorSchemeChange);
};

const unwatchSystem = () => {
  if (!systemQuery) return;
  systemQuery.removeEventListener('change', colorSchemeChange);
  systemQuery = null;
};

// Applies a color scheme mode to this document: toggles the `dark` class, manages the
// auto `matchMedia` change listener, and notifies registered listeners. The mode is
// saved only when `persist` is true (storage-event driven updates must not re-persist,
// to avoid bouncing the change back to the frames it came from).
const applyMode = (mode, persist) => {
  if (mode === 'dark') {
    document.documentElement.classList.add('dark');
    unwatchSystem();
    if (persist) saveScheme('dark');
    onColorSchemeChange('dark', 'dark');
  } else if (mode === 'light') {
    document.documentElement.classList.remove('dark');
    unwatchSystem();
    if (persist) saveScheme('light');
    onColorSchemeChange('light', 'light');
  } else {
    let scheme;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      document.documentElement.classList.add('dark');
      scheme = 'dark';
    } else {
      document.documentElement.classList.remove('dark');
      scheme = 'light';
    }
    watchSystem();
    // Persisted before notifying, like the two branches above, so a listener that calls
    // getColorScheme() already sees the new mode.
    if (persist) saveScheme('auto');
    onColorSchemeChange(scheme, 'auto');
  }
};

// Keeps this frame in sync when another same-origin document (an embedded iframe or another
// browser tab) changes the saved color scheme. The `storage` event never fires in the document
// that made the change, so applying without re-persisting cannot create a feedback loop.
const onStorage = (event) => {
  if (event.key !== colorSchemeKey) return;
  const mode = event.newValue;
  if (mode !== 'dark' && mode !== 'light' && mode !== 'auto') return;
  applyMode(mode, false);
};

const initColorScheme = () => {
  const savedScheme = readSavedScheme();
  if (savedScheme === 'dark') {
    document.documentElement.classList.add('dark');
  } else if (savedScheme === 'light') {
    document.documentElement.classList.remove('dark');
  } else {
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      document.documentElement.classList.add('dark');
    }
    watchSystem();
  }
  lastScheme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  lastMode = savedScheme === 'dark' || savedScheme === 'light' ? savedScheme : 'auto';
  window.addEventListener('storage', onStorage);
};

const setColorScheme = (mode) => {
  if (!hasDom()) return;
  applyMode(mode, true);
};

const getColorScheme = () => readSavedScheme() || unsavedMode || 'auto';

const getSystemColorScheme = () => {
  if (hasDom() && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
};

const addColorSchemeListener = (callback) => {
  callbacks.push(callback);
};

const removeColorSchemeListener = (callback) => {
  for (let i = 0; i < callbacks.length; i++) {
    if (callbacks[i] === callback) {
      callbacks.splice(i, 1);
      return;
    }
  }
};

if (hasDom()) initColorScheme();

export { addColorSchemeListener, getColorScheme, getSystemColorScheme, removeColorSchemeListener, setColorScheme };
