import { afterEach, describe, expect, it, vi } from 'vitest';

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

  it('remains automatic when a click handler is present but no variable is bound', () => {
    const el = document.createElement('button');
    el.setAttribute('@click', 'doSomething()');
    mountDirective(popoverPlugin, 'h-popover-trigger', el, { modifiers: [], expression: '' });
    expect(el._h_popover.auto).toBe(true);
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
    };
    const popoverEl = document.createElement('div');
    container.appendChild(trigger);
    container.appendChild(popoverEl);
    document.body.appendChild(container);
    return { container, trigger, popoverEl };
  }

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

  it('throws if no previous popover trigger element found', () => {
    const el = document.createElement('div');
    expect(() => mountDirective(popoverPlugin, 'h-popover', el, { original: 'x-h-popover', modifiers: [] })).toThrow();
  });

  it('calls cleanup', () => {
    const { popoverEl } = createPopoverSetup();
    const { ctx } = mountDirective(popoverPlugin, 'h-popover', popoverEl, {
      original: 'x-h-popover',
      modifiers: [],
    });
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  it('replaces overflow-auto with overflow-hidden for no-scroll modifier', () => {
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

  it('keeps the author overflow class instead of adding overflow-auto', () => {
    const { popoverEl } = createPopoverSetup();
    popoverEl.classList.add('overflow-visible');
    mountDirective(popoverPlugin, 'h-popover', popoverEl, {
      original: 'x-h-popover',
      modifiers: [],
    });
    expect(popoverEl.classList.contains('overflow-auto')).toBe(false);
    expect(popoverEl.classList.contains('overflow-visible')).toBe(true);
  });

  it('keeps the author overflow class instead of adding overflow-hidden for no-scroll', () => {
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
  function mountReactivePopover() {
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
      modifiers: [],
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
});
