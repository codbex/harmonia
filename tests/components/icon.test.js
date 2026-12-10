import { beforeEach, describe, expect, it, vi } from 'vitest';
import iconPlugin from '../../src/components/icon.js';
import { mountDirective } from '../test-utils.js';

describe('h-icon', () => {
  let el;

  beforeEach(() => {
    el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    el.setAttribute('role', 'presentation');
    document.body.appendChild(el);
  });

  it('registers h-icon directive', () => {
    const { alpine } = mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    expect(alpine._directives['h-icon']).toBeDefined();
  });

  it('adds fill-current class', () => {
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    expect(el.classList.contains('fill-current')).toBe(true);
  });

  it('sets data-slot="icon"', () => {
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    expect(el.getAttribute('data-slot')).toBe('icon');
  });

  it('throws if element is not an svg', () => {
    const div = document.createElement('div');
    div.setAttribute('role', 'presentation');
    document.body.appendChild(div);
    expect(() => mountDirective(iconPlugin, 'h-icon', div, { original: 'h-icon' })).toThrow();
  });

  it('throws if svg has no role attribute', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    document.body.appendChild(svg);
    expect(() => mountDirective(iconPlugin, 'h-icon', svg, { original: 'h-icon' })).toThrow();
  });

  it('throws if role=img but no aria-label or aria-labelledby', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('role', 'img');
    document.body.appendChild(svg);
    expect(() => mountDirective(iconPlugin, 'h-icon', svg, { original: 'h-icon' })).toThrow();
  });

  it('does not throw if role=img with aria-label', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'My icon');
    document.body.appendChild(svg);
    expect(() => mountDirective(iconPlugin, 'h-icon', svg, { original: 'h-icon' })).not.toThrow();
  });

  it('does not throw if role=img with aria-labelledby', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-labelledby', 'label-id');
    document.body.appendChild(svg);
    expect(() => mountDirective(iconPlugin, 'h-icon', svg, { original: 'h-icon' })).not.toThrow();
  });

  it('does not throw for presentation role without aria attributes', () => {
    expect(() => mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' })).not.toThrow();
  });

  it('renders a built-in icon from the data-icon attribute', () => {
    el.setAttribute('data-icon', 'calendar');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    expect(el.children.length).toBeGreaterThan(0);
    expect(el.getAttribute('viewBox')).toBe('0 0 16 16');
  });

  it('renders nothing for an unknown data-icon value', () => {
    el.setAttribute('data-icon', 'not-a-real-icon');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    expect(el.children.length).toBe(0);
  });

  it('replaces the svg content when data-icon changes', async () => {
    // Baseline: a freshly rendered "search" icon, to compare child counts against.
    const fresh = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    fresh.setAttribute('role', 'presentation');
    fresh.setAttribute('data-icon', 'search');
    document.body.appendChild(fresh);
    mountDirective(iconPlugin, 'h-icon', fresh, { original: 'h-icon' });
    const searchCount = fresh.children.length;

    el.setAttribute('data-icon', 'calendar');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    expect(el.children.length).toBeGreaterThan(0);

    el.setAttribute('data-icon', 'search');
    await new Promise((resolve) => setTimeout(resolve, 0)); // let the MutationObserver fire

    // Content is replaced (equals a fresh render), not stacked on top of "calendar".
    expect(el.children.length).toBe(searchCount);
  });

  it('fetches icon when data-link attribute is present', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      text: () => Promise.resolve('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>'),
    });
    vi.stubGlobal('fetch', fetchMock);

    el.setAttribute('data-link', '/icons/test.svg');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });

    expect(fetchMock).toHaveBeenCalledWith('/icons/test.svg');
    vi.unstubAllGlobals();
  });

  it('re-fetches and replaces the content when data-link changes', async () => {
    const svgFor = (paths) => `<svg xmlns="http://www.w3.org/2000/svg">${paths}</svg>`;
    const fetchMock = vi.fn((url) =>
      Promise.resolve({
        status: 200,
        text: () => Promise.resolve(url === '/icons/one.svg' ? svgFor('<path d="M0 0"/>') : svgFor('<path d="M1 1"/><path d="M2 2"/>')),
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    el.setAttribute('data-link', '/icons/one.svg');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.children.length).toBe(1);

    el.setAttribute('data-link', '/icons/two.svg');
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(fetchMock).toHaveBeenCalledWith('/icons/two.svg');
    expect(el.children.length).toBe(2);
    vi.unstubAllGlobals();
  });

  it('falls back to data-icon when data-link is removed', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      text: () => Promise.resolve('<svg xmlns="http://www.w3.org/2000/svg" stroke="currentColor"><path d="M0 0"/></svg>'),
    });
    vi.stubGlobal('fetch', fetchMock);

    el.setAttribute('data-link', '/icons/test.svg');
    el.setAttribute('data-icon', 'calendar');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.getAttribute('viewBox')).toBeNull();
    expect(el.getAttribute('stroke')).toBe('currentColor');

    el.removeAttribute('data-link');
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(el.getAttribute('viewBox')).toBe('0 0 16 16');
    expect(el.hasAttribute('stroke')).toBe(false);
    expect(el.children.length).toBeGreaterThan(0);
    vi.unstubAllGlobals();
  });

  it('merges classes from the fetched svg instead of replacing existing ones', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      text: () => Promise.resolve('<svg xmlns="http://www.w3.org/2000/svg" class="from-svg fill-current"><path d="M0 0"/></svg>'),
    });
    vi.stubGlobal('fetch', fetchMock);

    el.classList.add('author-class');
    el.setAttribute('data-link', '/icons/test.svg');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(el.classList.contains('author-class')).toBe(true);
    expect(el.classList.contains('fill-current')).toBe(true);
    expect(el.classList.contains('from-svg')).toBe(true);
    vi.unstubAllGlobals();
  });

  it('removes the previous svg classes on re-render but keeps pre-existing ones', async () => {
    const svgFor = (classes) => `<svg xmlns="http://www.w3.org/2000/svg" class="${classes}"><path d="M0 0"/></svg>`;
    const fetchMock = vi.fn((url) =>
      Promise.resolve({
        status: 200,
        text: () => Promise.resolve(url === '/icons/one.svg' ? svgFor('one-class author-class') : svgFor('two-class')),
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    el.classList.add('author-class');
    el.setAttribute('data-link', '/icons/one.svg');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.classList.contains('one-class')).toBe(true);

    el.setAttribute('data-link', '/icons/two.svg');
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(el.classList.contains('one-class')).toBe(false);
    expect(el.classList.contains('two-class')).toBe(true);
    // "author-class" was on the element before the fetch, so the old svg declaring it too must not strip it.
    expect(el.classList.contains('author-class')).toBe(true);
    vi.unstubAllGlobals();
  });

  it('reports an HTTP error with the URL and the status', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 404 }));
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    el.setAttribute('data-link', '/icons/missing.svg');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(consoleError).toHaveBeenCalledWith('h-icon: could not load "/icons/missing.svg" (HTTP 404)');
    expect(el.children.length).toBe(0);
    consoleError.mockRestore();
    vi.unstubAllGlobals();
  });

  it('does not report a load that ends without a response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    el.setAttribute('data-link', '/icons/pending.svg');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
    vi.unstubAllGlobals();
  });

  it('does not report a body that is cut short', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 200, text: () => Promise.reject(new TypeError('network error')) }));
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    el.setAttribute('data-link', '/icons/pending.svg');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
    vi.unstubAllGlobals();
  });

  it('leaves the icon empty when a new link fails to load', async () => {
    const loaded = { status: 200, text: () => Promise.resolve('<svg xmlns="http://www.w3.org/2000/svg" class="from-svg" stroke="currentColor"><path d="M0 0"/></svg>') };
    const fetchMock = vi.fn((url) => {
      if (url === '/icons/missing.svg') return Promise.resolve({ status: 404 });
      if (url === '/icons/offline.svg') return Promise.reject(new TypeError('Failed to fetch'));
      return Promise.resolve(loaded);
    });
    vi.stubGlobal('fetch', fetchMock);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const expectEmpty = () => {
      expect(el.children.length).toBe(0);
      expect(el.classList.contains('from-svg')).toBe(false);
      expect(el.hasAttribute('stroke')).toBe(false);
    };

    el.setAttribute('data-link', '/icons/one.svg');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.children.length).toBe(1);

    el.setAttribute('data-link', '/icons/missing.svg');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expectEmpty();

    el.setAttribute('data-link', '/icons/one.svg');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.children.length).toBe(1);

    el.setAttribute('data-link', '/icons/offline.svg');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expectEmpty();
    consoleError.mockRestore();
    vi.unstubAllGlobals();
  });

  it('keeps the newer icon when a replaced link fails to load', async () => {
    let failSlow;
    const fetchMock = vi.fn((url) => {
      if (url === '/icons/slow.svg') return new Promise((resolve, reject) => (failSlow = reject));
      return Promise.resolve({ status: 200, text: () => Promise.resolve('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>') });
    });
    vi.stubGlobal('fetch', fetchMock);

    el.setAttribute('data-link', '/icons/slow.svg');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    el.setAttribute('data-link', '/icons/fast.svg');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.children.length).toBe(1);

    failSlow(new TypeError('Failed to fetch'));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(el.children.length).toBe(1);
    vi.unstubAllGlobals();
  });

  it('removes the attributes of the previous file', async () => {
    const fetchMock = vi.fn((url) =>
      Promise.resolve({
        status: 200,
        text: () => Promise.resolve(url === '/icons/one.svg' ? '<svg xmlns="http://www.w3.org/2000/svg" width="24" stroke="currentColor"><path d="M0 0"/></svg>' : '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>'),
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    el.setAttribute('data-link', '/icons/one.svg');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.getAttribute('width')).toBe('24');

    el.setAttribute('data-link', '/icons/two.svg');
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(el.hasAttribute('width')).toBe(false);
    expect(el.hasAttribute('stroke')).toBe(false);
    vi.unstubAllGlobals();
  });

  it('keeps the attributes written on the icon over the file ones', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      text: () => Promise.resolve('<svg xmlns="http://www.w3.org/2000/svg" id="svg1" width="512"><path d="M0 0"/></svg>'),
    });
    vi.stubGlobal('fetch', fetchMock);

    el.setAttribute('id', 'user-icon');
    el.setAttribute('width', '32');
    el.setAttribute('data-link', '/icons/one.svg');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.getAttribute('id')).toBe('user-icon');
    expect(el.getAttribute('width')).toBe('32');

    el.setAttribute('data-link', '/icons/two.svg');
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(el.getAttribute('id')).toBe('user-icon');
    expect(el.getAttribute('width')).toBe('32');
    vi.unstubAllGlobals();
  });

  it('replaces the attributes of a built-in icon with the file ones', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      text: () => Promise.resolve('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0"/></svg>'),
    });
    vi.stubGlobal('fetch', fetchMock);

    el.setAttribute('data-icon', 'calendar');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    expect(el.getAttribute('width')).toBe('100%');

    el.setAttribute('data-link', '/icons/one.svg');
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(el.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(el.hasAttribute('width')).toBe(false);
    vi.unstubAllGlobals();
  });

  it('clears the icon when data-link and data-icon are removed', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      text: () => Promise.resolve('<svg xmlns="http://www.w3.org/2000/svg" stroke="currentColor"><path d="M0 0"/></svg>'),
    });
    vi.stubGlobal('fetch', fetchMock);

    el.setAttribute('data-link', '/icons/one.svg');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.children.length).toBe(1);

    el.removeAttribute('data-link');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.children.length).toBe(0);
    expect(el.hasAttribute('stroke')).toBe(false);

    el.setAttribute('data-icon', 'calendar');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.children.length).toBeGreaterThan(0);

    el.removeAttribute('data-icon');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.children.length).toBe(0);
    expect(el.hasAttribute('viewBox')).toBe(false);
    vi.unstubAllGlobals();
  });

  it('treats an empty data-link as no link', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    el.setAttribute('data-link', '');
    el.setAttribute('data-icon', 'calendar');
    mountDirective(iconPlugin, 'h-icon', el, { original: 'h-icon' });
    expect(el.getAttribute('viewBox')).toBe('0 0 16 16');
    expect(el.children.length).toBeGreaterThan(0);

    const lone = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    lone.setAttribute('role', 'presentation');
    lone.setAttribute('data-link', '');
    document.body.appendChild(lone);
    mountDirective(iconPlugin, 'h-icon', lone, { original: 'h-icon' });
    expect(lone.children.length).toBe(0);

    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
