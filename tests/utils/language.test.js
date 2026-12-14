import { afterEach, describe, expect, it, vi } from 'vitest';
import { getLanguageStorageKey, observeDocumentLanguage, resolveLocale, setLanguageStorageKey } from '../../src/utils/language';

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

describe('observeDocumentLanguage', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('lang');
  });

  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  it('calls back when <html lang> changes and stops when told to', async () => {
    const callback = vi.fn();
    const stop = observeDocumentLanguage(callback);
    document.documentElement.setAttribute('lang', 'de-DE');
    await flush();
    expect(callback).toHaveBeenCalledTimes(1);
    document.documentElement.removeAttribute('lang');
    await flush();
    expect(callback).toHaveBeenCalledTimes(2);
    stop();
    document.documentElement.setAttribute('lang', 'bg-BG');
    await flush();
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it('ignores the other attributes of <html>', async () => {
    const callback = vi.fn();
    const stop = observeDocumentLanguage(callback);
    document.documentElement.setAttribute('data-test', 'x');
    await flush();
    expect(callback).not.toHaveBeenCalled();
    stop();
    document.documentElement.removeAttribute('data-test');
  });

  it('serves every component with one observer, made on the first call and stopped after the last', () => {
    const observers = [];
    const Original = globalThis.MutationObserver;
    const spy = vi.spyOn(globalThis, 'MutationObserver').mockImplementation(function (callback) {
      const observer = new Original(callback);
      vi.spyOn(observer, 'disconnect');
      observers.push(observer);
      return observer;
    });
    try {
      const stops = Array.from({ length: 5 }, () => observeDocumentLanguage(() => {}));
      expect(observers).toHaveLength(1);
      stops.slice(0, 4).forEach((stop) => stop());
      expect(observers[0].disconnect).not.toHaveBeenCalled();
      stops[4]();
      expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
      // A cleanup that runs twice does nothing the second time.
      stops[4]();
      expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
    } finally {
      spy.mockRestore();
    }
  });

  it('calls back only when the language really changed', async () => {
    document.documentElement.setAttribute('lang', 'en-US');
    const callback = vi.fn();
    const stop = observeDocumentLanguage(callback);
    document.documentElement.setAttribute('lang', 'en-US');
    await flush();
    expect(callback).not.toHaveBeenCalled();
    // A change and its return in one go leaves the language as it was.
    document.documentElement.setAttribute('lang', 'de-DE');
    document.documentElement.setAttribute('lang', 'en-US');
    await flush();
    expect(callback).not.toHaveBeenCalled();
    document.documentElement.setAttribute('lang', 'de-DE');
    await flush();
    expect(callback).toHaveBeenCalledTimes(1);
    stop();
  });

  it('calls a function given twice twice, and stops each on its own', async () => {
    const callback = vi.fn();
    const stopFirst = observeDocumentLanguage(callback);
    const stopSecond = observeDocumentLanguage(callback);
    document.documentElement.setAttribute('lang', 'de-DE');
    await flush();
    expect(callback).toHaveBeenCalledTimes(2);
    stopFirst();
    document.documentElement.setAttribute('lang', 'bg-BG');
    await flush();
    expect(callback).toHaveBeenCalledTimes(3);
    stopSecond();
  });

  it('still calls the other components when one throws, and reports the error', async () => {
    const queued = [];
    const queue = vi.spyOn(globalThis, 'queueMicrotask').mockImplementation((task) => queued.push(task));
    const after = vi.fn();
    const stops = [
      observeDocumentLanguage(() => {
        throw new Error('broken component');
      }),
      observeDocumentLanguage(after),
    ];
    try {
      document.documentElement.setAttribute('lang', 'de-DE');
      await flush();
      expect(after).toHaveBeenCalledTimes(1);
      expect(queued).toHaveLength(1);
      expect(() => queued[0]()).toThrow('broken component');
    } finally {
      queue.mockRestore();
      stops.forEach((stop) => stop());
    }
  });

  it('skips a component that an earlier callback stopped', async () => {
    const later = vi.fn();
    let stopLater;
    const stopFirst = observeDocumentLanguage(() => stopLater());
    stopLater = observeDocumentLanguage(later);
    document.documentElement.setAttribute('lang', 'de-DE');
    await flush();
    expect(later).not.toHaveBeenCalled();
    stopFirst();
  });
});
