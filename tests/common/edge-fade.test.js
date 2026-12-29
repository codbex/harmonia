import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { edgeFade, watchEdgeFade } from '../../src/common/edge-fade.js';
import { stubFrames } from '../test-utils.js';

const shown = (el) => ({ start: !el.classList.contains('before:opacity-0'), end: !el.classList.contains('after:opacity-0') });

// The class of the mask that fades an overlay out in `direction`, away from the edge it sits on.
const mask = (pseudo, direction) => `${pseudo}:mask-[linear-gradient(to_${direction},black,transparent)]`;

function setMetrics(el, metrics) {
  for (const [key, value] of Object.entries(metrics)) {
    Object.defineProperty(el, key, { value, configurable: true, writable: true });
  }
}

describe('edgeFade', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
    document.body.appendChild(el);
  });

  afterEach(() => {
    el.remove();
  });

  // An element that waits for its first update is laid out as without a fade.
  // With the shared classes alone, both overlays would be in the layout with nothing to cancel the gap.
  it('leaves the element as it is until its first update', () => {
    el.className = 'own';
    const fade = edgeFade(el);
    expect(el.className).toBe('own');
    expect(el.getAttribute('style')).toBe(null);
    fade.destroy();
    expect(el.className).toBe('own');
  });

  it('draws both edges as sticky overlays that let the pointer through, hidden while nothing runs past them', () => {
    edgeFade(el).update(true);
    for (const cls of ['before:sticky', 'after:sticky', 'before:pointer-events-none', 'after:pointer-events-none', 'before:z-1', 'after:z-1']) {
      expect(el.classList.contains(cls), cls).toBe(true);
    }
    expect(shown(el)).toEqual({ start: false, end: false });
  });

  // A solid overlay rather than a gradient, so whatever else a host paints on it fades with it.
  it('paints each overlay in the fade color and fades it with a mask of its own', () => {
    const fade = edgeFade(el);
    fade.update(false);
    expect(el.classList.contains('before:bg-(--fade-color,var(--background))')).toBe(true);
    expect(el.classList.contains('after:bg-(--fade-color,var(--background))')).toBe(true);
    expect([...el.classList].filter((cls) => cls.includes(':mask-'))).toEqual([mask('before', 'right'), mask('after', 'left')]);
    expect([...el.classList].some((cls) => cls.includes('bg-linear') || cls.includes(':from-'))).toBe(false);
  });

  it('lays the overlays along the axis it is updated for, and swaps them when the axis changes', () => {
    const fade = edgeFade(el);
    fade.update(false);
    expect(el.classList.contains('before:w-(--fade-size,1rem)')).toBe(true);
    expect(el.classList.contains(mask('before', 'right'))).toBe(true);
    expect(el.classList.contains(mask('after', 'left'))).toBe(true);
    expect(el.classList.contains('before:h-(--fade-size,1rem)')).toBe(false);
    fade.update(true);
    expect(el.classList.contains('before:h-(--fade-size,1rem)')).toBe(true);
    expect(el.classList.contains(mask('before', 'bottom'))).toBe(true);
    expect(el.classList.contains(mask('after', 'top'))).toBe(true);
    expect(el.classList.contains(mask('before', 'right'))).toBe(false);
    expect(el.classList.contains('before:w-(--fade-size,1rem)')).toBe(false);
  });

  it('shows the overlay of each edge that hides more content, within a one pixel epsilon', () => {
    const fade = edgeFade(el);
    setMetrics(el, { scrollWidth: 400, clientWidth: 200, scrollLeft: 0 });
    fade.update(false);
    expect(shown(el)).toEqual({ start: false, end: true });
    el.scrollLeft = 100;
    fade.update(false);
    expect(shown(el)).toEqual({ start: true, end: true });
    el.scrollLeft = 199.5;
    fade.update(false);
    expect(shown(el)).toEqual({ start: true, end: false });
    el.scrollLeft = 0.5;
    fade.update(false);
    expect(shown(el)).toEqual({ start: false, end: true });
  });

  it('mirrors the horizontal masks right-to-left, and swaps them back when the direction changes', () => {
    el.style.direction = 'rtl';
    const fade = edgeFade(el);
    fade.update(false);
    expect(el.classList.contains('before:start-[calc(var(--h-fade-inset-start,0rem)+var(--h-fade-ring,0rem))]')).toBe(true);
    expect(el.classList.contains(mask('before', 'left'))).toBe(true);
    expect(el.classList.contains(mask('after', 'right'))).toBe(true);
    expect(el.classList.contains(mask('before', 'right'))).toBe(false);
    el.style.direction = 'ltr';
    fade.update(false);
    expect(el.classList.contains('before:start-[calc(var(--h-fade-inset-start,0rem)+var(--h-fade-ring,0rem))]')).toBe(true);
    expect(el.classList.contains(mask('before', 'right'))).toBe(true);
    expect(el.classList.contains(mask('before', 'left'))).toBe(false);
  });

  it('reads the scroll position right-to-left, where scrollLeft runs from 0 down to negative values', () => {
    el.style.direction = 'rtl';
    const fade = edgeFade(el);
    setMetrics(el, { scrollWidth: 400, clientWidth: 200, scrollLeft: 0 });
    fade.update(false);
    expect(shown(el)).toEqual({ start: false, end: true });
    el.scrollLeft = -100;
    fade.update(false);
    expect(shown(el)).toEqual({ start: true, end: true });
    el.scrollLeft = -199.5;
    fade.update(false);
    expect(shown(el)).toEqual({ start: true, end: false });
  });

  it('cancels the inline start and end padding right-to-left', () => {
    Object.assign(el.style, { direction: 'rtl', display: 'flex', paddingLeft: '4px', paddingRight: '12px' });
    const fade = edgeFade(el);
    fade.update(false);
    expect(el.style.getPropertyValue('--h-fade-inset-start')).toBe('-0.75rem');
    expect(el.style.getPropertyValue('--h-fade-inset-end')).toBe('-0.25rem');
  });

  it('reads the vertical scroll position when vertical', () => {
    const fade = edgeFade(el);
    setMetrics(el, { scrollWidth: 400, clientWidth: 200, scrollLeft: 100, scrollHeight: 200, clientHeight: 200, scrollTop: 0 });
    fade.update(true);
    expect(shown(el)).toEqual({ start: false, end: false });
  });

  it('cancels the gap and the padding on its axis, in rem', () => {
    Object.assign(el.style, { display: 'flex', columnGap: '8px', rowGap: '4px', paddingLeft: '4px', paddingRight: '12px', paddingTop: '2px', paddingBottom: '6px' });
    const fade = edgeFade(el);
    fade.update(false);
    expect(el.style.getPropertyValue('--h-fade-gap')).toBe('0.5rem');
    expect(el.style.getPropertyValue('--h-fade-inset-start')).toBe('-0.25rem');
    expect(el.style.getPropertyValue('--h-fade-inset-end')).toBe('-0.75rem');
    fade.update(true);
    expect(el.style.getPropertyValue('--h-fade-gap')).toBe('0.25rem');
    expect(el.style.getPropertyValue('--h-fade-inset-start')).toBe('-0.125rem');
    expect(el.style.getPropertyValue('--h-fade-inset-end')).toBe('-0.375rem');
  });

  it('counts a block container without a gap as no gap', () => {
    const fade = edgeFade(el);
    fade.update(true);
    expect(el.style.getPropertyValue('--h-fade-gap')).toBe('0rem');
  });

  // A computed value read after a write makes the browser work out the styles again, once for each such read.
  it.each([
    ['horizontal', false],
    ['vertical', true],
  ])('reads every computed value before it writes anything (%s)', (_, vertical) => {
    Object.assign(el.style, { display: 'flex', columnGap: '8px', rowGap: '4px', paddingLeft: '4px', paddingRight: '12px', paddingTop: '2px', paddingBottom: '6px' });
    const fade = edgeFade(el);
    // The other axis first, so the update under test also swaps the axis classes.
    fade.update(!vertical);

    const log = [];
    const read = window.getComputedStyle.bind(window);
    vi.stubGlobal('getComputedStyle', (target) => {
      const style = read(target);
      return new Proxy(style, {
        get(object, key) {
          log.push('read');
          return Reflect.get(object, key);
        },
      });
    });
    const calls = { setProperty: 0, add: 0, remove: 0 };
    for (const [object, name] of [
      [el.style, 'setProperty'],
      [el.classList, 'add'],
      [el.classList, 'remove'],
    ]) {
      const write = object[name];
      object[name] = function (...args) {
        log.push('write');
        calls[name]++;
        return write.apply(this, args);
      };
    }
    try {
      fade.update(vertical);
    } finally {
      vi.unstubAllGlobals();
    }

    expect(log).toContain('read');
    // The five properties and the swap of the axis classes all went through the wrapped methods.
    expect(calls.setProperty).toBe(5);
    expect(calls.add).toBeGreaterThan(0);
    expect(calls.remove).toBeGreaterThan(0);
    expect(log.lastIndexOf('read')).toBeLessThan(log.indexOf('write'));
    // The values are the ones the overlays need.
    expect(el.style.getPropertyValue('--h-fade-gap')).toBe(vertical ? '0.25rem' : '0.5rem');
    expect(el.style.getPropertyValue('--h-fade-cross-start')).toBe(vertical ? '-0.25rem' : '-0.125rem');
  });

  // A frame runs one step for every fade before the next step. That only saves work while no step reads and writes.
  it('reads in `measure` and `read` and writes in `apply` and `show`, and no step does both', () => {
    Object.assign(el.style, { display: 'flex', columnGap: '8px', paddingLeft: '4px' });
    const fade = edgeFade(el);

    const reads = [];
    const read = window.getComputedStyle.bind(window);
    vi.stubGlobal('getComputedStyle', (target) => {
      reads.push('style');
      return read(target);
    });
    for (const [key, value] of Object.entries({ scrollLeft: 0, scrollTop: 0, scrollWidth: 400, scrollHeight: 0, clientWidth: 200, clientHeight: 0 })) {
      Object.defineProperty(el, key, {
        get() {
          reads.push(key);
          return value;
        },
        configurable: true,
      });
    }
    const written = () => `${el.className}|${el.getAttribute('style')}`;
    const step = (name, ...args) => {
      const before = written();
      reads.length = 0;
      fade[name](...args);
      return { wrote: written() !== before, read: [...new Set(reads)] };
    };

    try {
      expect(step('measure', false)).toEqual({ wrote: false, read: ['style'] });
      expect(step('apply')).toEqual({ wrote: true, read: [] });
      expect(step('read')).toEqual({ wrote: false, read: ['scrollLeft', 'scrollWidth', 'clientWidth'] });
      expect(step('show')).toEqual({ wrote: true, read: [] });
    } finally {
      vi.unstubAllGlobals();
    }
    expect(shown(el)).toEqual({ start: false, end: true });
  });

  it('leaves the same classes and properties through the four steps as through `update`', () => {
    const twin = document.createElement('div');
    document.body.appendChild(twin);
    for (const target of [el, twin]) {
      Object.assign(target.style, { display: 'flex', columnGap: '8px', paddingLeft: '4px', paddingRight: '12px' });
      setMetrics(target, { scrollWidth: 400, clientWidth: 200, scrollLeft: 100 });
    }
    edgeFade(el).update(false);
    const steps = edgeFade(twin);
    steps.measure(false);
    steps.apply();
    steps.read();
    steps.show();
    expect(twin.className).toBe(el.className);
    expect(twin.getAttribute('style')).toBe(el.getAttribute('style'));
    expect(shown(twin)).toEqual({ start: true, end: true });
    twin.remove();
  });

  // A host that draws its focus ring along its inside edge sets `--h-fade-ring`, and a sticky overlay would be painted over that ring.
  describe('the focus ring of its host', () => {
    const inset = (name) => `calc(var(--h-fade-inset-${name},0rem)+var(--h-fade-ring,0rem))`;
    const margin = (name) => `max(0rem,calc(var(--h-fade-ring,0rem)+var(--h-fade-cross-${name},0rem)))`;

    it('keeps each overlay one ring away from the edge it sticks to', () => {
      const fade = edgeFade(el);
      fade.update(true);
      expect(el.classList.contains(`before:top-[${inset('start')}]`)).toBe(true);
      expect(el.classList.contains(`after:bottom-[${inset('end')}]`)).toBe(true);
      fade.update(false);
      expect(el.classList.contains(`before:start-[${inset('start')}]`)).toBe(true);
      expect(el.classList.contains(`after:end-[${inset('end')}]`)).toBe(true);
      expect(el.classList.contains(`before:top-[${inset('start')}]`)).toBe(false);
    });

    it('keeps each overlay off the ring on the two sides across the scroll direction, less what the padding there already covers', () => {
      const fade = edgeFade(el);
      fade.update(true);
      for (const cls of [`before:ms-[${margin('start')}]`, `before:me-[${margin('end')}]`, `after:ms-[${margin('start')}]`, `after:me-[${margin('end')}]`]) {
        expect(el.classList.contains(cls), cls).toBe(true);
      }
      fade.update(false);
      for (const cls of [`before:mt-[${margin('start')}]`, `before:mb-[${margin('end')}]`, `after:mt-[${margin('start')}]`, `after:mb-[${margin('end')}]`]) {
        expect(el.classList.contains(cls), cls).toBe(true);
      }
      expect(el.classList.contains(`before:ms-[${margin('start')}]`)).toBe(false);
    });

    it('reads the padding across the scroll direction, in rem', () => {
      Object.assign(el.style, { paddingLeft: '4px', paddingRight: '12px', paddingTop: '2px', paddingBottom: '6px' });
      const fade = edgeFade(el);
      fade.update(true);
      expect(el.style.getPropertyValue('--h-fade-cross-start')).toBe('-0.25rem');
      expect(el.style.getPropertyValue('--h-fade-cross-end')).toBe('-0.75rem');
      fade.update(false);
      expect(el.style.getPropertyValue('--h-fade-cross-start')).toBe('-0.125rem');
      expect(el.style.getPropertyValue('--h-fade-cross-end')).toBe('-0.375rem');
    });

    // A host sets the width of its ring on its two overlays, where nothing inherits it.
    // So the fade writes no value of its own on the host, which everything in the host would inherit.
    it('sets no ring on its own element', () => {
      const fade = edgeFade(el);
      fade.update(true);
      expect([...el.classList].filter((name) => name.startsWith('[--h-fade-ring'))).toEqual([]);
      expect(el.style.getPropertyValue('--h-fade-ring')).toBe('');
    });

    it('reads the inline padding of a vertical fade from the other side right-to-left', () => {
      Object.assign(el.style, { direction: 'rtl', paddingLeft: '4px', paddingRight: '12px' });
      const fade = edgeFade(el);
      fade.update(true);
      expect(el.style.getPropertyValue('--h-fade-cross-start')).toBe('-0.75rem');
      expect(el.style.getPropertyValue('--h-fade-cross-end')).toBe('-0.25rem');
    });
  });

  it('removes its classes and properties on destroy', () => {
    const fade = edgeFade(el);
    fade.update(false);
    fade.destroy();
    expect([...el.classList].filter((cls) => cls.startsWith('before:') || cls.startsWith('after:'))).toEqual([]);
    expect(el.style.getPropertyValue('--h-fade-gap')).toBe('');
    expect(el.style.getPropertyValue('--h-fade-inset-start')).toBe('');
    expect(el.style.getPropertyValue('--h-fade-inset-end')).toBe('');
    expect(el.style.getPropertyValue('--h-fade-cross-start')).toBe('');
    expect(el.style.getPropertyValue('--h-fade-cross-end')).toBe('');
  });
});

