// Storage key under which the i18next plugin persists the chosen language to
// propagate it across same-origin tabs and iframes. Configurable so multiple
// apps on one origin can namespace their languages (or share one on purpose).
// Set it before Alpine starts so the stored language is adopted from the
// right key when the plugin registers.
let languageStorageKey = 'codbex.harmonia.language';

const setLanguageStorageKey = (key) => {
  if (typeof key === 'string' && key) languageStorageKey = key;
};

const getLanguageStorageKey = () => languageStorageKey;

// The tags already reported, so a page with many components warns once per tag.
const reported = new Set();

// Whether `Intl` can read the tag. A malformed one, such as `en_US`, makes
// every `Intl` constructor throw, and an error thrown while a directive starts
// stops Alpine from starting the rest of the page. Such a tag is reported and skipped.
function usable(tag) {
  try {
    Intl.getCanonicalLocales(tag);
    return true;
  } catch {
    if (!reported.has(tag)) {
      reported.add(tag);
      console.warn(`Harmonia: "${tag}" is not a valid locale tag and is ignored`);
    }
    return false;
  }
}

// Resolve the locale for date formatting when the caller has not set one
// explicitly: prefer the document's declared language (`<html lang>`), then the
// browser locale, and finally `undefined` so Intl uses its own engine default.
// A tag `Intl` cannot read is skipped, so the next one in that order is used.
// Guarded so it is safe to call outside a browser.
function resolveLocale(explicit) {
  if (explicit && usable(explicit)) return explicit;
  const lang = typeof document !== 'undefined' && document.documentElement && document.documentElement.lang;
  if (lang && usable(lang)) return lang;
  return (typeof navigator !== 'undefined' && navigator.language) || undefined;
}

// The callbacks of every component that follows the document's language, and the one observer that serves them all.
// A page can hold hundreds of such components, such as a table column of dates, and each observer on `<html>` is checked on every change of its attributes.
const languageCallbacks = new Set();
let languageObserver = null;
// The language the callbacks last ran for. A page that writes the same `lang` again, as a router may on every navigation, changes nothing.
let observedLanguage;

function notifyLanguage() {
  const lang = document.documentElement.lang;
  if (lang === observedLanguage) return;
  observedLanguage = lang;
  // A component, that a callback before it removed, is skipped, and one that a callback created already read the new language.
  for (const callback of [...languageCallbacks]) {
    if (!languageCallbacks.has(callback)) continue;
    try {
      callback();
    } catch (error) {
      // Reported without stopping the other components, just like a separate observer (for each one) would.
      queueMicrotask(() => {
        throw error;
      });
    }
  }
}

// Calls `callback` whenever the document's language (`<html lang>`) changes,
// so a component that formats for it, through `resolveLocale` without an explicit locale,
// can format again when the page switches language.
// Returns the function that stops it, for the directive's `cleanup`.
function observeDocumentLanguage(callback) {
  // Its own entry, so a function given twice is also stopped one at a time.
  const entry = () => callback();
  languageCallbacks.add(entry);
  if (!languageObserver) {
    observedLanguage = document.documentElement.lang;
    languageObserver = new MutationObserver(notifyLanguage);
    languageObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
  return () => {
    // A second call, as a cleanup that runs twice makes, does nothing.
    if (!languageCallbacks.delete(entry) || languageCallbacks.size) return;
    languageObserver.disconnect();
    languageObserver = null;
  };
}

export { getLanguageStorageKey, observeDocumentLanguage, resolveLocale, setLanguageStorageKey };
