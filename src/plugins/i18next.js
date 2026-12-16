// Optional, opt-in plugin: binding glue for the i18next internationalization
// library. Registers the `x-h-translate` directive, which renders a
// translation into the element's text content, and the `$t` / `$i18n` magics
// for use in expressions and Alpine.data objects. Everything re-renders
// reactively when the language changes or translation resources load. i18next
// is treated as an external global (`window.i18next`) and is never bundled;
// ESM consumers assign `window.i18next` themselves before Alpine starts, or
// hand the library over with `attach`, which a page that loads i18next later calls once it has arrived.
// Language changes made through $i18n.changeLanguage propagate to every other
// same-origin document (tabs and iframes) the way the theme utility's color
// mode does, via localStorage and the storage event.
// An Alpine store or a plain script has no magics, so `$t` and `$i18n` are also on the plugin, as its `t` and `i18n`.
// A page keeps control of its language with a guard, which is asked before a language from storage is applied and can refuse it.
// A listener tells the page of every change.

import { readStorage, writeStorage } from '../common/storage';
import { getLanguageStorageKey, observeDocumentLanguage, resolveLocale } from '../utils/language';

// The i18next the page handed over with `attach`. Without one the plugin reads the `window.i18next` global.
let library = null;
// Whether the page may run without i18next. The error for a missing library is then logged only for a key shown with no default text.
let libraryOptional = false;
// What the registered plugin holds. Until one is registered there is none, and `t` and `i18n` answer without reactive state, bind nothing and report nothing.
// A page registers the plugin once.
let plugin = null;

// Every i18next event that can change a translation bumps the plugin's one reactive cell, so any Alpine effect that read a translation re-runs.
// The cell is written without being read. i18next reports a language change while `changeLanguage` runs,
// so an effect that switches the language would read the cell here and run again on every later change.
const bump = () => {
  if (plugin) plugin.state.tick = ++plugin.ticks;
};

// Reads that cell, which the directive, `t` and `i18n` share.
const track = () => {
  if (plugin) void plugin.state.tick;
};

const setLibraryOptional = (value) => {
  libraryOptional = value === true;
};

// Whether the plugin writes the language of i18next to `<html lang>`. A page that has not asked for it keeps the `lang` it wrote itself.
let documentLanguage = false;

// i18next also takes a code written with an underscore, such as `en_US`, which is not a language tag.
function writeDocumentLanguage(lng) {
  if (documentLanguage && lng && typeof document !== 'undefined') document.documentElement.lang = String(lng).replace(/_/g, '-');
}

// Turned on while the page runs, it writes the language the page is in at once. Turned off, `<html lang>` stays as it is.
const setDocumentLanguage = (value) => {
  documentLanguage = value === true;
  const i18next = resolve();
  if (i18next) writeDocumentLanguage(i18next.language);
};

// A library attached later is bound like one found at registration, and everything rendered without it renders again.
// One attached in place of another takes its place, and the plugin no longer listens to the first.
const attach = (i18next) => {
  library = i18next || null;
  resolve();
  bump();
};

// The page's callbacks. They are kept apart from the registered plugin, so a page can add them before Alpine starts and before i18next has arrived.
// A guard is asked before the plugin applies a language the page did not switch to itself, which is a saved one or one switched in another tab or frame.
const guards = new Set();
// A listener is told once the language has changed, whatever changed it.
const listeners = new Set();

const addLanguageGuard = (callback) => {
  guards.add(callback);
};

const removeLanguageGuard = (callback) => {
  guards.delete(callback);
};

const addLanguageListener = (callback) => {
  listeners.add(callback);
};

const removeLanguageListener = (callback) => {
  listeners.delete(callback);
};

// Calls every callback of a set and returns what each answered.
// One that throws is reported without stopping the others, and without stopping i18next, which calls the listeners in the middle of its own language change.
function callAll(callbacks, ...args) {
  const answers = [];
  for (const callback of [...callbacks]) {
    try {
      answers.push(callback(...args));
    } catch (error) {
      queueMicrotask(() => {
        throw error;
      });
    }
  }
  return answers;
}

