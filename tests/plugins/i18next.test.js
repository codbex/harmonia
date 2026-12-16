import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18nextPlugin from '../../src/plugins/i18next';
import { setLanguageStorageKey } from '../../src/utils/language';
import { createMockAlpine, createMockContext, mountDirective, refuseLocalStorage } from '../test-utils';

const LANGUAGE_KEY = 'codbex.harmonia.language';

// Synthesize the storage event another same-origin document would produce
// (without touching localStorage, which lets the tests tell handler writes
// apart from the simulated external one).
function emitStorage(key, newValue) {
  window.dispatchEvent(Object.assign(new Event('storage'), { key, newValue }));
}

// Minimal i18next global stub: translation lookup with {{name}} interpolation,
// an event emitter for the instance and (optionally) its resource store, and
// a changeLanguage that emits 'languageChanged' like the real library. Like
// the real library, `t` reads its arguments as (key, options) or
// (key, defaultValue, options), where a defaultValue in the options wins, and
// fills the placeholders of a default text too. Until init it returns
// `beforeInit`: undefined up to i18next 26.6, an empty string from 26.7 on.
// The real library has no store before init() either (`withStore: false`).
function mockI18next({ language = 'en', initialized = true, withStore = true, beforeInit } = {}) {
  const handlers = {};
  const data = {
    en: { greeting: 'Hello', farewell: 'Bye', welcome: 'Welcome, {{name}}!', rich: '<b>Hi</b>' },
    de: { greeting: 'Hallo', farewell: 'Tschuess', welcome: 'Willkommen, {{name}}!' },
  };
  const api = {
    isInitialized: initialized,
    language,
    get languages() {
      return api.language === 'en' ? ['en'] : [api.language, 'en'];
    },
    on(event, cb) {
      (handlers[event] || (handlers[event] = [])).push(cb);
    },
    off(event, cb) {
      handlers[event] = (handlers[event] || []).filter((h) => h !== cb);
    },
    emit(event, ...args) {
      for (const cb of [...(handlers[event] || [])]) cb(...args);
    },
    t: vi.fn((key, second, third) => {
      if (!api.isInitialized) return beforeInit;
      const options = typeof second === 'string' ? { defaultValue: second, ...third } : second;
      const fill = (text) => text.replace(/{{(\w+)}}/g, (_, name) => String(options?.[name] ?? ''));
      const raw = (data[api.language] || {})[key];
      if (raw !== undefined) return fill(raw);
      if (options?.defaultValue === undefined) return key;
      return typeof options.defaultValue === 'string' ? fill(options.defaultValue) : options.defaultValue;
    }),
    exists: vi.fn((key) => (data[api.language] || {})[key] !== undefined),
    changeLanguage: vi.fn((lng) => {
      api.language = lng;
      api.emit('languageChanged', lng);
      return Promise.resolve();
    }),
    dir: vi.fn(() => 'ltr'),
    _handlers: handlers,
    _data: data,
  };
  if (withStore) api.store = makeStore();
  return api;
}

function makeStore() {
  const handlers = {};
  return {
    on(event, cb) {
      (handlers[event] || (handlers[event] = [])).push(cb);
    },
    emit(event, ...args) {
      for (const cb of [...(handlers[event] || [])]) cb(...args);
    },
    _handlers: handlers,
  };
}

function setup({ expression = '', text = '', attrs = {}, value } = {}) {
  const el = document.createElement('span');
  if (text) el.textContent = text;
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  document.body.appendChild(el);
  const overrides = expression ? { evaluateLater: () => (cb) => cb(typeof value === 'function' ? value() : value) } : {};
  const mounted = mountDirective(i18nextPlugin, 'h-translate', el, { expression, original: 'x-h-translate' }, overrides);
  return { el, ...mounted };
}

