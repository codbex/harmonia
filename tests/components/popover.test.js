import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@floating-ui/dom', () => ({
  computePosition: vi.fn().mockResolvedValue({ x: 10, y: 20, placement: 'bottom' }),
  autoUpdate: vi.fn().mockReturnValue(() => {}),
  flip: vi.fn(),
  offset: vi.fn(),
  shift: vi.fn(),
  size: vi.fn(),
}));

import { autoUpdate, size } from '@floating-ui/dom';
import popoverPlugin from '../../src/components/popover.js';
import { createMockAlpine, mountDirective } from '../test-utils.js';

describe('h-popover-trigger', () => {
  it('initializes _h_popover reactive state', () => {
    const el = document.createElement('button');
    el.setAttribute('id', 'my-popover-trigger');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: '' });
    expect(el._h_popover).toBeDefined();
    expect(el._h_popover.controls).toMatch(/^hpc/);
    expect(el._h_popover.id).toBe('my-popover-trigger');
  });

  it("follows the popover's id in aria-controls", () => {
    const el = document.createElement('button');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: '' });
    el._h_popover.controls = 'own';
    expect(el.getAttribute('aria-controls')).toBe('own');
  });

  it('gives a trigger without an id a generated one', () => {
    const el = document.createElement('button');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: '' });
    expect(el.id).toMatch(/^hp/);
    expect(el._h_popover.id).toBe(el.id);
  });

  it('follows a bound id on the trigger that changes', async () => {
    const el = document.createElement('button');
    el.setAttribute('id', 'own');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: '' });
    el.setAttribute('id', 'bound');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el._h_popover.id).toBe('bound');
  });

  it('sets type=button attribute', () => {
    const el = document.createElement('button');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: '' });
    expect(el.getAttribute('type')).toBe('button');
  });

  it('sets aria-controls, aria-haspopup attributes', () => {
    const el = document.createElement('button');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: '' });
    expect(el.getAttribute('aria-controls')).toMatch(/^hpc/);
    expect(el.getAttribute('aria-haspopup')).toBe('dialog');
  });

  it('sets data-slot if not present', () => {
    const el = document.createElement('button');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: '' });
    expect(el.getAttribute('data-slot')).toBe('popover-trigger');
  });

  it('does not overwrite existing data-slot', () => {
    const el = document.createElement('button');
    el.setAttribute('data-slot', 'custom-slot');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: '' });
    expect(el.getAttribute('data-slot')).toBe('custom-slot');
  });

  it('adds chevron rotation classes when chevron modifier is used', () => {
    const el = document.createElement('button');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: ['chevron'], expression: '' });
    expect(el.classList.contains('[&>svg]:transition-transform')).toBe(true);
  });

  it('calls cleanup', () => {
    const el = document.createElement('button');
    const { ctx } = mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: '' });
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  it('sets expanded to false initially (no expression)', () => {
    const el = document.createElement('button');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: '' });
    expect(el._h_popover.expanded).toBe(false);
    expect(el.getAttribute('aria-expanded')).toBe('false');
  });

  it('is automatic when there is no expression', () => {
    const el = document.createElement('button');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: '' });
    expect(el._h_popover.auto).toBe(true);
  });

  it('stays automatic (two-way) when a variable is bound but no click handler is set', () => {
    const el = document.createElement('button');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: 'open' });
    expect(el._h_popover.auto).toBe(true);
  });

  it('is manual only when a variable is bound AND a click handler is present', () => {
    const el = document.createElement('button');
    el.setAttribute('@click', 'open = !open');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: 'open' });
    expect(el._h_popover.auto).toBe(false);
  });

  it('detects x-on:click (and modifiers) as a manual click handler', () => {
    const longform = document.createElement('button');
    longform.setAttribute('x-on:click', 'open = !open');
    mountDirective(popoverPlugin, 'h-popover-trigger', longform, { modifiers: [], expression: 'open' });
    expect(longform._h_popover.auto).toBe(false);

    const withModifier = document.createElement('button');
    withModifier.setAttribute('@click.stop', 'open = !open');
    mountDirective(popoverPlugin, 'h-popover-trigger', withModifier, { modifiers: [], expression: 'open' });
    expect(withModifier._h_popover.auto).toBe(false);
  });

  // A page can set another prefix with `Alpine.prefix()`. An attribute without it is not a directive.
  it.each([
    ['data-x-on:click', false],
    ['data-x-on:click.stop', false],
    ['x-on:click', true],
  ])('with the prefix data-x-, %s leaves the trigger automatic: %s', (attribute, auto) => {
    const el = document.createElement('button');
    el.setAttribute(attribute, 'open = !open');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: 'open' }, {}, { prefix: 'data-x-' });
    expect(el._h_popover.auto).toBe(auto);
  });

  it('remains automatic when a click handler is present but no variable is bound', () => {
    const el = document.createElement('button');
    el.setAttribute('@click', 'doSomething()');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: '' });
    expect(el._h_popover.auto).toBe(true);
  });

  const escape = () => new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });

  it('closes an open automatic popover on Escape, and keeps the key from the elements around it', () => {
    const container = document.createElement('div');
    const el = document.createElement('button');
    container.appendChild(el);
    const around = vi.fn();
    container.addEventListener('keydown', around);
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: '' });
    el._h_popover.expanded = true;
    const event = escape();
    el.dispatchEvent(event);
    expect(el._h_popover.expanded).toBe(false);
    expect(el.getAttribute('aria-expanded')).toBe('false');
    expect(event.defaultPrevented).toBe(true);
    expect(around).not.toHaveBeenCalled();
  });

  it('leaves Escape alone while the popover is closed', () => {
    const container = document.createElement('div');
    const el = document.createElement('button');
    container.appendChild(el);
    const around = vi.fn();
    container.addEventListener('keydown', around);
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: '' });
    const event = escape();
    el.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(around).toHaveBeenCalled();
  });

  it('leaves Escape to the page in manual mode', () => {
    const el = document.createElement('button');
    el.setAttribute('@click', 'open = !open');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: 'open' }, { evaluateLater: () => (cb) => cb(true) });
    expect(el._h_popover.expanded).toBe(true);
    expect(el._h_popover.close).toBeUndefined();
    const event = escape();
    el.dispatchEvent(event);
    expect(el._h_popover.expanded).toBe(true);
    expect(event.defaultPrevented).toBe(false);
  });

  // Alpine runs a tick a task later, and the trigger can be gone by then.
  it('adds no outside-click listener when it is removed before its tick runs', () => {
    const ticks = [];
    const el = document.createElement('button');
    const { ctx } = mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: '' }, { Alpine: { ...createMockAlpine(), nextTick: (fn) => ticks.push(fn) } });
    el._h_popover.expanded = true;
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    const added = vi.spyOn(document, 'addEventListener');
    ticks.forEach((fn) => fn());
    expect(added).not.toHaveBeenCalled();
    added.mockRestore();
  });
});