describe('watchEdgeFade', () => {
  let el;
  let observers;
  let OriginalResizeObserver;
  let frames;
  // Runs the frames that were asked for and not cancelled.
  let runFrames;
  let watched;
  let areas;

  // Every fade is stopped after its test, so its window listener does not answer a resize in a later one,
  // and no fade of an earlier test still waits for a frame.
  const watch = (...args) => {
    const fade = watchEdgeFade(...args);
    watched.push(fade);
    return fade;
  };

  // One more element to fade, beside `el`.
  const area = () => {
    const added = document.createElement('div');
    document.body.appendChild(added);
    areas.push(added);
    return added;
  };

  beforeEach(() => {
    el = document.createElement('div');
    el.appendChild(document.createElement('p'));
    document.body.appendChild(el);
    watched = [];
    areas = [];
    observers = [];
    OriginalResizeObserver = global.ResizeObserver;
    global.ResizeObserver = class {
      constructor(callback) {
        this.callback = callback;
        this.observe = vi.fn();
        this.unobserve = vi.fn();
        this.disconnect = vi.fn();
        observers.push(this);
      }
    };
    ({ frames, run: runFrames } = stubFrames());
  });

  afterEach(() => {
    for (const fade of watched) fade.stop();
    el.remove();
    for (const added of areas) added.remove();
    global.ResizeObserver = OriginalResizeObserver;
    vi.unstubAllGlobals();
  });

  it('sets the fade up in the next frame, and leaves the element alone until then', () => {
    setMetrics(el, { scrollWidth: 400, clientWidth: 200, scrollLeft: 0 });
    watch(el, () => false);
    expect(el.className).toBe('');
    expect(el.getAttribute('style')).toBe(null);
    expect(frames.size).toBe(1);
    runFrames();
    expect(el.classList.contains('before:sticky')).toBe(true);
    expect(shown(el)).toEqual({ start: false, end: true });
  });

  it('checks its own fade at once on a scroll, and no other', () => {
    const other = area();
    for (const target of [el, other]) setMetrics(target, { scrollWidth: 400, clientWidth: 200, scrollLeft: 0 });
    watch(el, () => false);
    watch(other, () => false);
    runFrames();
    el.scrollLeft = 200;
    other.scrollLeft = 200;
    el.dispatchEvent(new Event('scroll'));
    expect(shown(el)).toEqual({ start: true, end: false });
    expect(shown(other)).toEqual({ start: false, end: true });
    expect(frames.size).toBe(0);
  });

  it('asks for its axis on every update', () => {
    let vertical = false;
    const fade = watch(el, () => vertical);
    runFrames();
    expect(el.classList.contains(mask('before', 'right'))).toBe(true);
    vertical = true;
    fade.update();
    runFrames();
    expect(el.classList.contains(mask('before', 'bottom'))).toBe(true);
  });

  it('watches the element and its children for size changes, and checks once in the next frame however many arrive', () => {
    watch(el, () => false);
    runFrames();
    expect(observers).toHaveLength(1);
    expect(observers[0].observe).toHaveBeenCalledWith(el);
    expect(observers[0].observe).toHaveBeenCalledWith(el.firstElementChild);
    setMetrics(el, { scrollWidth: 400, clientWidth: 200, scrollLeft: 0 });
    observers[0].callback();
    observers[0].callback();
    expect(frames.size).toBe(1);
    expect(shown(el).end).toBe(false);
    runFrames();
    expect(shown(el).end).toBe(true);
  });

  // A gap that changes at a breakpoint resizes neither the element nor a child, so only the window tells.
  it('checks again when the window resizes', () => {
    watch(el, () => false);
    runFrames();
    expect(shown(el)).toEqual({ start: false, end: false });
    setMetrics(el, { scrollWidth: 400, clientWidth: 200, scrollLeft: 0 });
    window.dispatchEvent(new Event('resize'));
    expect(frames.size).toBe(1);
    runFrames();
    expect(shown(el)).toEqual({ start: false, end: true });
  });

  it('asks for one frame for all the fades that wait, and for a new one after it ran', () => {
    const targets = [el, area(), area()];
    for (const target of targets) watch(target, () => false);
    for (const observer of observers) observer.callback();
    window.dispatchEvent(new Event('resize'));
    expect(frames.size).toBe(1);
    runFrames();
    for (const target of targets) expect(target.classList.contains('before:sticky')).toBe(true);
    expect(frames.size).toBe(0);
    observers[0].callback();
    expect(frames.size).toBe(1);
  });

  // A computed value read after a write makes the browser work out the styles again, and the scroll box needs a layout.
  // With each step run for all fades before the next, that happens once for the frame and not once for each fade.
  it('runs each step for every waiting fade before the next step', () => {
    const targets = [el, area(), area()];
    const log = [];
    const read = window.getComputedStyle.bind(window);
    vi.stubGlobal('getComputedStyle', (target) => {
      if (targets.includes(target)) log.push(`measure ${targets.indexOf(target)}`);
      return read(target);
    });
    targets.forEach((target, index) => {
      const setProperty = target.style.setProperty;
      target.style.setProperty = function (...args) {
        log.push(`apply ${index}`);
        return setProperty.apply(this, args);
      };
      Object.defineProperty(target, 'scrollWidth', {
        get() {
          log.push(`read ${index}`);
          return 400;
        },
        configurable: true,
      });
      setMetrics(target, { clientWidth: 200, scrollLeft: 0 });
      const toggle = target.classList.toggle;
      target.classList.toggle = function (...args) {
        log.push(`show ${index}`);
        return toggle.apply(this, args);
      };
      watch(target, () => false);
    });

    runFrames();

    const steps = log.map((entry) => entry.split(' ')[0]);
    // The steps in the order they ran, each named once for every unbroken run of it.
    expect(steps.filter((step, at) => step !== steps[at - 1])).toEqual(['measure', 'apply', 'read', 'show']);
    // Every fade went through every step, in the order the fades joined.
    expect([...new Set(log)]).toEqual(['measure 0', 'measure 1', 'measure 2', 'apply 0', 'apply 1', 'apply 2', 'read 0', 'read 1', 'read 2', 'show 0', 'show 1', 'show 2']);
    for (const target of targets) expect(shown(target)).toEqual({ start: false, end: true });
  });

  it('does not check a fade that stopped before the frame, and leaves its element alone', () => {
    const other = area();
    const fade = watch(el, () => false);
    watch(other, () => false);
    fade.stop();
    // The other fade still waits, so the frame stays.
    expect(frames.size).toBe(1);
    runFrames();
    expect(el.className).toBe('');
    expect(el.getAttribute('style')).toBe(null);
    expect(other.classList.contains('before:sticky')).toBe(true);
  });

  it('cancels the frame when the last waiting fade stops', () => {
    const fade = watch(el, () => false);
    expect(frames.size).toBe(1);
    fade.stop();
    expect(frames.size).toBe(0);
    // A fade that comes later asks for a frame of its own.
    const other = area();
    watch(other, () => false);
    expect(frames.size).toBe(1);
    runFrames();
    expect(other.classList.contains('before:sticky')).toBe(true);
  });

  it('starts and stops watching children as they come and go', async () => {
    watch(el, () => false);
    const added = document.createElement('p');
    el.appendChild(added);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(observers[0].observe).toHaveBeenCalledWith(added);
    added.remove();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(observers[0].unobserve).toHaveBeenCalledWith(added);
  });

  it('releases its listeners and observers and removes the fade on stop', () => {
    const removeListener = vi.spyOn(el, 'removeEventListener');
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    const fade = watch(el, () => false);
    runFrames();
    expect(el.classList.contains('before:sticky')).toBe(true);
    fade.stop();
    expect(removeListener).toHaveBeenCalledWith('scroll', expect.any(Function));
    // The window listener is gone too: a resize after the stop schedules nothing.
    window.dispatchEvent(new Event('resize'));
    expect(frames.size).toBe(0);
    expect(observers[0].disconnect).toHaveBeenCalled();
    expect(disconnect).toHaveBeenCalled();
    expect(el.classList.contains('before:sticky')).toBe(false);
    disconnect.mockRestore();
  });
});
