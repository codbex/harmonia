import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import expansionPanelPlugin from '../../src/components/expansion-panel.js';
import { createMockAlpine, mountDirective } from '../test-utils.js';

describe('h-exp-panel', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
    document.body.appendChild(el);
  });

  it('registers all expansion panel directives', () => {
    const { alpine } = mountDirective(expansionPanelPlugin, 'h-exp-panel', el);
    expect(alpine._directives['h-exp-panel']).toBeDefined();
    expect(alpine._directives['h-exp-panel-item']).toBeDefined();
    expect(alpine._directives['h-exp-panel-trigger']).toBeDefined();
    expect(alpine._directives['h-exp-panel-content']).toBeDefined();
  });

  it('adds base classes', () => {
    mountDirective(expansionPanelPlugin, 'h-exp-panel', el);
    expect(el.classList.contains('vbox')).toBe(true);
    expect(el.classList.contains('h-full')).toBe(true);
    expect(el.classList.contains('group/exp')).toBe(true);
  });

  it('sets data-slot="exp-panel"', () => {
    mountDirective(expansionPanelPlugin, 'h-exp-panel', el);
    expect(el.getAttribute('data-slot')).toBe('exp-panel');
  });
});

describe('h-exp-panel-item', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
    document.body.appendChild(el);
  });

  it('adds base classes', () => {
    mountDirective(expansionPanelPlugin, 'h-exp-panel-item', el, { expression: 'false' }, { evaluate: vi.fn().mockReturnValue(false) });
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('flex-col')).toBe(true);
    expect(el.classList.contains('overflow-hidden')).toBe(true);
    expect(el.classList.contains('h-full')).toBe(true);
    expect(el.classList.contains('border-b')).toBe(true);
  });

  it('sets data-slot="exp-panel-item"', () => {
    mountDirective(expansionPanelPlugin, 'h-exp-panel-item', el, { expression: 'false' }, { evaluate: vi.fn().mockReturnValue(false) });
    expect(el.getAttribute('data-slot')).toBe('exp-panel-item');
  });

  it('creates reactive _h_expPanelItem', () => {
    mountDirective(expansionPanelPlugin, 'h-exp-panel-item', el, { expression: 'false' }, { evaluate: vi.fn().mockReturnValue(false) });
    expect(el._h_expPanelItem).toBeDefined();
    expect(typeof el._h_expPanelItem.id).toBe('string');
    expect(typeof el._h_expPanelItem.controls).toBe('string');
    expect(el._h_expPanelItem.id).not.toBe(el._h_expPanelItem.controls);
  });

  it('derives the trigger and content ids from the element id when present', () => {
    el.setAttribute('id', 'custom-id');
    mountDirective(expansionPanelPlugin, 'h-exp-panel-item', el, { expression: 'false' }, { evaluate: vi.fn().mockReturnValue(false) });
    expect(el._h_expPanelItem.id).toBe('custom-id-trigger');
    expect(el._h_expPanelItem.controls).toBe('custom-id-content');
  });

  it('generates distinct ids for items without an element id', () => {
    const sibling = document.createElement('div');
    document.body.appendChild(sibling);
    mountDirective(expansionPanelPlugin, 'h-exp-panel-item', el, { expression: 'false' }, { evaluate: vi.fn().mockReturnValue(false) });
    mountDirective(expansionPanelPlugin, 'h-exp-panel-item', sibling, { expression: 'false' }, { evaluate: vi.fn().mockReturnValue(false) });
    expect(el._h_expPanelItem.id).toBeTruthy();
    expect(el._h_expPanelItem.controls).toBeTruthy();
    expect(el._h_expPanelItem.id).not.toBe(sibling._h_expPanelItem.id);
    expect(el._h_expPanelItem.controls).not.toBe(sibling._h_expPanelItem.controls);
  });

  it('starts collapsed when expression is false', () => {
    mountDirective(expansionPanelPlugin, 'h-exp-panel-item', el, { expression: 'false' }, { evaluate: vi.fn().mockReturnValue(false) });
    // expanded is whatever evaluate returns
    expect(el._h_expPanelItem.expanded).toBe(false);
    expect(el.classList.contains('flex-[0_1_0]')).toBe(true);
  });

  it('starts expanded when expression is true', () => {
    mountDirective(expansionPanelPlugin, 'h-exp-panel-item', el, { expression: 'true' }, { evaluate: vi.fn().mockReturnValue(true) });
    expect(el._h_expPanelItem.expanded).toBe(true);
    expect(el.classList.contains('flex-[1_1_0]')).toBe(true);
  });

  it('reports a non-assignable expression instead of failing with a bare SyntaxError', () => {
    const expression = 'ready ? open : false';
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    // The read disagrees with the item's own state, so without the check the
    // directive would attempt the write-back.
    let first = true;
    const evaluated = [];
    const evaluate = vi.fn((expr) => {
      evaluated.push(expr);
      if (first) {
        first = false;
        return true;
      }
      return false;
    });

    mountDirective(expansionPanelPlugin, 'h-exp-panel-item', el, { expression, original: 'x-h-exp-panel-item' }, { evaluate });

    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
    const message = consoleErrorSpy.mock.calls[0][0];
    expect(message).toContain('x-h-exp-panel-item');
    expect(message).toContain(expression);
    // The invalid assignment must never reach the evaluator, since Alpine would
    // rethrow the SyntaxError asynchronously where nothing can catch it.
    expect(evaluated.some((expr) => expr.includes(' = '))).toBe(false);

    consoleErrorSpy.mockRestore();
  });

  // The header's button changes the state, and the expression follows it.
  it('writes back through an assignable expression once the state moves away from it', () => {
    const page = createMockAlpine().reactive({ open: true });
    const evaluated = [];
    const evaluate = vi.fn((expr) => {
      evaluated.push(expr);
      if (expr === 'panel.open = false') page.open = false;
      return page.open;
    });
    mountDirective(expansionPanelPlugin, 'h-exp-panel-item', el, { expression: 'panel.open', original: 'x-h-exp-panel-item' }, { evaluate, evaluateLater: () => (cb) => cb(page.open) });
    expect(evaluated.some((expr) => expr.includes(' = '))).toBe(false);

    el._h_expPanelItem.expanded = false;
    expect(evaluated).toContain('panel.open = false');
    expect(el.classList.contains('flex-[0_1_0]')).toBe(true);
  });

  // Written back, the value the page had just set would return to what it was,
  // and the header and the content would keep the old state.
  it('follows a value the page changes, and does not write it back', () => {
    const page = createMockAlpine().reactive({ open: true });
    const evaluated = [];
    const evaluate = vi.fn((expr) => {
      evaluated.push(expr);
      return page.open;
    });
    mountDirective(expansionPanelPlugin, 'h-exp-panel-item', el, { expression: 'panel.open', original: 'x-h-exp-panel-item' }, { evaluate, evaluateLater: () => (cb) => cb(page.open) });
    expect(el._h_expPanelItem.expanded).toBe(true);
    expect(el.classList.contains('flex-[1_1_0]')).toBe(true);

    page.open = false;
    expect(el._h_expPanelItem.expanded).toBe(false);
    expect(el.classList.contains('flex-[0_1_0]')).toBe(true);
    expect(el.classList.contains('flex-[1_1_0]')).toBe(false);

    page.open = true;
    expect(el._h_expPanelItem.expanded).toBe(true);
    expect(el.classList.contains('flex-[1_1_0]')).toBe(true);
    expect(evaluated.some((expr) => expr.includes(' = '))).toBe(false);
  });

  it('still expands and collapses with an expression that cannot be assigned to', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const evaluated = [];
    const evaluate = vi.fn((expr) => {
      evaluated.push(expr);
      return true;
    });
    mountDirective(expansionPanelPlugin, 'h-exp-panel-item', el, { expression: 'ready ? open : false', original: 'x-h-exp-panel-item' }, { evaluate, evaluateLater: () => (cb) => cb(true) });
    expect(el.classList.contains('flex-[1_1_0]')).toBe(true);

    el._h_expPanelItem.expanded = false;
    expect(el.classList.contains('flex-[0_1_0]')).toBe(true);
    expect(evaluated.some((expr) => expr.includes(' = '))).toBe(false);
    consoleErrorSpy.mockRestore();
  });

  it('never writes back when the item owns its own state', () => {
    const evaluated = [];
    const evaluate = vi.fn((expr) => {
      evaluated.push(expr);
      return true;
    });
    mountDirective(expansionPanelPlugin, 'h-exp-panel-item', el, { expression: 'true' }, { evaluate });

    expect(evaluated.some((expr) => expr.includes('='))).toBe(false);
  });
});

