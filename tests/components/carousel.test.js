import { afterEach, describe, expect, it, vi } from 'vitest';
import carouselPlugin from '../../src/components/carousel.js';
import { createMockAlpine, mountDirective } from '../test-utils.js';

function makeRoot(attrs = {}) {
  const root = document.createElement('div');
  Object.entries(attrs).forEach(([k, v]) => root.setAttribute(k, v));
  document.body.appendChild(root);
  const { ctx } = mountDirective(carouselPlugin, 'h-carousel', root);
  return { root, ctx };
}

// Stands in for x-model, which Alpine wires on the host before the carousel initializes.
function makeModelRoot(value, attrs = {}) {
  const model = createMockAlpine().reactive({ value });
  const set = vi.fn((next) => {
    model.value = next;
  });
  const root = document.createElement('div');
  Object.entries(attrs).forEach(([k, v]) => root.setAttribute(k, v));
  document.body.appendChild(root);
  root._x_model = { get: () => model.value, set };
  const { ctx } = mountDirective(carouselPlugin, 'h-carousel', root, { original: 'x-h-carousel' });
  return { root, model, set, ctx };
}

function mountPart(root, name) {
  const el = document.createElement('div');
  root.appendChild(el);
  mountDirective(carouselPlugin, name, el, { original: `x-${name}` });
  return el;
}

// The carousel settles its active slide in a microtask, once a whole x-for pass is over.
const settled = () => Promise.resolve();

const itemCleanups = new Map();

function addItem(root, parent = root, before = null) {
  const item = document.createElement('div');
  parent.insertBefore(item, before);
  const { ctx } = mountDirective(carouselPlugin, 'h-carousel-item', item, { original: 'x-h-carousel-item' });
  itemCleanups.set(item, ctx.cleanup.mock.calls.at(-1)?.[0]);
  return item;
}

// Destroys the slide the way x-for does: cleanup first, then out of the DOM.
function removeItem(item) {
  itemCleanups.get(item)();
  item.remove();
}

