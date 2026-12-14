import { afterEach, describe, expect, it, vi } from 'vitest';
import { getLanguageStorageKey, resolveLocale, setLanguageStorageKey } from '../../src/utils/language';

const DEFAULT_KEY = 'codbex.harmonia.language';

describe('language storage key', () => {
  afterEach(() => {
    setLanguageStorageKey(DEFAULT_KEY);
  });

  it('defaults to the harmonia namespaced key', () => {
    expect(getLanguageStorageKey()).toBe(DEFAULT_KEY);
  });

  it('returns the configured key after setting it', () => {
    setLanguageStorageKey('myapp.language');
    expect(getLanguageStorageKey()).toBe('myapp.language');
  });

  it('ignores an empty or non-string key', () => {
    setLanguageStorageKey('');
    expect(getLanguageStorageKey()).toBe(DEFAULT_KEY);
    setLanguageStorageKey(null);
    expect(getLanguageStorageKey()).toBe(DEFAULT_KEY);
    setLanguageStorageKey(42);
    expect(getLanguageStorageKey()).toBe(DEFAULT_KEY);
  });
});

describe('resolveLocale', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('lang');
  });

  it('returns the explicit locale when one is given', () => {
    document.documentElement.setAttribute('lang', 'en-GB');
    expect(resolveLocale('bg-BG')).toBe('bg-BG');
  });

  it('falls back to the document <html lang> when no explicit locale', () => {
    document.documentElement.setAttribute('lang', 'de-DE');
    expect(resolveLocale()).toBe('de-DE');
    expect(resolveLocale(null)).toBe('de-DE');
    expect(resolveLocale('')).toBe('de-DE');
  });

  it('falls back to navigator.language when there is no explicit locale or <html lang>', () => {
    // happy-dom has no <html lang> by default here; navigator.language is defined.
    expect(resolveLocale()).toBe(navigator.language);
  });
});

// A tag `Intl` cannot read makes every `Intl` constructor throw, which stops Alpine from starting the rest of the page.
// Each test uses tags of its own, since a tag is reported once for the whole page.
describe('resolveLocale with a tag Intl cannot read', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('lang');
    vi.restoreAllMocks();
  });

  it('skips a malformed explicit locale for the page language', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    document.documentElement.setAttribute('lang', 'de-DE');
    expect(() => new Intl.DateTimeFormat('bg_BG')).toThrow(RangeError);
    expect(resolveLocale('bg_BG')).toBe('de-DE');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith('Harmonia: "bg_BG" is not a valid locale tag and is ignored');
  });

  it('skips a malformed page language for the browser locale', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    document.documentElement.setAttribute('lang', 'en_US');
    expect(resolveLocale()).toBe(navigator.language);
    expect(warn).toHaveBeenCalledWith('Harmonia: "en_US" is not a valid locale tag and is ignored');
  });

  it('skips both when both are malformed', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    document.documentElement.setAttribute('lang', 'pt_BR');
    expect(resolveLocale('es_MX')).toBe(navigator.language);
  });

  it('reports a tag once, however often it is read', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    resolveLocale('fr_FR');
    resolveLocale('fr_FR');
    resolveLocale('fr_FR');
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('reports nothing for an empty value or a tag it can read', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    document.documentElement.setAttribute('lang', 'de-DE');
    resolveLocale('');
    resolveLocale(null);
    resolveLocale(undefined);
    expect(resolveLocale('ko-KR')).toBe('ko-KR');
    // Well formed, though no language has this tag.
    expect(resolveLocale('zz')).toBe('zz');
    expect(warn).not.toHaveBeenCalled();
  });
});
