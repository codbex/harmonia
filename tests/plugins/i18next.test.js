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
// With `supportedLngs` it has the options the real library has after init(), where `cimode` is added to the list.
function mockI18next({ language = 'en', initialized = true, withStore = true, beforeInit, supportedLngs } = {}) {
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
  if (supportedLngs) api.options = { supportedLngs: [...supportedLngs, 'cimode'] };
  return api;
}

function makeStore() {
  const handlers = {};
  return {
    on(event, cb) {
      (handlers[event] || (handlers[event] = [])).push(cb);
    },
    off(event, cb) {
      handlers[event] = (handlers[event] || []).filter((h) => h !== cb);
    },
    emit(event, ...args) {
      for (const cb of [...(handlers[event] || [])]) cb(...args);
    },
    _handlers: handlers,
  };
}

// `prefix` stands for the one a page sets with `Alpine.prefix()`.
function setup({ expression = '', text = '', attrs = {}, value, prefix = 'x-' } = {}) {
  const el = document.createElement('span');
  if (text) el.textContent = text;
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  document.body.appendChild(el);
  const overrides = expression ? { evaluateLater: () => (cb) => cb(typeof value === 'function' ? value() : value) } : {};
  const mounted = mountDirective(i18nextPlugin, 'h-translate', el, { expression, original: `${prefix}h-translate` }, overrides, { prefix });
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

    it('names itself as the page wrote it in what it reports', () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      setup({ text: 'Fallback text', prefix: 'data-x-' });
      delete window.i18next;
      setup({ expression: "'greeting'", value: 'greeting', text: 'Hello', prefix: 'data-x-' });
      expect(errorSpy.mock.calls.map(([message]) => message)).toEqual([
        `data-x-h-translate: no translation key found. Pass the key as the expression, e.g. data-x-h-translate="'app.title'".`,
        'data-x-h-translate: the global "i18next" library is not available. Load i18next before using data-x-h-translate.',
      ]);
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

    it('logs one error and renders the fallback, with its placeholders filled, when the global is missing', () => {
      delete window.i18next;
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { el } = setup({ expression: "['welcome', { name }]", value: ['welcome', { name: 'Ada' }], text: 'Welcome, {{name}}!' });
      expect(el.textContent).toBe('Welcome, Ada!');
      expect(errorSpy).toHaveBeenCalledTimes(1);
      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('x-h-translate'));
    });

    it('logs one error and renders the key when the global is missing and there is no fallback', () => {
      delete window.i18next;
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { el } = setup({ expression: "'greeting'", value: 'greeting' });
      expect(el.textContent).toBe('greeting');
      expect(errorSpy).toHaveBeenCalledTimes(1);
    });

    it('chooses the default text of the plural form over the fallback, before init', () => {
      window.i18next = mockI18next({ initialized: false, withStore: false });
      const options = (count) => ['items', { count, lng: 'en', defaultValue_one: '{{count}} item' }];
      expect(setup({ expression: 'items', value: options(1), text: '{{count}} things' }).el.textContent).toBe('1 item');
      expect(setup({ expression: 'items', value: options(2), text: '{{count}} things' }).el.textContent).toBe('2 things');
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
        ['a value given under a key with the dots in it', 'Hi {{user.name}}', { 'user.name': 'Ada' }, 'Hi Ada'],
        ['the value of the path over one given under a key with the dots in it', 'Hi {{user.name}}', { 'user.name': 'Grace', user: { name: 'Ada' } }, 'Hi Ada'],
        ['the unescaped form', 'Hi {{- name}}', { name: 'Ada' }, 'Hi Ada'],
        ['a format', '{{count, number}} left', { count: 1234.5, lng: 'en' }, '1,234.5 left'],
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

      it('chooses the default text of the plural form', () => {
        const { t } = setupMagics();
        const forms = { lng: 'en', defaultValue_one: '{{count}} item', defaultValue_other: '{{count, number}} items' };
        expect(t('items', { count: 1, ...forms })).toBe('1 item');
        expect(t('items', { count: 1234, ...forms })).toBe('1,234 items');
      });
    });
  });

  // What the plugin does itself for a text i18next does not return: without the library, and before init().
  describe('a default text without i18next', () => {
    beforeEach(() => {
      delete window.i18next;
      i18nextPlugin.setLibraryOptional(true);
    });

    afterEach(() => {
      i18nextPlugin.setLibraryOptional(false);
      document.documentElement.removeAttribute('lang');
    });

    // MutationObserver callbacks are asynchronous.
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    const JUN_19 = new Date(2026, 5, 19);

    it.each([
      ['number', '{{n, number}}', { n: 1234.5 }, '1,234.5'],
      ['number, with its options', '{{n, number(minimumFractionDigits: 2)}}', { n: 5 }, '5.00'],
      ['number, with a false option', '{{n, number(useGrouping: false)}}', { n: 1234.5 }, '1234.5'],
      ['currency, with its code', '{{price, currency(EUR)}}', { price: 5 }, '€5.00'],
      ['currency, with the code in formatParams', '{{price, currency}}', { price: 5, formatParams: { price: { currency: 'USD' } } }, '$5.00'],
      ['currency, with the code in formatParams over the one written with it', '{{price, currency(EUR)}}', { price: 5, formatParams: { price: { currency: 'USD' } } }, '$5.00'],
      ['number, with an option of the call over the one written with it', '{{n, number(maximumFractionDigits: 0)}}', { n: 1234.5, maximumFractionDigits: 1 }, '1,234.5'],
      ['datetime', '{{when, datetime}}', { when: JUN_19, lng: 'en-US' }, '6/19/2026'],
      ['datetime, with its options', '{{when, datetime(month: long; year: numeric)}}', { when: JUN_19 }, 'June 2026'],
      ['relativetime, in days', '{{days, relativetime}}', { days: 3 }, 'in 3 days'],
      ['relativetime, with its unit', '{{hours, relativetime(hour)}}', { hours: -2 }, '2 hours ago'],
      ['list', '{{names, list}}', { names: ['Ada', 'Grace', 'Edsger'] }, 'Ada, Grace, and Edsger'],
      ['list, with its options', '{{names, list(type: disjunction)}}', { names: ['Ada', 'Grace'] }, 'Ada or Grace'],
      ['a format name in capitals', '{{n, NUMBER}}', { n: 1234.5 }, '1,234.5'],
      ['the values in replace', '{{n, number}}', { replace: { n: 1234.5 } }, '1,234.5'],
      ['a value given under a key with the dots in it', '{{order.total, number}}', { 'order.total': 1234.5 }, '1,234.5'],
      ['an option of the format among the values in replace', '{{price, currency}}', { replace: { price: 5, currency: 'EUR' } }, '€5.00'],
      ['a format that is not built in, leaving the value', '{{n, shout}}', { n: 1234.5 }, '1234.5'],
      ['the built-in format beside one that is not', '{{n, shout, number}}', { n: 1234.5 }, '1,234.5'],
      ['a format that throws, leaving the value', '{{price, currency}}', { price: 5 }, '5'],
      ['no format for a null value', '[{{n, number}}]', { n: null }, '[]'],
      ['the language in formatParams over the one of the call', '{{n, number}}', { n: 1234.5, formatParams: { n: { lng: 'de' } } }, '1.234,5'],
      ['a format beside an option that cannot be written as JSON', '{{n, number}}', { n: 1234.5, other: 10n }, '1,234.5'],
    ])('applies %s', (_, text, options, expected) => {
      const { t } = setupMagics();
      expect(t('nope', text, { lng: 'en', ...options })).toBe(expected);
    });

    // `Intl` objects are costly to build, and a page without i18next builds its texts here on every render.
    it('builds the plural rules and the formatter of a text once, however often it is rendered', () => {
      const rules = vi.spyOn(Intl, 'PluralRules');
      const numbers = vi.spyOn(Intl, 'NumberFormat');
      const { t } = setupMagics();
      const text = (count) => t('items', { count, lng: 'en-AU', defaultValue_one: '{{count}} item', defaultValue_other: '{{count, number(minimumFractionDigits: 1)}} items' });
      expect(text(1234)).toBe('1,234.0 items');
      expect(text(5678)).toBe('5,678.0 items');
      expect(text(1)).toBe('1 item');
      expect(text(1234)).toBe('1,234.0 items');
      expect(rules).toHaveBeenCalledTimes(1);
      expect(numbers).toHaveBeenCalledTimes(1);
    });

    it('formats each call with its own value, options and language', () => {
      const { t } = setupMagics();
      expect(t('nope', '{{n, number}}', { n: 1234.5, lng: 'en' })).toBe('1,234.5');
      expect(t('nope', '{{n, number}}', { n: 9876.5, lng: 'en' })).toBe('9,876.5');
      expect(t('nope', '{{n, number}}', { n: 1234.5, lng: 'de' })).toBe('1.234,5');
      expect(t('nope', '{{n, number}}', { n: 1234.5, lng: 'en', minimumFractionDigits: 2 })).toBe('1,234.50');
      expect(t('nope', '{{n, number}} of {{m, number(minimumFractionDigits: 2)}}', { n: 1, m: 2, lng: 'en' })).toBe('1 of 2.00');
      expect(t('nope', '{{n, number}}', { n: 1234.5, lng: 'en' })).toBe('1,234.5');
    });

    it('formats for the language of the call, or else for the one of the page', () => {
      document.documentElement.setAttribute('lang', 'de');
      const { t } = setupMagics();
      expect(t('nope', '{{n, number}}', { n: 1234.5 })).toBe('1.234,5');
      expect(t('nope', '{{n, number}}', { n: 1234.5, lng: 'en' })).toBe('1,234.5');
      expect(t('nope', '{{n, number}}', { n: 1234.5, lng: 'en_US' })).toBe('1,234.5');
    });

    it('formats again when <html lang> changes later', async () => {
      document.documentElement.setAttribute('lang', 'en');
      const { t, ctx } = setupMagics();
      let seen;
      ctx.effect(() => {
        seen = t('items', { count: 1234, defaultValue_one: '{{count}} Stück', defaultValue_other: '{{count, number}} items' });
      });
      expect(seen).toBe('1,234 items');
      document.documentElement.setAttribute('lang', 'de');
      await flush();
      expect(seen).toBe('1.234 items');
    });

    it('does not render again on a change of <html lang> while i18next translates', async () => {
      window.i18next = mockI18next();
      document.documentElement.setAttribute('lang', 'en');
      const { t, ctx } = setupMagics();
      let runs = 0;
      ctx.effect(() => {
        runs++;
        t('greeting');
      });
      document.documentElement.setAttribute('lang', 'de');
      await flush();
      expect(runs).toBe(1);
    });

    it.each([
      ['the form of the count', { count: 1, defaultValue_one: '{{count}} item', defaultValue_other: '{{count}} items' }, '1 item'],
      ['the other form', { count: 2, defaultValue_one: '{{count}} item', defaultValue_other: '{{count}} items' }, '2 items'],
      ['the zero form for a count of 0', { count: 0, defaultValue_zero: 'No items', defaultValue_other: '{{count}} items' }, 'No items'],
      ['the form of the count for 0 without a zero form', { count: 0, defaultValue_one: '{{count}} item', defaultValue_other: '{{count}} items' }, '0 items'],
      ['the form of a count given as a bigint', { count: 1n, defaultValue_one: 'One item', defaultValue_other: 'Items' }, 'One item'],
      ['the form of another language', { count: 3, lng: 'ru', defaultValue_one: 'one', defaultValue_few: 'few', defaultValue_many: 'many', defaultValue_other: 'other' }, 'few'],
      ['the ordinal form', { count: 2, ordinal: true, defaultValue_ordinal_two: '{{count}}nd', defaultValue_ordinal_other: '{{count}}th' }, '2nd'],
      ['the cardinal form where the ordinal one is not given', { count: 1, ordinal: true, defaultValue_one: 'First', defaultValue_ordinal_other: '{{count}}th' }, 'First'],
      ['the cardinal form over the plain default, with ordinal', { count: 1, ordinal: true, defaultValue: 'Plain', defaultValue_one: 'First' }, 'First'],
      ['the plain default over the other ordinal form', { count: 2, ordinal: true, defaultValue: 'Plain', defaultValue_ordinal_other: '{{count}}th' }, 'Plain'],
      ['the other ordinal form last', { count: 2, ordinal: true, defaultValue_ordinal_other: '{{count}}th' }, '2th'],
      ['the plain default where the form is not given', { count: 1, defaultValue: 'Items', defaultValue_other: '{{count}} items' }, 'Items'],
      ['the other form where neither is given', { count: 1, defaultValue_other: '{{count}} items' }, '1 items'],
      ['the plain default for a count given as a string', { count: '1', defaultValue: 'Items', defaultValue_one: 'One item' }, 'Items'],
    ])('chooses %s', (_, options, expected) => {
      const { t } = setupMagics();
      expect(t('items', { lng: 'en', ...options })).toBe(expected);
    });

    it('chooses the form of the count over a default text given as the second argument', () => {
      const { t } = setupMagics();
      expect(t('items', 'Items', { count: 1, lng: 'en', defaultValue_one: 'One item' })).toBe('One item');
      expect(t('items', 'Items', { count: 2, lng: 'en', defaultValue_one: 'One item' })).toBe('Items');
    });
  });

  describe('where the library is optional', () => {
    let errorSpy;

    beforeEach(() => {
      delete window.i18next;
      i18nextPlugin.setLibraryOptional(true);
      errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      i18nextPlugin.setLibraryOptional(false);
    });

    it('logs no error for a text shown without the library', () => {
      const { t, i18n } = setupMagics();
      expect(t('greeting', 'Good day')).toBe('Good day');
      expect(t('items', { count: 2, lng: 'en', defaultValue_other: '{{count}} items' })).toBe('2 items');
      expect(setup({ expression: "'greeting'", value: 'greeting', text: 'Good day' }).el.textContent).toBe('Good day');
      expect(setup({ expression: "'greeting'", value: 'greeting', attrs: { 'data-fallback': 'Good day' } }).el.textContent).toBe('Good day');
      expect(i18n.language).toBeUndefined();
      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('logs one error per key that $t shows for lack of a default text', () => {
      const { t } = setupMagics();
      expect(t('greeting')).toBe('greeting');
      expect(t('greeting')).toBe('greeting');
      expect(errorSpy).toHaveBeenCalledTimes(1);
      expect(errorSpy).toHaveBeenCalledWith(expect.stringMatching(/^\$t: "greeting" has no default text/));
      expect(t('farewell')).toBe('farewell');
      expect(errorSpy).toHaveBeenCalledTimes(2);
    });

    it('logs one error for an x-h-translate that shows its key for lack of a fallback', () => {
      const { el } = setup({ expression: "'greeting'", value: 'greeting' });
      expect(el.textContent).toBe('greeting');
      expect(errorSpy).toHaveBeenCalledTimes(1);
      expect(errorSpy).toHaveBeenCalledWith(expect.stringMatching(/^x-h-translate: "greeting" has no fallback text/));
    });

    it('still logs an error for a language that cannot be changed', async () => {
      const { i18n } = setupMagics();
      await expect(i18n.changeLanguage('de')).resolves.toBeUndefined();
      expect(errorSpy).toHaveBeenCalledTimes(1);
    });

    it('logs no error once the library is there, also for a key it does not have', () => {
      window.i18next = mockI18next();
      const { t } = setupMagics();
      expect(t('nope')).toBe('nope');
      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('is set by true only, and unset again by false', () => {
      i18nextPlugin.setLibraryOptional('yes');
      const { t } = setupMagics();
      t('greeting', 'Good day');
      expect(errorSpy).toHaveBeenCalledTimes(1);
      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('is not available'));
    });
  });

  describe('attach', () => {
    beforeEach(() => {
      delete window.i18next;
      vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      i18nextPlugin.attach(null);
    });

    it('translates an x-h-translate that started without the library', () => {
      const { el } = setup({ expression: "['welcome', { name }]", value: ['welcome', { name: 'Ada' }], text: 'Hi, {{name}}!' });
      expect(el.textContent).toBe('Hi, Ada!');
      i18nextPlugin.attach(mockI18next());
      expect(el.textContent).toBe('Welcome, Ada!');
      expect(window.i18next).toBeUndefined();
    });

    it('translates a $t that rendered without the library, once the attached library has initialized', () => {
      const { t, ctx } = setupMagics();
      let seen;
      ctx.effect(() => {
        seen = t('greeting', 'Good day');
      });
      expect(seen).toBe('Good day');
      const library = mockI18next({ language: 'de', initialized: false, withStore: false });
      i18nextPlugin.attach(library);
      expect(seen).toBe('Good day');
      library.store = makeStore();
      library.isInitialized = true;
      library.emit('initialized');
      expect(seen).toBe('Hallo');
      expect(library.store._handlers.added).toHaveLength(1);
    });

    it('follows a language change of the attached library', async () => {
      const { el } = setup({ expression: "'greeting'", value: 'greeting', text: 'Good day' });
      const library = mockI18next();
      i18nextPlugin.attach(library);
      expect(el.textContent).toBe('Hello');
      await library.changeLanguage('de');
      expect(el.textContent).toBe('Hallo');
    });

    it('uses a library attached before the plugin is registered, without an error', () => {
      i18nextPlugin.attach(mockI18next());
      const { el } = setup({ expression: "'greeting'", value: 'greeting' });
      expect(el.textContent).toBe('Hello');
      expect(console.error).not.toHaveBeenCalled();
    });

    it('adopts the stored language of a library attached initialized', () => {
      localStorage.setItem(LANGUAGE_KEY, 'de');
      const { el } = setup({ expression: "'greeting'", value: 'greeting', text: 'Good day' });
      const library = mockI18next();
      i18nextPlugin.attach(library);
      expect(library.changeLanguage).toHaveBeenCalledWith('de');
      expect(el.textContent).toBe('Hallo');
    });

    it('attaches the i18next listeners once when the library is attached twice', () => {
      setup({ expression: "'greeting'", value: 'greeting', text: 'Good day' });
      const library = mockI18next();
      i18nextPlugin.attach(library);
      i18nextPlugin.attach(library);
      expect(library._handlers.languageChanged).toHaveLength(1);
    });

    // A page that had the global at registration, or one that attaches a second instance.
    it('follows a library attached in place of the one it was bound to, and no longer the first', async () => {
      const first = (window.i18next = mockI18next());
      const told = vi.fn();
      i18nextPlugin.addLanguageListener(told);
      try {
        const { el } = setup({ expression: "'greeting'", value: 'greeting' });
        expect(el.textContent).toBe('Hello');
        const second = mockI18next();
        second._data.en.greeting = 'Good day';
        second._data.de.greeting = 'Guten Tag';
        i18nextPlugin.attach(second);
        expect(el.textContent).toBe('Good day');
        for (const event of ['initialized', 'loaded', 'languageChanged']) expect(first._handlers[event]).toHaveLength(0);
        for (const event of ['added', 'removed']) expect(first.store._handlers[event]).toHaveLength(0);
        expect(second._handlers.languageChanged).toHaveLength(1);
        expect(second.store._handlers.added).toHaveLength(1);

        await second.changeLanguage('de');
        expect(el.textContent).toBe('Guten Tag');
        expect(told).toHaveBeenCalledTimes(1);
        expect(told).toHaveBeenCalledWith('de');
        await first.changeLanguage('de');
        expect(told).toHaveBeenCalledTimes(1);

        // Without a library, the one that was attached is let go of too.
        delete window.i18next;
        i18nextPlugin.attach(null);
        expect(second._handlers.languageChanged).toHaveLength(0);
        expect(second.store._handlers.added).toHaveLength(0);
      } finally {
        i18nextPlugin.removeLanguageListener(told);
      }
    });

    it('applies the stored language to a library attached in place of another', () => {
      window.i18next = mockI18next();
      setup({ expression: "'greeting'", value: 'greeting' });
      localStorage.setItem(LANGUAGE_KEY, 'de');
      const second = mockI18next();
      i18nextPlugin.attach(second);
      expect(second.changeLanguage).toHaveBeenCalledWith('de');
      expect(window.i18next.changeLanguage).not.toHaveBeenCalled();
    });

    it('works the same where the library is optional', () => {
      i18nextPlugin.setLibraryOptional(true);
      try {
        const { el } = setup({ expression: "'greeting'", value: 'greeting', text: 'Good day' });
        expect(el.textContent).toBe('Good day');
        i18nextPlugin.attach(mockI18next());
        expect(el.textContent).toBe('Hello');
        expect(console.error).not.toHaveBeenCalled();
      } finally {
        i18nextPlugin.setLibraryOptional(false);
      }
    });
  });

  // An Alpine store or a plain script has no magics, so both are also properties of the plugin.
  describe('t and i18n, for a store or a plain script', () => {
    it('are what the $t and $i18n magics return', () => {
      const { t, i18n } = setupMagics();
      expect(i18nextPlugin.t).toBe(t);
      expect(i18nextPlugin.i18n).toBe(i18n);
    });

    it('follow a language change when read inside an effect', async () => {
      const { ctx } = setupMagics();
      let text;
      let language;
      ctx.effect(() => {
        text = i18nextPlugin.t('greeting');
        language = i18nextPlugin.i18n.language;
      });
      expect(text).toBe('Hello');
      expect(language).toBe('en');
      await window.i18next.changeLanguage('de');
      expect(text).toBe('Hallo');
      expect(language).toBe('de');
    });

    // A copy of the module that no plugin was registered from, as on a page where Alpine has not started yet.
    describe('before the plugin is registered', () => {
      let fresh;
      let addSpy;

      beforeEach(async () => {
        vi.resetModules();
        fresh = (await import('../../src/plugins/i18next')).default;
        addSpy = vi.spyOn(window, 'addEventListener');
      });

      afterEach(() => {
        // A registered plugin listens to `storage` for as long as the page lives, so the listener of this copy is taken off again.
        for (const [type, listener] of addSpy.mock.calls) window.removeEventListener(type, listener);
      });

      it('translate with the arguments of $t', () => {
        expect(fresh).not.toBe(i18nextPlugin);
        expect(fresh.t('greeting')).toBe('Hello');
        expect(fresh.t('welcome', { name: 'Ada' })).toBe('Welcome, Ada!');
        expect(fresh.t('nope', 'Hello, {{name}}!', { name: 'Ada' })).toBe('Hello, Ada!');
      });

      it('return the default text, or else the key, before init()', () => {
        window.i18next = mockI18next({ initialized: false, withStore: false });
        expect(fresh.t('welcome', 'Hello, {{name}}!', { name: 'Ada' })).toBe('Hello, Ada!');
        expect(fresh.t('greeting')).toBe('greeting');
        expect(fresh.i18n.isInitialized).toBe(false);
        expect(window.i18next.t).not.toHaveBeenCalled();
      });

      it('return the default text, or else the key, without the library, and log nothing', async () => {
        delete window.i18next;
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        expect(fresh.t('greeting', 'Good day')).toBe('Good day');
        expect(fresh.t('greeting')).toBe('greeting');
        expect(fresh.i18n.language).toBeUndefined();
        await expect(fresh.i18n.changeLanguage('de')).resolves.toBeUndefined();
        expect(errorSpy).not.toHaveBeenCalled();
      });

      it('read and change the language, and save it', async () => {
        expect(fresh.i18n.language).toBe('en');
        expect(fresh.i18n.isInitialized).toBe(true);
        await fresh.i18n.changeLanguage('de');
        expect(fresh.i18n.language).toBe('de');
        expect(fresh.t('greeting')).toBe('Hallo');
        expect(localStorage.getItem(LANGUAGE_KEY)).toBe('de');
      });

      it('add no i18next listener and do not adopt the stored language', () => {
        localStorage.setItem(LANGUAGE_KEY, 'de');
        expect(fresh.t('greeting')).toBe('Hello');
        expect(fresh.i18n.language).toBe('en');
        expect(window.i18next._handlers).toEqual({});
        expect(window.i18next.changeLanguage).not.toHaveBeenCalled();
        expect(addSpy).not.toHaveBeenCalled();
      });

      it('follow the plugin once it is registered, which adopts the stored language', async () => {
        localStorage.setItem(LANGUAGE_KEY, 'de');
        expect(fresh.t('greeting')).toBe('Hello');
        const alpine = createMockAlpine();
        fresh(alpine);
        expect(alpine._magics.t()).toBe(fresh.t);
        expect(alpine._magics.i18n()).toBe(fresh.i18n);
        let text;
        let language;
        createMockContext(alpine).effect(() => {
          text = fresh.t('greeting');
          language = fresh.i18n.language;
        });
        expect(text).toBe('Hallo');
        expect(language).toBe('de');
        await window.i18next.changeLanguage('en');
        expect(text).toBe('Hello');
        expect(language).toBe('en');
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

    // i18next reports the change while `changeLanguage` runs, so inside the effect that called it.
    it('does not run an effect again, on a later change, that switched the language itself', async () => {
      const { i18n, ctx } = setupMagics();
      let runs = 0;
      ctx.effect(() => {
        runs++;
        i18n.changeLanguage('de');
      });
      expect(runs).toBe(1);
      await window.i18next.changeLanguage('en');
      window.i18next.emit('loaded');
      expect(runs).toBe(1);
      expect(i18n.language).toBe('en');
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
        const { el, alpine } = setup({ expression: "'greeting'", value: 'greeting' });
        expect(el.textContent).toBe('Hello');
        const i18n = alpine._magics.i18n();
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

  // A page keeps control of its language with a guard, and learns of every change with a listener.
  describe('language guards and listeners', () => {
    const added = [];

    function guard(callback) {
      i18nextPlugin.addLanguageGuard(callback);
      added.push(callback);
      return callback;
    }

    function listener(callback) {
      i18nextPlugin.addLanguageListener(callback);
      added.push(callback);
      return callback;
    }

    afterEach(() => {
      for (const callback of added.splice(0)) {
        i18nextPlugin.removeLanguageGuard(callback);
        i18nextPlugin.removeLanguageListener(callback);
      }
    });

    describe('a guard', () => {
      it('is asked before a language switched in another tab is applied, and keeps the language of the page with false', () => {
        const refuse = guard(vi.fn(() => false));
        const { el } = setup({ expression: "'greeting'", value: 'greeting' });
        emitStorage(LANGUAGE_KEY, 'de');
        expect(refuse).toHaveBeenCalledTimes(1);
        expect(refuse).toHaveBeenCalledWith('de', 'storage');
        expect(window.i18next.changeLanguage).not.toHaveBeenCalled();
        expect(window.i18next.language).toBe('en');
        expect(el.textContent).toBe('Hello');
      });

      it('is asked before the stored language is adopted when i18next initializes', () => {
        localStorage.setItem(LANGUAGE_KEY, 'de');
        window.i18next = mockI18next({ initialized: false });
        const refuse = guard(vi.fn(() => false));
        const { el } = setup({ expression: "'greeting'", value: 'greeting', text: 'Good day' });
        expect(refuse).not.toHaveBeenCalled();
        window.i18next.isInitialized = true;
        window.i18next.emit('initialized');
        expect(refuse).toHaveBeenCalledTimes(1);
        expect(refuse).toHaveBeenCalledWith('de', 'init');
        expect(window.i18next.changeLanguage).not.toHaveBeenCalled();
        expect(el.textContent).toBe('Hello');
      });

      it('is asked at registration when i18next has already initialized', () => {
        localStorage.setItem(LANGUAGE_KEY, 'de');
        const refuse = guard(vi.fn(() => false));
        i18nextPlugin(createMockAlpine());
        expect(refuse).toHaveBeenCalledTimes(1);
        expect(refuse).toHaveBeenCalledWith('de', 'init');
        expect(window.i18next.language).toBe('en');
      });

      it('is asked for a library attached initialized', () => {
        delete window.i18next;
        vi.spyOn(console, 'error').mockImplementation(() => {});
        localStorage.setItem(LANGUAGE_KEY, 'de');
        const refuse = guard(vi.fn(() => false));
        const { el } = setup({ expression: "'greeting'", value: 'greeting', text: 'Good day' });
        const library = mockI18next();
        try {
          i18nextPlugin.attach(library);
          expect(refuse).toHaveBeenCalledWith('de', 'init');
          expect(library.changeLanguage).not.toHaveBeenCalled();
          expect(el.textContent).toBe('Hello');
        } finally {
          i18nextPlugin.attach(null);
        }
      });

      it('lets the plugin switch when it answers anything but false', () => {
        const silent = guard(vi.fn());
        const allow = guard(vi.fn(() => true));
        const { el } = setup({ expression: "'greeting'", value: 'greeting' });
        emitStorage(LANGUAGE_KEY, 'de');
        expect(silent).toHaveBeenCalledWith('de', 'storage');
        expect(allow).toHaveBeenCalledWith('de', 'storage');
        expect(window.i18next.changeLanguage).toHaveBeenCalledWith('de');
        expect(el.textContent).toBe('Hallo');
      });

      it('is asked along with every other guard, and one false is enough to keep the language', () => {
        const refuse = guard(vi.fn(() => false));
        const allow = guard(vi.fn(() => true));
        const { el } = setup({ expression: "'greeting'", value: 'greeting' });
        emitStorage(LANGUAGE_KEY, 'de');
        expect(refuse).toHaveBeenCalledWith('de', 'storage');
        expect(allow).toHaveBeenCalledWith('de', 'storage');
        expect(window.i18next.changeLanguage).not.toHaveBeenCalled();
        expect(el.textContent).toBe('Hello');
      });

      it('is not asked for the language the page is in, another key, an empty value or before init', () => {
        const refuse = guard(vi.fn(() => false));
        setup({ expression: "'greeting'", value: 'greeting' });
        emitStorage('some.other.key', 'de');
        emitStorage(LANGUAGE_KEY, null);
        emitStorage(LANGUAGE_KEY, 'en');
        window.i18next = mockI18next({ initialized: false });
        emitStorage(LANGUAGE_KEY, 'de');
        expect(refuse).not.toHaveBeenCalled();
      });

      it('is not asked for a switch the page makes itself, which is still saved', async () => {
        const refuse = guard(vi.fn(() => false));
        const { i18n } = setupMagics();
        await i18n.changeLanguage('de');
        expect(refuse).not.toHaveBeenCalled();
        expect(i18n.language).toBe('de');
        expect(localStorage.getItem(LANGUAGE_KEY)).toBe('de');
      });

      it('is no longer asked once it is removed', () => {
        const refuse = guard(vi.fn(() => false));
        const { el } = setup({ expression: "'greeting'", value: 'greeting' });
        i18nextPlugin.removeLanguageGuard(refuse);
        emitStorage(LANGUAGE_KEY, 'de');
        expect(refuse).not.toHaveBeenCalled();
        expect(el.textContent).toBe('Hallo');
      });

      it('that throws does not refuse or stop the other guards, and its error is reported', () => {
        guard(() => {
          throw new Error('broken guard');
        });
        const after = guard(vi.fn());
        const { el } = setup({ expression: "'greeting'", value: 'greeting' });
        const queued = [];
        vi.spyOn(globalThis, 'queueMicrotask').mockImplementation((task) => queued.push(task));
        emitStorage(LANGUAGE_KEY, 'de');
        expect(after).toHaveBeenCalledWith('de', 'storage');
        expect(el.textContent).toBe('Hallo');
        expect(queued).toHaveLength(1);
        expect(() => queued[0]()).toThrow('broken guard');
      });
    });

    describe('a listener', () => {
      it('is told the language after every change, whatever made it', async () => {
        const told = listener(vi.fn());
        const { i18n } = setupMagics();
        await i18n.changeLanguage('de');
        expect(told).toHaveBeenLastCalledWith('de');
        await window.i18next.changeLanguage('en');
        expect(told).toHaveBeenLastCalledWith('en');
        emitStorage(LANGUAGE_KEY, 'de');
        expect(told).toHaveBeenLastCalledWith('de');
        expect(told).toHaveBeenCalledTimes(3);
      });

      // i18next reports every `changeLanguage`, also one to the language it is in.
      it('is not told of a switch to the language the page is already in', async () => {
        const told = listener(vi.fn());
        const { i18n, ctx } = setupMagics();
        let renders = 0;
        ctx.effect(() => {
          renders++;
          void i18n.language;
        });
        await i18n.changeLanguage('en');
        await window.i18next.changeLanguage('en');
        expect(told).not.toHaveBeenCalled();
        // The translations are still rendered again, as i18next may have loaded resources for it.
        expect(renders).toBe(3);
        await i18n.changeLanguage('de');
        await i18n.changeLanguage('de');
        expect(told).toHaveBeenCalledTimes(1);
        expect(told).toHaveBeenCalledWith('de');
      });

      it('is told the first language of an i18next that initializes after the plugin was registered', () => {
        // The real library has no language until init(), which reports its first one as a change.
        window.i18next = mockI18next({ initialized: false });
        window.i18next.language = undefined;
        const told = listener(vi.fn());
        setupMagics();
        window.i18next.language = 'en';
        window.i18next.emit('languageChanged', 'en');
        expect(told).toHaveBeenCalledTimes(1);
        expect(told).toHaveBeenCalledWith('en');
      });

      it('is not told of a language a guard refused', () => {
        guard(() => false);
        const told = listener(vi.fn());
        setupMagics();
        emitStorage(LANGUAGE_KEY, 'de');
        expect(told).not.toHaveBeenCalled();
      });

      it('added before the library is attached is told once that library changes its language', async () => {
        delete window.i18next;
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const told = listener(vi.fn());
        setup({ expression: "'greeting'", value: 'greeting', text: 'Good day' });
        const library = mockI18next();
        try {
          i18nextPlugin.attach(library);
          expect(told).not.toHaveBeenCalled();
          await library.changeLanguage('de');
          expect(told).toHaveBeenCalledTimes(1);
          expect(told).toHaveBeenCalledWith('de');
        } finally {
          i18nextPlugin.attach(null);
        }
      });

      it('is no longer told once it is removed', async () => {
        const told = listener(vi.fn());
        const { i18n } = setupMagics();
        i18nextPlugin.removeLanguageListener(told);
        await i18n.changeLanguage('de');
        expect(told).not.toHaveBeenCalled();
      });

      it('is not told anything, and no guard is asked, on a page without the library', async () => {
        delete window.i18next;
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const refuse = guard(vi.fn(() => false));
        const told = listener(vi.fn());
        const { i18n } = setupMagics();
        await i18n.changeLanguage('de');
        emitStorage(LANGUAGE_KEY, 'de');
        expect(told).not.toHaveBeenCalled();
        expect(refuse).not.toHaveBeenCalled();
      });

      it('that throws does not stop the other listeners, and the language is still switched and saved', async () => {
        listener(() => {
          throw new Error('broken listener');
        });
        const after = listener(vi.fn());
        const { i18n } = setupMagics();
        const queued = [];
        vi.spyOn(globalThis, 'queueMicrotask').mockImplementation((task) => queued.push(task));
        await expect(i18n.changeLanguage('de')).resolves.toBeUndefined();
        expect(after).toHaveBeenCalledWith('de');
        expect(i18n.language).toBe('de');
        expect(localStorage.getItem(LANGUAGE_KEY)).toBe('de');
        expect(queued).toHaveLength(1);
        expect(() => queued[0]()).toThrow('broken listener');
      });
    });

    // A page lists the languages it offers in the `supportedLngs` of i18next, which takes any other to its fallback language without a word.
    describe('a language the page does not offer', () => {
      let warn;

      beforeEach(() => {
        warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      });

      it('is still handed to i18next, with one warning however often it arrives', () => {
        window.i18next = mockI18next({ supportedLngs: ['en', 'de'] });
        setupMagics();
        emitStorage(LANGUAGE_KEY, 'bg');
        expect(window.i18next.changeLanguage).toHaveBeenCalledWith('bg');
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toContain('"bg"');
        // The real library is now in its fallback language, so the same language arrives as a new one.
        window.i18next.language = 'en';
        emitStorage(LANGUAGE_KEY, 'bg');
        expect(window.i18next.changeLanguage).toHaveBeenCalledTimes(2);
        expect(warn).toHaveBeenCalledTimes(1);
      });

      it('is reported when it is the stored language i18next starts with', () => {
        localStorage.setItem(LANGUAGE_KEY, 'bg');
        window.i18next = mockI18next({ supportedLngs: ['en', 'de'] });
        i18nextPlugin(createMockAlpine());
        expect(window.i18next.changeLanguage).toHaveBeenCalledWith('bg');
        expect(warn).toHaveBeenCalledTimes(1);
      });

      it('is not reported when the page lists it, or a language with the same language part', () => {
        window.i18next = mockI18next({ supportedLngs: ['en', 'de-DE'] });
        setupMagics();
        emitStorage(LANGUAGE_KEY, 'de');
        emitStorage(LANGUAGE_KEY, 'de-AT');
        emitStorage(LANGUAGE_KEY, 'en');
        expect(window.i18next.changeLanguage).toHaveBeenCalledTimes(3);
        expect(warn).not.toHaveBeenCalled();
      });

      it('is not reported for a page that lists no languages', () => {
        // The library of the other tests has no options at all, and the real one has `false` for a list that was not given.
        setupMagics();
        emitStorage(LANGUAGE_KEY, 'bg');
        window.i18next.options = { supportedLngs: false };
        emitStorage(LANGUAGE_KEY, 'fr');
        expect(window.i18next.language).toBe('fr');
        expect(warn).not.toHaveBeenCalled();
      });

      it('is not reported when a guard refused it', () => {
        window.i18next = mockI18next({ supportedLngs: ['en', 'de'] });
        guard(() => false);
        setupMagics();
        emitStorage(LANGUAGE_KEY, 'bg');
        expect(window.i18next.changeLanguage).not.toHaveBeenCalled();
        expect(warn).not.toHaveBeenCalled();
      });
    });
  });

  // Components without a locale format for `<html lang>`, which the plugin writes only for a page that asked for it.
  describe('the document language', () => {
    const html = document.documentElement;

    beforeEach(() => {
      html.setAttribute('lang', 'en-GB');
    });

    afterEach(() => {
      i18nextPlugin.setDocumentLanguage(false);
      html.removeAttribute('lang');
    });

    it('is left as the page wrote it by default, also when the language changes', async () => {
      const { i18n } = setupMagics();
      expect(html.lang).toBe('en-GB');
      await i18n.changeLanguage('de');
      emitStorage(LANGUAGE_KEY, 'en');
      expect(html.lang).toBe('en-GB');
    });

    it('is the language of an i18next that initialized before the plugin was registered', () => {
      i18nextPlugin.setDocumentLanguage(true);
      i18nextPlugin(createMockAlpine());
      expect(html.lang).toBe('en');
    });

    it('follows every language change, whatever made it', async () => {
      i18nextPlugin.setDocumentLanguage(true);
      const { i18n } = setupMagics();
      await i18n.changeLanguage('de');
      expect(html.lang).toBe('de');
      await window.i18next.changeLanguage('en');
      expect(html.lang).toBe('en');
      emitStorage(LANGUAGE_KEY, 'de');
      expect(html.lang).toBe('de');
    });

    it('is the first language of an i18next that initializes after the plugin was registered', () => {
      // The real library has no language until init(), which reports its first one as a change.
      window.i18next = mockI18next({ initialized: false });
      window.i18next.language = undefined;
      i18nextPlugin.setDocumentLanguage(true);
      setupMagics();
      expect(html.lang).toBe('en-GB');
      window.i18next.language = 'de';
      window.i18next.emit('languageChanged', 'de');
      expect(html.lang).toBe('de');
    });

    it('is the stored language the page adopts', () => {
      localStorage.setItem(LANGUAGE_KEY, 'de');
      i18nextPlugin.setDocumentLanguage(true);
      i18nextPlugin(createMockAlpine());
      expect(html.lang).toBe('de');
    });

    it('is not a language a guard refused', () => {
      const refuse = () => false;
      i18nextPlugin.addLanguageGuard(refuse);
      try {
        i18nextPlugin.setDocumentLanguage(true);
        setupMagics();
        emitStorage(LANGUAGE_KEY, 'de');
        expect(html.lang).toBe('en');
      } finally {
        i18nextPlugin.removeLanguageGuard(refuse);
      }
    });

    it('is written as a language tag when the code has an underscore', async () => {
      i18nextPlugin.setDocumentLanguage(true);
      const { i18n } = setupMagics();
      await i18n.changeLanguage('en_US');
      expect(html.lang).toBe('en-US');
    });

    it('is already there when a language listener is told', async () => {
      const seen = [];
      const told = () => seen.push(html.lang);
      i18nextPlugin.addLanguageListener(told);
      try {
        i18nextPlugin.setDocumentLanguage(true);
        const { i18n } = setupMagics();
        await i18n.changeLanguage('de');
        expect(seen).toEqual(['de']);
      } finally {
        i18nextPlugin.removeLanguageListener(told);
      }
    });

    it('is written at once when it is turned on while the page runs, and kept when it is turned off', async () => {
      const { i18n } = setupMagics();
      await i18n.changeLanguage('de');
      expect(html.lang).toBe('en-GB');
      i18nextPlugin.setDocumentLanguage(true);
      expect(html.lang).toBe('de');
      i18nextPlugin.setDocumentLanguage(false);
      expect(html.lang).toBe('de');
      await i18n.changeLanguage('en');
      expect(html.lang).toBe('de');
    });

    it('is turned on by true only', () => {
      setupMagics();
      i18nextPlugin.setDocumentLanguage('yes');
      i18nextPlugin.setDocumentLanguage(1);
      expect(html.lang).toBe('en-GB');
      i18nextPlugin.setDocumentLanguage(true);
      expect(html.lang).toBe('en');
    });

    it('is the language of a library attached later', () => {
      delete window.i18next;
      vi.spyOn(console, 'error').mockImplementation(() => {});
      i18nextPlugin.setDocumentLanguage(true);
      setupMagics();
      expect(html.lang).toBe('en-GB');
      try {
        i18nextPlugin.attach(mockI18next({ language: 'de' }));
        expect(html.lang).toBe('de');
      } finally {
        i18nextPlugin.attach(null);
      }
    });

    it('is left alone, without an error, on a page without the library', () => {
      delete window.i18next;
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      i18nextPlugin.setDocumentLanguage(true);
      setupMagics();
      expect(html.lang).toBe('en-GB');
      expect(error).not.toHaveBeenCalled();
    });
  });
});
