import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { followScrollTabStop, syncScrollTabStop } from '../../src/common/scroll-tab-stop.js';
import { stubFrames } from '../test-utils.js';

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

  // WebKit reports one pixel of scroll room for content that fits while the page is zoomed.
  it.each([
    ['scrollHeight', 300],
    ['scrollWidth', 400],
  ])('takes one pixel of room in %s for content that fits, and two for content that scrolls', (key, fits) => {
    box({ [key]: fits + 1 });
    syncScrollTabStop(area);
    expect(area.hasAttribute('tabindex')).toBe(false);

    box({ [key]: fits + 2 });
    syncScrollTabStop(area);
    expect(area.getAttribute('tabindex')).toBe('0');
  });

  // Neither the keys nor the browser's own tab order scroll a hidden direction, so a stop there would have nothing to scroll.
  // happy-dom does not split the `overflow` shorthand into the two axes, so each axis is written.
  it.each([
    ['overflowY', 'hidden', 'scrollHeight', 'scrollWidth'],
    ['overflowY', 'clip', 'scrollHeight', 'scrollWidth'],
    ['overflowX', 'hidden', 'scrollWidth', 'scrollHeight'],
    ['overflowX', 'clip', 'scrollWidth', 'scrollHeight'],
  ])('leaves out room in a direction whose %s is %s', (axis, value, cut, scrolled) => {
    // A detached element has no computed style.
    document.body.appendChild(area);
    try {
      area.style.overflowX = 'auto';
      area.style.overflowY = 'auto';
      area.style[axis] = value;
      box({ [cut]: 900 });
      syncScrollTabStop(area);
      expect(area.hasAttribute('tabindex')).toBe(false);

      box({ [scrolled]: 900 });
      syncScrollTabStop(area);
      expect(area.getAttribute('tabindex')).toBe('0');
    } finally {
      area.remove();
    }
  });

  // A part that takes focus from a click on it, such as a popover, must not lose that with its stop.
  it('keeps an area that is to stay focusable out of the tab order while it fits', () => {
    syncScrollTabStop(area, true);
    expect(area.getAttribute('tabindex')).toBe('-1');

    box({ scrollHeight: 900 });
    syncScrollTabStop(area, true);
    expect(area.getAttribute('tabindex')).toBe('0');

    box({ scrollHeight: 300 });
    syncScrollTabStop(area, true);
    expect(area.getAttribute('tabindex')).toBe('-1');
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

describe('followScrollTabStop', () => {
  let area;
  let observers;
  let OriginalResizeObserver;
  let frames;
  // Runs the frames that were asked for and not cancelled.
  let runFrames;
  let stops;

  // happy-dom has no layout, so the scroll box is stubbed.
  function box(metrics, el = area) {
    for (const [key, value] of Object.entries(metrics)) Object.defineProperty(el, key, { get: () => value, configurable: true });
  }

  // happy-dom delivers MutationObserver records in a later task.
  const mutationsDelivered = () => new Promise((resolve) => setTimeout(resolve, 0));

  // Every area is stopped after its test, so the `Tab` listener and the set of followed areas start empty in the next one.
  const follow = (...args) => {
    const stop = followScrollTabStop(...args);
    stops.push(stop);
    return stop;
  };

  const press = (key, target = area) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

  beforeEach(() => {
    observers = [];
    stops = [];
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
    ({ frames, run: runFrames } = stubFrames());
    area = document.createElement('div');
    document.body.appendChild(area);
    box({ scrollHeight: 300, clientHeight: 300, scrollWidth: 400, clientWidth: 400 });
  });

  afterEach(() => {
    for (const stop of stops) stop();
    global.ResizeObserver = OriginalResizeObserver;
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('watches the area and the elements directly inside it, and reads nothing before the first report', () => {
    const first = document.createElement('p');
    const second = document.createElement('div');
    const inner = document.createElement('span');
    second.appendChild(inner);
    area.append(first, second);
    box({ scrollHeight: 900 });

    follow(area);
    expect(observers.length).toBe(1);
    expect(observers[0].observe.mock.calls.map(([target]) => target)).toEqual([area, first, second]);
    expect(area.hasAttribute('tabindex')).toBe(false);

    observers[0].cb();
    expect(area.getAttribute('tabindex')).toBe('0');

    box({ scrollHeight: 300 });
    observers[0].cb();
    expect(area.hasAttribute('tabindex')).toBe(false);
  });

  it('watches an element that is added, and stops watching one that is removed', async () => {
    follow(area);
    const added = document.createElement('p');
    area.append('text', added);
    await mutationsDelivered();
    expect(observers[0].observe).toHaveBeenCalledWith(added);
    // Only an element has a box.
    expect(observers[0].observe).toHaveBeenCalledTimes(2);

    added.remove();
    await mutationsDelivered();
    expect(observers[0].unobserve).toHaveBeenCalledWith(added);
  });

  // Neither brings a report from the boxes.
  it('checks again when an element leaves, and when text written straight into the area changes', async () => {
    const child = document.createElement('p');
    area.appendChild(child);
    follow(area);

    box({ scrollHeight: 900 });
    area.append('A text that is longer than the area.');
    await mutationsDelivered();
    runFrames();
    expect(area.getAttribute('tabindex')).toBe('0');

    box({ scrollHeight: 300 });
    child.remove();
    await mutationsDelivered();
    runFrames();
    expect(area.hasAttribute('tabindex')).toBe(false);
  });

  // A read right after each change would make the browser lay the page out every time.
  it('reads nothing when a change arrives, and checks once in the next frame however many changes came', async () => {
    let reads = 0;
    Object.defineProperty(area, 'scrollHeight', {
      configurable: true,
      get() {
        reads++;
        return 900;
      },
    });
    follow(area);

    area.appendChild(document.createElement('p'));
    await mutationsDelivered();
    area.appendChild(document.createElement('p'));
    await mutationsDelivered();
    expect(reads).toBe(0);
    expect(area.hasAttribute('tabindex')).toBe(false);
    expect(frames.size).toBe(1);

    runFrames();
    expect(reads).toBe(1);
    expect(area.getAttribute('tabindex')).toBe('0');
  });

  // Content that grows inside an element of a fixed size changes no box and no child list the area watches.
  it('looks at every followed area again when Tab is pressed, and at none for another key', () => {
    const other = document.createElement('div');
    document.body.appendChild(other);
    box({ scrollHeight: 300, clientHeight: 300, scrollWidth: 400, clientWidth: 400 }, other);
    follow(area);
    follow(other);
    box({ scrollHeight: 900 });
    box({ scrollWidth: 800 }, other);

    press('ArrowDown');
    expect(area.hasAttribute('tabindex')).toBe(false);
    expect(other.hasAttribute('tabindex')).toBe(false);

    press('Tab', document.body);
    expect(area.getAttribute('tabindex')).toBe('0');
    expect(other.getAttribute('tabindex')).toBe('0');

    // A stop that is no longer needed goes the same way.
    box({ scrollHeight: 300 });
    press('Tab', document.body);
    expect(area.hasAttribute('tabindex')).toBe(false);
    expect(other.getAttribute('tabindex')).toBe('0');
  });

  // In the capture phase on the document, so the check comes before a focus trap reads the tab order.
  it('listens for Tab from the first area it follows until the last one has stopped', () => {
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    const other = document.createElement('div');
    document.body.appendChild(other);

    const stopArea = followScrollTabStop(area);
    const stopOther = followScrollTabStop(other);
    expect(add.mock.calls.filter(([type]) => type === 'keydown')).toEqual([['keydown', expect.any(Function), true]]);

    stopArea();
    expect(remove).not.toHaveBeenCalled();
    stopOther();
    expect(remove.mock.calls.filter(([type]) => type === 'keydown')).toEqual([['keydown', add.mock.calls[0][1], true]]);

    box({ scrollHeight: 900 });
    press('Tab');
    expect(area.hasAttribute('tabindex')).toBe(false);
    add.mockRestore();
    remove.mockRestore();
  });

  it('follows text that changes anywhere inside, only with the text option', async () => {
    const span = document.createElement('span');
    span.textContent = 'short';
    area.appendChild(span);
    const plain = document.createElement('div');
    const plainSpan = document.createElement('span');
    plainSpan.textContent = 'short';
    plain.appendChild(plainSpan);
    document.body.appendChild(plain);
    Object.defineProperty(plain, 'scrollWidth', { get: () => 800, configurable: true });
    Object.defineProperty(plain, 'clientWidth', { get: () => 400, configurable: true });

    follow(area, { text: true });
    follow(plain);

    box({ scrollWidth: 800 });
    span.firstChild.data = 'a line that is wider than the area';
    plainSpan.firstChild.data = 'a line that is wider than the area';
    await mutationsDelivered();
    runFrames();
    expect(area.getAttribute('tabindex')).toBe('0');
    expect(plain.hasAttribute('tabindex')).toBe(false);
  });

  // A font that arrives changes how wide the text is and no observer reports it.
  it('checks text again once the fonts that are loading have arrived, once per load', async () => {
    let arrived;
    const ready = new Promise((resolve) => (arrived = resolve));
    const then = vi.spyOn(ready, 'then');
    Object.defineProperty(document, 'fonts', { configurable: true, value: { status: 'loading', ready } });
    try {
      follow(area, { text: true });
      observers[0].cb();
      observers[0].cb();
      expect(then).toHaveBeenCalledTimes(1);
      expect(area.hasAttribute('tabindex')).toBe(false);

      box({ scrollWidth: 800 });
      document.fonts.status = 'loaded';
      arrived();
      await ready;
      await Promise.resolve();
      expect(area.getAttribute('tabindex')).toBe('0');
    } finally {
      delete document.fonts;
    }
  });

  it('does not wait for fonts without the text option', () => {
    const ready = Promise.resolve();
    const then = vi.spyOn(ready, 'then');
    Object.defineProperty(document, 'fonts', { configurable: true, value: { status: 'loading', ready } });
    try {
      follow(area);
      observers[0].cb();
      expect(then).not.toHaveBeenCalled();
    } finally {
      delete document.fonts;
    }
  });

  it('is no tab stop while `when` says so, however much it holds', () => {
    let allowed = false;
    follow(area, { when: () => allowed });
    box({ scrollHeight: 900 });
    observers[0].cb();
    expect(area.hasAttribute('tabindex')).toBe(false);

    allowed = true;
    observers[0].cb();
    expect(area.getAttribute('tabindex')).toBe('0');

    allowed = false;
    observers[0].cb();
    expect(area.hasAttribute('tabindex')).toBe(false);
  });

  // A part that takes focus from a click on it, such as a popover.
  it('keeps an area focusable while it is no tab stop, with the focusable option', () => {
    let allowed = true;
    follow(area, { focusable: true, when: () => allowed });
    observers[0].cb();
    expect(area.getAttribute('tabindex')).toBe('-1');

    box({ scrollHeight: 900 });
    observers[0].cb();
    expect(area.getAttribute('tabindex')).toBe('0');

    allowed = false;
    observers[0].cb();
    expect(area.getAttribute('tabindex')).toBe('-1');
  });

  it('stops following', async () => {
    const stop = followScrollTabStop(area);
    stop();
    expect(observers[0].disconnect).toHaveBeenCalled();

    box({ scrollHeight: 900 });
    area.appendChild(document.createElement('p'));
    await mutationsDelivered();
    expect(frames.size).toBe(0);
    expect(area.hasAttribute('tabindex')).toBe(false);
  });

  it('drops a check that is still waiting for its frame when it stops', async () => {
    const stop = followScrollTabStop(area);
    box({ scrollHeight: 900 });
    area.appendChild(document.createElement('p'));
    await mutationsDelivered();
    expect(frames.size).toBe(1);

    stop();
    expect(frames.size).toBe(0);
  });
});
