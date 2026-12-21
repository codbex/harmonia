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
    middlewareData: { arrow: { x: 5, y: undefined }, hide: { referenceHidden: false } },
  }),
  flip: vi.fn(),
  hide: vi.fn(),
  offset: vi.fn(),
  shift: vi.fn(),
  size: vi.fn(),
  arrow: vi.fn(),
}));

import { arrow, autoUpdate, computePosition, size } from '@floating-ui/dom';
import tooltipPlugin from '../../src/components/tooltip.js';
import { cleanupMounted, createMockAlpine, mountDirective } from '../test-utils.js';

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

  // Nothing refers to the trigger by its id, so writing one on every trigger would only cost time.
  it('writes no id on the trigger, and keeps one the page set', () => {
    const el = document.createElement('button');
    mountDirective(tooltipPlugin, 'h-tooltip-trigger', el);
    expect(el.hasAttribute('id')).toBe(false);
    const named = document.createElement('button');
    named.id = 'my-trigger';
    mountDirective(tooltipPlugin, 'h-tooltip-trigger', named);
    expect(named.id).toBe('my-trigger');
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
  // The resize observers the triggers created. happy-dom's own never reports, so each keeps what it watches for `render`.
  let observers;

  beforeEach(() => {
    observers = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback) {
          this.callback = callback;
          this.targets = new Set();
          this.observations = 0;
          observers.push(this);
        }
        observe(node) {
          this.targets.add(node);
          this.observations++;
        }
        disconnect() {
          this.targets.clear();
        }
      }
    );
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
    cleanupMounted();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete document.fonts;
    rects.clear();
    document.body.replaceChildren();
  });

  // What a browser does at the rendering after a box was observed or has changed: the observer that watches `el` reports.
  function render(el) {
    for (const observer of observers) {
      if (observer.targets.has(el)) observer.callback();
    }
  }

  // Mutation observers report after the task that made the change.
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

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

  // The browser updates every range it has created whenever nodes are removed, until garbage collection frees the range,
  // so a new range per measurement slowed down pages that remove many triggers.
  it('measures every trigger with the same two ranges', () => {
    const selectNodeContents = vi.spyOn(Range.prototype, 'selectNodeContents');
    const setEndBefore = vi.spyOn(Range.prototype, 'setEndBefore');
    for (let i = 0; i < 3; i++) {
      hoverShows(mountTrigger({ width: 100, content: 200 }));
      const el = box(document.createElement('span'), { width: 100 });
      text(el, rect(0, 0, 40));
      el.appendChild(srOnly(40));
      text(el, rect(41, 0, 40));
      hoverShows(mount(el));
    }
    expect(selectNodeContents.mock.contexts).toHaveLength(6);
    expect(new Set(selectNodeContents.mock.contexts).size).toBe(1);
    expect(setEndBefore.mock.contexts).toHaveLength(3);
    expect(new Set(setEndBefore.mock.contexts).size).toBe(1);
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

  describe('tab stop', () => {
    // Lays the text of a trigger out again, `content` wide.
    const resizeText = (el, content) => rects.set(el.firstChild, [rect(0, 0, content)]);

    it('makes a trigger whose text is cut off a tab stop, and leaves one whose text fits out of the tab order', () => {
      const cut = mountTrigger({ width: 100, content: 200 });
      const fits = mountTrigger({ width: 100, content: 80 });
      // Nothing is measured before the first rendering.
      expect(cut.hasAttribute('tabindex')).toBe(false);
      render(cut);
      render(fits);
      expect(cut.getAttribute('tabindex')).toBe('0');
      expect(fits.hasAttribute('tabindex')).toBe(false);
    });

    // The wait lets the mutation observer report. The stop written by the trigger must not count as one the user wrote.
    it('takes the stop away once the text fits, and gives it back once it is cut off again', async () => {
      const el = mountTrigger({ width: 100, content: 200 });
      render(el);
      await flush();
      resizeText(el, 80);
      render(el);
      expect(el.hasAttribute('tabindex')).toBe(false);
      await flush();
      resizeText(el, 200);
      render(el);
      expect(el.getAttribute('tabindex')).toBe('0');
    });

    // Without a tabindex the trigger could no longer hold focus, and the browser would drop it to the page.
    it('keeps the stop while the trigger has focus, and takes it away when focus leaves', () => {
      const el = mountTrigger({ width: 100, content: 200 });
      render(el);
      el.focus();
      resizeText(el, 80);
      render(el);
      expect(el.getAttribute('tabindex')).toBe('0');
      expect(document.activeElement).toBe(el);
      el.blur();
      expect(el.hasAttribute('tabindex')).toBe(false);
    });

    it('keeps the stop of a trigger that has focus inside a shadow root', () => {
      const host = document.body.appendChild(document.createElement('div'));
      const el = host.attachShadow({ mode: 'open' }).appendChild(box(document.createElement('span'), { width: 100, content: 200 }));
      mountDirective(tooltipPlugin, 'h-tooltip-trigger', el, { modifiers: ['truncated'] });
      render(el);
      el.focus();
      expect(document.activeElement).toBe(host);
      resizeText(el, 80);
      render(el);
      expect(el.getAttribute('tabindex')).toBe('0');
    });

    // Browsers report the page as the active element during a blur event. The stop does not depend on that reading.
    it('takes the stop away on blur, also where the trigger still reads as the active element during the event', () => {
      const el = mountTrigger({ width: 100, content: 200 });
      render(el);
      el.focus();
      resizeText(el, 80);
      el.dispatchEvent(new Event('blur'));
      expect(document.activeElement).toBe(el);
      expect(el.hasAttribute('tabindex')).toBe(false);
    });

    it('keeps the stop on blur while the text is still cut off', () => {
      const el = mountTrigger({ width: 100, content: 200 });
      render(el);
      el.focus();
      el.blur();
      expect(el.getAttribute('tabindex')).toBe('0');
    });

    it.each(['0', '-1'])('keeps a tabindex of %s the user wrote, whether the text is cut off or fits', (value) => {
      for (const content of [200, 80]) {
        const el = box(document.createElement('span'), { width: 100, content });
        el.setAttribute('tabindex', value);
        mount(el);
        render(el);
        expect(el.getAttribute('tabindex')).toBe(value);
      }
    });

    it('keeps a tabindex the user sets later, and takes over again once it is removed', async () => {
      const el = mountTrigger({ width: 100, content: 200 });
      render(el);
      expect(el.getAttribute('tabindex')).toBe('0');

      el.setAttribute('tabindex', '-1');
      await flush();
      render(el);
      expect(el.getAttribute('tabindex')).toBe('-1');
      resizeText(el, 80);
      render(el);
      expect(el.getAttribute('tabindex')).toBe('-1');

      el.removeAttribute('tabindex');
      await flush();
      render(el);
      expect(el.hasAttribute('tabindex')).toBe(false);
      resizeText(el, 200);
      render(el);
      expect(el.getAttribute('tabindex')).toBe('0');
    });

    it('takes over once a tabindex the trigger started with is removed', async () => {
      const el = box(document.createElement('span'), { width: 100, content: 200 });
      el.setAttribute('tabindex', '-1');
      mount(el);
      render(el);
      el.removeAttribute('tabindex');
      await flush();
      render(el);
      expect(el.getAttribute('tabindex')).toBe('0');
    });

    // The user writes the value the trigger had written itself, so only the write tells them apart.
    it('keeps a tabindex of 0 the user writes over the stop of the trigger', async () => {
      const el = mountTrigger({ width: 100, content: 200 });
      render(el);
      el.setAttribute('tabindex', '0');
      await flush();
      resizeText(el, 80);
      render(el);
      expect(el.getAttribute('tabindex')).toBe('0');
    });

    it('measures again after a tabindex of the user came or went', async () => {
      const el = mountTrigger({ width: 100, content: 200 });
      render(el);
      el.setAttribute('tabindex', '-1');
      await flush();
      const [observer] = observers;
      const before = observer.observations;
      el.removeAttribute('tabindex');
      await flush();
      expect(observer.observations).toBeGreaterThan(before);
    });

    it('sets no stop on a control and does not watch it', () => {
      const button = mountButton({ width: 168, content: 240 });
      const link = box(document.createElement('a'), { width: 100, content: 200 });
      link.setAttribute('href', '#');
      mount(link);
      expect(observers).toEqual([]);
      expect(hoverShows(button)).toBe(true);
      expect(button.hasAttribute('tabindex')).toBe(false);
      expect(link.hasAttribute('tabindex')).toBe(false);
    });

    it('sets no stop without the modifier and watches nothing', () => {
      const el = mountTrigger({ width: 100, content: 200 }, []);
      expect(observers).toEqual([]);
      expect(el.hasAttribute('tabindex')).toBe(false);
    });

    // The trigger does not cut its text and keeps its size. The label inside it does, once it is given less room.
    it('watches the elements inside the trigger, and follows a label that is cut off there', () => {
      const el = box(document.createElement('div'), { width: 200, overflow: 'visible' });
      const label = el.appendChild(box(document.createElement('span'), { width: 180, content: 150 }));
      mount(el);
      expect([...observers[0].targets]).toEqual([el, label]);
      render(label);
      expect(el.hasAttribute('tabindex')).toBe(false);
      box(label, { width: 100 });
      render(label);
      expect(el.getAttribute('tabindex')).toBe('0');
    });

    // The first rendering measures every trigger anyway, so a text that `x-text` writes before it needs no measuring of its own.
    it('follows the content only once the text has been measured', async () => {
      const el = mountTrigger({ width: 100, content: 80 });
      const [observer] = observers;
      el.firstChild.data = 'written';
      await flush();
      expect(observer.observations).toBe(1);
      render(el);
      el.firstChild.data = 'changed';
      await flush();
      expect(observer.observations).toBe(2);
    });

    it('measures again after the text changed, and watches an element that was added', async () => {
      const el = mountTrigger({ width: 100, content: 80 });
      const [observer] = observers;
      render(el);
      const before = observer.observations;
      el.firstChild.data = 'longer';
      await flush();
      expect(observer.observations).toBeGreaterThan(before);
      resizeText(el, 200);
      render(el);
      expect(el.getAttribute('tabindex')).toBe('0');

      const added = el.appendChild(document.createElement('span'));
      await flush();
      expect(observer.targets.has(added)).toBe(true);
      added.remove();
      await flush();
      expect([...observer.targets]).toEqual([el]);
    });

    // A font that arrives changes the width of the text and not the box, so no observer reports it.
    describe('while fonts load', () => {
      let arrive;
      let ready;

      beforeEach(() => {
        ready = new Promise((resolve) => (arrive = resolve));
        vi.spyOn(ready, 'then');
        Object.defineProperty(document, 'fonts', { configurable: true, value: { status: 'loading', ready } });
      });

      it('measures again once the fonts have arrived', async () => {
        const el = mountTrigger({ width: 100, content: 80 });
        const [observer] = observers;
        render(el);
        expect(el.hasAttribute('tabindex')).toBe(false);
        const before = observer.observations;
        resizeText(el, 200);
        arrive();
        await flush();
        expect(observer.observations).toBeGreaterThan(before);
        render(el);
        expect(el.getAttribute('tabindex')).toBe('0');
      });

      it('waits for a load of fonts once, however often the trigger is measured', () => {
        const el = mountTrigger({ width: 100, content: 80 });
        render(el);
        render(el);
        expect(ready.then).toHaveBeenCalledTimes(1);
      });

      it('waits for the fonts on a trigger that keeps a tabindex of the user too', () => {
        const el = box(document.createElement('span'), { width: 100, content: 80 });
        el.setAttribute('tabindex', '0');
        mount(el);
        render(el);
        expect(ready.then).toHaveBeenCalledTimes(1);
      });

      it('does not wait while no font is loading', () => {
        document.fonts.status = 'loaded';
        render(mountTrigger({ width: 100, content: 80 }));
        expect(ready.then).not.toHaveBeenCalled();
      });

      it('does not watch again when the fonts arrive after the trigger was removed', async () => {
        const el = mountTrigger({ width: 100, content: 80 });
        const [observer] = observers;
        render(el);
        cleanupMounted();
        arrive();
        await flush();
        expect(observer.targets.size).toBe(0);
      });
    });

    it('stops watching and takes its stop back when the trigger is removed', async () => {
      const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
      const el = mountTrigger({ width: 100, content: 200 });
      const [observer] = observers;
      render(el);
      expect(el.getAttribute('tabindex')).toBe('0');
      const removeEventListener = vi.spyOn(el, 'removeEventListener');
      cleanupMounted();
      expect(el.hasAttribute('tabindex')).toBe(false);
      expect(observer.targets.size).toBe(0);
      expect(disconnect).toHaveBeenCalledTimes(1);
      expect(removeEventListener.mock.calls.filter(([type]) => type === 'blur')).toHaveLength(2);

      el.firstChild.data = 'changed';
      await flush();
      expect(observer.targets.size).toBe(0);
    });

    it('leaves a tabindex of the user in place when the trigger is removed', () => {
      const el = box(document.createElement('span'), { width: 100, content: 200 });
      el.setAttribute('tabindex', '0');
      mount(el);
      render(el);
      cleanupMounted();
      expect(el.getAttribute('tabindex')).toBe('0');
    });
  });

  describe('auto', () => {
    // A trigger with the `auto` modifier in `parent`. Its text reads `value` and is laid out `content` wide in a box `width` wide.
    function mountAuto({ tag = 'span', parent = document.body, width = 100, content = 200, value = 'Quarterly revenue report' } = {}) {
      const el = box(document.createElement(tag), { width, content });
      el.firstChild.data = value;
      parent.appendChild(el);
      mountDirective(tooltipPlugin, 'h-tooltip-trigger', el, { modifiers: ['truncated', 'auto'], original: 'x-h-tooltip-trigger.truncated.auto' });
      return el;
    }

    // A table of one row, whose first cell is a `tag` trigger and whose second cell is plain.
    function mountCell(tag) {
      const table = document.createElement('table');
      const row = table.createTBody().insertRow();
      document.body.appendChild(table);
      const cell = mountAuto({ tag, parent: row });
      row.insertCell();
      return { row, cell };
    }

    const leave = (el) => el.dispatchEvent(new Event('pointerleave'));

    afterEach(() => {
      vi.useRealTimers();
    });

    // The tooltip of a trigger with the `auto` modifier, wherever it was added.
    const tipOf = () => document.querySelector('[data-slot=tooltip]');

    it('adds no tooltip when it is mounted, nor on a hover while its text fits', () => {
      const el = mountAuto({ content: 80 });
      expect(el.nextSibling).toBeNull();
      expect(hoverShows(el)).toBe(false);
      expect(tipOf()).toBeNull();
    });

    it('shows its own text in a tooltip added at the end of the page while its text is cut off', () => {
      const wrapper = document.body.appendChild(document.createElement('div'));
      const el = mountAuto({ parent: wrapper });
      wrapper.appendChild(document.createElement('span'));
      expect(hoverShows(el)).toBe(true);
      const tip = document.body.lastElementChild;
      expect(tip.tagName).toBe('SPAN');
      expect(tip.getAttribute('data-slot')).toBe('tooltip');
      expect(tip.getAttribute('role')).toBe('tooltip');
      expect(tip.getAttribute('data-state')).toBe('open');
      expect(tip.id).toBe(el._h_tooltip.controls);
      expect(tip.classList.contains('fixed')).toBe(true);
      expect(tip.classList.contains('max-w-xs')).toBe(true);
      expect(tip.lastElementChild.getAttribute('aria-hidden')).toBe('true');
      expect(tip.textContent).toBe('Quarterly revenue report');
      expect(el.hasAttribute('aria-describedby')).toBe(false);
    });

    it('shows its tooltip on focus', () => {
      const el = mountAuto();
      el.dispatchEvent(new Event('focus'));
      expect(tipOf().getAttribute('data-state')).toBe('open');
    });

    it.each(['td', 'th'])('leaves the row of a %s as it is while its tooltip shows', (tag) => {
      const { row, cell } = mountCell(tag);
      expect(hoverShows(cell)).toBe(true);
      expect(document.body.lastElementChild.textContent).toBe('Quarterly revenue report');
      expect(row.children).toHaveLength(2);
    });

    it('adds its tooltip at the end of the shadow root that holds the trigger', () => {
      const shadow = document.body.appendChild(document.createElement('div')).attachShadow({ mode: 'open' });
      const el = mountAuto({ parent: shadow.appendChild(document.createElement('div')) });
      expect(hoverShows(el)).toBe(true);
      expect(shadow.lastElementChild.getAttribute('data-slot')).toBe('tooltip');
    });

    // The browser draws a modal dialog and an open popover above the page, where a tooltip at the end of the page would be covered.
    it.each([
      ['a dialog', () => document.createElement('dialog')],
      ['a popover', () => Object.assign(document.createElement('div'), { popover: 'auto' })],
    ])('adds its tooltip at the end of %s that holds the trigger', (_, create) => {
      const layer = document.body.appendChild(create());
      const el = mountAuto({ parent: layer.appendChild(document.createElement('div')) });
      expect(hoverShows(el)).toBe(true);
      expect(layer.lastElementChild.getAttribute('data-slot')).toBe('tooltip');
    });

    it('adds its tooltip at the end of the fullscreen element that holds the trigger, and at the end of the page outside it', () => {
      const full = document.body.appendChild(document.createElement('div'));
      Object.defineProperty(document, 'fullscreenElement', { value: full, configurable: true });
      try {
        const inside = mountAuto({ parent: full.appendChild(document.createElement('div')) });
        expect(hoverShows(inside)).toBe(true);
        expect(full.lastElementChild.getAttribute('data-slot')).toBe('tooltip');
        const outside = mountAuto();
        expect(hoverShows(outside)).toBe(true);
        expect(document.body.lastElementChild.getAttribute('data-slot')).toBe('tooltip');
      } finally {
        delete document.fullscreenElement;
      }
    });

    it.each([
      ['a dark area', ['dark'], 'dark'],
      ['a light area inside a dark one', ['dark', 'light'], 'light'],
      ['no area', [], null],
    ])('takes the color scheme of %s', (_, areas, scheme) => {
      let parent = document.body;
      for (const area of areas) parent = parent.appendChild(Object.assign(document.createElement('div'), { className: area }));
      const el = mountAuto({ parent });
      hoverShows(el);
      expect(tipOf().classList.contains('dark')).toBe(scheme === 'dark');
      expect(tipOf().classList.contains('light')).toBe(scheme === 'light');
    });

    it('takes its tooltip out of the page once the fade has ended, and adds the same one again at the next show', () => {
      vi.useFakeTimers();
      const el = mountAuto();
      hoverShows(el);
      const tip = tipOf();
      leave(el);
      expect(tip.isConnected).toBe(true);
      vi.advanceTimersByTime(250);
      expect(tip.isConnected).toBe(false);
      expect(hoverShows(el)).toBe(true);
      expect(tipOf()).toBe(tip);
    });

    it('takes its tooltip out of the page at once where motion is reduced', () => {
      vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true });
      const el = mountAuto();
      hoverShows(el);
      const tip = tipOf();
      leave(el);
      expect(tip.isConnected).toBe(false);
    });

    // Adding it again would move it. Browsers take a node out and put it back even where it already is,
    // which cancels its fade, while happy-dom reports no move at all, so the call itself is what is checked.
    it('leaves a tooltip that shows again while it fades out where it is', () => {
      vi.useFakeTimers();
      const el = mountAuto();
      hoverShows(el);
      leave(el);
      const append = vi.spyOn(document.body, 'append');
      expect(hoverShows(el)).toBe(true);
      expect(append).not.toHaveBeenCalled();
      vi.advanceTimersByTime(250);
      expect(document.querySelectorAll('[data-slot=tooltip]')).toHaveLength(1);
      expect(tipOf().getAttribute('data-state')).toBe('open');
    });

    it('shows the text the trigger has at each show', () => {
      const el = mountAuto();
      hoverShows(el);
      leave(el);
      el.firstChild.data = 'Annual budget overview';
      hoverShows(el);
      expect(tipOf().textContent).toBe('Annual budget overview');
    });

    // The wait lets the mutation observer report.
    it('follows a change of its text while the tooltip shows, and not while it is hidden', async () => {
      const el = mountAuto();
      hoverShows(el);
      const tip = tipOf();
      el.textContent = 'Annual budget overview';
      await flush();
      expect(tip.textContent).toBe('Annual budget overview');
      leave(el);
      el.textContent = 'Minutes';
      await flush();
      expect(tip.textContent).toBe('Annual budget overview');
    });

    // As `x-show` does when it swaps two texts inside the trigger.
    it('follows a text that an attribute inside the trigger changes', async () => {
      const el = mountAuto();
      const part = el.appendChild(document.createElement('span'));
      let shownText = 'Quarterly revenue report';
      Object.defineProperty(el, 'innerText', { get: () => shownText, configurable: true });
      hoverShows(el);
      shownText = 'Annual budget overview';
      part.setAttribute('style', 'display: none');
      await flush();
      expect(tipOf().textContent).toBe('Annual budget overview');
    });

    // Each write places the shown tooltip again.
    it('does not write a text that is unchanged', async () => {
      const el = mountAuto();
      hoverShows(el);
      const records = [];
      new MutationObserver((list) => records.push(...list)).observe(tipOf(), { characterData: true, childList: true, subtree: true });
      el.dispatchEvent(new Event('focus'));
      el.setAttribute('tabindex', '-1');
      await flush();
      expect(records).toHaveLength(0);
    });

    it('takes its tooltip out of the page when the trigger is removed', () => {
      const el = mountAuto();
      hoverShows(el);
      const tip = tipOf();
      cleanupMounted();
      expect(tip.isConnected).toBe(false);
    });

    it('throws without the truncated modifier', () => {
      expect(() => mountDirective(tooltipPlugin, 'h-tooltip-trigger', document.createElement('span'), { modifiers: ['auto'], original: 'x-h-tooltip-trigger.auto' })).toThrow(
        'x-h-tooltip-trigger.auto cannot use the auto modifier without truncated'
      );
    });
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

  // Such a trigger shows a tooltip of its own, so both would show.
  it('throws after a trigger with the auto modifier', () => {
    const { trigger, tooltipEl } = createTooltipSetup();
    trigger._h_tooltip.auto = true;
    expect(() => mountDirective(tooltipPlugin, 'h-tooltip', tooltipEl, { original: 'x-h-tooltip' })).toThrow('x-h-tooltip cannot follow a trigger with the auto modifier, which builds its own tooltip');
  });

  // Each of these replaces the content of its element, and the arrow with it.
  it.each(['x-text', 'x-html', 'x-h-translate', 'x-h-date-format', 'x-h-include'])('throws for %s on the tooltip itself', (attribute) => {
    const { tooltipEl } = createTooltipSetup();
    tooltipEl.setAttribute(attribute, 'name');
    expect(() => mountDirective(tooltipPlugin, 'h-tooltip', tooltipEl, { original: 'x-h-tooltip' })).toThrow(`x-h-tooltip cannot be used on an element with ${attribute}`);
  });

  it('keeps its arrow beside a text bound on an element inside', () => {
    const { tooltipEl } = createTooltipSetup();
    const text = document.createElement('span');
    text.setAttribute('x-text', 'name');
    tooltipEl.appendChild(text);
    mountDirective(tooltipPlugin, 'h-tooltip', tooltipEl, { original: 'x-h-tooltip' });
    expect(tooltipEl.lastElementChild.getAttribute('aria-hidden')).toBe('true');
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
    const positioned = (centerOffset) => ({ x: 0, y: 0, placement: 'top', middlewareData: { arrow: { x: 0, centerOffset }, hide: { referenceHidden: false } } });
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

  // A fixed tooltip follows its trigger out of the part of a scroll area that shows, where it would point at nothing.
  it('is not drawn while its trigger is scrolled out of view, and is drawn again when it is back', async () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    const positioned = (referenceHidden) => ({ x: 0, y: 0, placement: 'top', middlewareData: { arrow: { x: 0 }, hide: { referenceHidden } } });
    const { trigger, tooltipEl } = mountReactiveTooltip();

    computePosition.mockResolvedValueOnce(positioned(true));
    trigger._h_tooltip.shown = true;
    await flush();
    expect(tooltipEl.style.visibility).toBe('hidden');
    expect(tooltipEl.getAttribute('data-state')).toBe('open');

    // The scroll that brings the trigger back places the tooltip again.
    computePosition.mockResolvedValueOnce(positioned(false));
    autoUpdate.mock.calls.at(-1)[2]();
    await flush();
    expect(tooltipEl.style.visibility).toBe('');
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
  // `playState` and `endTime` are those of its animation, by default one that runs and ends.
  function mountInSettlingAncestor({ playState = 'running', endTime = 150 } = {}) {
    const mounted = mountReactiveTooltip();
    let finish;
    const finished = new Promise((resolve) => (finish = resolve));
    mounted.tooltipEl.parentElement.getAnimations = () => [{ finished, playState, effect: { getComputedTiming: () => ({ endTime }) } }];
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

  // A paused transition still holds the tooltip in the ancestor's box, and ends once it runs again.
  it('waits for an ancestor whose transition is paused', async () => {
    const { trigger, settle } = mountInSettlingAncestor({ playState: 'paused' });
    trigger._h_tooltip.shown = true;
    await settle();
    expect(computePosition).toHaveBeenCalledTimes(2);
  });

  // An animation that keeps its last frame stays listed after it has ended, and moves nothing any more.
  it('does not wait for an animation of an ancestor that has ended', async () => {
    const { trigger, settle } = mountInSettlingAncestor({ playState: 'finished' });
    trigger._h_tooltip.shown = true;
    await settle();
    expect(computePosition).toHaveBeenCalledTimes(1);
  });

  // Its end never comes, so every show would leave a wait behind.
  it('does not wait for an animation of an ancestor that never ends', async () => {
    const { trigger, settle } = mountInSettlingAncestor({ endTime: Infinity });
    trigger._h_tooltip.shown = true;
    await settle();
    expect(computePosition).toHaveBeenCalledTimes(1);
  });

  describe('while its content changes', () => {
    // Mutation observers report after the task that made the change.
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

    // A tooltip that shows a text on an element inside it, after its first placement.
    async function mountShown() {
      const mounted = mountReactiveTooltip();
      const text = document.createElement('span');
      text.textContent = 'Copies the link';
      mounted.tooltipEl.prepend(text);
      mounted.trigger._h_tooltip.shown = true;
      await flush();
      computePosition.mockClear();
      return { ...mounted, text, arrowEl: mounted.tooltipEl.lastElementChild };
    }

    it('is placed again when the text of an element inside changes', async () => {
      const { text } = await mountShown();
      text.firstChild.data = 'The link was copied';
      await flush();
      expect(computePosition).toHaveBeenCalledTimes(1);
      // `x-text` replaces the text node.
      text.textContent = 'Copies the link';
      await flush();
      expect(computePosition).toHaveBeenCalledTimes(2);
    });

    it('is placed again when an element is added to it or removed from it', async () => {
      const { tooltipEl, arrowEl } = await mountShown();
      const added = tooltipEl.insertBefore(document.createElement('span'), arrowEl);
      await flush();
      expect(computePosition).toHaveBeenCalledTimes(1);
      added.remove();
      await flush();
      expect(computePosition).toHaveBeenCalledTimes(2);
    });

    // What `x-show` and a bound class write.
    it('is placed again when an attribute of an element inside changes', async () => {
      const { text } = await mountShown();
      text.style.display = 'none';
      await flush();
      expect(computePosition).toHaveBeenCalledTimes(1);
      text.classList.add('font-medium');
      await flush();
      expect(computePosition).toHaveBeenCalledTimes(2);
    });

    // A placement writes the position on the tooltip and on its arrow, which would place it again without end.
    it('is not placed again by what a placement writes on the tooltip and its arrow', async () => {
      computePosition.mockClear();
      const { trigger, tooltipEl } = mountReactiveTooltip();
      trigger._h_tooltip.shown = true;
      await flush();
      await flush();
      expect(tooltipEl.style.left).toBe('10px');
      expect(tooltipEl.lastElementChild.style.left).toBe('5px');
      expect(computePosition).toHaveBeenCalledTimes(1);
      tooltipEl.style.maxWidth = '300px';
      tooltipEl.lastElementChild.hidden = true;
      await flush();
      expect(computePosition).toHaveBeenCalledTimes(1);
    });

    it('is not placed while it is hidden, and is placed again once it shows', async () => {
      const { trigger, text } = await mountShown();
      trigger._h_tooltip.shown = false;
      text.textContent = 'The link was copied';
      await flush();
      expect(computePosition).not.toHaveBeenCalled();

      trigger._h_tooltip.shown = true;
      await flush();
      computePosition.mockClear();
      text.textContent = 'Copies the link';
      await flush();
      expect(computePosition).toHaveBeenCalledTimes(1);
    });

    it('stops following its content when it is removed while it shows', async () => {
      const { ctx, text } = await mountShown();
      ctx.cleanup.mock.calls.forEach(([fn]) => fn());
      text.textContent = 'The link was copied';
      await flush();
      expect(computePosition).not.toHaveBeenCalled();
    });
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
