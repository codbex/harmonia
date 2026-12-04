import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import activityPlugin from '../../src/components/activity.js';
import { createMockAlpine, mountDirective } from '../test-utils.js';

// happy-dom does not implement window.matchMedia
vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false, addListener: vi.fn(), removeListener: vi.fn() }));

const DIRECTIVES = ['h-activity', 'h-activity-line', 'h-activity-icon', 'h-activity-title', 'h-activity-description', 'h-activity-item', 'h-activity-trigger', 'h-activity-content'];

function createItem(expanded = false) {
  const item = document.createElement('div');
  item._h_activity_item = createMockAlpine().reactive({ id: 'item-1', controls: 'content-1', expanded, toggle: vi.fn() });
  document.body.appendChild(item);
  return item;
}

describe('h-activity', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('registers all activity directives', () => {
    const { alpine } = mountDirective(activityPlugin, 'h-activity', el);
    for (const name of DIRECTIVES) {
      expect(alpine._directives[name]).toBeDefined();
    }
  });

  it('adds base classes', () => {
    mountDirective(activityPlugin, 'h-activity', el);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('flex-col')).toBe(true);
    expect(el.classList.contains('gap-2')).toBe(true);
    expect(el.classList.contains('w-full')).toBe(false);
  });

  it('sets data-slot="activity"', () => {
    mountDirective(activityPlugin, 'h-activity', el);
    expect(el.getAttribute('data-slot')).toBe('activity');
  });

  it('adds no role', () => {
    mountDirective(activityPlugin, 'h-activity', el);
    expect(el.hasAttribute('role')).toBe(false);
  });
});

describe('h-activity-line', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('span');
  });

  it('adds base, variant and status classes', () => {
    mountDirective(activityPlugin, 'h-activity-line', el);
    expect(el.classList.contains('text-foreground')).toBe(true);
    expect(el.classList.contains('text-muted-foreground')).toBe(false);
    expect(el.classList.contains('max-w-full')).toBe(true);
    expect(el.classList.contains('data-[variant=negative]:text-negative')).toBe(true);
    expect(el.classList.contains('data-[status=pending]:opacity-disabled')).toBe(true);
  });

  it('sets data-slot="activity-line"', () => {
    mountDirective(activityPlugin, 'h-activity-line', el);
    expect(el.getAttribute('data-slot')).toBe('activity-line');
  });

  it('leaves the author status untouched', () => {
    el.setAttribute('data-status', 'running');
    mountDirective(activityPlugin, 'h-activity-line', el);
    expect(el.getAttribute('data-status')).toBe('running');
  });
});

