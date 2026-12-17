import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@floating-ui/dom', () => ({
  // Places once at the start, as the real one does, and returns what stops it.
  autoUpdate: vi.fn((reference, floating, update) => {
    update();
    return vi.fn();
  }),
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

import { arrow, autoUpdate, computePosition, size } from '@floating-ui/dom';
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
  // What a Range reports for each node it holds: a rect per line of a text node, or the box of an element such as an icon.
  const rects = new Map();
  // The line clamp of each element, since happy-dom computes no `-webkit-line-clamp`.
  const clamps = new WeakMap();

  beforeEach(() => {
    vi.spyOn(Range.prototype, 'getClientRects').mockImplementation(function () {
      return [...rects].filter(([node]) => this.intersectsNode(node)).flatMap(([, list]) => list);
    });
    const computed = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
      const style = computed(el);
      const getPropertyValue = (name) => (name === '-webkit-line-clamp' ? (clamps.get(el) ?? 'none') : style.getPropertyValue(name));
      return new Proxy(style, { get: (target, key) => (key === 'getPropertyValue' ? getPropertyValue : target[key]) });
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    rects.clear();
    document.body.replaceChildren();
  });

  const rect = (left, top, width, height = 20) => ({ left, top, width, height, right: left + width, bottom: top + height });

  // Appends a text node to `parent` that is laid out as the given rects, one per line.
  function text(parent, ...lines) {
    rects.set(parent.appendChild(document.createTextNode('text')), lines);
  }

  // Lays `el` out as a box `width` by `height` from border to border. `inset` is the padding plus the border
  // on each side, and `border` is the border's share of it. The box holds `lines` lines of text, each `content` wide.
  // A line takes `leading` of the height, and its rect is `glyph` high and centered on the line.
  function box(el, { width, height = 20, content, inset = 0, border = inset ? 1 : 0, overflow = 'hidden', clamp, lines = 1, leading = 20, glyph = leading }) {
    el.style.overflowX = overflow;
    el.style.paddingLeft = el.style.paddingRight = el.style.paddingBottom = `${inset - border}px`;
    el.style.borderLeftWidth = el.style.borderRightWidth = el.style.borderBottomWidth = `${border}px`;
    if (clamp) clamps.set(el, clamp);
    Object.defineProperty(el, 'clientWidth', { value: width, configurable: true });
    Object.defineProperty(el, 'offsetWidth', { value: width, configurable: true });
    el.getBoundingClientRect = () => rect(0, 0, width, height);
    if (content) {
      text(el, ...Array.from({ length: lines }, (_, line) => rect(inset, inset + line * leading - (glyph - leading) / 2, content, glyph)));
    }
    return el;
  }

  // Visually hidden text, as the `sr-only` class gives: a one pixel box that clips a text which is not wrapped.
  // The text starts at `left`, where the text before it ends, and reaches far past the box around it.
  function srOnly(left) {
    const el = box(document.createElement('span'), { width: 1 });
    text(el, rect(left, 0, 240));
    return el;
  }

  function mount(el, modifiers = ['truncated']) {
    document.body.appendChild(el);
    mountDirective(tooltipPlugin, 'h-tooltip-trigger', el, { modifiers, original: 'x-h-tooltip-trigger.truncated' });
    return el;
  }

  // A trigger that clips its own text, as one with the `truncate` class does.
  function mountTrigger(layout, modifiers) {
    return mount(box(document.createElement('span'), layout), modifiers);
  }

  // A button that holds a label and whatever `build` adds to it. The button
  // itself does not clip, its 200px box has 16px of padding and border on each side.
  function mountButton(labelLayout, build = () => {}) {
    const button = box(document.createElement('button'), { width: 200, inset: 16, overflow: 'visible' });
    const label = box(document.createElement('span'), labelLayout);
    button.appendChild(label);
    build(button);
    return mount(button);
  }

  function hoverShows(el) {
    el.dispatchEvent(new Event('pointerenter'));
    return el._h_tooltip.shown;
  }

  it('sets no aria-describedby', () => {
    const el = mountTrigger({ width: 100, content: 200 });
    expect(el.hasAttribute('aria-describedby')).toBe(false);
  });

  it('keeps an aria-describedby the user set', () => {
    const el = document.createElement('span');
    el.setAttribute('aria-describedby', 'own-description');
    mountDirective(tooltipPlugin, 'h-tooltip-trigger', el, { modifiers: ['truncated'] });
    expect(el.getAttribute('aria-describedby')).toBe('own-description');
  });

  it('stays hidden on hover and focus while the text fits exactly', () => {
    const el = mountTrigger({ width: 100, content: 100 });
    expect(hoverShows(el)).toBe(false);
    el.dispatchEvent(new Event('focus'));
    expect(el._h_tooltip.shown).toBe(false);
  });

  // On a zoomed page, Chromium measures a text that fits exactly as 0.00002px wider than its box.
  it('stays hidden while the text measures a rounding error wider than its box', () => {
    expect(hoverShows(mountTrigger({ width: 100, content: 100.00002 }))).toBe(false);
  });

  it('shows on hover and on focus while the text is cut off by less than a pixel', () => {
    const el = mountTrigger({ width: 100, content: 100.25 });
    expect(hoverShows(el)).toBe(true);
    el.dispatchEvent(new Event('pointerleave'));
    expect(el._h_tooltip.shown).toBe(false);
    el.dispatchEvent(new Event('focus'));
    expect(el._h_tooltip.shown).toBe(true);
  });

  // Browsers round padding and borders for layout and report them unrounded,
  // so a padded box that fits can measure a fraction of a pixel too narrow.
  it('needs more than a pixel of cut text in a box with padding or borders', () => {
    expect(hoverShows(mountTrigger({ width: 100, content: 82.5, inset: 9 }))).toBe(false);
    expect(hoverShows(mountTrigger({ width: 100, content: 83, inset: 9 }))).toBe(false);
    expect(hoverShows(mountTrigger({ width: 100, content: 83.5, inset: 9 }))).toBe(true);
  });

  it('counts text that reaches into the padding as cut off', () => {
    expect(hoverShows(mountTrigger({ width: 100, content: 90, inset: 9 }))).toBe(true);
  });

  it('does not count content that overflows a box that does not clip', () => {
    expect(hoverShows(mountTrigger({ width: 100, content: 200, overflow: 'visible' }))).toBe(false);
  });

  it('shows for a label cut inside the trigger', () => {
    expect(hoverShows(mountButton({ width: 168, content: 240 }))).toBe(true);
    expect(hoverShows(mountButton({ width: 168, content: 168 }))).toBe(false);
  });

  // The cut label ends where the icon begins, so everything in the button
  // together is exactly as wide as the button's content box.
  it('shows for a label cut by less than the width of the icon after it', () => {
    const button = mountButton({ width: 144, content: 150 }, (el) => {
      el.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg'));
    });
    expect(hoverShows(button)).toBe(true);
  });

  it('does not count visually hidden text, which is clipped to one pixel', () => {
    const button = mountButton({ width: 120, content: 120 }, (el) => {
      el.appendChild(box(document.createElement('span'), { width: 1, content: 240 }));
    });
    expect(hoverShows(button)).toBe(false);
  });

  it('does not count an svg whose shapes reach past its box', () => {
    const button = mountButton({ width: 120, content: 120 }, (el) => {
      el.appendChild(box(document.createElementNS('http://www.w3.org/2000/svg', 'svg'), { width: 16, content: 17 }));
    });
    expect(hoverShows(button)).toBe(false);
  });

  // A Range over the element reports the hidden text at its full size, although its own one pixel box clips it.
  it('does not count visually hidden text inside the element that cuts', () => {
    const el = mountTrigger({ width: 100, content: 80 });
    el.appendChild(srOnly(80));
    expect(hoverShows(el)).toBe(false);
  });

  it('shows for text cut before or after visually hidden text', () => {
    const before = mountTrigger({ width: 100, content: 150 });
    before.appendChild(srOnly(150));
    expect(hoverShows(before)).toBe(true);

    const after = mountTrigger({ width: 100, content: 40 });
    after.appendChild(srOnly(40));
    text(after, rect(40, 0, 100));
    expect(hoverShows(after)).toBe(true);
  });

  it('leaves out all of a visually hidden text that holds another one', () => {
    const el = mountTrigger({ width: 100, content: 80 });
    const outer = el.appendChild(srOnly(80));
    outer.appendChild(srOnly(80));
    text(outer, rect(80, 0, 240));
    expect(hoverShows(el)).toBe(false);
  });

  it('stays hidden for an element that holds nothing but visually hidden text', () => {
    const el = mountTrigger({ width: 100 });
    el.appendChild(srOnly(0));
    expect(hoverShows(el)).toBe(false);
  });

  // The label is cut by less than the width of the icon before it, so the text alone is narrower than the box.
  it('counts an icon inside the element that cuts', () => {
    const el = mountTrigger({ width: 100 });
    rects.set(el.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg')), [rect(0, 2, 16, 16)]);
    text(el, rect(20, 0, 84));
    expect(hoverShows(el)).toBe(true);
  });

  it('counts a clipping element inside that is wider than the box', () => {
    const el = mountTrigger({ width: 100 });
    el.appendChild(box(document.createElement('span'), { width: 150, content: 150 }));
    expect(hoverShows(el)).toBe(true);
  });

  // An element with `display: contents` has no box, so its offset width is 0.
  it('counts the text of an element inside that has no box of its own', () => {
    const el = mountTrigger({ width: 100 });
    el.appendChild(box(document.createElement('span'), { width: 0, content: 150, overflow: 'visible' }));
    expect(hoverShows(el)).toBe(true);
  });

  it('does not count a rect without a width, as a line break has', () => {
    const el = mountTrigger({ width: 100, content: 80 });
    text(el, rect(300, 0, 0));
    expect(hoverShows(el)).toBe(false);
  });

  it('shows for a line clamp that hides a line and stays hidden while every line fits', () => {
    expect(hoverShows(mountTrigger({ width: 100, height: 40, content: 100, lines: 3, clamp: '2' }))).toBe(true);
    expect(hoverShows(mountTrigger({ width: 100, height: 40, content: 100, lines: 2, clamp: '2' }))).toBe(false);
    expect(hoverShows(mountTrigger({ width: 100, height: 20, content: 100, lines: 2, clamp: '1' }))).toBe(true);
  });

  // With a line height of 1 the glyphs are higher than their line: the last line that fits
  // ends below the box, and the first hidden line starts above the box's lower edge.
  it('tells a hidden line from one that fits by its middle', () => {
    const tight = { width: 100, height: 28, content: 100, clamp: '2', leading: 14, glyph: 18 };
    expect(hoverShows(mountTrigger({ ...tight, lines: 2 }))).toBe(false);
    expect(hoverShows(mountTrigger({ ...tight, lines: 3 }))).toBe(true);
  });

  // The first hidden line lies in the lower padding and border of the box.
  it('counts a line in the lower padding or border of a line clamp as hidden', () => {
    expect(hoverShows(mountTrigger({ width: 100, height: 72, content: 60, inset: 16, lines: 3, clamp: '2' }))).toBe(true);
    expect(hoverShows(mountTrigger({ width: 100, height: 72, content: 60, inset: 16, border: 12, lines: 3, clamp: '2' }))).toBe(true);
    expect(hoverShows(mountTrigger({ width: 100, height: 72, content: 60, inset: 16, lines: 2, clamp: '2' }))).toBe(false);
  });

  it('does not count lines below a box that has no line clamp', () => {
    expect(hoverShows(mountTrigger({ width: 100, height: 40, content: 100, lines: 3 }))).toBe(false);
    expect(hoverShows(mountTrigger({ width: 100, height: 40, content: 100, lines: 3, clamp: 'none' }))).toBe(false);
  });

  it('shows without the modifier whatever the text measures', () => {
    expect(hoverShows(mountTrigger({ width: 100, content: 10 }, []))).toBe(true);
  });

  it.each(['input', 'textarea', 'select'])('throws on an %s', (tag) => {
    const el = document.createElement(tag);
    expect(() => mountDirective(tooltipPlugin, 'h-tooltip-trigger', el, { modifiers: ['truncated'], original: 'x-h-tooltip-trigger.truncated' })).toThrow(
      'x-h-tooltip-trigger.truncated cannot be used on an input, textarea or select element'
    );
    expect(() => mountDirective(tooltipPlugin, 'h-tooltip-trigger', document.createElement(tag), { original: 'x-h-tooltip-trigger' })).not.toThrow();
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
    expect(tooltipEl.classList.contains('fixed')).toBe(true);
    expect(tooltipEl.classList.contains('absolute')).toBe(false);
    expect(tooltipEl.classList.contains('bg-foreground')).toBe(true);
    expect(tooltipEl.classList.contains('text-background')).toBe(true);
    expect(tooltipEl.classList.contains('z-50')).toBe(true);
    expect(tooltipEl.classList.contains('rounded-md')).toBe(true);
    expect(tooltipEl.classList.contains('text-xs')).toBe(true);
    expect(tooltipEl.classList.contains('w-max')).toBe(true);
    expect(tooltipEl.classList.contains('max-w-xs')).toBe(true);
    expect(tooltipEl.classList.contains('wrap-break-word')).toBe(true);
    expect(tooltipEl.classList.contains('whitespace-normal')).toBe(true);
    expect(tooltipEl.classList.contains('text-balance')).toBe(false);
  });

  it('keeps a max-w- class the user set', () => {
    const { tooltipEl } = createTooltipSetup();
    tooltipEl.classList.add('max-w-3xs');
    mountDirective(tooltipPlugin, 'h-tooltip', tooltipEl, { original: 'x-h-tooltip' });
    expect(tooltipEl.classList.contains('max-w-3xs')).toBe(true);
    expect(tooltipEl.classList.contains('max-w-xs')).toBe(false);
  });

  it('keeps a whitespace- class the user set', () => {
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
    const { ctx } = mountDirective(tooltipPlugin, 'h-tooltip', tooltipEl, { original: 'x-h-tooltip' });
    return { trigger, tooltipEl, ctx };
  }

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  // The size step of a shown tooltip, with `limit` as the max-width its class computes to.
  function sizeStep(limit) {
    size.mockClear();
    const { trigger, tooltipEl } = mountReactiveTooltip();
    trigger._h_tooltip.shown = true;
    expect(size).toHaveBeenCalledTimes(1);
    const { padding, apply } = size.mock.calls[0][0];
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => ({ maxWidth: el.style.maxWidth || limit }));
    return { padding, tooltipEl, fit: (availableWidth) => apply({ availableWidth, elements: { floating: tooltipEl } }) };
  }

  it('keeps 4px from each edge of the width in view', () => {
    expect(sizeStep('320px').padding).toBe(4);
  });

  it('leaves the limit to its max-w- class while that fits the width in view', () => {
    const { tooltipEl, fit } = sizeStep('320px');
    fit(600);
    expect(tooltipEl.style.maxWidth).toBe('');
    fit(320);
    expect(tooltipEl.style.maxWidth).toBe('');
  });

  it('narrows to the width in view where its max-w- class is wider, and widens again', () => {
    const { tooltipEl, fit } = sizeStep('320px');
    fit(300);
    expect(tooltipEl.style.maxWidth).toBe('300px');
    fit(-8);
    expect(tooltipEl.style.maxWidth).toBe('0px');
    fit(600);
    expect(tooltipEl.style.maxWidth).toBe('');
  });

  it.each(['none', '100%'])('limits a max-width of %s to the width in view', (limit) => {
    const { tooltipEl, fit } = sizeStep(limit);
    fit(600);
    expect(tooltipEl.style.maxWidth).toBe('600px');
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

  it('is placed with the fixed strategy', () => {
    computePosition.mockClear();
    const { trigger, tooltipEl } = mountReactiveTooltip();
    trigger._h_tooltip.shown = true;
    const [reference, floating, options] = computePosition.mock.calls.at(-1);
    expect(reference).toBe(trigger);
    expect(floating).toBe(tooltipEl);
    expect(options.strategy).toBe('fixed');
  });

  it('is open from the moment it shows until it is hidden, the fade included', () => {
    const { trigger, tooltipEl } = mountReactiveTooltip();
    expect(tooltipEl.getAttribute('data-state')).toBe('closed');
    trigger._h_tooltip.shown = true;
    expect(tooltipEl.getAttribute('data-state')).toBe('open');
    trigger._h_tooltip.shown = false;
    expect(tooltipEl.classList.contains('hidden')).toBe(false);
    expect(tooltipEl.getAttribute('data-state')).toBe('open');
    tooltipEl.dispatchEvent(new Event('transitionend'));
    expect(tooltipEl.classList.contains('hidden')).toBe(true);
    expect(tooltipEl.getAttribute('data-state')).toBe('closed');
  });

  it('is closed at once where motion is reduced', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true });
    const { trigger, tooltipEl } = mountReactiveTooltip();
    trigger._h_tooltip.shown = true;
    expect(tooltipEl.getAttribute('data-state')).toBe('open');
    trigger._h_tooltip.shown = false;
    expect(tooltipEl.classList.contains('hidden')).toBe(true);
    expect(tooltipEl.getAttribute('data-state')).toBe('closed');
  });

  it('follows its trigger while it shows, and stops when it hides', () => {
    autoUpdate.mockClear();
    const { trigger, tooltipEl } = mountReactiveTooltip();
    expect(autoUpdate).not.toHaveBeenCalled();
    trigger._h_tooltip.shown = true;
    expect(autoUpdate).toHaveBeenCalledTimes(1);
    const [reference, floating, , options] = autoUpdate.mock.calls[0];
    expect(reference).toBe(trigger);
    expect(floating).toBe(tooltipEl);
    // A placement inside a ResizeObserver would write the width limit there.
    expect(options).toEqual({ elementResize: false });
    const stop = autoUpdate.mock.results[0].value;
    expect(stop).not.toHaveBeenCalled();
    trigger._h_tooltip.shown = false;
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it('stops following its trigger when it is removed while it shows', () => {
    autoUpdate.mockClear();
    const { trigger, ctx } = mountReactiveTooltip();
    trigger._h_tooltip.shown = true;
    const stop = autoUpdate.mock.results[0].value;
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    expect(stop).toHaveBeenCalledTimes(1);
  });

  // An ancestor that is still scaling in holds a fixed tooltip in its own box.
  function mountInSettlingAncestor() {
    const mounted = mountReactiveTooltip();
    let finish;
    const finished = new Promise((resolve) => (finish = resolve));
    mounted.tooltipEl.parentElement.getAnimations = () => [{ finished }];
    computePosition.mockClear();
    const settle = async () => {
      finish();
      await new Promise((resolve) => setTimeout(resolve, 0));
    };
    return { ...mounted, settle };
  }

  it('is placed again once an ancestor has finished its transition', async () => {
    const { trigger, settle } = mountInSettlingAncestor();
    trigger._h_tooltip.shown = true;
    expect(computePosition).toHaveBeenCalledTimes(1);
    await settle();
    expect(computePosition).toHaveBeenCalledTimes(2);
  });

  it('is not placed again when it was hidden before the ancestor finished', async () => {
    const { trigger, settle } = mountInSettlingAncestor();
    trigger._h_tooltip.shown = true;
    trigger._h_tooltip.shown = false;
    await settle();
    expect(computePosition).toHaveBeenCalledTimes(1);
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