// A language change renders every translation again, and the page's listeners are told what the new language is.
// `<html lang>` is written first, so both already find it there.
// i18next also reports a switch to the language it is in, which is no change for the listeners.
const onLanguageChanged = (lng) => {
  writeDocumentLanguage(lng);
  bump();
  if (lng === plugin.language) return;
  plugin.language = lng;
  callAll(listeners, lng);
};

const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

// The language a default text is formatted in and its plural form is chosen for (the one the call names, or else the page's `lang` attribute, then the browser's).
// i18next also takes a code written with an underscore, such as `en_US`.
const languageOf = (code) => resolveLocale(typeof code === 'string' ? code.replace(/_/g, '-') : undefined);

// An `Intl` object costs far more to build than to use, and a page without i18next builds its texts here on every render.
// So the plural rules of a language and the formatters below are built once and kept, as i18next keeps its own.
const pluralRules = new Map();

function pluralForm(lng, type, count) {
  const key = `${lng}|${type}`;
  let rules = pluralRules.get(key);
  if (!rules) {
    rules = new Intl.PluralRules(lng, { type });
    pluralRules.set(key, rules);
  }
  return rules.select(count);
}

// The default text of a `t` call, chosen as i18next chooses it.
// With a `count` that is not a string, the first of these that is given wins:
// - `defaultValue_zero` for a count of 0
// - the text of the plural form (`defaultValue_one`)
// - `defaultValue` or `fallback`
// - `defaultValue_other`
// With `ordinal` they are the ordinal form (`defaultValue_ordinal_one`), the cardinal form, `defaultValue` or `fallback`, `defaultValue_ordinal_other`.
function defaultText(options, fallback) {
  const plain = options.defaultValue === undefined ? fallback : options.defaultValue;
  const count = options.count;
  if (count === undefined || typeof count === 'string') return plain;
  const lng = languageOf(options.lng);
  const form = (type) => pluralForm(lng, type, Number(count));
  const cardinal = options[`defaultValue_${form('cardinal')}`];
  if (options.ordinal) return options[`defaultValue_ordinal_${form('ordinal')}`] ?? cardinal ?? plain ?? options.defaultValue_ordinal_other;
  const zero = count === 0 || (typeof count === 'bigint' && !count);
  return (zero ? options.defaultValue_zero : undefined) ?? cardinal ?? plain ?? options.defaultValue_other;
}

const formatWith =
  (made, ...rest) =>
  (value) =>
    made.format(value, ...rest);

// The formats i18next has built in, each made as i18next makes it. Each answers the function that formats a value.
const formats = {
  number: (lng, options) => formatWith(new Intl.NumberFormat(lng, options)),
  currency: (lng, options) => formatWith(new Intl.NumberFormat(lng, { ...options, style: 'currency' })),
  datetime: (lng, options) => formatWith(new Intl.DateTimeFormat(lng, options)),
  relativetime: (lng, options) => formatWith(new Intl.RelativeTimeFormat(lng, options), options.range || 'day'),
  list: (lng, options) => formatWith(new Intl.ListFormat(lng, options)),
};

// The formatters already built, each found by its format, its language and its options. As in i18next, the oldest is dropped beyond this many.
const formatters = new Map();
const FORMATTERS_LIMIT = 1000;

// The formatter of one format, built once for a language and a set of options.
// The value of the placeholder itself, which `name` names, is left out of what it is found by, so a count that changes finds the same formatter.
function formatter(format, lng, options, name) {
  let key;
  try {
    key = `${format}|${lng}|${JSON.stringify({ ...options, [name]: undefined })}`;
  } catch {
    // Options that cannot be written as JSON, such as one that holds a bigint, are not kept.
    return formats[format](lng, options);
  }
  let made = formatters.get(key);
  if (!made) {
    made = formats[format](lng, options);
    if (formatters.size >= FORMATTERS_LIMIT) formatters.delete(formatters.keys().next().value);
    formatters.set(key, made);
  }
  return made;
}