describe('h-activity-icon', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('span');
  });

  it('adds base classes', () => {
    mountDirective(activityPlugin, 'h-activity-icon', el);
    expect(el.classList.contains('size-4')).toBe(true);
    expect(el.classList.contains('svg-defaults')).toBe(true);
    expect(el.classList.contains('shrink-0')).toBe(true);
  });

  it('sets data-slot="activity-icon"', () => {
    mountDirective(activityPlugin, 'h-activity-icon', el);
    expect(el.getAttribute('data-slot')).toBe('activity-icon');
  });

  it('hides itself from assistive technology', () => {
    mountDirective(activityPlugin, 'h-activity-icon', el);
    expect(el.getAttribute('aria-hidden')).toBe('true');
  });

  it('stays hidden over an author aria-hidden', () => {
    el.setAttribute('aria-hidden', 'false');
    mountDirective(activityPlugin, 'h-activity-icon', el);
    expect(el.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('h-activity-title', () => {
  it('truncates and sets data-slot="activity-title"', () => {
    const el = document.createElement('span');
    mountDirective(activityPlugin, 'h-activity-title', el);
    expect(el.classList.contains('truncate')).toBe(true);
    expect(el.classList.contains('min-w-0')).toBe(true);
    expect(el.classList.contains('underline-offset-4')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('activity-title');
  });
});

describe('h-activity-description', () => {
  it('adds base classes and sets data-slot="activity-description"', () => {
    const el = document.createElement('span');
    mountDirective(activityPlugin, 'h-activity-description', el);
    expect(el.classList.contains('shrink-0')).toBe(true);
    expect(el.classList.contains('tabular-nums')).toBe(true);
    expect(el.classList.contains('text-muted-foreground')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('activity-description');
  });
});

describe('h-activity-item', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
    document.body.appendChild(el);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('adds base classes', () => {
    mountDirective(activityPlugin, 'h-activity-item', el);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('flex-col')).toBe(true);
    expect(el.classList.contains('min-w-0')).toBe(true);
    expect(el.classList.contains('w-full')).toBe(false);
  });

  it('sets data-slot="activity-item"', () => {
    mountDirective(activityPlugin, 'h-activity-item', el);
    expect(el.getAttribute('data-slot')).toBe('activity-item');
  });

  it('creates reactive _h_activity_item with distinct ids', () => {
    mountDirective(activityPlugin, 'h-activity-item', el);
    expect(typeof el._h_activity_item.id).toBe('string');
    expect(typeof el._h_activity_item.controls).toBe('string');
    expect(el._h_activity_item.id).not.toBe(el._h_activity_item.controls);
  });

  it('derives the trigger and content ids from the element id when present', () => {
    el.setAttribute('id', 'step');
    mountDirective(activityPlugin, 'h-activity-item', el);
    expect(el._h_activity_item.id).toBe('step-trigger');
    expect(el._h_activity_item.controls).toBe('step-content');
  });

  it('starts closed without an expression', () => {
    mountDirective(activityPlugin, 'h-activity-item', el);
    expect(el._h_activity_item.expanded).toBe(false);
  });

  it('starts closed on a literal false and open on a literal true', () => {
    mountDirective(activityPlugin, 'h-activity-item', el, { expression: 'false' });
    expect(el._h_activity_item.expanded).toBe(false);
    const other = document.createElement('div');
    mountDirective(activityPlugin, 'h-activity-item', other, { expression: 'true' });
    expect(other._h_activity_item.expanded).toBe(true);
  });

  it('toggle flips a literal state and writes nothing back', () => {
    const evaluate = vi.fn();
    mountDirective(activityPlugin, 'h-activity-item', el, { expression: 'false' }, { evaluate });
    el._h_activity_item.toggle();
    expect(el._h_activity_item.expanded).toBe(true);
    el._h_activity_item.toggle();
    expect(el._h_activity_item.expanded).toBe(false);
    expect(evaluate).not.toHaveBeenCalled();
  });

  it('reads a controlled expression into the state', () => {
    mountDirective(activityPlugin, 'h-activity-item', el, { expression: 'step.open' }, { evaluateLater: () => (cb) => cb(true) });
    expect(el._h_activity_item.expanded).toBe(true);
  });

  it('toggle on a controlled item writes the expression and leaves the state to the read', () => {
    const evaluate = vi.fn();
    mountDirective(activityPlugin, 'h-activity-item', el, { expression: 'step.open' }, { evaluate, evaluateLater: () => (cb) => cb(true) });
    el._h_activity_item.toggle();
    expect(evaluate).toHaveBeenCalledWith('step.open = false');
    expect(el._h_activity_item.expanded).toBe(true);
  });

  it('reports a non-assignable expression instead of failing with a bare SyntaxError', () => {
    const expression = 'ready ? open : false';
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const evaluate = vi.fn();
    mountDirective(activityPlugin, 'h-activity-item', el, { expression, original: 'x-h-activity-item' }, { evaluate, evaluateLater: () => (cb) => cb(false) });

    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
    const message = consoleErrorSpy.mock.calls[0][0];
    expect(message).toContain('x-h-activity-item');
    expect(message).toContain(expression);

    // The invalid assignment must never reach the evaluator, since Alpine would
    // rethrow the SyntaxError asynchronously where nothing can catch it.
    el._h_activity_item.toggle();
    expect(evaluate.mock.calls.some(([expr]) => expr.includes(' = '))).toBe(false);
  });
});

describe('h-activity-trigger', () => {
  let item, el;

  beforeEach(() => {
    item = createItem();
    el = document.createElement('button');
    item.appendChild(el);
  });

  it('throws when not on a button', () => {
    const div = document.createElement('div');
    item.appendChild(div);
    expect(() => mountDirective(activityPlugin, 'h-activity-trigger', div, { original: 'x-h-activity-trigger' })).toThrow('x-h-activity-trigger must be a button element');
  });

  it('throws when not inside an item', () => {
    const loose = document.createElement('button');
    document.body.appendChild(loose);
    expect(() => mountDirective(activityPlugin, 'h-activity-trigger', loose, { original: 'x-h-activity-trigger' })).toThrow('x-h-activity-trigger must be inside an x-h-activity-item element');
  });

  it('is always a plain button, even over an author type', () => {
    mountDirective(activityPlugin, 'h-activity-trigger', el);
    expect(el.getAttribute('type')).toBe('button');
    const submit = document.createElement('button');
    submit.setAttribute('type', 'submit');
    item.appendChild(submit);
    mountDirective(activityPlugin, 'h-activity-trigger', submit);
    expect(submit.getAttribute('type')).toBe('button');
  });

  it('adds base classes', () => {
    mountDirective(activityPlugin, 'h-activity-trigger', el);
    expect(el.classList.contains('focus-ring')).toBe(true);
    expect(el.classList.contains('cursor-pointer')).toBe(true);
    expect(el.classList.contains('text-foreground')).toBe(true);
    expect(el.classList.contains('[&:hover_[data-slot=activity-title]]:underline')).toBe(true);
    expect(el.classList.contains('has-[[data-variant=negative]]:text-negative')).toBe(true);
  });

  it('sets data-slot="activity-trigger"', () => {
    mountDirective(activityPlugin, 'h-activity-trigger', el);
    expect(el.getAttribute('data-slot')).toBe('activity-trigger');
  });

  it('links itself to the content and reports the closed state', () => {
    mountDirective(activityPlugin, 'h-activity-trigger', el);
    expect(el.getAttribute('id')).toBe('item-1');
    expect(el.getAttribute('aria-controls')).toBe('content-1');
    expect(el.getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps an author id and hands it to the item, so the content is labelled by it', () => {
    el.setAttribute('id', 'step-button');
    mountDirective(activityPlugin, 'h-activity-trigger', el);
    expect(el.getAttribute('id')).toBe('step-button');
    expect(item._h_activity_item.id).toBe('step-button');
  });

  it('follows a content that claims its own id', () => {
    mountDirective(activityPlugin, 'h-activity-trigger', el);
    item._h_activity_item.controls = 'step-output';
    expect(el.getAttribute('aria-controls')).toBe('step-output');
  });

  it('appends a hidden chevron after the line', () => {
    el.appendChild(document.createElement('span'));
    mountDirective(activityPlugin, 'h-activity-trigger', el);
    const chevron = el.lastElementChild;
    expect(chevron.tagName.toLowerCase()).toBe('svg');
    expect(chevron.getAttribute('data-slot')).toBe('activity-chevron');
    expect(chevron.getAttribute('aria-hidden')).toBe('true');
    expect(chevron.getAttribute('role')).toBe('presentation');
    expect(chevron.classList.contains('[[aria-expanded=true]>&]:rotate-90')).toBe(true);
  });

  it('toggles the item on click', () => {
    mountDirective(activityPlugin, 'h-activity-trigger', el);
    el.click();
    expect(item._h_activity_item.toggle).toHaveBeenCalledTimes(1);
  });

  it('follows the open state', () => {
    mountDirective(activityPlugin, 'h-activity-trigger', el);
    item._h_activity_item.expanded = true;
    expect(el.getAttribute('aria-expanded')).toBe('true');
  });

  it('removes the click listener on cleanup', () => {
    const { ctx } = mountDirective(activityPlugin, 'h-activity-trigger', el);
    ctx.cleanup.mock.calls[0][0]();
    el.click();
    expect(item._h_activity_item.toggle).not.toHaveBeenCalled();
  });
});

describe('h-activity-content', () => {
  let item, el;

  beforeEach(() => {
    item = createItem();
    el = document.createElement('div');
    item.appendChild(el);
  });

  it('throws when not inside an item', () => {
    const loose = document.createElement('div');
    document.body.appendChild(loose);
    expect(() => mountDirective(activityPlugin, 'h-activity-content', loose, { original: 'x-h-activity-content' })).toThrow('x-h-activity-content must be inside an x-h-activity-item element');
  });

  it('adds base classes and starts hidden', () => {
    mountDirective(activityPlugin, 'h-activity-content', el);
    expect(el.classList.contains('hidden')).toBe(true);
    expect(el.classList.contains('overflow-hidden')).toBe(true);
    expect(el.classList.contains('text-foreground')).toBe(true);
    expect(el.classList.contains('border-l')).toBe(true);
    expect(el.classList.contains('pt-0')).toBe(true);
    expect(el.classList.contains('pb-0')).toBe(true);
    expect(el.classList.contains('opacity-0')).toBe(true);
  });

  it('sets data-slot="activity-content"', () => {
    mountDirective(activityPlugin, 'h-activity-content', el);
    expect(el.getAttribute('data-slot')).toBe('activity-content');
  });

  it('is labelled by its trigger', () => {
    mountDirective(activityPlugin, 'h-activity-content', el);
    expect(el.getAttribute('id')).toBe('content-1');
    expect(el.getAttribute('aria-labelledby')).toBe('item-1');
  });

  it('keeps an author id and hands it to the item, so the trigger controls it', () => {
    el.setAttribute('id', 'step-output');
    mountDirective(activityPlugin, 'h-activity-content', el);
    expect(el.getAttribute('id')).toBe('step-output');
    expect(item._h_activity_item.controls).toBe('step-output');
  });

  it('follows a trigger that claims its own id', () => {
    mountDirective(activityPlugin, 'h-activity-content', el);
    item._h_activity_item.id = 'step-button';
    expect(el.getAttribute('aria-labelledby')).toBe('step-button');
  });

  it('calls cleanup', () => {
    const { ctx } = mountDirective(activityPlugin, 'h-activity-content', el);
    expect(ctx.cleanup).toHaveBeenCalled();
  });
});

describe('h-activity-content expand and collapse', () => {
  let item, el;

  beforeEach(() => {
    item = createItem();
    el = document.createElement('div');
    item.appendChild(el);
    mountDirective(activityPlugin, 'h-activity-content', el);
  });

  afterEach(() => {
    vi.useRealTimers();
    window.matchMedia.mockReturnValue({ matches: false, addListener: vi.fn(), removeListener: vi.fn() });
  });

  it('opens with its paddings and a measured bound', () => {
    item._h_activity_item.expanded = true;
    expect(el.classList.contains('hidden')).toBe(false);
    expect(el.classList.contains('opacity-0')).toBe(false);
    expect(el.classList.contains('pt-2')).toBe(true);
    expect(el.classList.contains('pb-1')).toBe(true);
    expect(el.classList.contains('pt-0')).toBe(false);
    expect(el.style.maxHeight).toMatch(/px$/);
  });

  it('lifts the bound once the open fade has ended, so nested rows can grow it', () => {
    item._h_activity_item.expanded = true;
    el.dispatchEvent(new Event('transitionend'));
    expect(el.style.maxHeight).toBe('');
    expect(el.classList.contains('hidden')).toBe(false);
  });

  it('stops intercepting pointer events the moment the collapse starts', () => {
    item._h_activity_item.expanded = true;
    expect(el.classList.contains('pointer-events-none')).toBe(false);
    item._h_activity_item.expanded = false;
    expect(el.classList.contains('pointer-events-none')).toBe(true);
    expect(el.style.maxHeight).toBe('0px');
    expect(el.classList.contains('pt-0')).toBe(true);
    expect(el.classList.contains('hidden')).toBe(false);
    el.dispatchEvent(new Event('transitionend'));
    expect(el.classList.contains('hidden')).toBe(true);
  });

  it('hides via the fallback timer when transitionend never fires', () => {
    vi.useFakeTimers();
    item._h_activity_item.expanded = true;
    item._h_activity_item.expanded = false;
    expect(el.classList.contains('hidden')).toBe(false);
    vi.advanceTimersByTime(250);
    expect(el.classList.contains('hidden')).toBe(true);
  });

  it('recovers when reopened mid-collapse and ignores the late transitionend', () => {
    item._h_activity_item.expanded = true;
    item._h_activity_item.expanded = false;
    item._h_activity_item.expanded = true;
    expect(el.classList.contains('opacity-0')).toBe(false);
    expect(el.classList.contains('pointer-events-none')).toBe(false);
    expect(el.classList.contains('pb-1')).toBe(true);
    el.dispatchEvent(new Event('transitionend'));
    expect(el.classList.contains('hidden')).toBe(false);
  });

  it('toggles instantly under reduced motion', () => {
    window.matchMedia.mockReturnValue({ matches: true, addListener: vi.fn(), removeListener: vi.fn() });
    item._h_activity_item.expanded = true;
    expect(el.classList.contains('hidden')).toBe(false);
    expect(el.classList.contains('opacity-0')).toBe(false);
    expect(el.classList.contains('pt-2')).toBe(true);
    expect(el.style.maxHeight).toBe('');
    item._h_activity_item.expanded = false;
    expect(el.classList.contains('hidden')).toBe(true);
    expect(el.classList.contains('pt-0')).toBe(true);
    expect(el.style.maxHeight).toBe('');
  });
});
