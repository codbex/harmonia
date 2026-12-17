import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import accordionPlugin from '../../src/components/accordion.js';
import { createMockAlpine, mountDirective } from '../test-utils.js';

// happy-dom does not implement window.matchMedia
vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false, addListener: vi.fn(), removeListener: vi.fn() }));

describe('h-accordion', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('registers all accordion directives', () => {
    const { alpine } = mountDirective(accordionPlugin, 'h-accordion', el);
    expect(alpine._directives['h-accordion']).toBeDefined();
    expect(alpine._directives['h-accordion-item']).toBeDefined();
    expect(alpine._directives['h-accordion-trigger']).toBeDefined();
    expect(alpine._directives['h-accordion-content']).toBeDefined();
  });

  it('sets data-slot="accordion"', () => {
    mountDirective(accordionPlugin, 'h-accordion', el);
    expect(el.getAttribute('data-slot')).toBe('accordion');
  });

  it('creates a non-single accordion state by default', () => {
    mountDirective(accordionPlugin, 'h-accordion', el);
    expect(el._h_accordion).toEqual({ single: false });
  });

  it('creates a single accordion state with single modifier', () => {
    mountDirective(accordionPlugin, 'h-accordion', el, { modifiers: ['single'], expression: '' });
    expect(el._h_accordion.single).toBe(true);
    expect(el._h_accordion.expandedId).toBe('');
  });

  it('uses the evaluated expression as initial expandedId when single', () => {
    mountDirective(accordionPlugin, 'h-accordion', el, { modifiers: ['single'], expression: 'ids.first' }, { evaluate: () => 'item-1' });
    expect(el._h_accordion.expandedId).toBe('item-1');
  });

  it('falls back to an empty expandedId when the expression evaluates to null', () => {
    mountDirective(accordionPlugin, 'h-accordion', el, { modifiers: ['single'], expression: 'missing' }, { evaluate: () => null });
    expect(el._h_accordion.expandedId).toBe('');
  });
});

describe('h-accordion-item', () => {
  let parentEl, el;

  beforeEach(() => {
    parentEl = document.createElement('div');
    parentEl._h_accordion = { single: false };
    el = document.createElement('div');
    parentEl.appendChild(el);
    document.body.appendChild(parentEl);
  });

  it('adds border classes', () => {
    mountDirective(accordionPlugin, 'h-accordion-item', el);
    expect(el.classList.contains('border-b')).toBe(true);
    expect(el.classList.contains('last:border-b-0')).toBe(true);
  });

  it('sets data-slot="accordion-item"', () => {
    mountDirective(accordionPlugin, 'h-accordion-item', el);
    expect(el.getAttribute('data-slot')).toBe('accordion-item');
  });

  it('creates reactive _h_accordionItem with id and controls', () => {
    mountDirective(accordionPlugin, 'h-accordion-item', el, { expression: "'test-id'" }, { evaluate: () => 'test-id' });
    expect(el._h_accordionItem.id).toBe('test-id');
    expect(el._h_accordionItem.controls).toBeTruthy();
    expect(typeof el._h_accordionItem.expanded).toBe('boolean');
  });

  it('uses the evaluated expression as the id', () => {
    mountDirective(accordionPlugin, 'h-accordion-item', el, { expression: 'item.id' }, { evaluate: () => 'row-1' });
    expect(el._h_accordionItem.id).toBe('row-1');
  });

  it('generates distinct non-empty ids for items without an expression', () => {
    const sibling = document.createElement('div');
    parentEl.appendChild(sibling);
    mountDirective(accordionPlugin, 'h-accordion-item', el);
    mountDirective(accordionPlugin, 'h-accordion-item', sibling);
    expect(el._h_accordionItem.id).toBeTruthy();
    expect(sibling._h_accordionItem.id).toBeTruthy();
    expect(el._h_accordionItem.id).not.toBe(sibling._h_accordionItem.id);
  });

  it('falls back to a generated id when the expression evaluates to null', () => {
    mountDirective(accordionPlugin, 'h-accordion-item', el, { expression: 'missing' }, { evaluate: () => null });
    expect(el._h_accordionItem.id).toBeTruthy();
  });

  it('throws if no accordion parent', () => {
    const orphan = document.createElement('div');
    document.body.appendChild(orphan);
    expect(() => mountDirective(accordionPlugin, 'h-accordion-item', orphan, { original: 'h-accordion-item' })).toThrow();
  });

  it('is not expanded by default', () => {
    mountDirective(accordionPlugin, 'h-accordion-item', el);
    expect(el._h_accordionItem.expanded).toBe(false);
  });

  it('is expanded with default modifier', () => {
    mountDirective(accordionPlugin, 'h-accordion-item', el, { modifiers: ['default'] });
    expect(el._h_accordionItem.expanded).toBe(true);
  });
});