// Reads one format, such as `number`, `currency(EUR)` or `number(minimumFractionDigits: 2; useGrouping: false)`, as i18next reads it.
function parseFormat(format) {
  const text = format.trim();
  const open = text.indexOf('(');
  if (open < 0) return { name: text.toLowerCase(), params: {} };
  const name = text.slice(0, open).toLowerCase().trim();
  const close = text.lastIndexOf(')');
  const inner = close > open ? text.slice(open + 1, close) : text.slice(open + 1);
  const params = {};
  if (name === 'currency' && !inner.includes(':')) params.currency = inner.trim();
  else if (name === 'relativetime' && !inner.includes(':')) params.range = inner.trim();
  else {
    for (const pair of inner.split(';')) {
      if (!pair) continue;
      const [param, ...rest] = pair.split(':');
      const value = rest
        .join(':')
        .trim()
        .replace(/^'+|'+$/g, '');
      // A number can stay a string, which `Intl` reads as one.
      params[param.trim()] = value === 'true' ? true : value === 'false' ? false : value;
    }
  }
  return { name, params };
}

// Applies the formats written after the comma of a placeholder, such as `{{price, currency(EUR)}}`, one after the other.
// The options of a format are those written with it, then the options of the call, then the `formatParams` of the value, and a later one wins.
// A format that is not built in, such as one the page added to i18next, leaves the value as it is, and so does one that throws.
function applyFormats(value, text, name, options) {
  const own = (options.formatParams && options.formatParams[name]) || {};
  const lng = languageOf(own.locale || own.lng || options.locale || options.lng);
  return text.split(',').reduce((result, part) => {
    const format = parseFormat(part);
    if (!hasOwn(formats, format.name)) return result;
    try {
      return formatter(format.name, lng, { ...format.params, ...options, ...own }, name)(result);
    } catch {
      return result;
    }
  }, value);
}

// Fills the {{name}} placeholders of a default text the plugin returns itself, which i18next does for every text it returns.
// A value is read as i18next reads it, from the options, or from `replace` when that is given, and by a dotted path when it is nested.
// Where the path finds nothing, a value given under a key that has the dots in it is taken.
// A format after a comma is applied to it, and a value that was not given leaves its placeholder as written.
// Values go in as they are, not escaped for HTML, since the result is text.
function interpolate(text, options) {
  if (typeof text !== 'string') return text;
  const data = options.replace && typeof options.replace === 'object' ? options.replace : options;
  return text.replace(/\{\{-?([^{}]+)\}\}/g, (placeholder, inner) => {
    const [first, ...rest] = inner.split(',');
    const name = first.trim();
    let value = data;
    for (const part of name.split('.')) value = value && typeof value === 'object' && hasOwn(value, part) ? value[part] : undefined;
    if (value === undefined && hasOwn(data, name)) value = data[name];
    if (value === undefined) return hasOwn(data, name) ? '' : placeholder;
    if (value === null) return '';
    return String(rest.length ? applyFormats(value, rest.join(','), name, { ...options, ...data }) : value);
  });
}

// The resource store ('added' / 'removed' events) is created during
// init(), so bind it when it appears and rebind if a re-init replaces it.
function bindStore() {
  const store = plugin.bound.store;
  if (!store || store === plugin.boundStore || typeof store.on !== 'function') return;
  plugin.boundStore = store;
  store.on('added', bump);
  store.on('removed', bump);
}

// Adopt the stored language once this instance is ready, so documents
// loaded after a change (a late iframe, a new tab, a reload) come up in
// the language the user already chose. applyLanguage no-ops until
// isInitialized, so the call at binding only acts when init already ran.
function applyStored() {
  // Null where the browser refuses storage, and the language i18next was given stays.
  const stored = readStorage(getLanguageStorageKey());
  if (stored) applyLanguage(stored, 'init');
}

// What the plugin listens to on i18next. The handlers of one event are called in this order.
const handlers = [
  ['initialized', bump],
  ['loaded', bump],
  ['languageChanged', onLanguageChanged],
  ['initialized', bindStore],
  ['initialized', applyStored],
];

// Binds the plugin to the i18next the page has now, and takes its handlers off the one it was bound to before.
function bind(i18next) {
  if (plugin.bound) {
    for (const [event, handler] of handlers) plugin.bound.off(event, handler);
    if (plugin.boundStore) for (const event of ['added', 'removed']) plugin.boundStore.off(event, bump);
    plugin.boundStore = null;
  }
  plugin.bound = i18next;
  if (!i18next) return;
  for (const [event, handler] of handlers) i18next.on(event, handler);
  bindStore();
  // An i18next that initialized before it was bound has already reported its first language.
  plugin.language = i18next.language;
  writeDocumentLanguage(i18next.language);
  applyStored();
}