describe('h-carousel', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.useRealTimers();
  });

  it('registers all carousel directives', () => {
    const root = document.createElement('div');
    const { alpine } = mountDirective(carouselPlugin, 'h-carousel', root);
    expect(alpine._directives['h-carousel']).toBeDefined();
    expect(alpine._directives['h-carousel-content']).toBeDefined();
    expect(alpine._directives['h-carousel-item']).toBeDefined();
    expect(alpine._directives['h-carousel-control']).toBeDefined();
    expect(alpine._directives['h-carousel-indicators']).toBeDefined();
  });

  it('sets region roles, tabindex, default label and data-slot', () => {
    const { root } = makeRoot();
    expect(root.getAttribute('data-slot')).toBe('carousel');
    expect(root.getAttribute('role')).toBe('region');
    expect(root.getAttribute('aria-roledescription')).toBe('carousel');
    expect(root.getAttribute('tabindex')).toBe('0');
    expect(root.getAttribute('aria-label')).toBe('Carousel');
  });

  it('keeps an author aria-label or aria-labelledby', () => {
    const a = document.createElement('div');
    a.setAttribute('aria-label', 'Own name');
    mountDirective(carouselPlugin, 'h-carousel', a);
    expect(a.getAttribute('aria-label')).toBe('Own name');

    const b = document.createElement('div');
    b.setAttribute('aria-labelledby', 'heading');
    mountDirective(carouselPlugin, 'h-carousel', b);
    expect(b.hasAttribute('aria-label')).toBe(false);
  });

  it('keeps an author aria-roledescription', () => {
    const { root } = makeRoot({ 'aria-roledescription': 'въртележка' });
    expect(root.getAttribute('aria-roledescription')).toBe('въртележка');
  });

  it('creates reactive state with active and count plus navigation helpers', () => {
    const { root } = makeRoot({ 'data-start': '1' });
    expect(root._h_carousel.active).toBe(1);
    expect(root._h_carousel.count).toBe(0);
    expect(typeof root._h_carousel.goTo).toBe('function');
    expect(typeof root._h_carousel.next).toBe('function');
    expect(typeof root._h_carousel.prev).toBe('function');
  });

  it('wraps around by default and dispatches a change event', () => {
    const { root } = makeRoot();
    addItem(root);
    addItem(root);
    addItem(root);
    const onChange = vi.fn();
    root.addEventListener('change', onChange);

    root._h_carousel.next();
    expect(root._h_carousel.active).toBe(1);
    root._h_carousel.prev();
    root._h_carousel.prev();
    expect(root._h_carousel.active).toBe(2); // wrapped past the start
    expect(onChange).toHaveBeenCalled();
    expect(onChange.mock.calls.at(-1)[0].detail.value).toBe(2);
  });

  it('clamps instead of wrapping when data-loop is false', () => {
    const { root } = makeRoot({ 'data-loop': 'false' });
    addItem(root);
    addItem(root);
    root._h_carousel.prev();
    expect(root._h_carousel.active).toBe(0);
    root._h_carousel.goTo(5);
    expect(root._h_carousel.active).toBe(1);
  });

  it('navigates with the keyboard', () => {
    const { root } = makeRoot();
    addItem(root);
    addItem(root);
    addItem(root);

    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(root._h_carousel.active).toBe(1);
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
    expect(root._h_carousel.active).toBe(2);
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
    expect(root._h_carousel.active).toBe(0);
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect(root._h_carousel.active).toBe(2); // wraps
  });

  it('leaves keys pressed inside a slide to its content', () => {
    const { root } = makeRoot();
    const first = addItem(root);
    addItem(root);
    const field = document.createElement('input');
    first.appendChild(field);
    const control = document.createElement('button');
    root.appendChild(control);

    const inField = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
    field.dispatchEvent(inField);
    expect(root._h_carousel.active).toBe(0);
    expect(inField.defaultPrevented).toBe(false);

    control.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(root._h_carousel.active).toBe(1);
  });

  it('moves a carousel inside a slide of another carousel, not the outer one', () => {
    const { root: outer } = makeRoot();
    const slide = addItem(outer);
    addItem(outer);
    const inner = document.createElement('div');
    slide.appendChild(inner);
    mountDirective(carouselPlugin, 'h-carousel', inner);
    addItem(inner);
    addItem(inner);

    inner.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(inner._h_carousel.active).toBe(1);
    expect(outer._h_carousel.active).toBe(0);
  });

  it('auto-advances when data-autoplay is set and cleans up the timer', () => {
    vi.useFakeTimers();
    const { root, ctx } = makeRoot({ 'data-autoplay': '', 'data-interval': '1000' });
    addItem(root);
    addItem(root);

    vi.advanceTimersByTime(1000);
    expect(root._h_carousel.active).toBe(1);

    expect(ctx.cleanup).toHaveBeenCalled();
    const cleanupFn = ctx.cleanup.mock.calls.at(-1)[0];
    cleanupFn();
    vi.advanceTimersByTime(2000);
    expect(root._h_carousel.active).toBe(1); // no further advance after cleanup
  });

  describe('autoplay pause', () => {
    function makeAutoplay() {
      vi.useFakeTimers();
      const { root } = makeRoot({ 'data-autoplay': '', 'data-interval': '1000' });
      for (let i = 0; i < 4; i++) addItem(root);
      return root;
    }

    it('holds the slide while focus is inside, also after the pointer came and went', () => {
      const root = makeAutoplay();
      root.focus();
      root.dispatchEvent(new Event('mouseenter'));
      root.dispatchEvent(new Event('mouseleave'));
      vi.advanceTimersByTime(3000);
      expect(root._h_carousel.active).toBe(0);

      // A whole interval passes after focus has left.
      root.blur();
      root.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      vi.advanceTimersByTime(999);
      expect(root._h_carousel.active).toBe(0);
      vi.advanceTimersByTime(1);
      expect(root._h_carousel.active).toBe(1);
    });

    it('holds the slide while the pointer is over it, also after focus came and went', () => {
      const root = makeAutoplay();
      root.dispatchEvent(new Event('mouseenter'));
      root.focus();
      root.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      root.blur();
      root.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      vi.advanceTimersByTime(3000);
      expect(root._h_carousel.active).toBe(0);

      root.dispatchEvent(new Event('mouseleave'));
      vi.advanceTimersByTime(999);
      expect(root._h_carousel.active).toBe(0);
      vi.advanceTimersByTime(1);
      expect(root._h_carousel.active).toBe(1);
    });

    it('goes on after a focused control lost focus without an event', () => {
      const root = makeAutoplay();
      // Firefox and WebKit send no `focusout` for a control that is removed while it has focus.
      const button = document.createElement('button');
      root.appendChild(button);
      root.dispatchEvent(new Event('mouseenter'));
      button.focus();
      button.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      button.remove();
      root.dispatchEvent(new Event('mouseleave'));
      vi.advanceTimersByTime(1000);
      expect(root._h_carousel.active).toBe(1);
    });

    // A web component keeps its controls in a shadow root, which `contains` does not look into.
    it('holds the slide while focus is in a shadow root inside a slide', () => {
      const root = makeAutoplay();
      const host = root.querySelector('[data-slot=carousel-item]').appendChild(document.createElement('div'));
      const inner = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('button'));
      inner.focus();
      vi.advanceTimersByTime(3000);
      expect(root._h_carousel.active).toBe(0);
    });
  });
});