// The trigger and the popover mounted together, as on a page.
describe('h-popover-trigger with its popover', () => {
  function mountPair(innerClicks) {
    const container = document.createElement('div');
    const trigger = document.createElement('button');
    const popoverEl = document.createElement('div');
    const inside = document.createElement('span');
    if (innerClicks) popoverEl.setAttribute('data-innerclicks', 'true');
    popoverEl.appendChild(inside);
    container.append(trigger, popoverEl);
    document.body.appendChild(container);
    mountDirective(popoverPlugin, 'h-popover-trigger', trigger, { modifiers: [], expression: '' });
    const { ctx } = mountDirective(popoverPlugin, 'h-popover', popoverEl, { original: 'x-h-popover', modifiers: [] });
    // Opened through the state. The mock runs nextTick at once, so a click on
    // the trigger would reach the dismiss it has just added and close again.
    trigger._h_popover.expanded = true;
    return { container, trigger, popoverEl, inside, ctx };
  }

  it('closes on a click inside the popover', () => {
    const { trigger, inside } = mountPair(false);
    inside.click();
    expect(trigger._h_popover.expanded).toBe(false);
  });

  it('stays open on a click inside a popover with data-innerclicks, and closes on a click outside', () => {
    const { trigger, inside } = mountPair(true);
    inside.click();
    expect(trigger._h_popover.expanded).toBe(true);
    document.body.click();
    expect(trigger._h_popover.expanded).toBe(false);
  });

  // The popover used to stop the click, so a calendar or a list opened inside it never saw the click that closes it.
  it('lets a click inside a popover with data-innerclicks reach the elements around it', () => {
    const { container, trigger, inside } = mountPair(true);
    const around = vi.fn();
    container.addEventListener('click', around);
    inside.click();
    expect(around).toHaveBeenCalled();
    document.body.click();
    expect(trigger._h_popover.expanded).toBe(false);
  });

  it('closes on a click inside once the popover with data-innerclicks is removed', () => {
    const { trigger, inside, ctx } = mountPair(true);
    ctx.cleanup.mock.calls.forEach(([stop]) => stop());
    expect(trigger._h_popover.keeps).toBeUndefined();
    inside.click();
    expect(trigger._h_popover.expanded).toBe(false);
  });

  it('keeps the inner clicks of a popover that replaced a removed one', () => {
    const { trigger, popoverEl, ctx } = mountPair(true);
    const replacement = document.createElement('div');
    replacement.setAttribute('data-innerclicks', 'true');
    popoverEl.after(replacement);
    mountDirective(popoverPlugin, 'h-popover', replacement, { original: 'x-h-popover', modifiers: [] });
    // An x-if swap can mount the new popover before the old one is cleaned up.
    ctx.cleanup.mock.calls.forEach(([stop]) => stop());
    replacement.click();
    expect(trigger._h_popover.expanded).toBe(true);
    document.body.click();
    expect(trigger._h_popover.expanded).toBe(false);
  });
});

