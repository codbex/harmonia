import { beforeEach, describe, expect, it, vi } from 'vitest';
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

  it('writes back through an assignable expression', () => {
    const evaluated = [];
    let first = true;
    const evaluate = vi.fn((expr) => {
      evaluated.push(expr);
      if (first) {
        first = false;
        return true;
      }
      return false;
    });
    mountDirective(expansionPanelPlugin, 'h-exp-panel-item', el, { expression: 'panel.open', original: 'x-h-exp-panel-item' }, { evaluate });

    expect(evaluated).toContain('panel.open = true');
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
});