describe('h-carousel-content', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('translates the track based on the active index', () => {
    const { root } = makeRoot();
    const content = document.createElement('div');
    root.appendChild(content);
    mountDirective(carouselPlugin, 'h-carousel-content', content, { original: 'x-h-carousel-content' });

    expect(content.getAttribute('data-slot')).toBe('carousel-content');
    expect(content.style.transform).toBe('translateX(-0%)');
    root._h_carousel.active = 2;
    expect(content.style.transform).toBe('translateX(-200%)');
  });

  it('throws without a carousel ancestor', () => {
    const orphan = document.createElement('div');
    document.body.appendChild(orphan);
    expect(() => mountDirective(carouselPlugin, 'h-carousel-content', orphan, { original: 'x-h-carousel-content' })).toThrow();
  });
});

describe('h-carousel-item', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('registers a zero-based index, bumps the count and sets slide roles', () => {
    const { root } = makeRoot();
    const first = addItem(root);
    const second = addItem(root);

    expect(root._h_carousel.count).toBe(2);
    expect(first.getAttribute('data-slot')).toBe('carousel-item');
    expect(first.getAttribute('role')).toBe('group');
    expect(first.getAttribute('aria-roledescription')).toBe('slide');
    expect(first.getAttribute('aria-hidden')).toBe('false');
    expect(second.getAttribute('aria-hidden')).toBe('true');
    expect(first.getAttribute('aria-label')).toBe('1 of 2');
  });

  it('keeps an aria-roledescription written on the slide', () => {
    const { root } = makeRoot();
    const item = document.createElement('div');
    item.setAttribute('aria-roledescription', 'кадър');
    root.appendChild(item);
    mountDirective(carouselPlugin, 'h-carousel-item', item, { original: 'x-h-carousel-item' });
    expect(item.getAttribute('aria-roledescription')).toBe('кадър');
  });

  it('builds the slide label from data-item-label on the carousel', () => {
    const { root } = makeRoot({ 'data-item-label': 'Folie {index} von {count}' });
    const first = addItem(root);
    addItem(root);
    expect(first.getAttribute('aria-label')).toBe('Folie 1 von 2');
  });

  it('follows a later change of data-item-label on the carousel, until cleanup', async () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    const { root, ctx } = makeRoot();
    const first = addItem(root);
    const second = addItem(root);
    root.setAttribute('data-item-label', 'Кадър {index} от {count}');
    await flush();
    expect(first.getAttribute('aria-label')).toBe('Кадър 1 от 2');
    expect(second.getAttribute('aria-label')).toBe('Кадър 2 от 2');
    root.removeAttribute('data-item-label');
    await flush();
    expect(first.getAttribute('aria-label')).toBe('1 of 2');
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    root.setAttribute('data-item-label', 'Slide {index}');
    await flush();
    expect(first.getAttribute('aria-label')).toBe('1 of 2');
  });

  it('lets a template reorder the numbers', () => {
    const { root } = makeRoot({ 'data-item-label': '{count} 中 {index}' });
    const first = addItem(root);
    addItem(root);
    expect(first.getAttribute('aria-label')).toBe('2 中 1');
  });

  it('leaves an author-written aria-label alone', () => {
    const { root } = makeRoot({ 'data-item-label': 'Folie {index} von {count}' });
    const item = document.createElement('div');
    item.setAttribute('aria-label', 'Product photo');
    root.appendChild(item);
    mountDirective(carouselPlugin, 'h-carousel-item', item, { original: 'x-h-carousel-item' });
    expect(item.getAttribute('aria-label')).toBe('Product photo');
  });

  it('reacts to the active index', () => {
    const { root } = makeRoot();
    const first = addItem(root);
    const second = addItem(root);
    expect(first.hasAttribute('inert')).toBe(false);
    expect(second.hasAttribute('inert')).toBe(true);
    root._h_carousel.active = 1;
    expect(first.getAttribute('aria-hidden')).toBe('true');
    expect(second.getAttribute('aria-hidden')).toBe('false');
    expect(second.getAttribute('data-active')).toBe('true');
    expect(first.hasAttribute('inert')).toBe(true);
    expect(second.hasAttribute('inert')).toBe(false);
  });

  it('moves focus from a slide that leaves the screen to the carousel', () => {
    const { root } = makeRoot();
    const first = addItem(root);
    addItem(root);
    const step = document.createElement('button');
    first.appendChild(step);
    step.focus();

    root._h_carousel.active = 1;
    expect(document.activeElement).toBe(root);
    expect(first.hasAttribute('inert')).toBe(true);
  });

  // A web component keeps its controls in a shadow root, which `contains` does not look into.
  it('moves focus from a shadow root in a slide that leaves the screen to the carousel', () => {
    const { root } = makeRoot();
    const first = addItem(root);
    addItem(root);
    const host = first.appendChild(document.createElement('div'));
    const inner = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('button'));
    inner.focus();

    root._h_carousel.active = 1;
    expect(document.activeElement).toBe(root);
  });

  // The doc examples render in a shadow root, where `document.activeElement` is the host of the whole example.
  it('moves focus to a carousel that lives in a shadow root itself', () => {
    const shadow = document.body.appendChild(document.createElement('div')).attachShadow({ mode: 'open' });
    const root = shadow.appendChild(document.createElement('div'));
    mountDirective(carouselPlugin, 'h-carousel', root);
    const first = addItem(root);
    addItem(root);
    const step = first.appendChild(document.createElement('button'));
    step.focus();

    root._h_carousel.active = 1;
    expect(shadow.activeElement).toBe(root);
  });

  it('leaves focus outside the carousel where it is', () => {
    const { root } = makeRoot();
    addItem(root);
    addItem(root);
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    outside.focus();

    root._h_carousel.active = 1;
    expect(document.activeElement).toBe(outside);
  });

  it('throws without a carousel ancestor', () => {
    const orphan = document.createElement('div');
    document.body.appendChild(orphan);
    expect(() => mountDirective(carouselPlugin, 'h-carousel-item', orphan, { original: 'x-h-carousel-item' })).toThrow();
  });
});

