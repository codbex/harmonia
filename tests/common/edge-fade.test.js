import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { edgeFade, watchEdgeFade } from '../../src/common/edge-fade.js';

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

  it('draws both edges as sticky overlays that let the pointer through, hidden until the first update', () => {
    edgeFade(el);
    for (const cls of ['before:sticky', 'after:sticky', 'before:pointer-events-none', 'after:pointer-events-none', 'before:z-1', 'after:z-1']) {
      expect(el.classList.contains(cls), cls).toBe(true);
    }
    expect(shown(el)).toEqual({ start: false, end: false });
  });

  // A solid overlay rather than a gradient, so whatever else a host paints on it fades with it.
  it('paints each overlay in the fade color and fades it with a mask of its own', () => {
    const fade = edgeFade(el);
    expect(el.classList.contains('before:bg-(--fade-color,var(--background))')).toBe(true);
    expect(el.classList.contains('after:bg-(--fade-color,var(--background))')).toBe(true);
    fade.update(false);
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
    expect(el.classList.contains('before:start-(--h-fade-inset-start,0)')).toBe(true);
    expect(el.classList.contains(mask('before', 'left'))).toBe(true);
    expect(el.classList.contains(mask('after', 'right'))).toBe(true);
    expect(el.classList.contains(mask('before', 'right'))).toBe(false);
    el.style.direction = 'ltr';
    fade.update(false);
    expect(el.classList.contains('before:start-(--h-fade-inset-start,0)')).toBe(true);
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

  it('removes its classes and properties on destroy', () => {
    const fade = edgeFade(el);
    fade.update(false);
    fade.destroy();
    expect([...el.classList].filter((cls) => cls.startsWith('before:') || cls.startsWith('after:'))).toEqual([]);
    expect(el.style.getPropertyValue('--h-fade-gap')).toBe('');
    expect(el.style.getPropertyValue('--h-fade-inset-start')).toBe('');
    expect(el.style.getPropertyValue('--h-fade-inset-end')).toBe('');
  });
});

describe('watchEdgeFade', () => {
  let el;
  let observers;
  let OriginalResizeObserver;
  let frames;
  let watched;

  // Every fade is stopped after its test, so its window listener does not answer a resize in a later one.
  const watch = (...args) => {
    const fade = watchEdgeFade(...args);
    watched.push(fade);
    return fade;
  };

  beforeEach(() => {
    el = document.createElement('div');
    el.appendChild(document.createElement('p'));
    document.body.appendChild(el);
    watched = [];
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
    frames = [];
    vi.stubGlobal('requestAnimationFrame', (callback) => frames.push(callback));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
  });

  afterEach(() => {
    for (const fade of watched) fade.stop();
    el.remove();
    global.ResizeObserver = OriginalResizeObserver;
    vi.unstubAllGlobals();
  });

  const runFrames = () => frames.splice(0).forEach((callback) => callback());

  it('updates at once and on every scroll', () => {
    setMetrics(el, { scrollWidth: 400, clientWidth: 200, scrollLeft: 0 });
    watch(el, () => false);
    expect(shown(el)).toEqual({ start: false, end: true });
    el.scrollLeft = 200;
    el.dispatchEvent(new Event('scroll'));
    expect(shown(el)).toEqual({ start: true, end: false });
  });

  it('asks for its axis on every update', () => {
    let vertical = false;
    const fade = watch(el, () => vertical);
    expect(el.classList.contains(mask('before', 'right'))).toBe(true);
    vertical = true;
    fade.update();
    runFrames();
    expect(el.classList.contains(mask('before', 'bottom'))).toBe(true);
  });

  it('watches the element and its children for size changes, coalesced into one frame', () => {
    watch(el, () => false);
    expect(observers).toHaveLength(1);
    expect(observers[0].observe).toHaveBeenCalledWith(el);
    expect(observers[0].observe).toHaveBeenCalledWith(el.firstElementChild);
    setMetrics(el, { scrollWidth: 400, clientWidth: 200, scrollLeft: 0 });
    observers[0].callback();
    observers[0].callback();
    expect(frames).toHaveLength(2);
    runFrames();
    expect(shown(el).end).toBe(true);
  });

  // A gap that changes at a breakpoint resizes neither the element nor a child, so only the window tells.
  it('checks again when the window resizes', () => {
    watch(el, () => false);
    expect(shown(el)).toEqual({ start: false, end: false });
    setMetrics(el, { scrollWidth: 400, clientWidth: 200, scrollLeft: 0 });
    window.dispatchEvent(new Event('resize'));
    expect(frames).toHaveLength(1);
    runFrames();
    expect(shown(el)).toEqual({ start: false, end: true });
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
    fade.stop();
    expect(removeListener).toHaveBeenCalledWith('scroll', expect.any(Function));
    // The window listener is gone too: a resize after the stop schedules nothing.
    window.dispatchEvent(new Event('resize'));
    expect(frames).toHaveLength(0);
    expect(observers[0].disconnect).toHaveBeenCalled();
    expect(disconnect).toHaveBeenCalled();
    expect(cancelAnimationFrame).toHaveBeenCalled();
    expect(el.classList.contains('before:sticky')).toBe(false);
    disconnect.mockRestore();
  });
});