describe('h-exp-panel-trigger', () => {
  let panelItemEl, triggerEl;

  beforeEach(() => {
    panelItemEl = document.createElement('div');
    panelItemEl._h_expPanelItem = { id: 'item-1', controls: 'content-1', expanded: false };

    triggerEl = document.createElement('h2');
    panelItemEl.appendChild(triggerEl);
    document.body.appendChild(panelItemEl);
  });

  it('adds header layout classes', () => {
    mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'h-exp-panel-trigger', expression: '' });
    expect(triggerEl.classList.contains('flex')).toBe(true);
    expect(triggerEl.classList.contains('h-12')).toBe(true);
    expect(triggerEl.classList.contains('bg-object-header')).toBe(true);
  });

  it('sets data-slot="exp-panel-header" on the heading', () => {
    mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'h-exp-panel-trigger', expression: '' });
    expect(triggerEl.getAttribute('data-slot')).toBe('exp-panel-header');
  });

  it('creates a button with data-slot="exp-panel-trigger"', () => {
    mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'h-exp-panel-trigger', expression: '' });
    const btn = triggerEl.querySelector('[data-slot="exp-panel-trigger"]');
    expect(btn).toBeTruthy();
    expect(btn.tagName).toBe('BUTTON');
  });

  it('sets aria-expanded on button', () => {
    mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'h-exp-panel-trigger', expression: '' });
    const btn = triggerEl.querySelector('button');
    expect(btn.getAttribute('aria-expanded')).toBe('false');
  });

  // The page can expand and collapse an item through its expression, with no click on the button.
  it('follows the state of its item with aria-expanded', () => {
    panelItemEl._h_expPanelItem = createMockAlpine().reactive({ id: 'item-1', controls: 'content-1', expanded: false });
    mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'h-exp-panel-trigger', expression: '' });
    const btn = triggerEl.querySelector('button');
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    panelItemEl._h_expPanelItem.expanded = true;
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    panelItemEl._h_expPanelItem.expanded = false;
    expect(btn.getAttribute('aria-expanded')).toBe('false');
  });

  // An item bound to a count or a text holds that value as its state, and the attribute takes `true` or `false` only.
  it.each([
    [3, 'true'],
    ['open', 'true'],
    [0, 'false'],
    [null, 'false'],
    [undefined, 'false'],
  ])('writes a state of %s into aria-expanded as %s', (state, expected) => {
    panelItemEl._h_expPanelItem = createMockAlpine().reactive({ id: 'item-1', controls: 'content-1', expanded: !state });
    mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'h-exp-panel-trigger', expression: '' });
    panelItemEl._h_expPanelItem.expanded = state;
    expect(triggerEl.querySelector('button').getAttribute('aria-expanded')).toBe(expected);
  });

  it('sets aria-controls on button', () => {
    mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'h-exp-panel-trigger', expression: '' });
    const btn = triggerEl.querySelector('button');
    expect(btn.getAttribute('aria-controls')).toBe('content-1');
  });

  // Regression: the state had no id property, so every button got id="undefined".
  it('sets the item id on the button', () => {
    mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'h-exp-panel-trigger', expression: '' });
    const btn = triggerEl.querySelector('button');
    expect(btn.getAttribute('id')).toBe('item-1');
  });

  it('calls cleanup', () => {
    const { ctx } = mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'h-exp-panel-trigger', expression: '' });
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  it('throws if element is not a heading', () => {
    const div = document.createElement('div');
    panelItemEl.appendChild(div);
    expect(() => mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', div, { original: 'h-exp-panel-trigger', expression: '' })).toThrow();
  });

  it('throws if no exp-panel-item parent', () => {
    const orphan = document.createElement('h2');
    document.body.appendChild(orphan);
    expect(() => mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', orphan, { original: 'h-exp-panel-trigger', expression: '' })).toThrow();
  });

  // The content hands focus to it when the panel collapses around the focused element.
  it('registers its button with the item, and clears it on cleanup while it is still the registered one', () => {
    const { ctx } = mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'h-exp-panel-trigger', expression: '' });
    const btn = triggerEl.querySelector('button');
    expect(panelItemEl._h_expPanelItem.trigger).toBe(btn);

    // An x-if swap can mount the new header before the old one is cleaned up.
    const swapped = document.createElement('h2');
    panelItemEl.appendChild(swapped);
    const next = mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', swapped, { original: 'h-exp-panel-trigger', expression: '' });
    const nextBtn = swapped.querySelector('button');
    expect(panelItemEl._h_expPanelItem.trigger).toBe(nextBtn);
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    expect(panelItemEl._h_expPanelItem.trigger).toBe(nextBtn);

    next.ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    expect(panelItemEl._h_expPanelItem.trigger).toBeUndefined();
  });

  // Each of these replaces the content of its element, and the button with it.
  it.each(['x-text', 'x-html', 'x-h-translate', 'x-h-date-format', 'x-h-include'])('throws for %s on the header itself', (attribute) => {
    triggerEl.setAttribute(attribute, 'title');
    expect(() => mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'x-h-exp-panel-trigger', expression: '' })).toThrow(
      `x-h-exp-panel-trigger cannot be used on an element with ${attribute}, give the title as its expression`
    );
  });

  it('takes the text written inside the header as the title when there is no expression', () => {
    triggerEl.textContent = '\n  Shipping\n  and returns\n';
    const evaluateLater = vi.fn();
    mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'h-exp-panel-trigger', expression: '' }, { evaluateLater });
    const btn = triggerEl.querySelector('button');
    expect(btn.textContent).toBe('Shipping and returns');
    expect(triggerEl.childNodes.length).toBe(1);
    expect(triggerEl.firstChild).toBe(btn);
    expect(evaluateLater).not.toHaveBeenCalled();
  });

  it.each([null, undefined])('takes the text written inside the header as the title when the expression gives %s', (value) => {
    triggerEl.textContent = 'Shipping';
    mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'h-exp-panel-trigger', expression: 'title' }, { evaluateLater: () => (cb) => cb(value) });
    expect(triggerEl.querySelector('button').textContent).toBe('Shipping');
    expect(triggerEl.childNodes.length).toBe(1);
  });

  it('replaces the text written inside the header with the title of the expression', () => {
    triggerEl.textContent = 'Shipping';
    mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'h-exp-panel-trigger', expression: 'title' }, { evaluateLater: () => (cb) => cb('Returns') });
    expect(triggerEl.querySelector('button').textContent).toBe('Returns');
    expect(triggerEl.textContent).toBe('Returns');
  });

  it('shows the text written inside the header again when the expression turns null', () => {
    triggerEl.textContent = 'Shipping';
    const state = createMockAlpine().reactive({ title: 'Returns' });
    mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'h-exp-panel-trigger', expression: 'title' }, { evaluateLater: () => (cb) => cb(state.title) });
    const btn = triggerEl.querySelector('button');
    expect(btn.textContent).toBe('Returns');
    state.title = null;
    expect(btn.textContent).toBe('Shipping');
  });
});