describe('h-carousel-control', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  function mountControl(root, modifiers) {
    const btn = document.createElement('button');
    root.appendChild(btn);
    mountDirective(carouselPlugin, 'h-carousel-control', btn, { modifiers, original: 'x-h-carousel-control' });
    return btn;
  }

  it('auto-inserts a chevron and a default label per direction', () => {
    const { root } = makeRoot();
    const prev = mountControl(root, ['previous']);
    const next = mountControl(root, []);
    expect(prev.querySelector('svg')).toBeTruthy();
    expect(prev.getAttribute('aria-label')).toBe('Previous slide');
    expect(next.getAttribute('aria-label')).toBe('Next slide');
    expect(prev.getAttribute('data-slot')).toBe('carousel-control');
    expect(prev.getAttribute('type')).toBe('button');
  });

  it('advances the carousel on click', () => {
    const { root } = makeRoot();
    addItem(root);
    addItem(root);
    addItem(root);
    const next = mountControl(root, []);
    const prev = mountControl(root, ['previous']);
    const nextSpy = vi.spyOn(root._h_carousel, 'next');
    const prevSpy = vi.spyOn(root._h_carousel, 'prev');
    next.dispatchEvent(new Event('click'));
    prev.dispatchEvent(new Event('click'));
    expect(nextSpy).toHaveBeenCalled();
    expect(prevSpy).toHaveBeenCalled();
  });

  it('disables controls at the ends when looping is off', () => {
    const { root } = makeRoot({ 'data-loop': 'false' });
    addItem(root);
    addItem(root);
    const prev = mountControl(root, ['previous']);
    const next = mountControl(root, []);
    expect(prev.disabled).toBe(true); // at first slide
    expect(next.disabled).toBe(false);
    root._h_carousel.active = 1;
    expect(prev.disabled).toBe(false);
    expect(next.disabled).toBe(true); // at last slide
  });

  it('throws without a carousel ancestor', () => {
    const orphan = document.createElement('button');
    document.body.appendChild(orphan);
    expect(() => mountDirective(carouselPlugin, 'h-carousel-control', orphan, { modifiers: [], original: 'x-h-carousel-control' })).toThrow();
  });
});