describe('h-popover', () => {
  function createPopoverSetup() {
    const container = document.createElement('div');
    const trigger = document.createElement('button');
    trigger._h_popover = {
      id: 'trigger-id',
      controls: 'hpc-test-id',
      expanded: false,
      auto: true,
      close: vi.fn(),
    };
    const popoverEl = document.createElement('div');
    container.appendChild(trigger);
    container.appendChild(popoverEl);
    document.body.appendChild(container);
    return { container, trigger, popoverEl };
  }

  const escape = () => new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });

  it('applies base classes', () => {
    const { popoverEl } = createPopoverSetup();
    mountDirective(popoverPlugin, 'h-popover', popoverEl, {
      original: 'x-h-popover',
      modifiers: [],
    });
    expect(popoverEl.classList.contains('absolute')).toBe(true);
    expect(popoverEl.classList.contains('bg-popover')).toBe(true);
    expect(popoverEl.classList.contains('[--badge-ring:var(--popover)]')).toBe(true);
    expect(popoverEl.classList.contains('[--fade-color:var(--popover)]')).toBe(true);
    expect(popoverEl.classList.contains('[--table-surface:var(--popover)]')).toBe(true);
    expect(popoverEl.classList.contains('hidden')).toBe(true);
    expect(popoverEl.classList.contains('rounded-md')).toBe(true);
  });

  it('rounds a flush toolbar to its own corners', () => {
    const { popoverEl } = createPopoverSetup();
    mountDirective(popoverPlugin, 'h-popover', popoverEl, {
      original: 'x-h-popover',
      modifiers: [],
    });
    // The -rendered variants rather than :first-child / :last-child, so an
    // x-if template beside the toolbar does not cost it its corner.
    expect(popoverEl.classList.contains('[&>[data-slot=toolbar]]:first-rendered:rounded-t-md')).toBe(true);
    expect(popoverEl.classList.contains('[&>[data-slot=toolbar]]:last-rendered:rounded-b-md')).toBe(true);
  });

  it('keeps an id written on the popover, and follows a bound one that changes', async () => {
    const { popoverEl, trigger } = createPopoverSetup();
    popoverEl.setAttribute('id', 'own');
    mountDirective(popoverPlugin, 'h-popover', popoverEl, { original: 'x-h-popover', modifiers: [] });
    expect(popoverEl.getAttribute('id')).toBe('own');
    expect(trigger._h_popover.controls).toBe('own');
    popoverEl.setAttribute('id', 'bound');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(trigger._h_popover.controls).toBe('bound');
  });

  it('sets role, tabindex, data-slot and id attributes', () => {
    const { popoverEl, trigger } = createPopoverSetup();
    mountDirective(popoverPlugin, 'h-popover', popoverEl, {
      original: 'x-h-popover',
      modifiers: [],
    });
    expect(popoverEl.getAttribute('role')).toBe('dialog');
    expect(popoverEl.getAttribute('tabindex')).toBe('-1');
    expect(popoverEl.getAttribute('data-slot')).toBe('popover');
    expect(popoverEl.getAttribute('id')).toBe(trigger._h_popover.controls);
    expect(popoverEl.getAttribute('aria-labelledby')).toBe(trigger._h_popover.id);
  });

  it('keeps an aria-label written on the popover instead of naming it after the trigger', () => {
    const { popoverEl } = createPopoverSetup();
    popoverEl.setAttribute('aria-label', 'Filters');
    mountDirective(popoverPlugin, 'h-popover', popoverEl, { original: 'x-h-popover', modifiers: [] });
    // aria-labelledby wins over aria-label, so adding it would take the user's name away.
    expect(popoverEl.hasAttribute('aria-labelledby')).toBe(false);
    expect(popoverEl.getAttribute('aria-label')).toBe('Filters');
  });

  it('keeps an aria-labelledby written on the popover', () => {
    const { popoverEl } = createPopoverSetup();
    popoverEl.setAttribute('aria-labelledby', 'own-title');
    mountDirective(popoverPlugin, 'h-popover', popoverEl, { original: 'x-h-popover', modifiers: [] });
    expect(popoverEl.getAttribute('aria-labelledby')).toBe('own-title');
  });

  it('throws if no previous popover trigger element found', () => {
    const el = document.createElement('div');
    expect(() => mountDirective(popoverPlugin, 'h-popover', el, { original: 'x-h-popover', modifiers: [] })).toThrow('x-h-popover must be placed after a popover trigger element');
  });

  it('hands focus to the trigger on a click inside an open automatic popover', () => {
    const { popoverEl, trigger } = createPopoverSetup();
    const field = document.createElement('input');
    popoverEl.appendChild(field);
    mountDirective(popoverPlugin, 'h-popover', popoverEl, { original: 'x-h-popover', modifiers: [] });
    trigger._h_popover.expanded = true;
    field.focus();
    field.click();
    expect(document.activeElement).toBe(trigger);
  });

  // A manual popover stays open on a click inside, so focus stays where the click put it.
  it('leaves focus alone on a click inside a manual popover', () => {
    const { popoverEl, trigger } = createPopoverSetup();
    const field = document.createElement('input');
    popoverEl.appendChild(field);
    trigger._h_popover.auto = false;
    mountDirective(popoverPlugin, 'h-popover', popoverEl, { original: 'x-h-popover', modifiers: [] });
    trigger._h_popover.expanded = true;
    field.focus();
    field.click();
    expect(document.activeElement).toBe(field);
  });

  it('leaves focus alone on a click inside a popover with data-innerclicks', () => {
    const { popoverEl, trigger } = createPopoverSetup();
    const field = document.createElement('input');
    popoverEl.appendChild(field);
    popoverEl.setAttribute('data-innerclicks', 'true');
    mountDirective(popoverPlugin, 'h-popover', popoverEl, { original: 'x-h-popover', modifiers: [] });
    trigger._h_popover.expanded = true;
    field.focus();
    field.click();
    expect(document.activeElement).toBe(field);
  });

  it('closes an open automatic popover on Escape inside it, and keeps the key from the elements around it', () => {
    const { container, popoverEl, trigger } = createPopoverSetup();
    const field = document.createElement('input');
    popoverEl.appendChild(field);
    const around = vi.fn();
    container.addEventListener('keydown', around);
    mountDirective(popoverPlugin, 'h-popover', popoverEl, { original: 'x-h-popover', modifiers: [] });
    trigger._h_popover.expanded = true;
    const event = escape();
    field.dispatchEvent(event);
    expect(trigger._h_popover.close).toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(true);
    expect(around).not.toHaveBeenCalled();
  });

  it('leaves Escape inside a manual popover to the page', () => {
    const { container, popoverEl, trigger } = createPopoverSetup();
    const around = vi.fn();
    container.addEventListener('keydown', around);
    trigger._h_popover.auto = false;
    trigger._h_popover.close = undefined;
    mountDirective(popoverPlugin, 'h-popover', popoverEl, { original: 'x-h-popover', modifiers: [] });
    trigger._h_popover.expanded = true;
    const event = escape();
    popoverEl.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(around).toHaveBeenCalled();
  });

  it('removes its listeners on cleanup', () => {
    const { popoverEl, trigger } = createPopoverSetup();
    const { ctx } = mountDirective(popoverPlugin, 'h-popover', popoverEl, { original: 'x-h-popover', modifiers: [] });
    trigger._h_popover.expanded = true;
    ctx.cleanup.mock.calls.forEach(([stop]) => stop());
    popoverEl.focus();
    popoverEl.click();
    expect(document.activeElement).toBe(popoverEl);
    popoverEl.dispatchEvent(escape());
    expect(trigger._h_popover.close).not.toHaveBeenCalled();
  });

  it('calls cleanup', () => {
    const { popoverEl } = createPopoverSetup();
    const { ctx } = mountDirective(popoverPlugin, 'h-popover', popoverEl, {
      original: 'x-h-popover',
      modifiers: [],
    });
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  it('adds overflow-hidden for the no-scroll modifier', () => {
    const { popoverEl } = createPopoverSetup();
    mountDirective(popoverPlugin, 'h-popover', popoverEl, {
      original: 'x-h-popover',
      modifiers: ['no-scroll'],
    });
    expect(popoverEl.classList.contains('overflow-auto')).toBe(false);
    expect(popoverEl.classList.contains('overflow-hidden')).toBe(true);
  });

  it('adds overflow-auto by default', () => {
    const { popoverEl } = createPopoverSetup();
    mountDirective(popoverPlugin, 'h-popover', popoverEl, {
      original: 'x-h-popover',
      modifiers: [],
    });
    expect(popoverEl.classList.contains('overflow-auto')).toBe(true);
    expect(popoverEl.classList.contains('overflow-hidden')).toBe(false);
  });

  it("keeps the user's overflow class instead of adding overflow-auto", () => {
    const { popoverEl } = createPopoverSetup();
    popoverEl.classList.add('overflow-visible');
    mountDirective(popoverPlugin, 'h-popover', popoverEl, {
      original: 'x-h-popover',
      modifiers: [],
    });
    expect(popoverEl.classList.contains('overflow-auto')).toBe(false);
    expect(popoverEl.classList.contains('overflow-visible')).toBe(true);
  });

  it("keeps the user's overflow class instead of adding overflow-hidden for no-scroll", () => {
    const { popoverEl } = createPopoverSetup();
    popoverEl.classList.add('overflow-visible');
    mountDirective(popoverPlugin, 'h-popover', popoverEl, {
      original: 'x-h-popover',
      modifiers: ['no-scroll'],
    });
    expect(popoverEl.classList.contains('overflow-hidden')).toBe(false);
    expect(popoverEl.classList.contains('overflow-auto')).toBe(false);
    expect(popoverEl.classList.contains('overflow-visible')).toBe(true);
  });
});