describe('h-accordion-trigger', () => {
  let rootEl, itemEl, triggerEl;

  beforeEach(() => {
    rootEl = document.createElement('div');
    rootEl._h_accordion = { single: false };

    itemEl = document.createElement('div');
    itemEl._h_accordionItem = { id: 'item-1', controls: 'content-1', expanded: false };
    rootEl.appendChild(itemEl);

    triggerEl = document.createElement('h2');
    itemEl.appendChild(triggerEl);

    document.body.appendChild(rootEl);
  });

  it('adds layout classes to the trigger header', () => {
    mountDirective(accordionPlugin, 'h-accordion-trigger', triggerEl, { original: 'h-accordion-trigger', expression: '' });
    expect(triggerEl.classList.contains('flex')).toBe(true);
    expect(triggerEl.classList.contains('h-12')).toBe(true);
  });

  it('sets data-slot="accordion-header" on the heading', () => {
    mountDirective(accordionPlugin, 'h-accordion-trigger', triggerEl, { original: 'h-accordion-trigger', expression: '' });
    expect(triggerEl.getAttribute('data-slot')).toBe('accordion-header');
  });

  it('creates a button child with data-slot="accordion-trigger"', () => {
    mountDirective(accordionPlugin, 'h-accordion-trigger', triggerEl, { original: 'h-accordion-trigger', expression: '' });
    const btn = triggerEl.querySelector('[data-slot="accordion-trigger"]');
    expect(btn).toBeTruthy();
    expect(btn.tagName).toBe('BUTTON');
  });

  it('calls cleanup', () => {
    const { ctx } = mountDirective(accordionPlugin, 'h-accordion-trigger', triggerEl, { original: 'h-accordion-trigger', expression: '' });
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  it('sets aria-expanded on the button', () => {
    mountDirective(accordionPlugin, 'h-accordion-trigger', triggerEl, { original: 'h-accordion-trigger', expression: '' });
    const btn = triggerEl.querySelector('button');
    expect(btn.getAttribute('aria-expanded')).toBe('false');
  });

  it('throws if element is not a heading', () => {
    const div = document.createElement('div');
    itemEl.appendChild(div);
    expect(() => mountDirective(accordionPlugin, 'h-accordion-trigger', div, { original: 'h-accordion-trigger', expression: '' })).toThrow();
  });

  it('throws if no accordion-item parent', () => {
    const orphanHeader = document.createElement('h2');
    rootEl.appendChild(orphanHeader);
    expect(() => mountDirective(accordionPlugin, 'h-accordion-trigger', orphanHeader, { original: 'h-accordion-trigger', expression: '' })).toThrow();
  });

  // Each of these replaces the content of its element, and the button with it.
  it.each(['x-text', 'x-html', 'x-h-translate', 'x-h-date-format', 'x-h-include'])('throws for %s on the header itself', (attribute) => {
    triggerEl.setAttribute(attribute, 'title');
    expect(() => mountDirective(accordionPlugin, 'h-accordion-trigger', triggerEl, { original: 'x-h-accordion-trigger', expression: '' })).toThrow(
      `x-h-accordion-trigger cannot be used on an element with ${attribute}, give the title as its expression`
    );
  });

  it('takes the text written inside the header as the title when there is no expression', () => {
    triggerEl.textContent = '\n  Shipping\n  and returns\n';
    const evaluateLater = vi.fn();
    mountDirective(accordionPlugin, 'h-accordion-trigger', triggerEl, { original: 'h-accordion-trigger', expression: '' }, { evaluateLater });
    const btn = triggerEl.querySelector('button');
    expect(btn.textContent).toBe('Shipping and returns');
    expect(triggerEl.childNodes.length).toBe(1);
    expect(triggerEl.firstChild).toBe(btn);
    expect(evaluateLater).not.toHaveBeenCalled();
  });

  it.each([null, undefined])('takes the text written inside the header as the title when the expression gives %s', (value) => {
    triggerEl.textContent = 'Shipping';
    mountDirective(accordionPlugin, 'h-accordion-trigger', triggerEl, { original: 'h-accordion-trigger', expression: 'title' }, { evaluateLater: () => (cb) => cb(value) });
    expect(triggerEl.querySelector('button').textContent).toBe('Shipping');
    expect(triggerEl.childNodes.length).toBe(1);
  });

  it('replaces the text written inside the header with the title of the expression', () => {
    triggerEl.textContent = 'Shipping';
    mountDirective(accordionPlugin, 'h-accordion-trigger', triggerEl, { original: 'h-accordion-trigger', expression: 'title' }, { evaluateLater: () => (cb) => cb('Returns') });
    expect(triggerEl.querySelector('button').textContent).toBe('Returns');
    expect(triggerEl.textContent).toBe('Returns');
  });

  it('shows the text written inside the header again when the expression turns null', () => {
    triggerEl.textContent = 'Shipping';
    const state = createMockAlpine().reactive({ title: 'Returns' });
    mountDirective(accordionPlugin, 'h-accordion-trigger', triggerEl, { original: 'h-accordion-trigger', expression: 'title' }, { evaluateLater: () => (cb) => cb(state.title) });
    const btn = triggerEl.querySelector('button');
    expect(btn.textContent).toBe('Returns');
    state.title = null;
    expect(btn.textContent).toBe('Shipping');
  });
});

describe('single mode', () => {
  // Regression for #77: items without an expression all got the empty string
  // as id, so opening a second item never collapsed the first.
  it('collapses the previously open item when items have no explicit id', () => {
    const rootEl = document.createElement('div');
    document.body.appendChild(rootEl);
    mountDirective(accordionPlugin, 'h-accordion', rootEl, { modifiers: ['single'] });

    const items = [];
    const triggers = [];
    for (let i = 0; i < 2; i++) {
      const itemEl = document.createElement('div');
      rootEl.appendChild(itemEl);
      mountDirective(accordionPlugin, 'h-accordion-item', itemEl);
      const triggerEl = document.createElement('h3');
      itemEl.appendChild(triggerEl);
      mountDirective(accordionPlugin, 'h-accordion-trigger', triggerEl, { original: 'h-accordion-trigger', expression: '' });
      items.push(itemEl);
      triggers.push(triggerEl);
    }

    triggers[0].dispatchEvent(new Event('click'));
    expect(items[0]._h_accordionItem.expanded).toBe(true);

    triggers[1].dispatchEvent(new Event('click'));
    expect(items[1]._h_accordionItem.expanded).toBe(true);
    expect(items[0]._h_accordionItem.expanded).toBe(false);
    expect(triggers[0].querySelector('button').getAttribute('aria-expanded')).toBe('false');
    expect(triggers[1].querySelector('button').getAttribute('aria-expanded')).toBe('true');
  });
});

describe('h-accordion-content', () => {
  let rootEl, itemEl, contentEl;

  beforeEach(() => {
    rootEl = document.createElement('div');
    itemEl = document.createElement('div');
    itemEl._h_accordionItem = { id: 'item-1', controls: 'content-1', expanded: false };
    rootEl.appendChild(itemEl);

    contentEl = document.createElement('div');
    itemEl.appendChild(contentEl);

    document.body.appendChild(rootEl);
  });

  it('adds base classes', () => {
    mountDirective(accordionPlugin, 'h-accordion-content', contentEl);
    expect(contentEl.classList.contains('overflow-hidden')).toBe(true);
    expect(contentEl.classList.contains('text-sm')).toBe(true);
    expect(contentEl.classList.contains('hidden')).toBe(true);
  });

  it('sets data-slot="accordion-content"', () => {
    mountDirective(accordionPlugin, 'h-accordion-content', contentEl);
    expect(contentEl.getAttribute('data-slot')).toBe('accordion-content');
  });

  it('sets id and aria-labelledby from parent item', () => {
    mountDirective(accordionPlugin, 'h-accordion-content', contentEl);
    expect(contentEl.getAttribute('id')).toBe('content-1');
    expect(contentEl.getAttribute('aria-labelledby')).toBe('item-1');
  });

  // An element with no role must not be named, so the label needs the role.
  it('is a region, so its aria-labelledby names it', () => {
    mountDirective(accordionPlugin, 'h-accordion-content', contentEl);
    expect(contentEl.getAttribute('role')).toBe('region');
  });

  it('keeps a role the user wrote', () => {
    contentEl.setAttribute('role', 'group');
    mountDirective(accordionPlugin, 'h-accordion-content', contentEl);
    expect(contentEl.getAttribute('role')).toBe('group');
    expect(contentEl.getAttribute('aria-labelledby')).toBe('item-1');
  });

  it('keeps an id written on the content, and follows a bound one that changes', async () => {
    contentEl.setAttribute('id', 'own');
    mountDirective(accordionPlugin, 'h-accordion-content', contentEl);
    expect(contentEl.getAttribute('id')).toBe('own');
    expect(itemEl._h_accordionItem.controls).toBe('own');
    contentEl.setAttribute('id', 'bound');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(itemEl._h_accordionItem.controls).toBe('bound');
  });

  it("points the trigger's aria-controls at the content's id", () => {
    contentEl.setAttribute('id', 'own');
    itemEl._h_accordionItem = createMockAlpine().reactive({ ...itemEl._h_accordionItem });
    const triggerEl = document.createElement('h2');
    itemEl.prepend(triggerEl);
    rootEl._h_accordion = { single: false };
    mountDirective(accordionPlugin, 'h-accordion-trigger', triggerEl, { original: 'h-accordion-trigger', expression: '' });
    mountDirective(accordionPlugin, 'h-accordion-content', contentEl);
    expect(triggerEl.querySelector('button').getAttribute('aria-controls')).toBe('own');
  });

  it('calls cleanup', () => {
    const { ctx } = mountDirective(accordionPlugin, 'h-accordion-content', contentEl);
    expect(ctx.cleanup).toHaveBeenCalled();
  });
});

describe('h-accordion-content expand and collapse', () => {
  let itemEl, contentEl, alpine;

  function mountContent() {
    const rootEl = document.createElement('div');
    itemEl = document.createElement('div');
    itemEl._h_accordionItem = createMockAlpine().reactive({ id: 'item-1', controls: 'content-1', expanded: false });
    rootEl.appendChild(itemEl);
    contentEl = document.createElement('div');
    itemEl.appendChild(contentEl);
    document.body.appendChild(rootEl);
    ({ alpine } = mountDirective(accordionPlugin, 'h-accordion-content', contentEl));
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it('stops intercepting pointer events the moment the collapse starts', () => {
    mountContent();
    itemEl._h_accordionItem.expanded = true;
    expect(contentEl.classList.contains('hidden')).toBe(false);
    expect(contentEl.classList.contains('pointer-events-none')).toBe(false);
    itemEl._h_accordionItem.expanded = false;
    expect(contentEl.classList.contains('pointer-events-none')).toBe(true);
    expect(contentEl.classList.contains('hidden')).toBe(false);
    contentEl.dispatchEvent(new Event('transitionend'));
    expect(contentEl.classList.contains('hidden')).toBe(true);
  });

  it('hides via the fallback timer when transitionend never fires', () => {
    vi.useFakeTimers();
    mountContent();
    itemEl._h_accordionItem.expanded = true;
    itemEl._h_accordionItem.expanded = false;
    expect(contentEl.classList.contains('hidden')).toBe(false);
    vi.advanceTimersByTime(250);
    expect(contentEl.classList.contains('hidden')).toBe(true);
  });

  // The expanded branch used to act only when hidden was already applied, so a
  // reopen during the collapse fade did nothing and the late transitionend then
  // wedged the expanded content hidden.
  it('recovers when reopened mid-collapse and ignores the late transitionend', () => {
    mountContent();
    itemEl._h_accordionItem.expanded = true;
    itemEl._h_accordionItem.expanded = false;
    itemEl._h_accordionItem.expanded = true;
    expect(contentEl.classList.contains('opacity-0')).toBe(false);
    expect(contentEl.classList.contains('pointer-events-none')).toBe(false);
    expect(contentEl.classList.contains('pb-4')).toBe(true);
    contentEl.dispatchEvent(new Event('transitionend'));
    expect(contentEl.classList.contains('hidden')).toBe(false);
  });

  // The height limit is only for the fade. Left in place it cuts off content
  // that is added later, or a nested accordion that is opened.
  it('lifts the height limit once the open fade has ended', () => {
    mountContent();
    itemEl._h_accordionItem.expanded = true;
    expect(contentEl.style.maxHeight).toMatch(/px$/);
    contentEl.dispatchEvent(new Event('transitionend'));
    expect(contentEl.style.maxHeight).toBe('');
    expect(contentEl.classList.contains('hidden')).toBe(false);
  });

  it('lifts the height limit via the fallback timer when transitionend never fires', () => {
    vi.useFakeTimers();
    mountContent();
    itemEl._h_accordionItem.expanded = true;
    expect(contentEl.style.maxHeight).toMatch(/px$/);
    vi.advanceTimersByTime(250);
    expect(contentEl.style.maxHeight).toBe('');
  });

  it('collapses from a lifted height limit to nothing', () => {
    mountContent();
    itemEl._h_accordionItem.expanded = true;
    contentEl.dispatchEvent(new Event('transitionend'));
    itemEl._h_accordionItem.expanded = false;
    expect(contentEl.style.maxHeight).toBe('0px');
    contentEl.dispatchEvent(new Event('transitionend'));
    expect(contentEl.classList.contains('hidden')).toBe(true);
  });

  // Alpine runs the opening step in a timer. A state that goes open and closed
  // again before that timer must not fade the content in while it is closed.
  it('is hidden at once and stays invisible when it is closed again before the opening step runs', () => {
    mountContent();
    const pending = [];
    alpine.nextTick = (fn) => pending.push(fn);
    itemEl._h_accordionItem.expanded = true;
    expect(contentEl.classList.contains('hidden')).toBe(false);
    itemEl._h_accordionItem.expanded = false;
    // Nothing was shown yet, so it does not wait for a fade.
    expect(contentEl.classList.contains('hidden')).toBe(true);
    expect(contentEl.classList.contains('pb-0')).toBe(true);
    expect(contentEl.classList.contains('pb-4')).toBe(false);
    expect(pending).toHaveLength(1);
    pending[0]();
    expect(contentEl.classList.contains('opacity-0')).toBe(true);
    expect(contentEl.classList.contains('hidden')).toBe(true);
  });

  it('opens as usual after an opening step that was called off', () => {
    mountContent();
    const pending = [];
    alpine.nextTick = (fn) => pending.push(fn);
    itemEl._h_accordionItem.expanded = true;
    itemEl._h_accordionItem.expanded = false;
    itemEl._h_accordionItem.expanded = true;
    for (const fn of pending) fn();
    expect(contentEl.classList.contains('hidden')).toBe(false);
    expect(contentEl.classList.contains('opacity-0')).toBe(false);
    expect(contentEl.classList.contains('pb-4')).toBe(true);
    // Once shown, a close fades out again instead of hiding at once.
    itemEl._h_accordionItem.expanded = false;
    expect(contentEl.classList.contains('hidden')).toBe(false);
    contentEl.dispatchEvent(new Event('transitionend'));
    expect(contentEl.classList.contains('hidden')).toBe(true);
  });
});