describe('h-carousel-indicators', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  function mountIndicators(root, attrs = {}) {
    const el = document.createElement('div');
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    root.appendChild(el);
    const { ctx } = mountDirective(carouselPlugin, 'h-carousel-indicators', el, { original: 'x-h-carousel-indicators' });
    return { el, ctx };
  }

  it('sets data-slot="carousel-indicators"', () => {
    const { root } = makeRoot();
    addItem(root);
    const { el } = mountIndicators(root);
    expect(el.getAttribute('data-slot')).toBe('carousel-indicators');
  });

  it('builds one dot per slide and marks the active one', () => {
    const { root } = makeRoot();
    addItem(root);
    addItem(root);
    addItem(root);
    const { el } = mountIndicators(root);

    const dots = el.querySelectorAll('button');
    expect(dots.length).toBe(3);
    expect(el.getAttribute('role')).toBe('group');
    expect(el.getAttribute('aria-label')).toBe('Choose slide');
    expect(dots[0].getAttribute('aria-current')).toBe('true');
    expect(dots[1].hasAttribute('aria-current')).toBe(false);
    expect(dots[0].getAttribute('aria-label')).toBe('Slide 1');

    root._h_carousel.active = 2;
    expect(dots[0].hasAttribute('aria-current')).toBe(false);
    expect(dots[2].getAttribute('aria-current')).toBe('true');
  });

  it('seeks to a slide when a dot is clicked', () => {
    const { root } = makeRoot();
    addItem(root);
    addItem(root);
    addItem(root);
    const { el } = mountIndicators(root);
    const goToSpy = vi.spyOn(root._h_carousel, 'goTo');
    el.querySelectorAll('button')[2].dispatchEvent(new Event('click'));
    expect(goToSpy).toHaveBeenCalledWith(2);
    expect(root._h_carousel.active).toBe(2);
  });

  it('rebuilds when the slide count changes', () => {
    const { root } = makeRoot();
    addItem(root);
    const { el } = mountIndicators(root);
    expect(el.querySelectorAll('button').length).toBe(1);
    addItem(root);
    addItem(root);
    expect(el.querySelectorAll('button').length).toBe(3);
  });

  it('keeps an author aria-label and honors data-slide-label', () => {
    const { root } = makeRoot();
    addItem(root);
    const { el } = mountIndicators(root, { 'aria-label': 'Pick a photo', 'data-slide-label': 'Photo' });
    expect(el.getAttribute('aria-label')).toBe('Pick a photo');
    expect(el.querySelector('button').getAttribute('aria-label')).toBe('Photo 1');
  });

  it('follows a later change of data-slide-label, until cleanup', async () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    const { root } = makeRoot();
    addItem(root);
    addItem(root);
    const { el, ctx } = mountIndicators(root);
    el.setAttribute('data-slide-label', 'Кадър');
    await flush();
    expect([...el.querySelectorAll('button')].map((b) => b.getAttribute('aria-label'))).toEqual(['Кадър 1', 'Кадър 2']);
    el.removeAttribute('data-slide-label');
    await flush();
    expect(el.querySelector('button').getAttribute('aria-label')).toBe('Slide 1');
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    el.setAttribute('data-slide-label', 'Photo');
    await flush();
    expect(el.querySelector('button').getAttribute('aria-label')).toBe('Slide 1');
  });

  it('does not set aria-label when aria-labelledby is present', () => {
    const { root } = makeRoot();
    addItem(root);
    const { el } = mountIndicators(root, { 'aria-labelledby': 'heading' });
    expect(el.hasAttribute('aria-label')).toBe(false);
  });

  it('throws without a carousel ancestor', () => {
    const orphan = document.createElement('div');
    document.body.appendChild(orphan);
    expect(() => mountDirective(carouselPlugin, 'h-carousel-indicators', orphan, { original: 'x-h-carousel-indicators' })).toThrow();
  });
});