describe('h-popover open and close', () => {
  function mountReactivePopover(modifiers = []) {
    const container = document.createElement('div');
    const trigger = document.createElement('button');
    trigger._h_popover = createMockAlpine().reactive({
      id: 'trigger-id',
      controls: 'hpc-test-id',
      expanded: false,
      auto: true,
    });
    const popoverEl = document.createElement('div');
    container.appendChild(trigger);
    container.appendChild(popoverEl);
    document.body.appendChild(container);
    mountDirective(popoverPlugin, 'h-popover', popoverEl, {
      original: 'x-h-popover',
      modifiers,
    });
    return { trigger, popoverEl };
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it('stops intercepting pointer events the moment the close starts', () => {
    const { trigger, popoverEl } = mountReactivePopover();
    trigger._h_popover.expanded = true;
    expect(popoverEl.classList.contains('hidden')).toBe(false);
    expect(popoverEl.classList.contains('pointer-events-none')).toBe(false);
    trigger._h_popover.expanded = false;
    expect(popoverEl.classList.contains('pointer-events-none')).toBe(true);
    expect(popoverEl.classList.contains('hidden')).toBe(false);
    popoverEl.dispatchEvent(new Event('transitionend'));
    expect(popoverEl.classList.contains('hidden')).toBe(true);
  });

  it('hides via the fallback timer when transitionend never fires', () => {
    vi.useFakeTimers();
    const { trigger, popoverEl } = mountReactivePopover();
    trigger._h_popover.expanded = true;
    trigger._h_popover.expanded = false;
    expect(popoverEl.classList.contains('hidden')).toBe(false);
    vi.advanceTimersByTime(250);
    expect(popoverEl.classList.contains('hidden')).toBe(true);
  });

  // A transitionend from the abandoned close used to pass the old opacity-0
  // class guard and wedge the reopened popover hidden.
  it('ignores a late transitionend when reopened mid-fade', () => {
    const { trigger, popoverEl } = mountReactivePopover();
    trigger._h_popover.expanded = true;
    trigger._h_popover.expanded = false;
    trigger._h_popover.expanded = true;
    expect(popoverEl.classList.contains('pointer-events-none')).toBe(false);
    popoverEl.dispatchEvent(new Event('transitionend'));
    expect(popoverEl.classList.contains('hidden')).toBe(false);
  });

  it('limits the popover to the room in view, 4px from the edge', () => {
    const { trigger, popoverEl } = mountReactivePopover();
    trigger._h_popover.expanded = true;
    autoUpdate.mock.calls.at(-1)[2]();
    const { apply } = size.mock.calls.at(-1)[0];
    apply({ availableWidth: 300, availableHeight: 200, elements: { floating: popoverEl } });
    expect(popoverEl.style.maxWidth).toBe('296px');
    expect(popoverEl.style.maxHeight).toBe('196px');
    // Less room than the 4px left to the edge is no room at all, never a
    // negative size the browser would ignore.
    apply({ availableWidth: 2, availableHeight: -8, elements: { floating: popoverEl } });
    expect(popoverEl.style.maxWidth).toBe('0px');
    expect(popoverEl.style.maxHeight).toBe('0px');
  });

  // no-scroll used to drop the whole limit, so data-max-w did nothing with it.
  it('limits the width of a no-scroll popover and leaves its height alone', () => {
    const { trigger, popoverEl } = mountReactivePopover(['no-scroll']);
    trigger._h_popover.expanded = true;
    autoUpdate.mock.calls.at(-1)[2]();
    const { apply } = size.mock.calls.at(-1)[0];
    apply({ availableWidth: 300, availableHeight: 200, elements: { floating: popoverEl } });
    expect(popoverEl.style.maxWidth).toBe('296px');
    expect(popoverEl.style.maxHeight).toBe('');
  });

  it('follows the id of the trigger in aria-labelledby', () => {
    const { trigger, popoverEl } = mountReactivePopover();
    expect(popoverEl.getAttribute('aria-labelledby')).toBe('trigger-id');
    trigger._h_popover.id = 'bound';
    expect(popoverEl.getAttribute('aria-labelledby')).toBe('bound');
  });

  // Focus left inside would be lost once the popover hides.
  it('hands focus inside it back to the trigger when it closes', () => {
    const { trigger, popoverEl } = mountReactivePopover();
    const field = document.createElement('input');
    popoverEl.appendChild(field);
    trigger._h_popover.expanded = true;
    field.focus();
    trigger._h_popover.expanded = false;
    expect(document.activeElement).toBe(trigger);
  });

  it('leaves focus outside it alone when it closes', () => {
    const { trigger, popoverEl } = mountReactivePopover();
    const outside = document.createElement('input');
    popoverEl.parentElement.appendChild(outside);
    trigger._h_popover.expanded = true;
    outside.focus();
    trigger._h_popover.expanded = false;
    expect(document.activeElement).toBe(outside);
  });
});

// Focus stays on the trigger when a popover opens, so one that scrolls could not be scrolled from the keyboard.
describe('h-popover as a tab stop', () => {
  let observers;
  let OriginalResizeObserver;

  beforeEach(() => {
    observers = [];
    OriginalResizeObserver = global.ResizeObserver;
    global.ResizeObserver = class {
      constructor(callback) {
        this.callback = callback;
        this.observe = vi.fn();
        this.unobserve = vi.fn();
        this.disconnect = vi.fn();
        observers.push(this);
      }
    };
  });

  afterEach(() => {
    global.ResizeObserver = OriginalResizeObserver;
  });

  // happy-dom has no layout and loads no stylesheet, so the scroll box is stubbed and the style stands in for the `overflow-` class.
  // Its computed style does not split `overflow` into the two axes as a browser does, so both are written.
  function mountWithBox(overflow, modifiers = []) {
    const trigger = document.createElement('button');
    trigger._h_popover = { id: 'trigger-id', controls: 'hpc-test-id', expanded: false, auto: true, close: vi.fn() };
    const popoverEl = document.createElement('div');
    document.body.append(trigger, popoverEl);
    popoverEl.style.overflowX = overflow;
    popoverEl.style.overflowY = overflow;
    const metrics = { scrollHeight: 300, clientHeight: 300, scrollWidth: 400, clientWidth: 400 };
    for (const key of Object.keys(metrics)) Object.defineProperty(popoverEl, key, { get: () => metrics[key], configurable: true });
    const { ctx } = mountDirective(popoverPlugin, 'h-popover', popoverEl, { original: 'x-h-popover', modifiers });
    return { popoverEl, ctx, metrics, report: () => observers.at(-1).callback() };
  }

  it('draws its focus ring along its inside edge', () => {
    const { popoverEl } = mountWithBox('auto');
    for (const name of ['outline-ring/50', '-outline-offset-[--spacing(0.75)]', 'focus-visible:outline-[--spacing(0.75)]']) {
      expect(popoverEl.classList.contains(name), name).toBe(true);
    }
    expect(popoverEl.classList.contains('outline-hidden')).toBe(false);
  });

  it('is a tab stop while it scrolls, and still takes focus from a click while its content fits', () => {
    const { popoverEl, metrics, report } = mountWithBox('auto');
    report();
    expect(popoverEl.getAttribute('tabindex')).toBe('-1');

    metrics.scrollHeight = 900;
    report();
    expect(popoverEl.getAttribute('tabindex')).toBe('0');

    metrics.scrollHeight = 300;
    report();
    expect(popoverEl.getAttribute('tabindex')).toBe('-1');
  });

  // `no-scroll` and an `overflow-` class of the page's own. By its sizes alone such a popover would count as scrolling.
  it.each(['hidden', 'visible', 'clip'])('is no tab stop with an overflow of %s, however much it holds', (overflow) => {
    const { popoverEl, metrics, report } = mountWithBox(overflow, ['no-scroll']);
    metrics.scrollHeight = 900;
    report();
    expect(popoverEl.getAttribute('tabindex')).toBe('-1');
  });

  it('scrolls on one axis alone too', () => {
    const { popoverEl, metrics, report } = mountWithBox('hidden');
    popoverEl.style.overflowY = 'scroll';
    metrics.scrollHeight = 900;
    report();
    expect(popoverEl.getAttribute('tabindex')).toBe('0');
  });

  it('stops following when it is cleaned up', () => {
    const { ctx } = mountWithBox('auto');
    ctx.cleanup.mock.calls.forEach(([stop]) => stop());
    expect(observers.at(-1).disconnect).toHaveBeenCalled();
  });
});
