import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@floating-ui/dom', () => ({
  computePosition: vi.fn().mockResolvedValue({
    x: 10,
    y: 20,
    placement: 'top',
    middlewareData: { arrow: { x: 5, y: undefined } },
  }),
  flip: vi.fn(),
  offset: vi.fn(),
  shift: vi.fn(),
  size: vi.fn(),
  arrow: vi.fn(),
}));

import { arrow, computePosition, size } from '@floating-ui/dom';
import tooltipPlugin from '../../src/components/tooltip.js';
import { createMockAlpine, mountDirective } from '../test-utils.js';

describe('h-tooltip-trigger', () => {
  it('initializes _h_tooltip reactive state', () => {
    const el = document.createElement('button');
    mountDirective(tooltipPlugin, 'h-tooltip-trigger', el);
    expect(el._h_tooltip).toBeDefined();
    expect(el._h_tooltip.shown).toBe(false);
    expect(el._h_tooltip.controls).toMatch(/^htp/);
  });

  it('sets aria-describedby to controls value', () => {
    const el = document.createElement('button');
    mountDirective(tooltipPlugin, 'h-tooltip-trigger', el);
    expect(el.getAttribute('aria-describedby')).toBe(el._h_tooltip.controls);
  });

  it("follows the tooltip's id in aria-describedby", () => {
    const el = document.createElement('button');
    mountDirective(tooltipPlugin, 'h-tooltip-trigger', el);
    el._h_tooltip.controls = 'own';
    expect(el.getAttribute('aria-describedby')).toBe('own');
  });

  it('assigns existing id to _h_tooltip.id', () => {
    const el = document.createElement('button');
    el.setAttribute('id', 'my-trigger');
    mountDirective(tooltipPlugin, 'h-tooltip-trigger', el);
    expect(el._h_tooltip.id).toBe('my-trigger');
  });

  it('generates id if not present', () => {
    const el = document.createElement('button');
    mountDirective(tooltipPlugin, 'h-tooltip-trigger', el);
    expect(el._h_tooltip.id).toMatch(/^htt/);
    expect(el.getAttribute('id')).toBe(el._h_tooltip.id);
  });

  it('calls cleanup', () => {
    const el = document.createElement('button');
    const { ctx } = mountDirective(tooltipPlugin, 'h-tooltip-trigger', el);
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  it('dismisses on Escape while shown', () => {
    const el = document.createElement('button');
    mountDirective(tooltipPlugin, 'h-tooltip-trigger', el);
    el.dispatchEvent(new Event('focus'));
    expect(el._h_tooltip.shown).toBe(true);
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(el._h_tooltip.shown).toBe(false);
  });

  it('ignores other keys and only listens for keydown while shown', () => {
    const el = document.createElement('button');
    mountDirective(tooltipPlugin, 'h-tooltip-trigger', el);
    // While hidden, Escape does nothing (no keydown listener attached yet).
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(el._h_tooltip.shown).toBe(false);
    // While shown, non-Escape keys leave it open.
    el.dispatchEvent(new Event('pointerenter'));
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(el._h_tooltip.shown).toBe(true);
  });
});

describe('h-tooltip-trigger.truncated', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // The trigger is 100px wide with 8px padding and a 1px border on each side,
  // so its text has an 82px content box. textWidth is the width of its text.
  function mountTrigger(textWidth, modifiers = ['truncated']) {
    const el = document.createElement('span');
    el.style.padding = '0 8px';
    el.style.border = '1px solid';
    document.body.appendChild(el);
    el.getBoundingClientRect = () => ({ width: 100 });
    vi.spyOn(Range.prototype, 'getBoundingClientRect').mockReturnValue({ width: textWidth });
    mountDirective(tooltipPlugin, 'h-tooltip-trigger', el, { modifiers });
    return el;
  }

  it('sets no aria-describedby', () => {
    const el = mountTrigger(200);
    expect(el.hasAttribute('aria-describedby')).toBe(false);
  });

  it('keeps an aria-describedby the author set', () => {
    const el = document.createElement('span');
    el.setAttribute('aria-describedby', 'own-description');
    mountDirective(tooltipPlugin, 'h-tooltip-trigger', el, { modifiers: ['truncated'] });
    expect(el.getAttribute('aria-describedby')).toBe('own-description');
  });

  it('stays hidden on hover and focus while the text fits exactly', () => {
    const el = mountTrigger(82);
    el.dispatchEvent(new Event('pointerenter'));
    expect(el._h_tooltip.shown).toBe(false);
    el.dispatchEvent(new Event('focus'));
    expect(el._h_tooltip.shown).toBe(false);
  });

  it('shows on hover and on focus while the text is cut off by less than a pixel', () => {
    const el = mountTrigger(82.5);
    el.dispatchEvent(new Event('pointerenter'));
    expect(el._h_tooltip.shown).toBe(true);
    el.dispatchEvent(new Event('pointerleave'));
    expect(el._h_tooltip.shown).toBe(false);
    el.dispatchEvent(new Event('focus'));
    expect(el._h_tooltip.shown).toBe(true);
  });

  it('counts text that reaches into the padding as cut off', () => {
    const el = mountTrigger(90);
    el.dispatchEvent(new Event('pointerenter'));
    expect(el._h_tooltip.shown).toBe(true);
  });

  it('shows without the modifier whatever the text measures', () => {
    const el = mountTrigger(10, []);
    el.dispatchEvent(new Event('pointerenter'));
    expect(el._h_tooltip.shown).toBe(true);
  });
});

describe('h-tooltip', () => {
  function createTooltipSetup() {
    const container = document.createElement('div');
    const trigger = document.createElement('button');
    trigger._h_tooltip = {
      id: 'trigger-id',
      controls: 'htp-test-id',
      shown: false,
    };
    const tooltipEl = document.createElement('div');
    container.appendChild(trigger);
    container.appendChild(tooltipEl);
    document.body.appendChild(container);
    return { container, trigger, tooltipEl };
  }

  it('applies base classes', () => {
    const { tooltipEl } = createTooltipSetup();
    mountDirective(tooltipPlugin, 'h-tooltip', tooltipEl, { original: 'x-h-tooltip' });
    expect(tooltipEl.classList.contains('absolute')).toBe(true);
    expect(tooltipEl.classList.contains('bg-foreground')).toBe(true);
    expect(tooltipEl.classList.contains('text-background')).toBe(true);
    expect(tooltipEl.classList.contains('z-50')).toBe(true);
    expect(tooltipEl.classList.contains('rounded-md')).toBe(true);
    expect(tooltipEl.classList.contains('text-xs')).toBe(true);
    expect(tooltipEl.classList.contains('w-max')).toBe(true);
    expect(tooltipEl.classList.contains('whitespace-normal')).toBe(true);
    expect(tooltipEl.classList.contains('text-balance')).toBe(false);
  });

  it('keeps a whitespace- class the author set', () => {
    const { tooltipEl } = createTooltipSetup();
    tooltipEl.classList.add('whitespace-pre-line');
    mountDirective(tooltipPlugin, 'h-tooltip', tooltipEl, { original: 'x-h-tooltip' });
    expect(tooltipEl.classList.contains('whitespace-pre-line')).toBe(true);
    expect(tooltipEl.classList.contains('whitespace-normal')).toBe(false);
  });

  it('keeps an id written on the tooltip, and follows a bound one that changes', async () => {
    const { tooltipEl, trigger } = createTooltipSetup();
    tooltipEl.setAttribute('id', 'own');
    mountDirective(tooltipPlugin, 'h-tooltip', tooltipEl, { original: 'x-h-tooltip' });
    expect(tooltipEl.getAttribute('id')).toBe('own');
    expect(trigger._h_tooltip.controls).toBe('own');
    tooltipEl.setAttribute('id', 'bound');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(trigger._h_tooltip.controls).toBe('bound');
  });

  it('sets data-slot, role, and id attributes', () => {
    const { tooltipEl, trigger } = createTooltipSetup();
    mountDirective(tooltipPlugin, 'h-tooltip', tooltipEl, { original: 'x-h-tooltip' });
    expect(tooltipEl.getAttribute('data-slot')).toBe('tooltip');
    expect(tooltipEl.getAttribute('role')).toBe('tooltip');
    expect(tooltipEl.getAttribute('id')).toBe(trigger._h_tooltip.controls);
  });

  it('appends an arrow element marked aria-hidden', () => {
    const { tooltipEl } = createTooltipSetup();
    mountDirective(tooltipPlugin, 'h-tooltip', tooltipEl, { original: 'x-h-tooltip' });
    const arrow = tooltipEl.querySelector('span');
    expect(arrow).toBeTruthy();
    expect(arrow.classList.contains('absolute')).toBe(true);
    expect(arrow.classList.contains('bg-foreground')).toBe(true);
    expect(arrow.classList.contains('rotate-45')).toBe(true);
    expect(arrow.getAttribute('aria-hidden')).toBe('true');
  });

  it('throws if no previous tooltip trigger found', () => {
    const el = document.createElement('div');
    expect(() => mountDirective(tooltipPlugin, 'h-tooltip', el, { original: 'x-h-tooltip' })).toThrow();
  });

  it('calls cleanup', () => {
    const { tooltipEl } = createTooltipSetup();
    const { ctx } = mountDirective(tooltipPlugin, 'h-tooltip', tooltipEl, { original: 'x-h-tooltip' });
    expect(ctx.cleanup).toHaveBeenCalled();
  });
});

describe('h-tooltip show and hide', () => {
  function mountReactiveTooltip() {
    const container = document.createElement('div');
    const trigger = document.createElement('button');
    trigger._h_tooltip = createMockAlpine().reactive({
      id: 'trigger-id',
      controls: 'htp-test-id',
      shown: false,
    });
    const tooltipEl = document.createElement('div');
    container.appendChild(trigger);
    container.appendChild(tooltipEl);
    document.body.appendChild(container);
    mountDirective(tooltipPlugin, 'h-tooltip', tooltipEl, { original: 'x-h-tooltip' });
    return { trigger, tooltipEl };
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it('caps its width at 20rem and the width in view, 4px from each edge', () => {
    size.mockClear();
    const { trigger } = mountReactiveTooltip();
    trigger._h_tooltip.shown = true;
    expect(size).toHaveBeenCalledTimes(1);
    const { padding, apply } = size.mock.calls[0][0];
    expect(padding).toBe(4);
    const floating = { style: {} };
    apply({ availableWidth: 300, elements: { floating } });
    expect(floating.style.maxWidth).toBe('min(20rem, 300px)');
    apply({ availableWidth: -8, elements: { floating } });
    expect(floating.style.maxWidth).toBe('min(20rem, 0px)');
  });

  it('keeps the arrow clear of the rounded corners', () => {
    arrow.mockClear();
    const { trigger, tooltipEl } = mountReactiveTooltip();
    tooltipEl.style.borderBottomLeftRadius = '8px';
    const arrowEl = tooltipEl.querySelector('span');
    Object.defineProperty(arrowEl, 'offsetWidth', { value: 10 });
    trigger._h_tooltip.shown = true;
    const options = arrow.mock.calls.at(-1)[0];
    expect(options.element).toBe(arrowEl);
    // The corner radius plus the overhang of the 10px square turned 45 degrees.
    expect(options.padding).toBeCloseTo(8 + (10 * (Math.SQRT2 - 1)) / 2);
  });

  it('hides the arrow while it cannot point at the trigger', async () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    const positioned = (centerOffset) => ({ x: 0, y: 0, placement: 'top', middlewareData: { arrow: { x: 0, centerOffset } } });
    const { trigger, tooltipEl } = mountReactiveTooltip();
    trigger.getBoundingClientRect = () => ({ width: 20 });
    const arrowEl = tooltipEl.querySelector('span');

    computePosition.mockResolvedValueOnce(positioned(30));
    trigger._h_tooltip.shown = true;
    await flush();
    expect(arrowEl.hidden).toBe(true);

    trigger._h_tooltip.shown = false;
    let hiddenWhenMeasured;
    arrow.mockImplementationOnce(({ element }) => {
      hiddenWhenMeasured = element.hidden;
    });
    computePosition.mockResolvedValueOnce(positioned(5));
    trigger._h_tooltip.shown = true;
    expect(hiddenWhenMeasured).toBe(false);
    await flush();
    expect(arrowEl.hidden).toBe(false);
  });

  it('stops intercepting pointer events the moment the hide starts', () => {
    const { trigger, tooltipEl } = mountReactiveTooltip();
    trigger._h_tooltip.shown = true;
    expect(tooltipEl.classList.contains('hidden')).toBe(false);
    expect(tooltipEl.classList.contains('pointer-events-none')).toBe(false);
    trigger._h_tooltip.shown = false;
    expect(tooltipEl.classList.contains('pointer-events-none')).toBe(true);
    expect(tooltipEl.classList.contains('hidden')).toBe(false);
    tooltipEl.dispatchEvent(new Event('transitionend'));
    expect(tooltipEl.classList.contains('hidden')).toBe(true);
  });

  it('hides via the fallback timer when transitionend never fires', () => {
    vi.useFakeTimers();
    const { trigger, tooltipEl } = mountReactiveTooltip();
    trigger._h_tooltip.shown = true;
    trigger._h_tooltip.shown = false;
    expect(tooltipEl.classList.contains('hidden')).toBe(false);
    vi.advanceTimersByTime(250);
    expect(tooltipEl.classList.contains('hidden')).toBe(true);
  });

  // A transitionend from the abandoned hide used to pass the old opacity-0
  // class guard and wedge the reshown tooltip hidden.
  it('ignores a late transitionend when reshown mid-fade', () => {
    const { trigger, tooltipEl } = mountReactiveTooltip();
    trigger._h_tooltip.shown = true;
    trigger._h_tooltip.shown = false;
    trigger._h_tooltip.shown = true;
    expect(tooltipEl.classList.contains('pointer-events-none')).toBe(false);
    tooltipEl.dispatchEvent(new Event('transitionend'));
    expect(tooltipEl.classList.contains('hidden')).toBe(false);
  });
});
