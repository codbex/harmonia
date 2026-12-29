import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getFocusable, getFocusTargets } from '../../src/common/focusable.js';
import cardPlugin from '../../src/components/card.js';
import tilePlugin from '../../src/components/tile.js';
import scrollAreaPlugin from '../../src/utils/scroll-area.js';
import { mountDirective } from '../test-utils.js';

describe('h-scroll-area', () => {
  let el;
  let observers;
  let OriginalResizeObserver;

  beforeEach(() => {
    el = document.createElement('div');
    document.body.appendChild(el);
    observers = [];
    OriginalResizeObserver = global.ResizeObserver;
    global.ResizeObserver = class {
      constructor(cb) {
        this.cb = cb;
        this.observe = vi.fn();
        this.unobserve = vi.fn();
        this.disconnect = vi.fn();
        observers.push(this);
      }
    };
  });

  afterEach(() => {
    el.remove();
    global.ResizeObserver = OriginalResizeObserver;
  });

  it('sets no data-slot', () => {
    mountDirective(scrollAreaPlugin, 'h-scroll-area', el);
    expect(el.hasAttribute('data-slot')).toBe(false);
  });

  // A card's spacing and the page select the content by its slot, in whichever order the two directives run.
  it.each([
    ['after', ['h-card-content', 'h-scroll-area']],
    ['before', ['h-scroll-area', 'h-card-content']],
  ])('leaves the slot of a card content on the same element alone, with the area mounted %s it', (_, order) => {
    for (const name of order) mountDirective(name === 'h-card-content' ? cardPlugin : scrollAreaPlugin, name, el);
    expect(el.getAttribute('data-slot')).toBe('card-content');
    expect(el.classList.contains('overflow-auto')).toBe(true);
  });

  // The other direction is hidden, since an axis left `visible` beside one that scrolls would scroll too.
  it('scrolls in whichever direction its content overflows, or only in the one data-orientation names', () => {
    mountDirective(scrollAreaPlugin, 'h-scroll-area', el);
    for (const name of ['overflow-auto', 'data-[orientation=horizontal]:overflow-y-hidden', 'data-[orientation=vertical]:overflow-x-hidden']) {
      expect(el.classList.contains(name), name).toBe(true);
    }
  });

  it('makes a div a group, unless the user set a role', async () => {
    mountDirective(scrollAreaPlugin, 'h-scroll-area', el);
    const log = document.createElement('div');
    log.setAttribute('role', 'log');
    mountDirective(scrollAreaPlugin, 'h-scroll-area', log);
    await Promise.resolve();

    expect(el.getAttribute('role')).toBe('group');
    expect(log.getAttribute('role')).toBe('log');
  });

  // A component on the same element sets its role when its own directive runs, which can be after the area's.
  // The page decides that order by the order it writes the two attributes in, so the group waits for all of them.
  it('keeps the role a component on the same element sets after the area was mounted', async () => {
    mountDirective(scrollAreaPlugin, 'h-scroll-area', el);
    expect(el.hasAttribute('role')).toBe(false);
    mountDirective(tilePlugin, 'h-tile-group', el);
    await Promise.resolve();

    expect(el.getAttribute('role')).toBe('list');
  });

  // A list or a landmark that became a group would no longer be one.
  it.each(['ul', 'ol', 'main', 'nav', 'section', 'pre'])('leaves a %s with the meaning it has', async (tag) => {
    const other = document.createElement(tag);
    mountDirective(scrollAreaPlugin, 'h-scroll-area', other);
    await Promise.resolve();
    expect(other.hasAttribute('role')).toBe(false);
  });

  it('draws its focus ring along its inside edge', () => {
    mountDirective(scrollAreaPlugin, 'h-scroll-area', el);
    for (const name of ['outline-ring/50', '-outline-offset-[--spacing(0.75)]', 'focus-visible:outline-[--spacing(0.75)]']) {
      expect(el.classList.contains(name), name).toBe(true);
    }
  });

  // On the area itself the width would be inherited by everything in the area, which the browser would then style again on every focus change.
  it('tells a fade on the same element how wide the ring is, on the overlays of the fade and not on the area', () => {
    mountDirective(scrollAreaPlugin, 'h-scroll-area', el);
    for (const name of ['focus-visible:[&::before]:[--h-fade-ring:calc(var(--spacing)*0.75)]', 'focus-visible:[&::after]:[--h-fade-ring:calc(var(--spacing)*0.75)]']) {
      expect(el.classList.contains(name), name).toBe(true);
    }
    expect(el.classList.contains('focus-visible:[--h-fade-ring:calc(var(--spacing)*0.75)]')).toBe(false);
  });

  it('is a tab stop only while it scrolls, and follows its own box and the elements inside it', () => {
    const child = document.createElement('p');
    el.appendChild(child);
    const { ctx } = mountDirective(scrollAreaPlugin, 'h-scroll-area', el);
    expect(observers[0].observe.mock.calls.map(([target]) => target)).toEqual([el, child]);
    // Nothing reads the layout while the page is still being initialized.
    expect(el.hasAttribute('tabindex')).toBe(false);

    Object.defineProperty(el, 'scrollHeight', { value: 900, configurable: true });
    Object.defineProperty(el, 'clientHeight', { value: 300, configurable: true });
    observers[0].cb();
    expect(el.getAttribute('tabindex')).toBe('0');

    Object.defineProperty(el, 'scrollHeight', { value: 300, configurable: true });
    observers[0].cb();
    expect(el.hasAttribute('tabindex')).toBe(false);

    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    expect(observers[0].disconnect).toHaveBeenCalled();
  });

  it('is a tab stop while it scrolls sideways', () => {
    mountDirective(scrollAreaPlugin, 'h-scroll-area', el);
    Object.defineProperty(el, 'scrollWidth', { value: 900, configurable: true });
    Object.defineProperty(el, 'clientWidth', { value: 300, configurable: true });
    observers[0].cb();
    expect(el.getAttribute('tabindex')).toBe('0');
  });

  it('replaces a tabindex the user wrote, so an area that fits is no dead stop', () => {
    el.setAttribute('tabindex', '0');
    mountDirective(scrollAreaPlugin, 'h-scroll-area', el);
    observers[0].cb();
    expect(el.hasAttribute('tabindex')).toBe(false);
  });

  // A dialog or a sheet moves focus to its first control when it opens, and never to an area that only scrolls.
  it('is part of the tab order while it scrolls, but not a place for focus to start', () => {
    const root = document.createElement('div');
    const button = document.createElement('button');
    root.append(el, button);
    document.body.appendChild(root);
    mountDirective(scrollAreaPlugin, 'h-scroll-area', el);
    Object.defineProperty(el, 'scrollHeight', { value: 900, configurable: true });
    Object.defineProperty(el, 'clientHeight', { value: 300, configurable: true });
    observers[0].cb();

    expect(getFocusable(root)).toEqual([el, button]);
    expect(getFocusTargets(root)).toEqual([button]);
    root.remove();
  });
});