// Resolve the attached i18next, or else the global, and bind the plugin to it when it is not the one already bound.
// The lookup is lazy (per use, not at plugin registration), so ESM consumers can assign `window.i18next` after `Alpine.plugin()` as long as it happens before Alpine starts.
// The listeners are plugin level, not element level (like the theme utility's storage listener), so they live for the lifetime of the page.
// The directive itself adds none.
// Until the plugin is registered, nothing is attached, so a `t` called by an early script does not adopt the stored language.
function resolve() {
  const found = library || (typeof window === 'undefined' ? undefined : window.i18next);
  const i18next = found && typeof found.on === 'function' ? found : null;
  if (plugin && plugin.bound !== i18next) bind(i18next);
  return i18next;
}

function missing(caller) {
  if (caller) {
    console.error(`${caller}: the global "i18next" library is not available. Load i18next before using x-h-translate.`);
  } else if (plugin && !plugin.warned) {
    plugin.warned = true;
    console.error('Harmonia i18next plugin: the global "i18next" library is not available. Load i18next before using $t or $i18n.');
  }
}

// Where the library is optional, a text shown without it is not an error. A key shown for lack of a default text is.
function missingText(caller, key) {
  if (!plugin || plugin.reported.has(key)) return;
  plugin.reported.add(key);
  console.error(`${caller || '$t'}: "${key}" has no ${caller ? 'fallback' : 'default'} text, so its key is shown until i18next is loaded.`);
}

// Before `init()` has been called i18next cannot translate, and what its `t` answers then depends on the version (`undefined` up to 26.6, an empty string from 26.7 on).
// So it is not asked until `init()` has created the resource store, which it does before it can translate.
const canTranslate = (i18next) => !!i18next && typeof i18next.t === 'function' && !!i18next.store;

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

// The language part of a code, such as `de` of `de-AT`.
const languagePart = (code) => String(code).split(/[-_]/)[0].toLowerCase();

// Whether the page offers the language, going by the `supportedLngs` it gave i18next.
// A page that gave none offers every language, as far as the plugin can tell.
// A code is matched by its language part, as i18next matches it: `de-AT` is `de` for a page that lists `de`, and `de` is `de-DE` for one that lists `de-DE`.
function isSupported(i18next, lng) {
  const supported = i18next.options && i18next.options.supportedLngs;
  if (!Array.isArray(supported) || !supported.length) return true;
  const part = languagePart(lng);
  return supported.some((code) => languagePart(code) === part);
}

// Applies a language the page did not switch to itself. `source` says where it comes from:
// 'init' for a saved one, found once i18next is ready, and 'storage' for one switched just now in another tab or frame.
const applyLanguage = (lng, source) => {
  const i18next = resolve();
  if (!i18next || !i18next.isInitialized || typeof i18next.changeLanguage !== 'function') return;
  if (i18next.language === lng) return;
  // Every guard is asked, so each one sees the language, and a single `false` keeps the page's own.
  if (callAll(guards, lng, source).includes(false)) return;
  // For a language the page does not offer, i18next switches to its fallback language, or keeps its own when it has none, and says nothing.
  if (!isSupported(i18next, lng) && !plugin.unsupported.has(lng)) {
    plugin.unsupported.add(lng);
    console.warn(`Harmonia i18next plugin: the language "${lng}" is not one of the "supportedLngs" of this page.`);
  }
  i18next.changeLanguage(lng);
};

const onStorage = (event) => {
  if (event.key !== getLanguageStorageKey() || !event.newValue) return;
  applyLanguage(event.newValue, 'storage');
};

// The options of a `t` call, read as i18next's default overload handler reads them:
// `(key, options)`, or `(key, defaultValue, options)`, where a `defaultValue` in the options wins over the one before them.
function readOptions(args) {
  const second = args[1];
  if (typeof second === 'string') return { defaultValue: second, ...(args[3] || args[2]) };
  return second && typeof second === 'object' ? second : {};
}

