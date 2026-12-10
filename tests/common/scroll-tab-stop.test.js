import { beforeEach, describe, expect, it } from 'vitest';
import { syncScrollTabStop } from '../../src/common/scroll-tab-stop.js';

describe('syncScrollTabStop', () => {
  let area;

  // happy-dom has no layout, so the scroll box is stubbed.
  function box(metrics) {
    for (const [key, value] of Object.entries(metrics)) Object.defineProperty(area, key, { get: () => value, configurable: true });
  }

  beforeEach(() => {
    area = document.createElement('div');
    box({ scrollHeight: 300, clientHeight: 300, scrollWidth: 400, clientWidth: 400 });
  });

  it('makes an area that scrolls down a tab stop', () => {
    box({ scrollHeight: 900 });
    syncScrollTabStop(area);
    expect(area.getAttribute('tabindex')).toBe('0');
  });

  it('makes an area that scrolls sideways a tab stop', () => {
    box({ scrollWidth: 800 });
    syncScrollTabStop(area);
    expect(area.getAttribute('tabindex')).toBe('0');
  });

  it('leaves an area that fits its content out of the tab order', () => {
    syncScrollTabStop(area);
    expect(area.hasAttribute('tabindex')).toBe(false);
  });

  it('takes the stop away once the content fits', () => {
    box({ scrollHeight: 900 });
    syncScrollTabStop(area);
    box({ scrollHeight: 300 });
    syncScrollTabStop(area);
    expect(area.hasAttribute('tabindex')).toBe(false);
  });

  // Without a tabindex the area could no longer hold focus, and the browser would drop it to the page.
  it('keeps focus on an area that fits once it holds it, out of the tab order', () => {
    document.body.appendChild(area);
    try {
      box({ scrollHeight: 900 });
      syncScrollTabStop(area);
      area.focus();
      box({ scrollHeight: 300 });
      syncScrollTabStop(area);
      expect(area.getAttribute('tabindex')).toBe('-1');
      expect(document.activeElement).toBe(area);
      area.blur();
      syncScrollTabStop(area);
      expect(area.hasAttribute('tabindex')).toBe(false);
    } finally {
      area.remove();
    }
  });
});
