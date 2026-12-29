import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import focusPlugin from '../../src/utils/focus.js';
import { createMockAlpine, createMockContext, stubFrames } from '../test-utils.js';

describe('h-focus directive', () => {
  let alpine;
  let el;
  let frames;
  let run;

  beforeEach(() => {
    alpine = createMockAlpine();
    el = document.createElement('input');
    document.body.appendChild(el);
    focusPlugin(alpine);
    // The directive defers el.focus() to the next frame so the element is visible
    // first; the frames wait until a test runs them.
    ({ frames, run } = stubFrames());
  });

  // The directive asks for its frame in a microtask, so that one runs first.
  async function flushFrame() {
    await Promise.resolve();
    run();
  }

  // What Alpine runs when the element or its directive goes.
  const remove = (ctx) => ctx.cleanup.mock.calls.forEach(([fn]) => fn());

  afterEach(() => {
    document.body.removeChild(el);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function invokeDirective(expression, value, contextOverrides = {}) {
    const fn = alpine._directives['h-focus'];
    const evaluateLaterMock = vi.fn().mockImplementation(() => (cb) => cb(value));
    const effectMock = vi.fn().mockImplementation((fn) => fn());
    const ctx = createMockContext(alpine, {
      evaluateLater: evaluateLaterMock,
      effect: effectMock,
      ...contextOverrides,
    });
    fn(el, { expression, modifiers: [] }, ctx);
    return { evaluateLaterMock, effectMock, ctx };
  }

  it('registers the h-focus directive', () => {
    expect(alpine._directives['h-focus']).toBeTypeOf('function');
  });

  it('calls evaluateLater with the expression', () => {
    const { evaluateLaterMock } = invokeDirective('isFocused', true);
    expect(evaluateLaterMock).toHaveBeenCalledWith('isFocused');
  });

  it('calls effect to set up the reactive watcher', () => {
    const { effectMock } = invokeDirective('isFocused', false);
    expect(effectMock).toHaveBeenCalledTimes(1);
  });

  it('calls el.focus() when evaluated value is true', async () => {
    const focusSpy = vi.spyOn(el, 'focus');
    invokeDirective('isActive', true);
    await flushFrame();
    expect(focusSpy).toHaveBeenCalledTimes(1);
  });

  it('defers el.focus() to the next animation frame', async () => {
    const focusSpy = vi.spyOn(el, 'focus');
    invokeDirective('isActive', true);
    await Promise.resolve();
    expect(focusSpy).not.toHaveBeenCalled();
    await flushFrame();
    expect(focusSpy).toHaveBeenCalledTimes(1);
  });

  it('asks for its frame after an effect that runs later in the same change', async () => {
    const order = [];
    vi.spyOn(el, 'focus').mockImplementation(() => order.push('focus'));
    invokeDirective('isActive', true);
    // What shows the element asks for a frame from its own effect, and frames run in the order they were asked for.
    requestAnimationFrame(() => order.push('show'));
    await flushFrame();
    expect(order).toEqual(['show', 'focus']);
  });

  it('lets one frame wait when the value is true twice before it', async () => {
    const focusSpy = vi.spyOn(el, 'focus');
    const { effectMock } = invokeDirective('isActive', true);
    effectMock.mock.calls[0][0]();
    await Promise.resolve();
    expect(frames.size).toBe(1);
    await flushFrame();
    expect(focusSpy).toHaveBeenCalledTimes(1);
  });

  // A page can start with `true` and set the value back while it initializes, before focus has moved.
  describe('a value that is false again before the frame', () => {
    // What the expression gives, which a test changes between two runs of the effect.
    let value;

    function invokeChanging() {
      value = true;
      const { effectMock } = invokeDirective('isActive', true, { evaluateLater: vi.fn(() => (cb) => cb(value)) });
      return effectMock.mock.calls[0][0];
    }

    it('moves no focus when the frame is already waiting', async () => {
      const focusSpy = vi.spyOn(el, 'focus');
      const rerun = invokeChanging();
      await Promise.resolve();
      expect(frames.size).toBe(1);
      value = false;
      rerun();
      expect(frames.size).toBe(0);
      await flushFrame();
      expect(focusSpy).not.toHaveBeenCalled();
    });

    it('asks for no frame when none was asked for yet', async () => {
      const rerun = invokeChanging();
      value = false;
      rerun();
      await Promise.resolve();
      expect(frames.size).toBe(0);
    });

    it('moves focus once when the value is true again', async () => {
      const focusSpy = vi.spyOn(el, 'focus');
      const rerun = invokeChanging();
      await Promise.resolve();
      value = false;
      rerun();
      value = true;
      rerun();
      await Promise.resolve();
      expect(frames.size).toBe(1);
      await flushFrame();
      expect(focusSpy).toHaveBeenCalledTimes(1);
    });
  });

  // A background tab runs no frames, so a frame that waits there keeps a removed element in memory until the tab is shown again.
  describe('an element that is removed', () => {
    it('is not focused when it goes before the frame', async () => {
      const focusSpy = vi.spyOn(el, 'focus');
      const { ctx } = invokeDirective('isActive', true);
      await Promise.resolve();
      expect(frames.size).toBe(1);
      remove(ctx);
      expect(frames.size).toBe(0);
      await flushFrame();
      expect(focusSpy).not.toHaveBeenCalled();
    });

    it('asks for no frame when it goes before the frame is asked for', async () => {
      const { ctx } = invokeDirective('isActive', true);
      remove(ctx);
      await Promise.resolve();
      expect(frames.size).toBe(0);
    });
  });

  it('does not call el.focus() when evaluated value is false', async () => {
    const focusSpy = vi.spyOn(el, 'focus');
    invokeDirective('isActive', false);
    await flushFrame();
    expect(focusSpy).not.toHaveBeenCalled();
  });

  it('does not call el.focus() when evaluated value is null', async () => {
    const focusSpy = vi.spyOn(el, 'focus');
    invokeDirective('isActive', null);
    await flushFrame();
    expect(focusSpy).not.toHaveBeenCalled();
  });

  it('does not call el.focus() when evaluated value is 0', async () => {
    const focusSpy = vi.spyOn(el, 'focus');
    invokeDirective('isActive', 0);
    await flushFrame();
    expect(focusSpy).not.toHaveBeenCalled();
  });

  it('calls el.focus() when evaluated value is a truthy non-boolean', async () => {
    const focusSpy = vi.spyOn(el, 'focus');
    invokeDirective('isActive', 1);
    await flushFrame();
    expect(focusSpy).toHaveBeenCalledTimes(1);
  });
});