describe('h-carousel with slides that change', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  const labels = (items) => items.map((item) => item.getAttribute('aria-label'));
  // A moved slide is only seen by the mutation observer.
  const observed = () => new Promise((resolve) => setTimeout(resolve));

  it('drops a removed slide from the count, the numbering and the dots', () => {
    const { root } = makeRoot();
    const a = addItem(root);
    const b = addItem(root);
    const c = addItem(root);
    const indicators = mountPart(root, 'h-carousel-indicators');

    removeItem(b);
    expect(root._h_carousel.count).toBe(2);
    expect(labels([a, c])).toEqual(['1 of 2', '2 of 2']);
    expect(indicators.querySelectorAll('button').length).toBe(2);
  });

  it('numbers the slides in their order on the page, not in the order they mounted', () => {
    const { root } = makeRoot();
    const a = addItem(root);
    const c = addItem(root);
    const b = addItem(root, root, c);
    expect(labels([a, b, c])).toEqual(['1 of 3', '2 of 3', '3 of 3']);
  });

  it('stays on the shown slide when a slide before it is removed, and reports its new index', async () => {
    const { root } = makeRoot();
    const a = addItem(root);
    const b = addItem(root);
    const c = addItem(root);
    const content = mountPart(root, 'h-carousel-content');
    await settled();
    root._h_carousel.goTo(2);
    const onChange = vi.fn();
    root.addEventListener('change', onChange);

    removeItem(a);
    await settled();
    expect(root._h_carousel.active).toBe(1);
    expect(c.getAttribute('data-active')).toBe('true');
    expect(b.getAttribute('data-active')).toBe('false');
    expect(c.getAttribute('aria-label')).toBe('2 of 2');
    expect(content.style.transform).toBe('translateX(-100%)');
    expect(content.style.transition).toBe('');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].detail.value).toBe(1);
  });

  it('shows the slide that took the place of a removed shown slide, or the new last one', async () => {
    const { root } = makeRoot();
    const a = addItem(root);
    const b = addItem(root);
    const c = addItem(root);
    await settled();
    root._h_carousel.goTo(1);
    const onChange = vi.fn();
    root.addEventListener('change', onChange);

    removeItem(b);
    await settled();
    expect(root._h_carousel.active).toBe(1);
    expect(c.getAttribute('data-active')).toBe('true');
    expect(onChange).not.toHaveBeenCalled(); // the index did not change

    removeItem(c);
    await settled();
    expect(root._h_carousel.active).toBe(0);
    expect(a.getAttribute('data-active')).toBe('true');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].detail.value).toBe(0);
  });

  it('follows a slide that moves without mounting again', async () => {
    const { root } = makeRoot();
    const a = addItem(root);
    const b = addItem(root);
    const c = addItem(root);
    await settled();

    root.appendChild(a);
    await observed();
    expect(labels([b, c, a])).toEqual(['1 of 3', '2 of 3', '3 of 3']);
    expect(root._h_carousel.active).toBe(2);
    expect(a.getAttribute('data-active')).toBe('true');
  });

  it('clamps data-start to the last slide', async () => {
    const { root } = makeRoot({ 'data-start': '5' });
    addItem(root);
    const last = addItem(root);
    await settled();
    expect(root._h_carousel.active).toBe(1);
    expect(last.getAttribute('data-active')).toBe('true');
    expect(root._h_carousel.instant).toBe(true); // nothing was on screen to slide from
  });
});