// Translate with the arguments of `i18next.t`, reading the reactive tick so any Alpine effect calling this re-runs on language or resource changes.
// While the key cannot be resolved (i18next missing or not yet initialized, or the key absent from the loaded resources) the default text renders:
// the default text of the call, or else `fallback`, the text the directive found in its markup.
// Without either, the key itself is the last resort.
// The fallback rides i18next's own `defaultValue` option, so a `defaultValue` passed by the caller keeps precedence.
// `caller` is the directive's name, for an error it reports.
function translate(args, fallback, caller) {
  track();
  const key = args[0];
  const options = readOptions(args);
  const empty = key === null || key === undefined || key === '';
  const show = (text) => (text === undefined ? (empty ? '' : String(key)) : interpolate(text, options));
  if (empty) return show(defaultText(options, fallback));
  const i18next = resolve();
  if (!canTranslate(i18next)) {
    const text = defaultText(options, fallback);
    if (!i18next) {
      if (libraryOptional) {
        if (text === undefined) missingText(caller, String(key));
      } else if (!caller) missing();
    }
    return show(text);
  }
  const result = fallback === undefined ? i18next.t(...args) : i18next.t(key, { defaultValue: fallback, ...options });
  return result === null || result === undefined ? show(defaultText(options, fallback)) : result;
}

// The `$t` magic, and the plugin's `t`.
const t = (...args) => translate(args);

// The `$i18n` magic, and the plugin's `i18n`.
// Reactive i18n surface for language switcher UIs: the getters read the
// tick, so bindings like `:selected="$i18n.language === 'de'"` stay in sync.
const i18n = {
  get language() {
    track();
    const i18next = resolve();
    if (!i18next && !libraryOptional) missing();
    return i18next ? i18next.language : undefined;
  },
  get languages() {
    track();
    const i18next = resolve();
    return (i18next && i18next.languages) || [];
  },
  get isInitialized() {
    track();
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
    track();
    const i18next = resolve();
    return !!(i18next && typeof i18next.exists === 'function' && i18next.exists(key, options));
  },
  dir(lng) {
    track();
    const i18next = resolve();
    return i18next && typeof i18next.dir === 'function' ? i18next.dir(lng) : 'ltr';
  },
};

function i18nextPlugin(Alpine) {
  plugin = {
    state: Alpine.reactive({ tick: 0 }),
    // What `tick` was last set to, kept outside the reactive cell.
    ticks: 0,
    // The i18next the plugin listens to, and its resource store.
    bound: null,
    boundStore: null,
    // The language the listeners were last told, or the one i18next was in when it was bound.
    language: undefined,
    warned: false,
    // The keys already reported as shown with no default text, so each is reported once.
    reported: new Set(),
    // The languages already reported as not offered by the page, so each is reported once.
    unsupported: new Set(),
  };

  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);

  // A text the plugin fills itself is formatted for the page's language when the call names none, so it follows a later change of `<html lang>`.
  // Plugin level, like the listeners above. A text i18next returns is formatted for its own language and is not rendered again.
  if (typeof document !== 'undefined') {
    observeDocumentLanguage(() => {
      if (!canTranslate(resolve())) bump();
    });
  }

  Alpine.magic('t', () => t);

  Alpine.magic('i18n', () => i18n);

  Alpine.directive('h-translate', (el, { expression, original }, { effect, evaluateLater }) => {
    // Reported once per element. The element still renders its fallback, and its translation once i18next is attached.
    if (!resolve() && !libraryOptional) missing(original);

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
      el.textContent = translate(Array.isArray(value) ? value : [value], fallback(), original);
    }

    effect(() => {
      // Read the tick here as well, so language changes re-render even when
      // the expression callback resolves asynchronously.
      track();
      getValue(render);
    });
  });

  // Bind eagerly when the global is already present (the CDN script order
  // guarantees it), so a stored language is adopted at registration, before
  // Alpine renders. Resolves to null silently otherwise, keeping the lazy
  // path for ESM consumers that assign window.i18next after Alpine.plugin().
  resolve();
}

i18nextPlugin.addLanguageGuard = addLanguageGuard;
i18nextPlugin.addLanguageListener = addLanguageListener;
i18nextPlugin.attach = attach;
i18nextPlugin.removeLanguageGuard = removeLanguageGuard;
i18nextPlugin.removeLanguageListener = removeLanguageListener;
i18nextPlugin.setDocumentLanguage = setDocumentLanguage;
i18nextPlugin.setLibraryOptional = setLibraryOptional;
i18nextPlugin.t = t;
i18nextPlugin.i18n = i18n;

export default i18nextPlugin;
