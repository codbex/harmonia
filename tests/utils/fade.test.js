import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fadePlugin from '../../src/utils/fade.js';
import { cleanupMounted, mountDirective, stubFrames } from '../test-utils.js';

describe('h-fade directive', () => {
  let el;
  // A fade is set up and checked in a frame, which this runs.
  let runFrames;

  beforeEach(() => {
    el = document.createElement('div');
    document.body.appendChild(el);
    ({ run: runFrames } = stubFrames());
  });

  afterEach(() => {
    // All fades share one frame, so a fade left over from one test would still wait in the next.
    cleanupMounted();
    el.remove();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // The class of the mask that fades an overlay out in `direction`, away from the edge it sits on.
  const mask = (pseudo, direction) => `${pseudo}:mask-[linear-gradient(to_${direction},black,transparent)]`;

  it('fades the top and bottom edges by default', () => {
    mountDirective(fadePlugin, 'h-fade', el);
    runFrames();
    expect(el.classList.contains('before:sticky')).toBe(true);
    expect(el.classList.contains(mask('before', 'bottom'))).toBe(true);
    expect(el.classList.contains(mask('after', 'top'))).toBe(true);
  });

  it('fades the left and right edges when horizontal', () => {
    el.setAttribute('data-orientation', 'horizontal');
    mountDirective(fadePlugin, 'h-fade', el);
    runFrames();
    expect(el.classList.contains(mask('before', 'right'))).toBe(true);
    expect(el.classList.contains(mask('before', 'bottom'))).toBe(false);
  });

  it('follows a data-orientation change', async () => {
    mountDirective(fadePlugin, 'h-fade', el);
    runFrames();
    expect(el.classList.contains(mask('before', 'bottom'))).toBe(true);
    el.setAttribute('data-orientation', 'horizontal');
    await new Promise((resolve) => setTimeout(resolve, 0));
    runFrames();
    expect(el.classList.contains(mask('before', 'right'))).toBe(true);
    expect(el.classList.contains(mask('before', 'bottom'))).toBe(false);
  });

  it('shows the bottom fade while there is more content below', () => {
    Object.defineProperty(el, 'scrollHeight', { value: 400, configurable: true });
    Object.defineProperty(el, 'clientHeight', { value: 200, configurable: true });
    mountDirective(fadePlugin, 'h-fade', el);
    runFrames();
    expect(el.classList.contains('after:opacity-0')).toBe(false);
    expect(el.classList.contains('before:opacity-0')).toBe(true);
    el.scrollTop = 200;
    el.dispatchEvent(new Event('scroll'));
    expect(el.classList.contains('after:opacity-0')).toBe(true);
    expect(el.classList.contains('before:opacity-0')).toBe(false);
  });

  it('sets no data-slot, as it sits on an element another component may own', () => {
    mountDirective(fadePlugin, 'h-fade', el);
    expect(el.hasAttribute('data-slot')).toBe(false);
  });

  it('releases its observers and listeners and removes the fade on cleanup', () => {
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    const removeListener = vi.spyOn(el, 'removeEventListener');
    const addWindowListener = vi.spyOn(window, 'addEventListener');
    const removeWindowListener = vi.spyOn(window, 'removeEventListener');
    const { ctx } = mountDirective(fadePlugin, 'h-fade', el);
    runFrames();
    expect(el.classList.contains('before:sticky')).toBe(true);
    for (const [cleanupFn] of ctx.cleanup.mock.calls) cleanupFn();
    expect(disconnect).toHaveBeenCalledTimes(2);
    expect(removeListener).toHaveBeenCalledWith('scroll', expect.any(Function));
    const [, onResize] = addWindowListener.mock.calls.find(([event]) => event === 'resize');
    expect(removeWindowListener).toHaveBeenCalledWith('resize', onResize);
    expect(el.classList.contains('before:sticky')).toBe(false);
  });
});
