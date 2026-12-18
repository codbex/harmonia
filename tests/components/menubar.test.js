import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@floating-ui/dom', () => ({
  computePosition: vi.fn().mockResolvedValue({ x: 10, y: 20, placement: 'bottom' }),
  autoUpdate: vi.fn((parent, el, update) => {
    update();
    return () => {};
  }),
  flip: vi.fn(),
  offset: vi.fn(),
  shift: vi.fn(),
  size: vi.fn(),
}));

import menuPlugin from '../../src/components/menu.js';
import menubarPlugin from '../../src/components/menubar.js';
import { mountDirective } from '../test-utils.js';

afterEach(() => {
  document.body.innerHTML = '';
});

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function keydown(el, key) {
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

function createMenubar({ triggers = 2, disabled = [], ariaDisabled = [] } = {}) {
  const bar = document.createElement('ul');
  bar.setAttribute('aria-label', 'Application');
  document.body.appendChild(bar);
  mountDirective(menubarPlugin, 'h-menubar', bar, { original: 'x-h-menubar' });
  const buttons = [];
  const labels = ['File', 'Edit', 'View', 'Help'];
  for (let i = 0; i < triggers; i++) {
    const li = document.createElement('li');
    bar.appendChild(li);
    mountDirective(menubarPlugin, 'h-menubar-item', li, { original: 'x-h-menubar-item' });
    const button = document.createElement('button');
    button.textContent = labels[i] ?? `Menu ${i}`;
    // Set before mounting: the directive reads the disabled state to decide
    // which trigger takes the initial tab stop.
    if (disabled.includes(i)) button.disabled = true;
    if (ariaDisabled.includes(i)) button.setAttribute('aria-disabled', 'true');
    li.appendChild(button);
    mountDirective(menubarPlugin, 'h-menubar-trigger', button, { original: 'x-h-menubar-trigger' });
    buttons.push(button);
  }
  return { bar, buttons };
}

const tabIndexes = (buttons) => buttons.map((button) => button.getAttribute('tabindex'));

// ---------------------------------------------------------------------------
// h-menubar
// ---------------------------------------------------------------------------

describe('h-menubar', () => {
  it('throws if not a ul element', () => {
    const el = document.createElement('div');
    el.setAttribute('aria-label', 'Application');
    expect(() => mountDirective(menubarPlugin, 'h-menubar', el, { original: 'x-h-menubar' })).toThrow();
  });

  it('throws if aria-label is missing', () => {
    const el = document.createElement('ul');
    expect(() => mountDirective(menubarPlugin, 'h-menubar', el, { original: 'x-h-menubar' })).toThrow();
  });

  it('sets role="menubar" and horizontal orientation', () => {
    const { bar } = createMenubar();
    expect(bar.getAttribute('role')).toBe('menubar');
    expect(bar.getAttribute('aria-orientation')).toBe('horizontal');
  });

  it('sets data-slot="menubar"', () => {
    const { bar } = createMenubar();
    expect(bar.getAttribute('data-slot')).toBe('menubar');
  });

  it('applies base classes', () => {
    const { bar } = createMenubar();
    for (const cls of ['flex', 'w-fit', 'list-none', 'items-center', 'rounded-control']) {
      expect(bar.classList.contains(cls)).toBe(true);
    }
  });

  it('applies gap-1 between the triggers without a variant', () => {
    const { bar } = createMenubar();
    expect(bar.classList.contains('gap-1')).toBe(true);
  });

  it('has no padding classes', () => {
    const { bar } = createMenubar();
    expect(bar.classList.contains('p-1')).toBe(false);
    expect(bar.classList.contains('px-2')).toBe(false);
    expect(bar.classList.contains('px-3')).toBe(false);
  });

  it('has no border and no size classes without a variant', () => {
    const { bar } = createMenubar();
    expect(bar.classList.contains('border')).toBe(false);
    expect(bar.classList.contains('h-9')).toBe(false);
  });

  it('applies border and trigger corner classes without a gap for the outline variant', () => {
    const el = document.createElement('ul');
    el.setAttribute('aria-label', 'Application');
    el.setAttribute('data-variant', 'outline');
    mountDirective(menubarPlugin, 'h-menubar', el, { original: 'x-h-menubar' });
    expect(el.classList.contains('border')).toBe(true);
    expect(el.classList.contains('[&>li:first-of-type>[data-slot=menubar-trigger]]:rounded-l-control')).toBe(true);
    expect(el.classList.contains('[&>li:last-of-type>[data-slot=menubar-trigger]]:rounded-r-control')).toBe(true);
    expect(el.classList.contains('gap-1')).toBe(false);
    expect(el.classList.contains('h-9')).toBe(false);
  });

  it('updates the variant classes when data-variant changes', async () => {
    const { bar } = createMenubar();
    bar.setAttribute('data-variant', 'outline');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(bar.classList.contains('border')).toBe(true);
    expect(bar.classList.contains('gap-1')).toBe(false);
    bar.removeAttribute('data-variant');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(bar.classList.contains('border')).toBe(false);
    expect(bar.classList.contains('[&>li:first-of-type>[data-slot=menubar-trigger]]:rounded-l-control')).toBe(false);
    expect(bar.classList.contains('gap-1')).toBe(true);
  });

  it('creates _h_menubar state with no open trigger', () => {
    const { bar } = createMenubar();
    expect(bar._h_menubar).toBeDefined();
    expect(bar._h_menubar.open).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// h-menubar-item
// ---------------------------------------------------------------------------

describe('h-menubar-item', () => {
  it('throws if not a li element', () => {
    const ul = document.createElement('ul');
    ul.setAttribute('data-slot', 'menubar');
    const el = document.createElement('div');
    ul.appendChild(el);
    expect(() => mountDirective(menubarPlugin, 'h-menubar-item', el, { original: 'x-h-menubar-item' })).toThrow();
  });

  it('throws if parent lacks data-slot="menubar"', () => {
    const ul = document.createElement('ul');
    const li = document.createElement('li');
    ul.appendChild(li);
    expect(() => mountDirective(menubarPlugin, 'h-menubar-item', li, { original: 'x-h-menubar-item' })).toThrow();
  });

  it('names the menubar with the prefix the page set', () => {
    const ul = document.createElement('ul');
    const li = document.createElement('li');
    ul.appendChild(li);
    expect(() => mountDirective(menubarPlugin, 'h-menubar-item', li, { original: 'data-x-h-menubar-item' }, {}, { prefix: 'data-x-' })).toThrow('data-x-h-menubar-item must be a direct child of a data-x-h-menubar element');
  });

  it('sets role="none", relative class and data-slot', () => {
    const ul = document.createElement('ul');
    ul.setAttribute('data-slot', 'menubar');
    const li = document.createElement('li');
    ul.appendChild(li);
    mountDirective(menubarPlugin, 'h-menubar-item', li, { original: 'x-h-menubar-item' });
    expect(li.getAttribute('role')).toBe('none');
    expect(li.classList.contains('relative')).toBe(true);
    expect(li.getAttribute('data-slot')).toBe('menubar-item');
  });
});

// ---------------------------------------------------------------------------
// h-menubar-trigger
// ---------------------------------------------------------------------------

describe('h-menubar-trigger', () => {
  it('throws if not a button element', () => {
    const { bar } = createMenubar({ triggers: 0 });
    const li = document.createElement('li');
    bar.appendChild(li);
    const el = document.createElement('span');
    li.appendChild(el);
    expect(() => mountDirective(menubarPlugin, 'h-menubar-trigger', el, { original: 'x-h-menubar-trigger' })).toThrow();
  });

  it('throws if no ancestor with _h_menubar', () => {
    const container = document.createElement('div');
    const button = document.createElement('button');
    container.appendChild(button);
    document.body.appendChild(container);
    expect(() => mountDirective(menubarPlugin, 'h-menubar-trigger', button, { original: 'x-h-menubar-trigger' })).toThrow();
  });

  it('sets menuitem role and popup attributes', () => {
    const { buttons } = createMenubar();
    expect(buttons[0].getAttribute('role')).toBe('menuitem');
    expect(buttons[0].getAttribute('aria-haspopup')).toBe('menu');
    expect(buttons[0].getAttribute('aria-expanded')).toBe('false');
    expect(buttons[0].getAttribute('data-state')).toBe('closed');
    expect(buttons[0].getAttribute('data-slot')).toBe('menubar-trigger');
    expect(buttons[0].getAttribute('type')).toBe('button');
  });

  it('auto-generates an id when not present', () => {
    const { buttons } = createMenubar();
    expect(buttons[0].getAttribute('id')).toMatch(/^mbt/);
  });

  it('preserves an existing id', () => {
    const { bar } = createMenubar({ triggers: 0 });
    const li = document.createElement('li');
    bar.appendChild(li);
    const button = document.createElement('button');
    button.setAttribute('id', 'my-custom-id');
    li.appendChild(button);
    mountDirective(menubarPlugin, 'h-menubar-trigger', button, { original: 'x-h-menubar-trigger' });
    expect(button.getAttribute('id')).toBe('my-custom-id');
  });

  it('uses the button height classes driven by the menubar data-size', () => {
    const { buttons } = createMenubar();
    expect(buttons[0].classList.contains('h-9')).toBe(true);
    expect(buttons[0].classList.contains('[[data-slot=menubar][data-size=md]_&]:h-8')).toBe(true);
    expect(buttons[0].classList.contains('[[data-slot=menubar][data-size=sm]_&]:h-6.5')).toBe(true);
  });

  it('does not append a chevron svg', () => {
    const { buttons } = createMenubar();
    expect(buttons[0].querySelector('svg')).toBeNull();
  });

  it('publishes the menu trigger contract', () => {
    const { buttons } = createMenubar();
    expect(buttons[0]._h_menu_trigger).toBeDefined();
    expect(buttons[0]._h_menu_trigger.isDropdown).toBe(true);
    expect(buttons[0]._h_menu_trigger.navItem).toBe(true);
    expect(typeof buttons[0]._h_menu_trigger.moveInBar).toBe('function');
    expect(typeof buttons[0]._h_menu_trigger.setOpen).toBe('function');
  });

  it('gives the first trigger tabindex 0 and later ones -1', () => {
    const { buttons } = createMenubar({ triggers: 3 });
    expect(buttons[0].getAttribute('tabindex')).toBe('0');
    expect(buttons[1].getAttribute('tabindex')).toBe('-1');
    expect(buttons[2].getAttribute('tabindex')).toBe('-1');
  });

  it('setOpen(true) updates attributes and marks the trigger as open on the bar', () => {
    const { bar, buttons } = createMenubar();
    buttons[0]._h_menu_trigger.setOpen(true);
    expect(buttons[0].getAttribute('aria-expanded')).toBe('true');
    expect(buttons[0].getAttribute('data-state')).toBe('open');
    expect(bar._h_menubar.open).toBe(buttons[0]);
  });

  it('setOpen(false) clears the bar state only for the open trigger', () => {
    const { bar, buttons } = createMenubar();
    buttons[0]._h_menu_trigger.setOpen(true);
    buttons[1]._h_menu_trigger.setOpen(false);
    expect(bar._h_menubar.open).toBe(buttons[0]);
    buttons[0]._h_menu_trigger.setOpen(false);
    expect(bar._h_menubar.open).toBeNull();
  });

  it('opening one trigger closes the previously open one', () => {
    const { bar, buttons } = createMenubar();
    const closeMenu = vi.fn(() => buttons[0]._h_menu_trigger.setOpen(false));
    buttons[0]._h_menu_trigger.closeMenu = closeMenu;
    buttons[0]._h_menu_trigger.setOpen(true);
    buttons[1]._h_menu_trigger.setOpen(true);
    expect(closeMenu).toHaveBeenCalledOnce();
    expect(bar._h_menubar.open).toBe(buttons[1]);
  });

  it('mouseenter opens the menu only while another menu is open', () => {
    const { buttons } = createMenubar();
    const openMenu = vi.fn();
    buttons[1]._h_menu_trigger.openMenu = openMenu;
    buttons[1].dispatchEvent(new MouseEvent('mouseenter'));
    expect(openMenu).not.toHaveBeenCalled();
    buttons[0]._h_menu_trigger.setOpen(true);
    buttons[1].dispatchEvent(new MouseEvent('mouseenter'));
    expect(openMenu).toHaveBeenCalledOnce();
  });

  it('mouseenter on the already open trigger does nothing', () => {
    const { buttons } = createMenubar();
    const openMenu = vi.fn();
    buttons[0]._h_menu_trigger.openMenu = openMenu;
    buttons[0]._h_menu_trigger.setOpen(true);
    buttons[0].dispatchEvent(new MouseEvent('mouseenter'));
    expect(openMenu).not.toHaveBeenCalled();
  });

  it('ArrowRight and ArrowLeft move the roving tab stop with wrapping', () => {
    const { buttons } = createMenubar({ triggers: 3 });
    keydown(buttons[0], 'ArrowRight');
    expect(document.activeElement).toBe(buttons[1]);
    expect(buttons[1].getAttribute('tabindex')).toBe('0');
    expect(buttons[0].getAttribute('tabindex')).toBe('-1');
    keydown(buttons[1], 'ArrowLeft');
    expect(document.activeElement).toBe(buttons[0]);
    keydown(buttons[0], 'ArrowLeft');
    expect(document.activeElement).toBe(buttons[2]);
    keydown(buttons[2], 'ArrowRight');
    expect(document.activeElement).toBe(buttons[0]);
  });

  it('ArrowRight opens the next menu when a menu is already open', () => {
    const { buttons } = createMenubar();
    const openMenu = vi.fn();
    buttons[1]._h_menu_trigger.openMenu = openMenu;
    buttons[0]._h_menu_trigger.setOpen(true);
    keydown(buttons[0], 'ArrowRight');
    expect(openMenu).toHaveBeenCalledOnce();
    expect(buttons[1]._h_menu_trigger.focusOnOpen).toBe('first');
  });

  it('ArrowRight does not open the next menu when nothing is open', () => {
    const { buttons } = createMenubar();
    const openMenu = vi.fn();
    buttons[1]._h_menu_trigger.openMenu = openMenu;
    keydown(buttons[0], 'ArrowRight');
    expect(openMenu).not.toHaveBeenCalled();
  });

  it('ArrowDown opens the menu focusing the first item', () => {
    const { buttons } = createMenubar();
    const openMenu = vi.fn();
    buttons[0]._h_menu_trigger.openMenu = openMenu;
    keydown(buttons[0], 'ArrowDown');
    expect(openMenu).toHaveBeenCalledOnce();
    expect(buttons[0]._h_menu_trigger.focusOnOpen).toBe('first');
  });

  it('ArrowUp opens the menu focusing the last item', () => {
    const { buttons } = createMenubar();
    const openMenu = vi.fn();
    buttons[0]._h_menu_trigger.openMenu = openMenu;
    keydown(buttons[0], 'ArrowUp');
    expect(openMenu).toHaveBeenCalledOnce();
    expect(buttons[0]._h_menu_trigger.focusOnOpen).toBe('last');
  });

  it('Home and End focus the first and last trigger', () => {
    const { buttons } = createMenubar({ triggers: 3 });
    keydown(buttons[1], 'End');
    expect(document.activeElement).toBe(buttons[2]);
    expect(buttons[2].getAttribute('tabindex')).toBe('0');
    keydown(buttons[2], 'Home');
    expect(document.activeElement).toBe(buttons[0]);
    expect(buttons[0].getAttribute('tabindex')).toBe('0');
  });

  it('Enter marks the first item for focus and lets the native click open the menu', () => {
    const { buttons } = createMenubar();
    keydown(buttons[0], 'Enter');
    expect(buttons[0]._h_menu_trigger.focusOnOpen).toBe('first');
  });

  // Only the Escape that closes a menu is used up. With every menu closed it
  // belongs to the page, where a dialog or sheet may be listening for it.
  it('Escape closes the trigger menu only when it is open, and only then stops there', () => {
    const { buttons } = createMenubar();
    const closeMenu = vi.fn(() => buttons[0]._h_menu_trigger.setOpen(false));
    buttons[0]._h_menu_trigger.closeMenu = closeMenu;
    const reachedPage = vi.fn();
    document.addEventListener('keydown', reachedPage);
    keydown(buttons[0], 'Escape');
    expect(closeMenu).not.toHaveBeenCalled();
    expect(reachedPage).toHaveBeenCalledOnce();
    buttons[0]._h_menu_trigger.setOpen(true);
    keydown(buttons[0], 'Escape');
    document.removeEventListener('keydown', reachedPage);
    expect(closeMenu).toHaveBeenCalledOnce();
    expect(reachedPage).toHaveBeenCalledOnce();
  });

  it('focusing a trigger re-points the roving tab stop', () => {
    const { buttons } = createMenubar({ triggers: 3 });
    buttons[2].dispatchEvent(new Event('focus'));
    expect(buttons[2].getAttribute('tabindex')).toBe('0');
    expect(buttons[0].getAttribute('tabindex')).toBe('-1');
  });

  it('moveInBar closes the current menu and opens the neighbor', () => {
    const { buttons } = createMenubar({ triggers: 3 });
    const closeMenu = vi.fn(() => buttons[0]._h_menu_trigger.setOpen(false));
    const openMenu = vi.fn();
    buttons[0]._h_menu_trigger.closeMenu = closeMenu;
    buttons[1]._h_menu_trigger.openMenu = openMenu;
    buttons[0]._h_menu_trigger.setOpen(true);
    buttons[0]._h_menu_trigger.moveInBar('next');
    expect(closeMenu).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(buttons[1]);
    expect(buttons[1]._h_menu_trigger.focusOnOpen).toBe('first');
    expect(openMenu).toHaveBeenCalledOnce();
  });

  it('cleanup removes listeners and clears the open state', () => {
    const bar = document.createElement('ul');
    bar.setAttribute('aria-label', 'Application');
    document.body.appendChild(bar);
    mountDirective(menubarPlugin, 'h-menubar', bar, { original: 'x-h-menubar' });
    const li = document.createElement('li');
    bar.appendChild(li);
    const button = document.createElement('button');
    li.appendChild(button);
    const { ctx } = mountDirective(menubarPlugin, 'h-menubar-trigger', button, { original: 'x-h-menubar-trigger' });
    button._h_menu_trigger.setOpen(true);
    expect(ctx.cleanup).toHaveBeenCalledOnce();
    ctx.cleanup.mock.calls[0][0]();
    expect(bar._h_menubar.open).toBeNull();
    const openMenu = vi.fn();
    button._h_menu_trigger.openMenu = openMenu;
    keydown(button, 'ArrowDown');
    expect(openMenu).not.toHaveBeenCalled();
  });

  // A natively disabled button cannot be focused, so a tab stop parked on one
  // takes the whole bar out of the tab order and no arrow key can escape it. An
  // aria-disabled trigger is focusable and announced, so it keeps its place.
  describe('disabled triggers', () => {
    it('never gives the initial tab stop to a disabled trigger', () => {
      const { buttons } = createMenubar({ triggers: 3, disabled: [0] });
      expect(tabIndexes(buttons)).toEqual(['-1', '0', '-1']);
    });

    it('gives the initial tab stop to an aria-disabled trigger', () => {
      const { buttons } = createMenubar({ triggers: 3, ariaDisabled: [0] });
      expect(tabIndexes(buttons)).toEqual(['0', '-1', '-1']);
    });

    it('hands the stop to the first enabled trigger past several disabled ones', () => {
      const { buttons } = createMenubar({ triggers: 4, disabled: [0, 1] });
      expect(tabIndexes(buttons)).toEqual(['-1', '-1', '0', '-1']);
    });

    it('leaves the whole bar out of the tab order when every trigger is disabled', () => {
      const { buttons } = createMenubar({ triggers: 2, disabled: [0, 1] });
      expect(tabIndexes(buttons)).toEqual(['-1', '-1']);
    });

    it('keeps the stop on the first trigger when it is enabled', () => {
      const { buttons } = createMenubar({ triggers: 3, disabled: [2] });
      expect(tabIndexes(buttons)).toEqual(['0', '-1', '-1']);
    });

    it('ArrowRight skips a disabled trigger', () => {
      const { buttons } = createMenubar({ triggers: 3, disabled: [1] });
      buttons[0].focus();
      keydown(buttons[0], 'ArrowRight');
      expect(document.activeElement).toBe(buttons[2]);
      expect(tabIndexes(buttons)).toEqual(['-1', '-1', '0']);
    });

    it('ArrowRight moves onto an aria-disabled trigger', () => {
      const { buttons } = createMenubar({ triggers: 3, ariaDisabled: [1] });
      buttons[0].focus();
      keydown(buttons[0], 'ArrowRight');
      expect(document.activeElement).toBe(buttons[1]);
      expect(tabIndexes(buttons)).toEqual(['-1', '0', '-1']);
    });

    it('ArrowLeft skips a disabled trigger', () => {
      const { buttons } = createMenubar({ triggers: 3, disabled: [1] });
      buttons[2].focus();
      keydown(buttons[2], 'ArrowLeft');
      expect(document.activeElement).toBe(buttons[0]);
    });

    it('wraps past a disabled trigger at the end of the bar', () => {
      const { buttons } = createMenubar({ triggers: 3, disabled: [2] });
      buttons[1].focus();
      keydown(buttons[1], 'ArrowRight');
      expect(document.activeElement).toBe(buttons[0]);
    });

    // The original bug: focus could never move past a disabled trigger, because
    // the failed focus left the keydown firing from the same element every time.
    it('does not deadlock when arrowing repeatedly past a disabled trigger', () => {
      const { buttons } = createMenubar({ triggers: 3, disabled: [1] });
      buttons[0].focus();
      keydown(document.activeElement, 'ArrowRight');
      expect(document.activeElement).toBe(buttons[2]);
      keydown(document.activeElement, 'ArrowRight');
      expect(document.activeElement).toBe(buttons[0]);
      keydown(document.activeElement, 'ArrowRight');
      expect(document.activeElement).toBe(buttons[2]);
    });

    it('does not throw on arrows when every trigger is disabled', () => {
      const { buttons } = createMenubar({ triggers: 2, disabled: [0, 1] });
      expect(() => keydown(buttons[0], 'ArrowRight')).not.toThrow();
      expect(() => keydown(buttons[0], 'ArrowLeft')).not.toThrow();
    });

    it('arrows move off an aria-disabled trigger normally', () => {
      const { buttons } = createMenubar({ triggers: 3, ariaDisabled: [0] });
      buttons[0].focus();
      keydown(buttons[0], 'ArrowRight');
      expect(document.activeElement).toBe(buttons[1]);
    });

    // Arrowing along an open bar carries the open menu with it, but a disabled
    // trigger has no menu to carry.
    it('moveInBar lands on an aria-disabled trigger without opening its menu', () => {
      const { buttons } = createMenubar({ triggers: 3, ariaDisabled: [1] });
      const blocked = vi.fn();
      buttons[1]._h_menu_trigger.openMenu = blocked;
      buttons[0]._h_menu_trigger.moveInBar('next');
      expect(document.activeElement).toBe(buttons[1]);
      expect(blocked).not.toHaveBeenCalled();
    });

    // The same move, but arrowed from the trigger itself rather than from
    // inside an open menu. Focus sits on a trigger with a sibling menu still
    // open after Escape, or right after a click opened one.
    it('arrowing along an open bar lands on an aria-disabled trigger without opening its menu', () => {
      const { buttons } = createMenubar({ triggers: 3, ariaDisabled: [1] });
      const blocked = vi.fn();
      const closed = vi.fn();
      buttons[1]._h_menu_trigger.openMenu = blocked;
      buttons[0]._h_menu_trigger.closeMenu = closed;
      // Mark the bar as having an open menu, which is what makes the arrow
      // carry it along.
      buttons[0]._h_menu_trigger.setOpen(true);
      buttons[0].focus();
      keydown(buttons[0], 'ArrowRight');
      expect(document.activeElement).toBe(buttons[1]);
      expect(blocked).not.toHaveBeenCalled();
      expect(buttons[1]._h_menu_trigger.focusOnOpen).toBeUndefined();
      // The menu being left has to close on its own here. Nothing else will,
      // since the disabled trigger's setOpen never runs.
      expect(closed).toHaveBeenCalled();
    });

    it('Home focuses the first enabled trigger', () => {
      const { buttons } = createMenubar({ triggers: 4, disabled: [0] });
      buttons[2].focus();
      keydown(buttons[2], 'Home');
      expect(document.activeElement).toBe(buttons[1]);
      expect(buttons[1].getAttribute('tabindex')).toBe('0');
    });

    it('End focuses the last enabled trigger', () => {
      const { buttons } = createMenubar({ triggers: 4, disabled: [3] });
      buttons[0].focus();
      keydown(buttons[0], 'End');
      expect(document.activeElement).toBe(buttons[2]);
      expect(buttons[2].getAttribute('tabindex')).toBe('0');
    });

    it('does not throw on Home or End when every trigger is disabled', () => {
      const { buttons } = createMenubar({ triggers: 2, disabled: [0, 1] });
      expect(() => keydown(buttons[0], 'Home')).not.toThrow();
      expect(() => keydown(buttons[0], 'End')).not.toThrow();
    });

    it('arrows do not open a disabled trigger menu', () => {
      const { buttons } = createMenubar({ triggers: 3, disabled: [1] });
      const skipped = vi.fn();
      const opened = vi.fn();
      buttons[1]._h_menu_trigger.openMenu = skipped;
      buttons[2]._h_menu_trigger.openMenu = opened;
      buttons[0]._h_menu_trigger.setOpen(true);
      buttons[0].focus();
      keydown(buttons[0], 'ArrowRight');
      expect(skipped).not.toHaveBeenCalled();
      expect(opened).toHaveBeenCalledOnce();
    });

    it('moveInBar skips a disabled trigger', () => {
      const { buttons } = createMenubar({ triggers: 3, disabled: [1] });
      const skipped = vi.fn();
      const opened = vi.fn();
      buttons[1]._h_menu_trigger.openMenu = skipped;
      buttons[2]._h_menu_trigger.openMenu = opened;
      buttons[0]._h_menu_trigger.moveInBar('next');
      expect(document.activeElement).toBe(buttons[2]);
      expect(buttons[2]._h_menu_trigger.focusOnOpen).toBe('first');
      expect(skipped).not.toHaveBeenCalled();
      expect(opened).toHaveBeenCalledOnce();
    });

    // moveFocus returns el when there is nowhere to go, so the caller's
    // `next !== el` check makes this a no-op rather than a crash.
    it('moveInBar closes the menu and stays put when no other trigger is enabled', () => {
      const { buttons } = createMenubar({ triggers: 2, disabled: [1] });
      const closeMenu = vi.fn(() => buttons[0]._h_menu_trigger.setOpen(false));
      const skipped = vi.fn();
      buttons[0]._h_menu_trigger.closeMenu = closeMenu;
      buttons[1]._h_menu_trigger.openMenu = skipped;
      buttons[0]._h_menu_trigger.setOpen(true);
      expect(() => buttons[0]._h_menu_trigger.moveInBar('next')).not.toThrow();
      expect(closeMenu).toHaveBeenCalledOnce();
      expect(skipped).not.toHaveBeenCalled();
    });

    it('Home and End land on an aria-disabled trigger', () => {
      const { buttons } = createMenubar({ triggers: 3, ariaDisabled: [0, 2] });
      buttons[1].focus();
      keydown(buttons[1], 'End');
      expect(document.activeElement).toBe(buttons[2]);
      keydown(buttons[2], 'Home');
      expect(document.activeElement).toBe(buttons[0]);
    });

    it('does not open an aria-disabled trigger own menu on ArrowDown', () => {
      const { buttons } = createMenubar({ triggers: 2, ariaDisabled: [0] });
      const openMenu = vi.fn();
      buttons[0]._h_menu_trigger.openMenu = openMenu;
      keydown(buttons[0], 'ArrowDown');
      expect(openMenu).not.toHaveBeenCalled();
    });

    it('does not set focusOnOpen from Enter on an aria-disabled trigger', () => {
      const { buttons } = createMenubar({ triggers: 2, ariaDisabled: [0] });
      keydown(buttons[0], 'Enter');
      expect(buttons[0]._h_menu_trigger.focusOnOpen).toBeUndefined();
    });

    // The browser turns Enter and Space on a button into a click, and
    // pointer-events-none does not stop a keyboard-generated one. Ignoring the
    // key is not enough, it has to be swallowed or the menu still opens.
    it('swallows Enter and Space on an aria-disabled trigger, so no click is synthesized', () => {
      const { buttons } = createMenubar({ triggers: 2, ariaDisabled: [0] });
      const openMenu = vi.fn();
      buttons[0]._h_menu_trigger.openMenu = openMenu;
      for (const key of ['Enter', ' ']) {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
        buttons[0].dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
      }
      expect(openMenu).not.toHaveBeenCalled();
    });

    // An enabled trigger must keep relying on the native click, so the key is
    // deliberately left alone there.
    it('does not swallow Enter on an enabled trigger', () => {
      const { buttons } = createMenubar({ triggers: 2 });
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      buttons[0].dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
      expect(buttons[0]._h_menu_trigger.focusOnOpen).toBe('first');
    });

    it('applies the aria-disabled styling classes', () => {
      const { buttons } = createMenubar({ triggers: 1 });
      expect(buttons[0].classList.contains('aria-disabled:pointer-events-none')).toBe(true);
      expect(buttons[0].classList.contains('aria-disabled:opacity-disabled')).toBe(true);
    });
  });
});

// ---------------------------------------------------------------------------
// h-menubar-trigger + h-menu integration
// ---------------------------------------------------------------------------

describe('h-menubar-trigger + h-menu', () => {
  function createIntegratedMenubar({ triggers = 2, disabled = [] } = {}) {
    const { bar, buttons } = createMenubar({ triggers, disabled });
    const itemLabels = [
      ['New', 'Open'],
      ['Undo', 'Redo'],
      ['Zoom In', 'Zoom Out'],
    ];
    const menus = buttons.map((button, index) => {
      const menu = document.createElement('ul');
      button.parentElement.appendChild(menu);
      for (const label of itemLabels[index]) {
        const li = document.createElement('li');
        li.textContent = label;
        menu.appendChild(li);
      }
      mountDirective(menuPlugin, 'h-menu', menu, { original: 'x-h-menu', modifiers: [] });
      for (const li of menu.children) {
        mountDirective(menuPlugin, 'h-menu-item', li, { original: 'x-h-menu-item', modifiers: [] });
      }
      return menu;
    });
    return { bar, buttons, menus };
  }

  it('populates openMenu and closeMenu and links aria-controls', () => {
    const { buttons, menus } = createIntegratedMenubar();
    expect(typeof buttons[0]._h_menu_trigger.openMenu).toBe('function');
    expect(typeof buttons[0]._h_menu_trigger.closeMenu).toBe('function');
    expect(buttons[0].getAttribute('aria-controls')).toBe(menus[0].getAttribute('id'));
    expect(menus[0].getAttribute('aria-labelledby')).toBe(buttons[0].getAttribute('id'));
  });

  it('clicking the trigger opens the menu', async () => {
    const { buttons, menus } = createIntegratedMenubar();
    buttons[0].click();
    await flush();
    expect(buttons[0].getAttribute('data-state')).toBe('open');
    expect(menus[0].classList.contains('hidden')).toBe(false);
  });

  it('focusOnOpen focuses the first menu item', async () => {
    const { buttons, menus } = createIntegratedMenubar();
    buttons[0]._h_menu_trigger.focusOnOpen = 'first';
    buttons[0]._h_menu_trigger.openMenu();
    await flush();
    expect(document.activeElement).toBe(menus[0].children[0]);
  });

  it('opening a second menu closes the first one', async () => {
    const { bar, buttons } = createIntegratedMenubar();
    buttons[0]._h_menu_trigger.openMenu();
    await flush();
    buttons[1]._h_menu_trigger.openMenu();
    await flush();
    expect(buttons[0].getAttribute('data-state')).toBe('closed');
    expect(buttons[1].getAttribute('data-state')).toBe('open');
    expect(bar._h_menubar.open).toBe(buttons[1]);
  });

  it('hovering a sibling trigger switches the open menu', async () => {
    const { buttons } = createIntegratedMenubar();
    buttons[0]._h_menu_trigger.openMenu();
    await flush();
    buttons[1].dispatchEvent(new MouseEvent('mouseenter'));
    await flush();
    expect(buttons[0].getAttribute('data-state')).toBe('closed');
    expect(buttons[1].getAttribute('data-state')).toBe('open');
  });

  it('ArrowRight inside an open menu moves to the next menu', async () => {
    const { buttons, menus } = createIntegratedMenubar();
    buttons[0]._h_menu_trigger.openMenu();
    await flush();
    keydown(menus[0], 'ArrowRight');
    await flush();
    expect(buttons[0].getAttribute('data-state')).toBe('closed');
    expect(buttons[1].getAttribute('data-state')).toBe('open');
    expect(document.activeElement).toBe(menus[1].children[0]);
  });

  it('ArrowLeft inside an open menu moves to the previous menu with wrap', async () => {
    const { buttons, menus } = createIntegratedMenubar();
    buttons[0]._h_menu_trigger.openMenu();
    await flush();
    keydown(menus[0], 'ArrowLeft');
    await flush();
    expect(buttons[0].getAttribute('data-state')).toBe('closed');
    expect(buttons[1].getAttribute('data-state')).toBe('open');
    expect(document.activeElement).toBe(menus[1].children[0]);
  });

  // The whole chain: menu keydown -> moveInBar -> moveFocus -> openMenu ->
  // focusOnOpen. A disabled trigger has to be stepped over without its menu
  // opening and without focus stalling.
  it('ArrowRight inside an open menu skips a disabled trigger', async () => {
    const { buttons, menus } = createIntegratedMenubar({ triggers: 3, disabled: [1] });
    buttons[0]._h_menu_trigger.openMenu();
    await flush();
    keydown(menus[0], 'ArrowRight');
    await flush();
    expect(buttons[0].getAttribute('data-state')).toBe('closed');
    expect(buttons[1].getAttribute('data-state')).toBe('closed');
    expect(buttons[2].getAttribute('data-state')).toBe('open');
    expect(document.activeElement).toBe(menus[2].children[0]);
  });

  it('reopens a menu that is still fading out after close', async () => {
    const { buttons, menus } = createIntegratedMenubar();
    buttons[0]._h_menu_trigger.openMenu();
    await flush();
    buttons[0]._h_menu_trigger.closeMenu();
    buttons[0]._h_menu_trigger.openMenu();
    await flush();
    expect(buttons[0].getAttribute('data-state')).toBe('open');
    expect(menus[0].classList.contains('scale-95')).toBe(false);
    expect(menus[0].classList.contains('opacity-0')).toBe(false);
  });
});
