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

export { getLanguageStorageKey, resolveLocale, setLanguageStorageKey };
