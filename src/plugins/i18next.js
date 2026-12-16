// Optional, opt-in plugin: binding glue for the i18next internationalization
// library. Registers the `x-h-translate` directive, which renders a
// translation into the element's text content, and the `$t` / `$i18n` magics
// for use in expressions and Alpine.data objects. Everything re-renders
// reactively when the language changes or translation resources load. i18next
// is treated as an external global (`window.i18next`) and is never bundled;
// ESM consumers assign `window.i18next` themselves before Alpine starts.
// Language changes made through $i18n.changeLanguage propagate to every other
// same-origin document (tabs and iframes) the way the theme utility's color
// mode does, via localStorage and the storage event.

import { readStorage, writeStorage } from '../common/storage';
import { getLanguageStorageKey } from '../utils/language';

export default function (Alpine) {
  // One reactive cell shared by the directive and both magics. Every i18next
  // event that can change a translation bumps it, so any Alpine effect that
  // read a translation re-runs.
  const state = Alpine.reactive({ tick: 0 });
  let bound = false;
  let boundStore = null;
  let warned = false;

  const bump = () => {
    state.tick++;
  };

  // Resolve the i18next global and, on first success, attach the event
  // listeners exactly once. The lookup is lazy (per use, not at plugin
  // registration) so ESM consumers can assign window.i18next after
  // Alpine.plugin() as long as it happens before Alpine starts. The listeners
  // are plugin level, not element level (like the theme utility's storage
  // listener), so they live for the lifetime of the page; the directive
  // itself adds none.
  function resolve() {
    const i18next = typeof window === 'undefined' ? undefined : window.i18next;
    if (!i18next || typeof i18next.on !== 'function') return null;
    if (!bound) {
      bound = true;
      for (const event of ['initialized', 'languageChanged', 'loaded']) i18next.on(event, bump);
      // The resource store ('added' / 'removed' events) is created during
      // init(), so bind it when it appears and rebind if a re-init replaces it.
      const bindStore = () => {
        const store = i18next.store;
        if (!store || store === boundStore || typeof store.on !== 'function') return;
        boundStore = store;
        store.on('added', bump);
        store.on('removed', bump);
      };
      bindStore();
      i18next.on('initialized', bindStore);
      // Adopt the stored language once this instance is ready, so documents
      // loaded after a change (a late iframe, a new tab, a reload) come up in
      // the language the user already chose. applyLanguage no-ops until
      // isInitialized, so the immediate call only acts when init already ran.
      const applyStored = () => {
        // Null where the browser refuses storage, and the language i18next was given stays.
        const stored = readStorage(getLanguageStorageKey());
        if (stored) applyLanguage(stored);
      };
      i18next.on('initialized', applyStored);
      applyStored();
    }
    return i18next;
  }

  function missing(caller) {
    if (caller) {
      console.error(`${caller}: the global "i18next" library is not available. Load i18next before using x-h-translate.`);
    } else if (!warned) {
      warned = true;
      console.error('Harmonia i18next plugin: the global "i18next" library is not available. Load i18next before using $t or $i18n.');
    }
  }

  // Cross frame propagation, mirroring the theme utility: $i18n.changeLanguage
  // persists the language, and the storage listener keeps this document in
  // sync when another same-origin document (an embedded iframe or another
  // browser tab) changes it. The storage event never fires in the document
  // that made the change, and storage driven updates go straight to i18next
  // without re-persisting, so there is no feedback loop.
  // If the browser refuses storage access, the language is not saved, and it lasts until the page is reloaded.
  const persistLanguage = (lng) => {
    if (lng) writeStorage(getLanguageStorageKey(), lng);
  };

  const applyLanguage = (lng) => {
    const i18next = resolve();
    if (!i18next || !i18next.isInitialized || typeof i18next.changeLanguage !== 'function') return;
    if (i18next.language !== lng) i18next.changeLanguage(lng);
  };

  const onStorage = (event) => {
    if (event.key !== getLanguageStorageKey() || !event.newValue) return;
    applyLanguage(event.newValue);
  };

  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);

  // The options of a `t` call, read as i18next's default overload handler reads them:
  // `(key, options)`, or `(key, defaultValue, options)`, where a `defaultValue` in the options wins over the one before them.
  function readOptions(args) {
    const second = args[1];
    if (typeof second === 'string') return { defaultValue: second, ...(args[3] || args[2]) };
    return second && typeof second === 'object' ? second : {};
  }

  const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

  // Fills the {{name}} placeholders of a default text the plugin returns itself, which i18next does for every text it returns.
  // A value is read as i18next reads it, from the options, or from `replace` when that is given, and by a dotted path when it is nested.
  // A format after a comma is not applied, and a value that was not given leaves its placeholder as written.
  // Values go in as they are, not escaped for HTML, since the result is text.
  function interpolate(text, options) {
    if (typeof text !== 'string') return text;
    const data = options.replace && typeof options.replace === 'object' ? options.replace : options;
    return text.replace(/\{\{-?([^{}]+)\}\}/g, (placeholder, inner) => {
      const name = inner.split(',')[0].trim();
      let value = data;
      for (const part of name.split('.')) value = value && typeof value === 'object' && hasOwn(value, part) ? value[part] : undefined;
      if (value === undefined) return hasOwn(data, name) ? '' : placeholder;
      return value === null ? '' : String(value);
    });
  }

  // Translate with the arguments of `i18next.t`, reading the reactive tick so any Alpine effect calling this re-runs on language or resource changes.
  // While the key cannot be resolved (i18next missing or not yet initialized, or the key absent from the loaded resources) the default text renders:
  // the `defaultValue` of the call, or else `fallback`, the text the directive found in its markup.
  // Without either, the key itself is the last resort.
  // The fallback rides i18next's own `defaultValue` option, so a `defaultValue` passed by the caller keeps precedence.
  function translate(args, fallback) {
    void state.tick;
    const key = args[0];
    const options = readOptions(args);
    const text = options.defaultValue === undefined ? fallback : options.defaultValue;
    const empty = key === null || key === undefined || key === '';
    const unresolved = () => (text === undefined ? (empty ? '' : String(key)) : interpolate(text, options));
    if (empty) return unresolved();
    const i18next = resolve();
    // Before `init()` has been called i18next cannot translate, and what its `t` answers then depends on the version (`undefined` up to 26.6, an empty string from 26.7 on).
    // So it is not asked until `init()` has created the resource store, which it does before it can translate.
    if (!i18next || typeof i18next.t !== 'function' || !i18next.store) {
      if (!i18next) missing();
      return unresolved();
    }
    const result = fallback === undefined ? i18next.t(...args) : i18next.t(key, { defaultValue: fallback, ...options });
    return result === null || result === undefined ? unresolved() : result;
  }

  const t = (...args) => translate(args);

  Alpine.magic('t', () => t);

  // Reactive i18n surface for language switcher UIs: the getters read the
  // tick, so bindings like `:selected="$i18n.language === 'de'"` stay in sync.
  const i18n = {
    get language() {
      void state.tick;
      const i18next = resolve();
      if (!i18next) missing();
      return i18next ? i18next.language : undefined;
    },
    get languages() {
      void state.tick;
      const i18next = resolve();
      return (i18next && i18next.languages) || [];
    },
    get isInitialized() {
      void state.tick;
      const i18next = resolve();
      return !!(i18next && i18next.isInitialized);
    },
    changeLanguage(lng) {
      const i18next = resolve();
      if (!i18next) {
        missing();
        return Promise.resolve(undefined);
      }
      // Persist after the change settles so a rejected change never
      // broadcasts and the stored value is the language i18next resolved.
      return i18next.changeLanguage(lng).then((t) => {
        persistLanguage(i18next.language || lng);
        return t;
      });
    },
    exists(key, options) {
      void state.tick;
      const i18next = resolve();
      return !!(i18next && typeof i18next.exists === 'function' && i18next.exists(key, options));
    },
    dir(lng) {
      void state.tick;
      const i18next = resolve();
      return i18next && typeof i18next.dir === 'function' ? i18next.dir(lng) : 'ltr';
    },
  };

  Alpine.magic('i18n', () => i18n);

  Alpine.directive('h-translate', (el, { expression, original }, { effect, evaluateLater }) => {
    if (!resolve()) {
      missing(original);
      return;
    }

    if (!expression) {
      console.error(`${original}: no translation key found. Pass the key as the expression, e.g. x-h-translate="'app.title'".`);
      return;
    }

    // The element's initial text content is not a key; it is the fallback
    // shown while the key cannot be resolved. The data-fallback attribute
    // does the same without pre-filling the element and wins over the text.
    // The initial text must be captured before the first render replaces it.
    const initialText = el.textContent.trim();
    const fallback = () => (el.hasAttribute('data-fallback') ? el.getAttribute('data-fallback') : initialText || undefined);

    // The expression may evaluate to a key string or to a [key, options]
    // array carrying interpolation and plural parameters.
    const getValue = evaluateLater(expression);

    function render(value) {
      el.textContent = translate(Array.isArray(value) ? value : [value], fallback());
    }

    effect(() => {
      // Read the tick here as well, so language changes re-render even when
      // the expression callback resolves asynchronously.
      void state.tick;
      getValue(render);
    });
  });

  // Bind eagerly when the global is already present (the CDN script order
  // guarantees it), so a stored language is adopted at registration, before
  // Alpine renders. Resolves to null silently otherwise, keeping the lazy
  // path for ESM consumers that assign window.i18next after Alpine.plugin().
  resolve();
}