describe('h-exp-panel-content', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
    document.body.appendChild(el);
  });

  it('adds flex-1 and overflow-scroll classes', () => {
    mountDirective(expansionPanelPlugin, 'h-exp-panel-content', el);
    expect(el.classList.contains('flex-1')).toBe(true);
    expect(el.classList.contains('overflow-scroll')).toBe(true);
  });

  it('sets data-slot="exp-panel-content"', () => {
    mountDirective(expansionPanelPlugin, 'h-exp-panel-content', el);
    expect(el.getAttribute('data-slot')).toBe('exp-panel-content');
  });

  it('sets id and aria-labelledby from the parent item', () => {
    const itemEl = document.createElement('div');
    itemEl._h_expPanelItem = { id: 'item-1', controls: 'content-1', expanded: false };
    itemEl.appendChild(el);
    document.body.appendChild(itemEl);
    mountDirective(expansionPanelPlugin, 'h-exp-panel-content', el);
    expect(el.getAttribute('id')).toBe('content-1');
    expect(el.getAttribute('aria-labelledby')).toBe('item-1');
  });

  // An element with no role must not be named, so the label needs the role.
  it('is a region, so its aria-labelledby names it', () => {
    const itemEl = document.createElement('div');
    itemEl._h_expPanelItem = { id: 'item-1', controls: 'content-1', expanded: false };
    itemEl.appendChild(el);
    document.body.appendChild(itemEl);
    mountDirective(expansionPanelPlugin, 'h-exp-panel-content', el);
    expect(el.getAttribute('role')).toBe('region');
  });

  it('keeps a role the user wrote', () => {
    const itemEl = document.createElement('div');
    itemEl._h_expPanelItem = { id: 'item-1', controls: 'content-1', expanded: false };
    itemEl.appendChild(el);
    document.body.appendChild(itemEl);
    el.setAttribute('role', 'group');
    mountDirective(expansionPanelPlugin, 'h-exp-panel-content', el);
    expect(el.getAttribute('role')).toBe('group');
    expect(el.getAttribute('aria-labelledby')).toBe('item-1');
  });

  it("keeps an id written on the content, follows a bound one that changes, and the trigger's aria-controls points at it", async () => {
    const itemEl = document.createElement('div');
    itemEl._h_expPanelItem = createMockAlpine().reactive({ id: 'item-1', controls: 'content-1', expanded: false });
    const triggerEl = document.createElement('h2');
    itemEl.append(triggerEl, el);
    document.body.appendChild(itemEl);
    el.setAttribute('id', 'own');
    mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'h-exp-panel-trigger', expression: '' });
    mountDirective(expansionPanelPlugin, 'h-exp-panel-content', el);
    const button = triggerEl.querySelector('button');
    expect(el.getAttribute('id')).toBe('own');
    expect(button.getAttribute('aria-controls')).toBe('own');
    el.setAttribute('id', 'bound');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(button.getAttribute('aria-controls')).toBe('bound');
  });

  it('draws its focus ring along its inside edge', () => {
    mountDirective(expansionPanelPlugin, 'h-exp-panel-content', el);
    for (const name of ['outline-ring/50', '-outline-offset-[--spacing(0.75)]', 'focus-visible:outline-[--spacing(0.75)]']) {
      expect(el.classList.contains(name)).toBe(true);
    }
  });

  describe('in a panel that collapses', () => {
    let itemEl, triggerEl, button, observers, OriginalResizeObserver;

    beforeEach(() => {
      observers = [];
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
      itemEl = document.createElement('div');
      itemEl._h_expPanelItem = createMockAlpine().reactive({ id: 'item-1', controls: 'content-1', expanded: true, trigger: undefined });
      triggerEl = document.createElement('h2');
      itemEl.append(triggerEl, el);
      document.body.appendChild(itemEl);
      mountDirective(expansionPanelPlugin, 'h-exp-panel-trigger', triggerEl, { original: 'h-exp-panel-trigger', expression: '' });
      button = triggerEl.querySelector('button');
    });

    afterEach(() => {
      global.ResizeObserver = OriginalResizeObserver;
      document.body.innerHTML = '';
    });

    // A collapsed panel clips its content away but still renders it.
    it('is inert while its panel is collapsed', () => {
      mountDirective(expansionPanelPlugin, 'h-exp-panel-content', el);
      expect(el.hasAttribute('inert')).toBe(false);
      itemEl._h_expPanelItem.expanded = false;
      expect(el.hasAttribute('inert')).toBe(true);
      itemEl._h_expPanelItem.expanded = true;
      expect(el.hasAttribute('inert')).toBe(false);
    });

    it('starts inert in a panel that starts collapsed', () => {
      itemEl._h_expPanelItem.expanded = false;
      mountDirective(expansionPanelPlugin, 'h-exp-panel-content', el);
      expect(el.hasAttribute('inert')).toBe(true);
    });

    // Focus left in content that goes inert would drop to the page.
    it('hands focus to the button of its panel when the panel collapses around the focused element', () => {
      const inside = document.createElement('button');
      el.appendChild(inside);
      mountDirective(expansionPanelPlugin, 'h-exp-panel-content', el);
      inside.focus();
      expect(document.activeElement).toBe(inside);
      itemEl._h_expPanelItem.expanded = false;
      expect(document.activeElement).toBe(button);
      expect(el.hasAttribute('inert')).toBe(true);
    });

    it('leaves focus where it is when it is outside the content', () => {
      const outside = document.createElement('button');
      document.body.appendChild(outside);
      mountDirective(expansionPanelPlugin, 'h-exp-panel-content', el);
      outside.focus();
      itemEl._h_expPanelItem.expanded = false;
      expect(document.activeElement).toBe(outside);
    });

    // A collapsed content has no height and still holds everything, so its sizes alone say that it scrolls.
    it('is a tab stop only while its panel is expanded and it scrolls', () => {
      const { ctx } = mountDirective(expansionPanelPlugin, 'h-exp-panel-content', el);
      Object.defineProperty(el, 'scrollHeight', { value: 900, configurable: true });
      Object.defineProperty(el, 'clientHeight', { value: 300, configurable: true });
      observers[0].cb();
      expect(el.getAttribute('tabindex')).toBe('0');

      itemEl._h_expPanelItem.expanded = false;
      Object.defineProperty(el, 'clientHeight', { value: 0, configurable: true });
      observers[0].cb();
      expect(el.hasAttribute('tabindex')).toBe(false);

      itemEl._h_expPanelItem.expanded = true;
      Object.defineProperty(el, 'clientHeight', { value: 300, configurable: true });
      observers[0].cb();
      expect(el.getAttribute('tabindex')).toBe('0');

      Object.defineProperty(el, 'scrollHeight', { value: 300, configurable: true });
      observers[0].cb();
      expect(el.hasAttribute('tabindex')).toBe(false);

      ctx.cleanup.mock.calls.forEach(([fn]) => fn());
      expect(observers[0].disconnect).toHaveBeenCalled();
    });
  });
});