describe('h-carousel with x-model', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('starts at the model index rather than data-start', async () => {
    const { root } = makeModelRoot(2, { 'data-start': '1' });
    addItem(root);
    addItem(root);
    const third = addItem(root);
    await settled();
    expect(root._h_carousel.active).toBe(2);
    expect(third.getAttribute('data-active')).toBe('true');
  });

  it('writes every move to the model before change fires', async () => {
    const { root, model } = makeModelRoot(0);
    addItem(root);
    addItem(root);
    addItem(root);
    await settled();
    const seen = [];
    root.addEventListener('change', () => seen.push(model.value));

    root._h_carousel.next();
    expect(model.value).toBe(1);
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
    expect(model.value).toBe(2);
    root._h_carousel.goTo(0);
    expect(model.value).toBe(0);
    expect(seen).toEqual([1, 2, 0]);
  });

  it('fires no change and leaves the model alone when a move keeps the shown slide', async () => {
    const { root, set } = makeModelRoot(0, { 'data-loop': 'false' });
    addItem(root);
    addItem(root);
    await settled();
    const onChange = vi.fn();
    root.addEventListener('change', onChange);

    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
    root._h_carousel.goTo(0);
    root._h_carousel.prev();
    expect(onChange).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();

    root._h_carousel.next();
    root._h_carousel.next(); // already on the last slide
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(set).toHaveBeenCalledTimes(1);
  });

  it('jumps to the slide the model names, without a change event', async () => {
    const { root, model } = makeModelRoot(0);
    const items = [addItem(root), addItem(root), addItem(root)];
    const content = mountPart(root, 'h-carousel-content');
    await settled();
    root._h_carousel.goTo(1);
    expect(root._h_carousel.instant).toBe(false); // navigation slides
    const onChange = vi.fn();
    root.addEventListener('change', onChange);

    model.value = 2;
    await settled();
    expect(root._h_carousel.active).toBe(2);
    expect(root._h_carousel.instant).toBe(true);
    expect(items[2].getAttribute('data-active')).toBe('true');
    expect(content.style.transform).toBe('translateX(-200%)');
    expect(content.style.transition).toBe('');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('clamps a model value outside the slides and writes it back', async () => {
    const { root, model } = makeModelRoot(0);
    addItem(root);
    addItem(root);
    addItem(root);
    await settled();

    model.value = 7;
    await settled();
    expect(root._h_carousel.active).toBe(2);
    expect(model.value).toBe(2);

    model.value = -3;
    await settled();
    expect(root._h_carousel.active).toBe(0);
    expect(model.value).toBe(0);
  });

  it('keeps a model value set before the slides arrive', async () => {
    const { root, model, set } = makeModelRoot(0);
    model.value = 2;
    await settled();
    expect(set).not.toHaveBeenCalled();

    addItem(root);
    addItem(root);
    const third = addItem(root);
    await settled();
    expect(root._h_carousel.active).toBe(2);
    expect(third.getAttribute('data-active')).toBe('true');
    expect(set).not.toHaveBeenCalled();
  });

  it('lands on the model index of a list replaced in the same tick', async () => {
    const { root, model } = makeModelRoot(0);
    const old = [addItem(root), addItem(root)];
    await settled();

    model.value = 2;
    old.forEach(removeItem);
    const fresh = [addItem(root), addItem(root), addItem(root)];
    await settled();
    expect(root._h_carousel.active).toBe(2);
    expect(fresh[2].getAttribute('data-active')).toBe('true');
    expect(model.value).toBe(2);
  });

  it('ignores a model value that is not a whole number', async () => {
    const { root, model, set } = makeModelRoot(1);
    addItem(root);
    addItem(root);
    addItem(root);
    await settled();

    for (const value of [null, '', '2', 1.5]) {
      model.value = value;
      await settled();
      expect(root._h_carousel.active).toBe(1);
    }
    expect(set).not.toHaveBeenCalled();
  });

  it('writes the new index when a slide before the shown one is removed', async () => {
    const { root, model } = makeModelRoot(2);
    const first = addItem(root);
    addItem(root);
    addItem(root);
    await settled();

    removeItem(first);
    await settled();
    expect(root._h_carousel.active).toBe(1);
    expect(model.value).toBe(1);
  });

  // Alpine tears a carousel down root first, then its slides, and every slide
  // unregisters on the way out. That must not read as the slides being removed.
  it('leaves the model alone when the whole carousel is destroyed', async () => {
    const { root, model, set, ctx } = makeModelRoot(2);
    const items = [addItem(root), addItem(root), addItem(root)];
    await settled();
    const onChange = vi.fn();
    root.addEventListener('change', onChange);

    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    items.forEach(removeItem);
    await settled();
    expect(model.value).toBe(2);
    expect(set).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    expect(root._h_carousel.active).toBe(2);
  });

  // Alpine's x-model listener on the host writes the text of a field in a slide
  // over the model, so the carousel writes the last whole index back after it.
  it('puts the index back after an input event from a field inside a slide', async () => {
    const { root, model, set } = makeModelRoot(1);
    addItem(root);
    const second = addItem(root);
    await settled();
    const field = document.createElement('input');
    second.appendChild(field);

    model.value = 'typed';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    expect(set).toHaveBeenLastCalledWith(1);
    expect(model.value).toBe(1);

    set.mockClear();
    root.dispatchEvent(new Event('input'));
    expect(set).not.toHaveBeenCalled();
  });

  it('rejects x-model event modifiers', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const root = document.createElement('div');
    root.setAttribute('x-model.lazy', 'index');
    document.body.appendChild(root);
    mountDirective(carouselPlugin, 'h-carousel', root, { original: 'x-h-carousel' });
    expect(error).toHaveBeenCalledWith(expect.stringContaining('x-model.lazy is not supported'), root);
  });
});
