import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import includePlugin from '../../src/utils/include.js';
import { createMockAlpine, createMockContext } from '../test-utils.js';

// The include plugin chains .before('bind') on the Alpine.directive() return value.
// Extend the mock alpine to return a chainable object from directive().
function createChainableAlpine() {
  const base = createMockAlpine();
  const chainable = { before: vi.fn() };
  base.directive = function (name, fn) {
    base._directives[name] = fn;
    return chainable;
  };
  return base;
}

describe('h-include directive', () => {
  let alpine;
  let el;

  beforeEach(() => {
    alpine = createChainableAlpine();
    el = document.createElement('div');
    document.body.appendChild(el);
    includePlugin(alpine);

    // Reset fetch mock
    global.fetch = vi.fn();
  });

  afterEach(() => {
    if (el.parentNode) document.body.removeChild(el);
    vi.restoreAllMocks();
  });

  function invokeDirective(url, modifiers = [], contextOverrides = {}) {
    const fn = alpine._directives['h-include'];
    const effectMock = vi.fn().mockImplementation((cb) => cb());
    const evaluateLaterMock = vi.fn().mockImplementation(() => (cb) => cb(url));
    const cleanupMock = vi.fn();
    const ctx = createMockContext(alpine, {
      evaluateLater: evaluateLaterMock,
      effect: effectMock,
      cleanup: cleanupMock,
      Alpine: alpine,
      ...contextOverrides,
    });
    fn(el, { modifiers, expression: url ?? '', original: 'h-include' }, ctx);
    return { effectMock, evaluateLaterMock, cleanupMock, ctx };
  }

  it('registers the h-include directive', () => {
    expect(alpine._directives['h-include']).toBeTypeOf('function');
  });

  it('calls evaluateLater with the expression', () => {
    global.fetch = vi.fn().mockResolvedValue({ status: 200, text: async () => '<p>Hello</p>' });
    const { evaluateLaterMock } = invokeDirective('/some/path.html');
    expect(evaluateLaterMock).toHaveBeenCalledWith('/some/path.html');
  });

  it('calls effect to set up reactive URL watching', () => {
    global.fetch = vi.fn().mockResolvedValue({ status: 200, text: async () => '' });
    const { effectMock } = invokeDirective('/page.html');
    expect(effectMock).toHaveBeenCalledTimes(1);
  });

  it('clears innerHTML before fetching', () => {
    el.innerHTML = '<span>old content</span>';
    global.fetch = vi.fn().mockResolvedValue({ status: 200, text: async () => '<p>new</p>' });
    invokeDirective('/page.html');
    expect(el.innerHTML).toBe('');
  });

  it('calls fetch with the provided URL', () => {
    global.fetch = vi.fn().mockResolvedValue({ status: 200, text: async () => '<p>content</p>' });
    invokeDirective('/my/page.html');
    expect(global.fetch).toHaveBeenCalledWith('/my/page.html');
  });

  it('does not call fetch when url is null', () => {
    global.fetch = vi.fn();
    invokeDirective(null);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('does not call fetch when url is empty string', () => {
    global.fetch = vi.fn();
    invokeDirective('');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('sets innerHTML to fetched content on successful response', async () => {
    const htmlContent = '<p>Loaded content</p>';
    global.fetch = vi.fn().mockResolvedValue({
      status: 200,
      text: async () => htmlContent,
    });
    invokeDirective('/page.html');
    await vi.waitFor(() => {
      expect(el.innerHTML).toBe(htmlContent);
    });
  });

  it('does not set innerHTML on non-200 response', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    global.fetch = vi.fn().mockResolvedValue({
      status: 404,
      text: async () => 'Not Found',
    });
    el.innerHTML = '';
    invokeDirective('/missing.html');
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(el.innerHTML).toBe('');
    consoleErrorSpy.mockRestore();
  });

  it('registers a cleanup callback', () => {
    global.fetch = vi.fn().mockResolvedValue({ status: 200, text: async () => '' });
    const { cleanupMock } = invokeDirective('/page.html');
    expect(cleanupMock).toHaveBeenCalledTimes(1);
  });

  it('calls Alpine.initTree for non-script children after load', async () => {
    const htmlContent = '<div class="loaded-child"></div>';
    global.fetch = vi.fn().mockResolvedValue({
      status: 200,
      text: async () => htmlContent,
    });
    invokeDirective('/page.html');
    await vi.waitFor(() => {
      expect(el.querySelector('.loaded-child')).not.toBeNull();
    });
    expect(alpine.initTree).toHaveBeenCalled();
  });

  it('does not throw when fetch rejects', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));
    expect(() => invokeDirective('/bad.html')).not.toThrow();
    await new Promise((resolve) => setTimeout(resolve, 10));
    consoleErrorSpy.mockRestore();
  });

  it('dispatches fragment:error with the status on a non-200 response', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = { status: 404, text: async () => 'Not Found' };
    global.fetch = vi.fn().mockResolvedValue(response);
    const onError = vi.fn();
    const onLoaded = vi.fn();
    el.addEventListener('fragment:error', onError);
    el.addEventListener('fragment:loaded', onLoaded);
    invokeDirective('/missing.html');
    await vi.waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    const event = onError.mock.calls[0][0];
    expect(event.bubbles).toBe(false);
    expect(event.detail).toEqual({ url: '/missing.html', status: 404, error: response });
    expect(onLoaded).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith('h-include: could not load "/missing.html" (HTTP 404)');
  });

  it('dispatches fragment:error without a status when fetch rejects', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new Error('Network error');
    global.fetch = vi.fn().mockRejectedValue(error);
    const onError = vi.fn();
    el.addEventListener('fragment:error', onError);
    invokeDirective('/bad.html');
    await vi.waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    const { detail } = onError.mock.calls[0][0];
    expect(detail.url).toBe('/bad.html');
    expect(detail.status).toBeUndefined();
    expect(detail.error).toBe(error);
    expect(console.error).not.toHaveBeenCalled();
  });

  it('logs and dispatches an error thrown while inserting the fragment', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new Error('init failed');
    alpine.initTree.mockImplementation(() => {
      throw error;
    });
    global.fetch = vi.fn().mockResolvedValue({ status: 200, text: async () => '<div></div>' });
    const onError = vi.fn();
    el.addEventListener('fragment:error', onError);
    invokeDirective('/page.html');
    await vi.waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(onError.mock.calls[0][0].detail).toEqual({ url: '/page.html', status: undefined, error });
    expect(console.error).toHaveBeenCalledWith(error);
  });

  it('dispatches fragment:error without logging when the response body cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new TypeError('network error');
    global.fetch = vi.fn().mockResolvedValue({ status: 200, text: () => Promise.reject(error) });
    const onError = vi.fn();
    el.addEventListener('fragment:error', onError);
    invokeDirective('/page.html');
    await vi.waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(onError.mock.calls[0][0].detail).toEqual({ url: '/page.html', status: undefined, error });
    expect(console.error).not.toHaveBeenCalled();
  });

  it('dispatches fragment:error without logging when a script file of the fragment fails to load', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    // happy-dom loads no script files and reports each one it meets in the document on its own console.
    // Out of the document it leaves the script alone, and the test fires the `error` event a browser
    // fires on a script whose file cannot be loaded.
    el.remove();
    el.setAttribute('data-js', 'true');
    global.fetch = vi.fn().mockResolvedValue({ status: 200, text: async () => '<p>Fragment</p><script src="/missing.js"></script>' });
    const onError = vi.fn();
    const onLoaded = vi.fn();
    el.addEventListener('fragment:error', onError);
    el.addEventListener('fragment:loaded', onLoaded);
    invokeDirective('/page.html');
    await vi.waitFor(() => expect(el.querySelector('script')).not.toBeNull());
    const scriptError = new Event('error');
    el.querySelector('script').dispatchEvent(scriptError);
    await vi.waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(onError.mock.calls[0][0].detail).toEqual({ url: '/page.html', status: undefined, error: scriptError });
    expect(onLoaded).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  describe('same-origin check', () => {
    function withBase(href, run) {
      const base = document.createElement('base');
      base.setAttribute('href', href);
      document.head.appendChild(base);
      try {
        run();
      } finally {
        base.remove();
      }
    }

    it('throws for a URL on another origin', () => {
      expect(() => invokeDirective('https://other.example/page.html')).toThrow('h-include: external requests not allowed');
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('throws for a relative path that a <base> takes to another origin', () => {
      withBase('https://other.example/assets/', () => {
        expect(() => invokeDirective('page.html')).toThrow('h-include: external requests not allowed');
      });
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('loads a relative path under a <base> of the same origin', () => {
      global.fetch = vi.fn().mockResolvedValue({ status: 200, text: async () => '' });
      withBase(`${window.location.origin}/assets/`, () => {
        invokeDirective('page.html');
      });
      expect(global.fetch).toHaveBeenCalledWith('page.html');
    });
  });

  describe('a load that ends after it is no longer wanted', () => {
    // Lets the test settle the promise chain of a load, for asserting that nothing happened.
    const flush = () => new Promise((resolve) => setTimeout(resolve));

    // A fetch that the test answers per URL, in the order it chooses.
    function deferFetch() {
      const pending = {};
      global.fetch = vi.fn(
        (url) =>
          new Promise((resolve, reject) => {
            pending[url] = { resolve, reject };
          })
      );
      return {
        answer: (url, body, status = 200) => pending[url].resolve({ status, text: async () => body }),
        fail: (url, error) => pending[url].reject(error),
      };
    }

    // Mounts the directive on a path the test can change, re-running its effect as Alpine does.
    function invokeBound(url) {
      let current = url;
      let run;
      let destroy;
      invokeDirective(null, [], {
        evaluateLater: () => (cb) => cb(current),
        effect: (cb) => {
          run = cb;
          cb();
        },
        cleanup: (cb) => {
          destroy = cb;
        },
      });
      return {
        setUrl(next) {
          current = next;
          run();
        },
        destroy: () => destroy(),
      };
    }

    function listen() {
      const urls = { loaded: [], error: [] };
      el.addEventListener('fragment:loaded', (event) => urls.loaded.push(event.detail.url));
      el.addEventListener('fragment:error', (event) => urls.error.push(event.detail.url));
      return urls;
    }

    it.each([
      ['without data-js', false],
      ['with data-js', true],
    ])('drops a fragment that arrives after the path changed, %s', async (_name, js) => {
      if (js) el.setAttribute('data-js', 'true');
      const loads = deferFetch();
      const urls = listen();
      const bound = invokeBound('/slow.html');
      bound.setUrl('/fast.html');
      loads.answer('/fast.html', '<p>fast</p>');
      await vi.waitFor(() => expect(urls.loaded).toEqual(['/fast.html']));
      loads.answer('/slow.html', '<p>slow</p>');
      await flush();
      expect(el.innerHTML).toBe('<p>fast</p>');
      expect(urls).toEqual({ loaded: ['/fast.html'], error: [] });
    });

    it('drops a fragment that arrives after the path was emptied', async () => {
      const loads = deferFetch();
      const urls = listen();
      const bound = invokeBound('/slow.html');
      bound.setUrl('');
      loads.answer('/slow.html', '<p>slow</p>');
      await flush();
      expect(el.innerHTML).toBe('');
      expect(alpine.initTree).not.toHaveBeenCalled();
      expect(urls).toEqual({ loaded: [], error: [] });
    });

    it('drops a fragment that arrives after the directive was cleaned up', async () => {
      const loads = deferFetch();
      const urls = listen();
      const bound = invokeBound('/slow.html');
      bound.destroy();
      loads.answer('/slow.html', '<p>slow</p>');
      await flush();
      expect(el.innerHTML).toBe('');
      expect(alpine.initTree).not.toHaveBeenCalled();
      expect(urls).toEqual({ loaded: [], error: [] });
    });

    it('logs the HTTP error of a dropped load without dispatching fragment:error', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const loads = deferFetch();
      const urls = listen();
      const bound = invokeBound('/slow.html');
      bound.setUrl('/fast.html');
      loads.answer('/slow.html', 'Not Found', 404);
      await flush();
      expect(console.error).toHaveBeenCalledWith('h-include: could not load "/slow.html" (HTTP 404)');
      expect(urls).toEqual({ loaded: [], error: [] });
    });

    it('dispatches no fragment:error for a dropped load whose request fails', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const loads = deferFetch();
      const urls = listen();
      const bound = invokeBound('/slow.html');
      bound.setUrl('/fast.html');
      loads.fail('/slow.html', new TypeError('Failed to fetch'));
      await flush();
      expect(console.error).not.toHaveBeenCalled();
      expect(urls).toEqual({ loaded: [], error: [] });
    });

    it('still reports the load that replaced a dropped one', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const loads = deferFetch();
      const urls = listen();
      const bound = invokeBound('/slow.html');
      bound.setUrl('/missing.html');
      loads.answer('/missing.html', 'Not Found', 404);
      await vi.waitFor(() => expect(urls.error).toEqual(['/missing.html']));
      expect(urls.loaded).toEqual([]);
    });
  });
});