// Register the plugin on a bare mock and return the magic instances plus the
// tracking effect from the mock context (the plugin's reactive tick uses the
// mock's Proxy-based reactive, so i18next events genuinely re-run effects).
function setupMagics() {
  const alpine = createMockAlpine();
  i18nextPlugin(alpine);
  const ctx = createMockContext(alpine);
  return { alpine, ctx, t: alpine._magics.t(), i18n: alpine._magics.i18n() };
}

describe('i18next plugin', () => {
  beforeEach(() => {
    localStorage.clear();
    window.i18next = mockI18next();
  });

  afterEach(() => {
    delete window.i18next;
    document.body.innerHTML = '';
    localStorage.clear();
    setLanguageStorageKey(LANGUAGE_KEY);
    vi.restoreAllMocks();
  });

  describe('x-h-translate directive', () => {
    it('registers the h-translate directive', () => {
      const { alpine } = setup({ expression: "'greeting'", value: 'greeting' });
      expect(alpine._directives['h-translate']).toBeTypeOf('function');
    });

    it('renders the translation for a key expression into the text content', () => {
      const { el } = setup({ expression: "'greeting'", value: 'greeting' });
      expect(el.textContent).toBe('Hello');
    });

    it('logs an error and leaves the element untouched when there is no expression', () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { el } = setup({ text: 'Fallback text' });
      expect(el.textContent).toBe('Fallback text');
      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('x-h-translate'));
    });

    it('passes interpolation options through the [key, options] form', () => {
      const { el } = setup({ expression: "['welcome', { name }]", value: ['welcome', { name: 'Ada' }] });
      expect(el.textContent).toBe('Welcome, Ada!');
      expect(window.i18next.t).toHaveBeenCalledWith('welcome', { name: 'Ada' });
    });

    it('renders the initial text content as a fallback when the key is missing', () => {
      const { el } = setup({ expression: "'nope'", value: 'nope', text: 'Not translated yet' });
      expect(el.textContent).toBe('Not translated yet');
      expect(window.i18next.t).toHaveBeenCalledWith('nope', { defaultValue: 'Not translated yet' });
    });

    it('renders the data-fallback attribute when the key is missing', () => {
      const { el } = setup({ expression: "'nope'", value: 'nope', attrs: { 'data-fallback': 'From the attribute' } });
      expect(el.textContent).toBe('From the attribute');
    });

    it('prefers data-fallback over the initial text content', () => {
      const { el } = setup({ expression: "'nope'", value: 'nope', text: 'From the text', attrs: { 'data-fallback': 'From the attribute' } });
      expect(el.textContent).toBe('From the attribute');
    });

    it('ignores the fallback when the key resolves', () => {
      const { el } = setup({ expression: "'greeting'", value: 'greeting', text: 'From the text', attrs: { 'data-fallback': 'From the attribute' } });
      expect(el.textContent).toBe('Hello');
    });

    it('lets a defaultValue in the expression options win over the markup fallback', () => {
      const { el } = setup({ expression: "['nope', { defaultValue: 'From options' }]", value: ['nope', { defaultValue: 'From options' }], attrs: { 'data-fallback': 'From the attribute' } });
      expect(el.textContent).toBe('From options');
    });

    it('renders the key itself when it is missing and there is no fallback', () => {
      const { el } = setup({ expression: "'nope'", value: 'nope' });
      expect(el.textContent).toBe('nope');
    });

    it('re-renders when the language changes', async () => {
      const { el } = setup({ expression: "'greeting'", value: 'greeting' });
      expect(el.textContent).toBe('Hello');
      await window.i18next.changeLanguage('de');
      expect(el.textContent).toBe('Hallo');
    });

    it('re-renders an expression-driven element with the current expression value', () => {
      let key = 'greeting';
      const { el } = setup({ expression: 'key', value: () => key });
      expect(el.textContent).toBe('Hello');
      key = 'farewell';
      window.i18next.emit('languageChanged', 'en');
      expect(el.textContent).toBe('Bye');
    });

    it('renders the fallback before init and the translation after the initialized event', () => {
      window.i18next = mockI18next({ initialized: false });
      const { el } = setup({ expression: "'greeting'", value: 'greeting', text: 'Loading' });
      expect(el.textContent).toBe('Loading');
      window.i18next.isInitialized = true;
      window.i18next.emit('initialized');
      expect(el.textContent).toBe('Hello');
    });

    it('renders the key before init when no fallback is provided', () => {
      window.i18next = mockI18next({ initialized: false });
      const { el } = setup({ expression: "'greeting'", value: 'greeting' });
      expect(el.textContent).toBe('greeting');
    });

    // From 26.7 on, i18next answers an empty string before init(), where it has no store yet.
    it('keeps the fallback, or the key, where i18next answers an empty string before init', () => {
      window.i18next = mockI18next({ initialized: false, withStore: false, beforeInit: '' });
      expect(setup({ expression: "'greeting'", value: 'greeting', text: 'Loading' }).el.textContent).toBe('Loading');
      expect(setup({ expression: "'greeting'", value: 'greeting' }).el.textContent).toBe('greeting');
    });

    it('fills the placeholders of the initial text before init', () => {
      window.i18next = mockI18next({ language: 'de', initialized: false });
      const { el } = setup({ expression: "['welcome', { name }]", value: ['welcome', { name: 'Ada' }], text: 'Welcome, {{name}}!' });
      expect(el.textContent).toBe('Welcome, Ada!');
      window.i18next.isInitialized = true;
      window.i18next.emit('initialized');
      expect(el.textContent).toBe('Willkommen, Ada!');
    });

    it('fills the placeholders of data-fallback before init', () => {
      window.i18next = mockI18next({ initialized: false });
      const { el } = setup({ expression: "['welcome', { name }]", value: ['welcome', { name: 'Ada' }], attrs: { 'data-fallback': 'Good day, {{name}}!' } });
      expect(el.textContent).toBe('Good day, Ada!');
    });

    it('writes translations as text, never as markup', () => {
      const { el } = setup({ expression: "'rich'", value: 'rich' });
      expect(el.textContent).toBe('<b>Hi</b>');
      expect(el.querySelector('b')).toBeNull();
    });

    it('renders an empty string for a null or empty key', () => {
      const { el } = setup({ expression: 'key', value: null });
      expect(el.textContent).toBe('');
    });

    it('renders the fallback for a null key when one is provided', () => {
      const { el } = setup({ expression: 'key', value: null, text: 'Pick one' });
      expect(el.textContent).toBe('Pick one');
    });

    it('logs an error and leaves the element untouched when the global is missing', () => {
      delete window.i18next;
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { el } = setup({ expression: "'greeting'", value: 'greeting', text: 'Untouched fallback' });
      expect(el.textContent).toBe('Untouched fallback');
      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('x-h-translate'));
    });

    it('attaches the i18next listeners once per registration, not per element', () => {
      const alpine = createMockAlpine();
      i18nextPlugin(alpine);
      const fn = alpine._directives['h-translate'];
      for (let i = 0; i < 2; i++) {
        const el = document.createElement('span');
        document.body.appendChild(el);
        fn(el, { modifiers: [], expression: "'greeting'", original: 'x-h-translate' }, createMockContext(alpine, { evaluateLater: () => (cb) => cb('greeting') }));
      }
      expect(window.i18next._handlers.languageChanged).toHaveLength(1);
      expect(window.i18next._handlers.loaded).toHaveLength(1);
    });

    it('adds no event listeners to the element itself', () => {
      const el = document.createElement('span');
      const addSpy = vi.spyOn(el, 'addEventListener');
      document.body.appendChild(el);
      mountDirective(i18nextPlugin, 'h-translate', el, { expression: "'greeting'", original: 'x-h-translate' }, { evaluateLater: () => (cb) => cb('greeting') });
      expect(addSpy).not.toHaveBeenCalled();
    });

    it('binds the resource store created by a late init and re-renders on added', () => {
      window.i18next = mockI18next({ initialized: false, withStore: false });
      const { el } = setup({ expression: "'greeting'", value: 'greeting' });
      expect(el.textContent).toBe('greeting');
      window.i18next.store = makeStore();
      window.i18next.isInitialized = true;
      window.i18next.emit('initialized');
      expect(window.i18next.store._handlers.added).toHaveLength(1);
      window.i18next._data.en.greeting = 'Hi there';
      window.i18next.store.emit('added', 'en', 'translation');
      expect(el.textContent).toBe('Hi there');
    });
  });

  describe('$t magic', () => {
    it('translates a key and passes options through', () => {
      const { t } = setupMagics();
      expect(t('greeting')).toBe('Hello');
      expect(t('welcome', { name: 'Ada' })).toBe('Welcome, Ada!');
      expect(window.i18next.t).toHaveBeenCalledWith('welcome', { name: 'Ada' });
    });

    it('is reactive across language changes inside an effect', async () => {
      const { t, ctx } = setupMagics();
      let seen;
      ctx.effect(() => {
        seen = t('greeting');
      });
      expect(seen).toBe('Hello');
      await window.i18next.changeLanguage('de');
      expect(seen).toBe('Hallo');
    });

    it('falls back to the key and logs a single error when the global is missing', () => {
      delete window.i18next;
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { t } = setupMagics();
      expect(t('greeting')).toBe('greeting');
      expect(t('farewell')).toBe('farewell');
      expect(errorSpy).toHaveBeenCalledTimes(1);
    });

    it('passes every argument to i18next, so the options after a default text arrive', () => {
      const { t } = setupMagics();
      expect(t('welcome', 'Hello, {{name}}!', { name: 'Ada' })).toBe('Welcome, Ada!');
      expect(window.i18next.t).toHaveBeenCalledWith('welcome', 'Hello, {{name}}!', { name: 'Ada' });
      expect(t('nope', 'Hello, {{name}}!', { name: 'Ada' })).toBe('Hello, Ada!');
    });

    it('returns the default text, with its placeholders filled, when the global is missing', () => {
      delete window.i18next;
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const { t } = setupMagics();
      expect(t('greeting', { defaultValue: 'Good day' })).toBe('Good day');
      expect(t('welcome', 'Hello, {{name}}!', { name: 'Ada' })).toBe('Hello, Ada!');
    });

    describe.each([
      ['undefined, as up to i18next 26.6', undefined],
      ['an empty string, as from i18next 26.7', ''],
    ])('before init(), where i18next answers %s', (_, beforeInit) => {
      beforeEach(() => {
        window.i18next = mockI18next({ language: 'de', initialized: false, withStore: false, beforeInit });
      });

      it('does not ask i18next', () => {
        const { t } = setupMagics();
        t('greeting', 'Good day');
        expect(window.i18next.t).not.toHaveBeenCalled();
      });

      it('returns the default text given as defaultValue in the options', () => {
        const { t } = setupMagics();
        expect(t('greeting', { defaultValue: 'Good day' })).toBe('Good day');
        expect(t('welcome', { defaultValue: 'Hello, {{name}}!', name: 'Ada' })).toBe('Hello, Ada!');
      });

      it('returns the default text given as the second argument', () => {
        const { t } = setupMagics();
        expect(t('greeting', 'Good day')).toBe('Good day');
        expect(t('welcome', 'Hello, {{name}}!', { name: 'Ada' })).toBe('Hello, Ada!');
      });

      it('lets a defaultValue in the options win over the second argument', () => {
        const { t } = setupMagics();
        expect(t('greeting', 'From the argument', { defaultValue: 'From the options' })).toBe('From the options');
      });

      it('returns a default value that is not a string as it is', () => {
        const { t } = setupMagics();
        expect(t('greeting', { defaultValue: 5 })).toBe(5);
      });

      it('returns the key when there is no default text', () => {
        const { t } = setupMagics();
        expect(t('greeting')).toBe('greeting');
        expect(t('welcome', { name: 'Ada' })).toBe('welcome');
      });

      it('turns the default text into the translation once i18next has initialized', () => {
        const { t, ctx } = setupMagics();
        let seen;
        ctx.effect(() => {
          seen = t('welcome', 'Hello, {{name}}!', { name: 'Ada' });
        });
        expect(seen).toBe('Hello, Ada!');
        window.i18next.store = makeStore();
        window.i18next.isInitialized = true;
        window.i18next.emit('initialized');
        expect(seen).toBe('Willkommen, Ada!');
      });

      it.each([
        ['spaces inside the braces', 'Hi {{ name }}', { name: 'Ada' }, 'Hi Ada'],
        ['a dotted path', 'Hi {{user.name}}', { user: { name: 'Ada' } }, 'Hi Ada'],
        ['the unescaped form', 'Hi {{- name}}', { name: 'Ada' }, 'Hi Ada'],
        ['a format, which is not applied', '{{count, number}} left', { count: 1234.5 }, '1234.5 left'],
        ['the values in replace', 'Hi {{name}}', { replace: { name: 'Ada' } }, 'Hi Ada'],
        ['zero', '{{count}} left', { count: 0 }, '0 left'],
        ['a value that was not given, left as written', 'Hi {{name}} {{ other }}', { name: 'Ada' }, 'Hi Ada {{ other }}'],
        ['an inherited property, left as written', 'Hi {{toString}}', {}, 'Hi {{toString}}'],
        ['an undefined or null value, left empty', '[{{a}}] [{{b}}]', { a: undefined, b: null }, '[] []'],
        ['a value with markup characters, inserted as given', 'Hi {{name}}', { name: "O'Brien & <b> 1/2" }, "Hi O'Brien & <b> 1/2"],
      ])('fills %s', (_, text, options, expected) => {
        const { t } = setupMagics();
        expect(t('nope', text, options)).toBe(expected);
      });
    });
  });

  describe('$i18n magic', () => {
    it('exposes the current language reactively', async () => {
      const { i18n, ctx } = setupMagics();
      let seen;
      ctx.effect(() => {
        seen = i18n.language;
      });
      expect(seen).toBe('en');
      await window.i18next.changeLanguage('de');
      expect(seen).toBe('de');
    });

    it('delegates changeLanguage and returns its promise', async () => {
      const { i18n } = setupMagics();
      await expect(i18n.changeLanguage('de')).resolves.toBeUndefined();
      expect(window.i18next.changeLanguage).toHaveBeenCalledWith('de');
      expect(i18n.language).toBe('de');
    });

    it('delegates exists, dir, languages and isInitialized', () => {
      const { i18n } = setupMagics();
      expect(i18n.exists('greeting')).toBe(true);
      expect(i18n.exists('nope')).toBe(false);
      expect(i18n.dir()).toBe('ltr');
      expect(i18n.languages).toEqual(['en']);
      expect(i18n.isInitialized).toBe(true);
    });

    it('degrades gracefully when the global is missing', async () => {
      delete window.i18next;
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { i18n } = setupMagics();
      expect(i18n.language).toBeUndefined();
      expect(i18n.languages).toEqual([]);
      expect(i18n.isInitialized).toBe(false);
      expect(i18n.exists('greeting')).toBe(false);
      expect(i18n.dir()).toBe('ltr');
      await expect(i18n.changeLanguage('de')).resolves.toBeUndefined();
      expect(errorSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('cross frame language propagation', () => {
    it('persists the language when $i18n.changeLanguage is used', async () => {
      const { i18n } = setupMagics();
      await i18n.changeLanguage('de');
      expect(localStorage.getItem(LANGUAGE_KEY)).toBe('de');
    });

    it('does not persist direct i18next.changeLanguage calls', async () => {
      setupMagics();
      await window.i18next.changeLanguage('de');
      expect(localStorage.getItem(LANGUAGE_KEY)).toBeNull();
    });

    // A browser refuses storage to an iframe sandboxed without `allow-same-origin`. The
    // plugin reads the stored language while it binds to i18next and saves it after a change.
    it('translates and changes the language where the browser refuses local storage', async () => {
      const restore = refuseLocalStorage();
      try {
        const { el } = setup({ expression: "'greeting'", value: 'greeting' });
        expect(el.textContent).toBe('Hello');
        const { i18n } = setupMagics();
        await expect(i18n.changeLanguage('de')).resolves.not.toThrow();
        expect(window.i18next.language).toBe('de');
        expect(el.textContent).toBe('Hallo');
      } finally {
        restore();
      }
      expect(localStorage.getItem(LANGUAGE_KEY)).toBeNull();
    });

    it('switches the language and re-renders when a storage event arrives', () => {
      const { el } = setup({ expression: "'greeting'", value: 'greeting' });
      expect(el.textContent).toBe('Hello');
      emitStorage(LANGUAGE_KEY, 'de');
      expect(window.i18next.changeLanguage).toHaveBeenCalledTimes(1);
      expect(window.i18next.changeLanguage).toHaveBeenCalledWith('de');
      expect(el.textContent).toBe('Hallo');
    });

    it('ignores storage events for other keys, empty values, the same language, or before init', () => {
      setup({ expression: "'greeting'", value: 'greeting' });
      emitStorage('some.other.key', 'de');
      emitStorage(LANGUAGE_KEY, null);
      emitStorage(LANGUAGE_KEY, 'en');
      expect(window.i18next.changeLanguage).not.toHaveBeenCalled();
      window.i18next = mockI18next({ initialized: false });
      emitStorage(LANGUAGE_KEY, 'de');
      expect(window.i18next.changeLanguage).not.toHaveBeenCalled();
    });

    it('does not write localStorage itself on a storage driven update', () => {
      setup({ expression: "'greeting'", value: 'greeting' });
      emitStorage(LANGUAGE_KEY, 'de');
      expect(window.i18next.language).toBe('de');
      expect(localStorage.getItem(LANGUAGE_KEY)).toBeNull();
    });

    it('adopts the stored language when i18next initializes', () => {
      localStorage.setItem(LANGUAGE_KEY, 'de');
      window.i18next = mockI18next({ initialized: false });
      const { el } = setup({ expression: "'greeting'", value: 'greeting' });
      expect(el.textContent).toBe('greeting');
      window.i18next.isInitialized = true;
      window.i18next.emit('initialized');
      expect(window.i18next.changeLanguage).toHaveBeenCalledWith('de');
      expect(el.textContent).toBe('Hallo');
    });

    it('adopts the stored language at first use when already initialized', () => {
      localStorage.setItem(LANGUAGE_KEY, 'de');
      const { el } = setup({ expression: "'greeting'", value: 'greeting' });
      expect(window.i18next.changeLanguage).toHaveBeenCalledWith('de');
      expect(el.textContent).toBe('Hallo');
    });

    it('adopts the stored language at plugin registration alone', () => {
      localStorage.setItem(LANGUAGE_KEY, 'de');
      i18nextPlugin(createMockAlpine());
      expect(window.i18next.changeLanguage).toHaveBeenCalledWith('de');
      expect(window.i18next.language).toBe('de');
    });

    it('honors a configured storage key', async () => {
      setLanguageStorageKey('custom.key');
      const { i18n } = setupMagics();
      await i18n.changeLanguage('de');
      expect(localStorage.getItem('custom.key')).toBe('de');
      expect(localStorage.getItem(LANGUAGE_KEY)).toBeNull();
      emitStorage(LANGUAGE_KEY, 'en');
      expect(i18n.language).toBe('de');
      emitStorage('custom.key', 'en');
      expect(i18n.language).toBe('en');
    });
  });
});
