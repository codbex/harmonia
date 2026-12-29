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

import { computePosition, size } from '@floating-ui/dom';
import menuPlugin from '../../src/components/menu.js';
import { cleanupMounted, createMockAlpine, mountDirective } from '../test-utils.js';

describe('h-menu-trigger', () => {
  it('registers _h_menu_trigger on element', () => {
    const el = document.createElement('button');
    mountDirective(menuPlugin, 'h-menu-trigger', el, { modifiers: [] });
    expect(el._h_menu_trigger).toBeDefined();
  });

  it('sets aria-haspopup and aria-expanded for dropdown modifier', () => {
    const el = document.createElement('button');
    el.setAttribute('id', 'my-trigger');
    mountDirective(menuPlugin, 'h-menu-trigger', el, { modifiers: ['dropdown'] });
    expect(el.getAttribute('aria-haspopup')).toBe('true');
    expect(el.getAttribute('aria-expanded')).toBe('false');
    expect(el._h_menu_trigger.isDropdown).toBe(true);
  });

  it('does not set aria-haspopup without dropdown modifier', () => {
    const el = document.createElement('button');
    mountDirective(menuPlugin, 'h-menu-trigger', el, { modifiers: [] });
    expect(el.getAttribute('aria-haspopup')).toBeNull();
  });
});

describe('h-menu', () => {
  function createMenuSetup() {
    const container = document.createElement('div');
    const trigger = document.createElement('button');
    trigger._h_menu_trigger = {
      isDropdown: true,
      setOpen: vi.fn(),
    };
    trigger.setAttribute('id', 'trigger-id');
    const menu = document.createElement('ul');
    menu.setAttribute('aria-label', 'Test menu');
    container.appendChild(trigger);
    container.appendChild(menu);
    document.body.appendChild(container);
    return { container, trigger, menu };
  }

  it('applies base classes to ul element', () => {
    const { menu } = createMenuSetup();
    mountDirective(menuPlugin, 'h-menu', menu, {
      original: 'x-h-menu',
      modifiers: [],
    });
    expect(menu.classList.contains('hidden')).toBe(true);
    expect(menu.classList.contains('fixed')).toBe(true);
    expect(menu.classList.contains('bg-popover')).toBe(true);
  });

  it('sets role and data-slot attributes', () => {
    const { menu } = createMenuSetup();
    mountDirective(menuPlugin, 'h-menu', menu, {
      original: 'x-h-menu',
      modifiers: [],
    });
    expect(menu.getAttribute('role')).toBe('menu');
    expect(menu.getAttribute('data-slot')).toBe('menu');
    expect(menu.getAttribute('aria-orientation')).toBe('vertical');
  });

  it('throws if element is not a ul', () => {
    const el = document.createElement('div');
    expect(() => mountDirective(menuPlugin, 'h-menu', el, { original: 'x-h-menu', modifiers: [] })).toThrow();
  });

  it('sets _menu close method on element', () => {
    const { menu } = createMenuSetup();
    mountDirective(menuPlugin, 'h-menu', menu, {
      original: 'x-h-menu',
      modifiers: [],
    });
    expect(menu._menu).toBeDefined();
    expect(typeof menu._menu.close).toBe('function');
  });

  it('calls cleanup', () => {
    const { menu } = createMenuSetup();
    const { ctx } = mountDirective(menuPlugin, 'h-menu', menu, {
      original: 'x-h-menu',
      modifiers: [],
    });
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  it('sets aria-controls on trigger pointing to the menu id', () => {
    const { trigger, menu } = createMenuSetup();
    mountDirective(menuPlugin, 'h-menu', menu, {
      original: 'x-h-menu',
      modifiers: [],
    });
    expect(trigger.getAttribute('aria-controls')).toBe(menu.getAttribute('id'));
  });

  it('sets aria-labelledby on menu from trigger id when menu has no aria-label', () => {
    const container = document.createElement('div');
    const trigger = document.createElement('button');
    trigger._h_menu_trigger = {
      isDropdown: true,
      setOpen: vi.fn(),
    };
    trigger.setAttribute('id', 'ctrl-trigger');
    const menu = document.createElement('ul');
    container.appendChild(trigger);
    container.appendChild(menu);
    document.body.appendChild(container);

    mountDirective(menuPlugin, 'h-menu', menu, {
      original: 'x-h-menu',
      modifiers: [],
    });

    expect(menu.getAttribute('aria-labelledby')).toBe('ctrl-trigger');
  });

  it('populates openMenu and closeMenu on navItem trigger', () => {
    const container = document.createElement('div');
    const trigger = document.createElement('button');
    trigger._h_menu_trigger = {
      isDropdown: true,
      navItem: true,
      openMenu: undefined,
      closeMenu: undefined,
      setOpen: vi.fn(),
    };
    trigger.setAttribute('id', 'nav-trigger-id');
    const menu = document.createElement('ul');
    menu.setAttribute('aria-label', 'Nav menu');
    container.appendChild(trigger);
    container.appendChild(menu);
    document.body.appendChild(container);

    mountDirective(menuPlugin, 'h-menu', menu, {
      original: 'x-h-menu',
      modifiers: [],
    });

    expect(typeof trigger._h_menu_trigger.openMenu).toBe('function');
    expect(typeof trigger._h_menu_trigger.closeMenu).toBe('function');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('stops intercepting pointer events on close and hides via the fallback timer', async () => {
    vi.useFakeTimers();
    const { trigger, menu } = createMenuSetup();
    mountDirective(menuPlugin, 'h-menu', menu, {
      original: 'x-h-menu',
      modifiers: [],
    });
    trigger.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(menu.classList.contains('hidden')).toBe(false);
    expect(menu.classList.contains('pointer-events-none')).toBe(false);
    menu._menu.close();
    expect(menu.classList.contains('pointer-events-none')).toBe(true);
    expect(menu.classList.contains('hidden')).toBe(false);
    await vi.advanceTimersByTimeAsync(250);
    expect(menu.classList.contains('hidden')).toBe(true);
  });

  // A transitionend from the abandoned close used to pass the old opacity-0
  // class guard and wedge the reopened menu hidden.
  it('ignores a late transitionend when reopened mid-fade', async () => {
    const { trigger, menu } = createMenuSetup();
    mountDirective(menuPlugin, 'h-menu', menu, {
      original: 'x-h-menu',
      modifiers: [],
    });
    trigger.click();
    await new Promise((r) => setTimeout(r, 0));
    menu._menu.close();
    trigger.click();
    expect(menu.classList.contains('pointer-events-none')).toBe(false);
    menu.dispatchEvent(new Event('transitionend'));
    expect(menu.classList.contains('hidden')).toBe(false);
  });

  function createOpenableMenuSetup({ items = 1, disabled = [] } = {}) {
    const container = document.createElement('div');
    const trigger = document.createElement('button');
    trigger._h_menu_trigger = {
      isDropdown: true,
      navItem: true,
      openMenu: undefined,
      closeMenu: undefined,
      setOpen: vi.fn(),
    };
    trigger.setAttribute('id', 'openable-trigger-id');
    const menu = document.createElement('ul');
    menu.setAttribute('aria-label', 'Openable menu');
    const built = [];
    for (let i = 0; i < items; i++) {
      const item = document.createElement('li');
      item.textContent = i === 0 ? 'First item' : `Item ${i}`;
      if (disabled.includes(i)) item.setAttribute('aria-disabled', 'true');
      menu.appendChild(item);
      built.push(item);
    }
    container.appendChild(trigger);
    container.appendChild(menu);
    document.body.appendChild(container);
    mountDirective(menuPlugin, 'h-menu', menu, { original: 'x-h-menu', modifiers: [] });
    for (const item of built) {
      mountDirective(menuPlugin, 'h-menu-item', item, { original: 'x-h-menu-item', modifiers: [] });
    }
    return { trigger, menu, item: built[0], items: built };
  }

  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  it('focuses the menu itself on open when focusOnOpen is not set', async () => {
    const { trigger, menu } = createOpenableMenuSetup();
    trigger._h_menu_trigger.openMenu();
    await flush();
    expect(document.activeElement).toBe(menu);
  });

  it('ArrowRight on an open menu without moveInBar does nothing', async () => {
    const { trigger, menu } = createOpenableMenuSetup();
    trigger._h_menu_trigger.openMenu();
    await flush();
    trigger._h_menu_trigger.setOpen.mockClear();
    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    await flush();
    expect(menu.classList.contains('hidden')).toBe(false);
    expect(trigger._h_menu_trigger.setOpen).not.toHaveBeenCalled();
  });

  // A dialog or sheet around the menu can close on any Escape that reaches the
  // page, so the one that closes the menu has to stop at the menu.
  it('keeps an Escape that closes the menu from reaching the page', async () => {
    const { trigger, menu } = createOpenableMenuSetup();
    trigger._h_menu_trigger.openMenu();
    await flush();
    trigger._h_menu_trigger.setOpen.mockClear();
    const reachedPage = vi.fn();
    document.addEventListener('keydown', reachedPage);
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    menu.dispatchEvent(event);
    document.removeEventListener('keydown', reachedPage);
    expect(trigger._h_menu_trigger.setOpen).toHaveBeenCalledWith(false);
    expect(event.defaultPrevented).toBe(true);
    expect(reachedPage).not.toHaveBeenCalled();
  });

  it('focusOnOpen lands on a disabled first item', async () => {
    const { trigger, items } = createOpenableMenuSetup({ items: 3, disabled: [0] });
    trigger._h_menu_trigger.focusOnOpen = 'first';
    trigger._h_menu_trigger.openMenu();
    await flush();
    expect(document.activeElement).toBe(items[0]);
  });

  it('focusOnOpen lands on a disabled last item', async () => {
    const { trigger, items } = createOpenableMenuSetup({ items: 3, disabled: [2] });
    trigger._h_menu_trigger.focusOnOpen = 'last';
    trigger._h_menu_trigger.openMenu();
    await flush();
    expect(document.activeElement).toBe(items[2]);
  });

  it('focusOnOpen still reaches the items when every one is disabled', async () => {
    const { trigger, items } = createOpenableMenuSetup({ items: 2, disabled: [0, 1] });
    trigger._h_menu_trigger.focusOnOpen = 'first';
    trigger._h_menu_trigger.openMenu();
    await flush();
    expect(document.activeElement).toBe(items[0]);
  });

  // A disabled item is dimmed and inert, but aria-disabled announces it rather
  // than hiding it, so the keyboard still reaches it and activation is what
  // refuses to act.
  describe('keyboard navigation reaches disabled items', () => {
    const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

    async function openMenu(options) {
      const setup = createOpenableMenuSetup(options);
      setup.trigger._h_menu_trigger.openMenu();
      await flush();
      return setup;
    }

    it('ArrowDown steps onto a disabled item', async () => {
      const { menu, items } = await openMenu({ items: 4, disabled: [1] });
      key(menu, 'ArrowDown');
      expect(document.activeElement).toBe(items[0]);
      key(document.activeElement, 'ArrowDown');
      expect(document.activeElement).toBe(items[1]);
    });

    it('ArrowDown wraps from a disabled last item', async () => {
      const { menu, items } = await openMenu({ items: 3, disabled: [2] });
      key(menu, 'ArrowDown');
      key(document.activeElement, 'ArrowDown');
      key(document.activeElement, 'ArrowDown');
      expect(document.activeElement).toBe(items[2]);
      key(document.activeElement, 'ArrowDown');
      expect(document.activeElement).toBe(items[0]);
    });

    it('ArrowUp steps onto a disabled item', async () => {
      const { menu, items } = await openMenu({ items: 4, disabled: [2] });
      key(menu, 'ArrowUp');
      expect(document.activeElement).toBe(items[3]);
      key(document.activeElement, 'ArrowUp');
      expect(document.activeElement).toBe(items[2]);
    });

    it('ArrowUp wraps onto a disabled first item', async () => {
      const { menu, items } = await openMenu({ items: 3, disabled: [0] });
      key(menu, 'ArrowUp');
      expect(document.activeElement).toBe(items[2]);
      key(document.activeElement, 'ArrowUp');
      expect(document.activeElement).toBe(items[1]);
      key(document.activeElement, 'ArrowUp');
      expect(document.activeElement).toBe(items[0]);
    });

    it('Home focuses the first item, disabled or not', async () => {
      const { menu, items } = await openMenu({ items: 4, disabled: [0] });
      key(menu, 'Home');
      expect(document.activeElement).toBe(items[0]);
    });

    it('End focuses the last item, disabled or not', async () => {
      const { menu, items } = await openMenu({ items: 4, disabled: [3] });
      key(menu, 'End');
      expect(document.activeElement).toBe(items[3]);
    });

    it('does not click a disabled item on Enter, and leaves the menu open', async () => {
      const { menu, items } = await openMenu({ items: 3, disabled: [1] });
      const activate = vi.fn();
      items[1].addEventListener('click', activate);
      key(menu, 'ArrowDown');
      key(document.activeElement, 'ArrowDown');
      expect(document.activeElement).toBe(items[1]);
      key(items[1], 'Enter');
      expect(activate).not.toHaveBeenCalled();
      expect(menu.classList.contains('hidden')).toBe(false);
    });

    it('still clicks an enabled item on Enter', async () => {
      const { menu, items } = await openMenu({ items: 2 });
      const activate = vi.fn();
      items[0].addEventListener('click', activate);
      key(items[0], 'Enter');
      expect(activate).toHaveBeenCalledOnce();
      expect(menu.classList.contains('scale-95')).toBe(true);
    });

    // The keys stand for a click, and a click inside such a menu leaves it open.
    it('clicks an item on Enter and Space and leaves a menu with data-innerclicks open', async () => {
      const { menu, items } = await openMenu({ items: 2 });
      menu.setAttribute('data-innerclicks', 'true');
      const activate = vi.fn();
      items[0].addEventListener('click', activate);
      items[0].focus();
      key(items[0], 'Enter');
      key(items[0], ' ');
      expect(activate).toHaveBeenCalledTimes(2);
      expect(menu.classList.contains('scale-95')).toBe(false);
      expect(document.activeElement).toBe(items[0]);
    });

    it('treats aria-disabled="false" as enabled, not as a bare attribute', async () => {
      // The value "false" says the item is enabled, so a presence check would
      // disable exactly the item the user meant to keep usable.
      const { items } = await openMenu({ items: 3 });
      items[1].setAttribute('aria-disabled', 'false');
      const activate = vi.fn();
      items[1].addEventListener('click', activate);
      key(items[1], 'Enter');
      expect(activate).toHaveBeenCalledOnce();
    });

    it('ignores a valueless aria-disabled, since the value carries the meaning', async () => {
      const { items } = await openMenu({ items: 3 });
      items[1].setAttribute('aria-disabled', '');
      const activate = vi.fn();
      items[1].addEventListener('click', activate);
      key(items[1], 'Enter');
      expect(activate).toHaveBeenCalledOnce();
    });

    it('typeahead matches a disabled item', async () => {
      const { menu, items } = await openMenu({ items: 3, disabled: [1] });
      items[1].textContent = 'Zebra disabled';
      items[2].textContent = 'Zebra enabled';
      key(menu, 'z');
      expect(document.activeElement).toBe(items[1]);
    });

    // Repeating a letter has to advance through the matches, not stick on the
    // first one, and wrap back round at the end.
    it('typeahead cycles through repeated matches', async () => {
      const { menu, items } = await openMenu({ items: 3 });
      items[0].textContent = 'Zebra one';
      items[1].textContent = 'Zebra two';
      items[2].textContent = 'Other';
      key(menu, 'z');
      expect(document.activeElement).toBe(items[0]);
      key(document.activeElement, 'z');
      expect(document.activeElement).toBe(items[1]);
      key(document.activeElement, 'z');
      expect(document.activeElement).toBe(items[0]);
    });

    it('still moves focus when every item is disabled', async () => {
      const { menu, items } = await openMenu({ items: 2, disabled: [0, 1] });
      menu.focus();
      key(menu, 'ArrowDown');
      expect(document.activeElement).toBe(items[0]);
      key(menu, 'End');
      expect(document.activeElement).toBe(items[1]);
    });
  });

  // The docs "Disabled items" example, which mixes every item type with
  // separators between them. It used to lock focus on the checkbox, skip the
  // submenu going up, and collapse into a three-item orbit, because each item
  // wrote its own tab stop and a stop left behind decided where the arrows
  // thought they were.
  describe('mixed item types navigate as one list', () => {
    const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

    async function openMixedMenu() {
      const container = document.createElement('div');
      const trigger = document.createElement('button');
      trigger._h_menu_trigger = { isDropdown: true, navItem: true, openMenu: undefined, closeMenu: undefined, setOpen: vi.fn() };
      trigger.setAttribute('id', 'mixed-trigger-id');
      const menu = document.createElement('ul');
      menu.setAttribute('aria-label', 'Mixed menu');

      // Matches docs/components/menu.md "Disabled items" one for one.
      const spec = [
        { kind: 'item', text: 'Rename' },
        { kind: 'item', text: 'Duplicate', disabled: true },
        { kind: 'sub', text: 'Move to', disabled: true },
        { kind: 'separator' },
        { kind: 'checkbox', text: 'Auto-Save', disabled: true },
        { kind: 'separator' },
        { kind: 'radio', text: 'Everyone' },
        { kind: 'radio', text: 'Admins only', disabled: true },
        { kind: 'separator' },
        { kind: 'item', text: 'Delete', disabled: true },
      ];

      const built = [];
      const mounts = [];
      for (const entry of spec) {
        const tag = entry.kind === 'checkbox' || entry.kind === 'separator' ? 'div' : 'li';
        const node = document.createElement(tag);
        if (entry.text) node.textContent = entry.text;
        if (entry.disabled) node.setAttribute('aria-disabled', 'true');
        menu.appendChild(node);
        if (entry.kind === 'separator') {
          mounts.push(['h-menu-separator', node]);
          continue;
        }
        const directive = { item: 'h-menu-item', sub: 'h-menu-sub', checkbox: 'h-menu-checkbox-item', radio: 'h-menu-radio-item' }[entry.kind];
        mounts.push([directive, node]);
        built.push(node);
      }

      container.appendChild(trigger);
      container.appendChild(menu);
      document.body.appendChild(container);
      mountDirective(menuPlugin, 'h-menu', menu, { original: 'x-h-menu', modifiers: [] });
      for (const [directive, node] of mounts) {
        mountDirective(menuPlugin, directive, node, { original: `x-${directive}`, modifiers: [], expression: '' });
      }
      trigger._h_menu_trigger.openMenu();
      await flush();
      return { menu, items: built };
    }

    // The invariant whose absence let the bug through - a second item holding the
    // stop is what made the arrows lose their place.
    const stops = (menu) => menu.querySelectorAll(':scope > [role^=menuitem][tabindex="0"]').length;

    it('ArrowDown reaches every item in order and wraps', async () => {
      const { menu, items } = await openMixedMenu();
      expect(items).toHaveLength(7);
      key(menu, 'ArrowDown');
      for (let i = 0; i < items.length; i++) {
        expect(document.activeElement).toBe(items[i]);
        expect(stops(menu)).toBe(1);
        key(document.activeElement, 'ArrowDown');
      }
      expect(document.activeElement).toBe(items[0]);
    });

    it('ArrowUp reaches every item in reverse and wraps', async () => {
      const { menu, items } = await openMixedMenu();
      key(menu, 'ArrowUp');
      for (let i = items.length - 1; i >= 0; i--) {
        expect(document.activeElement).toBe(items[i]);
        expect(stops(menu)).toBe(1);
        key(document.activeElement, 'ArrowUp');
      }
      expect(document.activeElement).toBe(items[items.length - 1]);
    });

    // The checkbox is where focus used to lock, so it gets its own assertion
    // that arrowing off it actually leaves.
    it('moves off the disabled checkbox item', async () => {
      const { items } = await openMixedMenu();
      const checkbox = items.find((item) => item.getAttribute('role') === 'menuitemcheckbox');
      checkbox.focus();
      key(checkbox, 'ArrowDown');
      expect(document.activeElement).not.toBe(checkbox);
      expect(document.activeElement).toBe(items[items.indexOf(checkbox) + 1]);
    });

    // The disabled submenu is what left a permanent stop behind, so passing
    // over it in both directions is the direct regression check.
    it('passes over the disabled submenu item in both directions', async () => {
      const { menu, items } = await openMixedMenu();
      const sub = items.find((item) => item.getAttribute('aria-haspopup') === 'true');
      const index = items.indexOf(sub);
      sub.focus();
      key(sub, 'ArrowDown');
      expect(document.activeElement).toBe(items[index + 1]);
      sub.focus();
      key(sub, 'ArrowUp');
      expect(document.activeElement).toBe(items[index - 1]);
      expect(sub.getAttribute('aria-expanded')).toBe('false');
      expect(stops(menu)).toBe(1);
    });
  });

  // Alpine's nextTick runs in a setTimeout, and Chromium handles input queued
  // before it. A nextTick that never runs stands for a key pressed in between.
  describe('a key pressed right after the menu opens', () => {
    afterEach(cleanupMounted);

    const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

    function createHeldMenu(alpine) {
      if (!alpine) {
        alpine = createMockAlpine();
        alpine.nextTick = () => {};
      }
      const context = { Alpine: alpine };
      const container = document.createElement('div');
      const trigger = document.createElement('button');
      trigger._h_menu_trigger = { isDropdown: true, navItem: true, openMenu: undefined, closeMenu: undefined, setOpen: vi.fn(), moveInBar: vi.fn() };
      trigger.setAttribute('id', 'held-trigger-id');
      const menu = document.createElement('ul');
      menu.setAttribute('aria-label', 'Held menu');
      const first = document.createElement('li');
      first.textContent = 'Edit';
      const sub = document.createElement('li');
      const subLabel = document.createElement('span');
      subLabel.textContent = 'Move to';
      const submenu = document.createElement('ul');
      submenu.setAttribute('aria-label', 'Move to');
      const subItems = ['Archive', 'Trash'].map((text) => {
        const item = document.createElement('li');
        item.textContent = text;
        submenu.appendChild(item);
        return item;
      });
      sub.append(subLabel, submenu);
      const last = document.createElement('li');
      last.textContent = 'Delete';
      menu.append(first, sub, last);
      container.append(trigger, menu);
      document.body.appendChild(container);

      mountDirective(menuPlugin, 'h-menu', menu, { original: 'x-h-menu', modifiers: [] }, context);
      mountDirective(menuPlugin, 'h-menu-item', first, { original: 'x-h-menu-item', modifiers: [] }, context);
      mountDirective(menuPlugin, 'h-menu-sub', sub, { original: 'x-h-menu-sub', modifiers: [] }, context);
      mountDirective(menuPlugin, 'h-menu', submenu, { original: 'x-h-menu', modifiers: ['sub'] }, context);
      for (const item of subItems) mountDirective(menuPlugin, 'h-menu-item', item, { original: 'x-h-menu-item', modifiers: [] }, context);
      mountDirective(menuPlugin, 'h-menu-item', last, { original: 'x-h-menu-item', modifiers: [] }, context);
      return { trigger, menu, first, sub, submenu, subItems };
    }

    it('takes focus and closes on Escape', async () => {
      const { trigger, menu } = createHeldMenu();
      trigger.click();
      await flush();
      expect(document.activeElement).toBe(menu);
      key(menu, 'Escape');
      expect(trigger._h_menu_trigger.setOpen).toHaveBeenLastCalledWith(false);
      expect(document.activeElement).toBe(trigger);
    });

    it('moves to the first item on ArrowDown', async () => {
      const { trigger, menu, first } = createHeldMenu();
      trigger.click();
      await flush();
      key(menu, 'ArrowDown');
      expect(document.activeElement).toBe(first);
    });

    it('picks an item with Enter, closes and hands focus back to the trigger', async () => {
      const { trigger, first } = createHeldMenu();
      const picked = vi.fn();
      first.addEventListener('click', picked);
      trigger._h_menu_trigger.focusOnOpen = 'first';
      trigger._h_menu_trigger.openMenu();
      await flush();
      expect(document.activeElement).toBe(first);
      key(first, 'Enter');
      expect(picked).toHaveBeenCalledOnce();
      expect(trigger._h_menu_trigger.setOpen).toHaveBeenLastCalledWith(false);
      expect(document.activeElement).toBe(trigger);
    });

    it('opens a submenu onto its first item and hands focus back on Escape and Left', async () => {
      const { trigger, menu, sub, subItems } = createHeldMenu();
      trigger.click();
      await flush();
      key(menu, 'ArrowDown');
      key(document.activeElement, 'ArrowDown');
      expect(document.activeElement).toBe(sub);

      key(sub, 'ArrowRight');
      expect(document.activeElement).toBe(subItems[0]);
      expect(sub.getAttribute('aria-expanded')).toBe('true');
      key(subItems[0], 'ArrowDown');
      expect(document.activeElement).toBe(subItems[1]);
      key(subItems[1], 'Escape');
      expect(document.activeElement).toBe(sub);
      expect(sub.getAttribute('aria-expanded')).toBe('false');

      // Left stays in the submenu, or the menu above would take it too and move along a menubar.
      key(sub, 'ArrowRight');
      expect(document.activeElement).toBe(subItems[0]);
      key(subItems[0], 'ArrowLeft');
      expect(document.activeElement).toBe(sub);
      expect(trigger._h_menu_trigger.moveInBar).not.toHaveBeenCalled();
    });

    // The menus above close on the pick too, so they listen for it before their own next tick.
    it('closes every menu on a pick with Enter in a submenu and hands focus back to the trigger', async () => {
      const { trigger, menu, sub, subItems } = createHeldMenu();
      const picked = vi.fn();
      subItems[0].addEventListener('click', picked);
      trigger.click();
      await flush();
      key(menu, 'ArrowDown');
      key(document.activeElement, 'ArrowDown');
      key(sub, 'ArrowRight');
      expect(document.activeElement).toBe(subItems[0]);
      key(subItems[0], 'Enter');
      expect(picked).toHaveBeenCalledOnce();
      expect(trigger._h_menu_trigger.setOpen).toHaveBeenLastCalledWith(false);
      expect(document.activeElement).toBe(trigger);
    });

    it('does not listen for an outside click once it closed before the next tick', async () => {
      const pending = [];
      const alpine = createMockAlpine();
      alpine.nextTick = (fn) => pending.push(fn);
      const { trigger, menu } = createHeldMenu(alpine);
      trigger.click();
      await flush();
      key(menu, 'Escape');
      trigger._h_menu_trigger.setOpen.mockClear();
      for (const fn of pending.splice(0)) fn();
      document.body.click();
      expect(trigger._h_menu_trigger.setOpen).not.toHaveBeenCalled();
    });

    it('does not listen for an outside click once it is removed before the next tick', async () => {
      const pending = [];
      const alpine = createMockAlpine();
      alpine.nextTick = (fn) => pending.push(fn);
      const { trigger, menu } = createHeldMenu(alpine);
      trigger.click();
      await flush();
      expect(menu.classList.contains('hidden')).toBe(false);
      cleanupMounted();
      const added = vi.spyOn(document, 'addEventListener');
      for (const fn of pending.splice(0)) fn();
      expect(added).not.toHaveBeenCalled();
      added.mockRestore();
    });
  });
});

describe('h-menu-item', () => {
  function createMenuItemSetup() {
    const container = document.createElement('div');
    const menu = document.createElement('ul');
    menu.setAttribute('role', 'menu');
    const item = document.createElement('li');
    menu.appendChild(item);
    container.appendChild(menu);
    return { container, menu, item };
  }

  it('applies base classes', () => {
    const { item } = createMenuItemSetup();
    mountDirective(menuPlugin, 'h-menu-item', item, { original: 'x-h-menu-item' });
    expect(item.classList.contains('flex')).toBe(true);
    expect(item.classList.contains('items-center')).toBe(true);
    expect(item.classList.contains('rounded-sm')).toBe(true);
  });

  it('sets role, tabindex, and data-slot', () => {
    const { item } = createMenuItemSetup();
    mountDirective(menuPlugin, 'h-menu-item', item, { original: 'x-h-menu-item' });
    expect(item.getAttribute('role')).toBe('menuitem');
    expect(item.getAttribute('tabindex')).toBe('-1');
    expect(item.getAttribute('data-slot')).toBe('menu-item');
  });

  it('throws if element is not a li', () => {
    const el = document.createElement('div');
    expect(() => mountDirective(menuPlugin, 'h-menu-item', el, { original: 'x-h-menu-item' })).toThrow();
  });

  it('calls cleanup', () => {
    const { item } = createMenuItemSetup();
    const { ctx } = mountDirective(menuPlugin, 'h-menu-item', item, { original: 'x-h-menu-item' });
    expect(ctx.cleanup).toHaveBeenCalled();
  });
});

// The menu fades out under the pointer, so an item's mouseleave can come after a pick handed focus back to the trigger.
describe('item mouseleave', () => {
  it.each([
    ['h-menu-item', undefined],
    ['h-menu-checkbox-item', undefined],
    ['h-menu-radio-item', '"one"'],
  ])('%s moves focus to the menu only while focus is inside it', (name, expression) => {
    const menu = document.createElement('ul');
    menu.setAttribute('role', 'menu');
    menu.setAttribute('tabindex', '-1');
    const item = document.createElement('li');
    menu.appendChild(item);
    const outside = document.createElement('button');
    document.body.append(menu, outside);
    mountDirective(menuPlugin, name, item, { original: `x-${name}`, expression });

    item.focus();
    item.dispatchEvent(new MouseEvent('mouseleave'));
    expect(document.activeElement).toBe(menu);

    outside.focus();
    item.dispatchEvent(new MouseEvent('mouseleave'));
    expect(document.activeElement).toBe(outside);
    menu.remove();
    outside.remove();
  });
});

describe('h-menu-separator', () => {
  it('applies base classes and attributes', () => {
    const el = document.createElement('li');
    mountDirective(menuPlugin, 'h-menu-separator', el);
    expect(el.classList.contains('bg-border')).toBe(true);
    expect(el.getAttribute('role')).toBe('presentation');
    expect(el.getAttribute('data-slot')).toBe('menu-separator');
  });
});

describe('h-menu-label', () => {
  it('applies base classes and data-slot', () => {
    const el = document.createElement('li');
    mountDirective(menuPlugin, 'h-menu-label', el);
    expect(el.classList.contains('font-semibold')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('menu-label');
  });
});

describe('h-menu-item-secondary', () => {
  it('applies base classes and data-slot', () => {
    const el = document.createElement('span');
    mountDirective(menuPlugin, 'h-menu-item-secondary', el);
    expect(el.classList.contains('text-muted-foreground')).toBe(true);
    expect(el.classList.contains('ml-auto')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('menu-item-secondary');
  });
});

describe('h-menu-checkbox-item', () => {
  function createCheckboxItemSetup() {
    const container = document.createElement('div');
    const menu = document.createElement('ul');
    menu.setAttribute('role', 'menu');
    const item = document.createElement('li');
    menu.appendChild(item);
    container.appendChild(menu);
    return { container, menu, item };
  }

  it('applies base classes and attributes', () => {
    const { item } = createCheckboxItemSetup();
    mountDirective(menuPlugin, 'h-menu-checkbox-item', item, { original: 'x-h-menu-checkbox-item' });
    expect(item.classList.contains('flex')).toBe(true);
    expect(item.getAttribute('role')).toBe('menuitemcheckbox');
    expect(item.getAttribute('tabindex')).toBe('-1');
    expect(item.getAttribute('data-slot')).toBe('menu-checkbox-item');
  });

  it('throws if element is not li or div', () => {
    const el = document.createElement('span');
    expect(() => mountDirective(menuPlugin, 'h-menu-checkbox-item', el, { original: 'x-h-menu-checkbox-item' })).toThrow();
  });

  // Each of these replaces the content of its element, and the check mark with it.
  it.each(['x-text', 'x-html', 'x-h-translate', 'x-h-date-format', 'x-h-include'])('throws for %s on the item itself', (attribute) => {
    const { item } = createCheckboxItemSetup();
    item.setAttribute(attribute, 'label');
    expect(() => mountDirective(menuPlugin, 'h-menu-checkbox-item', item, { original: 'x-h-menu-checkbox-item' })).toThrow(`x-h-menu-checkbox-item cannot be used on an element with ${attribute}`);
  });

  // Alpine's .lazy listener would write the change event's undefined target
  // value over the bound state, so the event modifiers are rejected at init.
  it('rejects x-model event modifiers with a console error', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { item } = createCheckboxItemSetup();
    item.setAttribute('x-model.lazy', 'checked');
    item._x_model = { get: () => false, set: () => {} };
    mountDirective(menuPlugin, 'h-menu-checkbox-item', item, { original: 'x-h-menu-checkbox-item' });
    expect(error).toHaveBeenCalledWith('x-h-menu-checkbox-item: x-model.lazy is not supported, the model always updates immediately', item);
    error.mockRestore();
  });
});

describe('h-menu-radio-item', () => {
  function createRadioItemSetup() {
    const container = document.createElement('div');
    const menu = document.createElement('ul');
    menu.setAttribute('role', 'menu');
    const item = document.createElement('li');
    menu.appendChild(item);
    container.appendChild(menu);
    return { container, menu, item };
  }

  it('applies base classes and attributes', () => {
    const { item } = createRadioItemSetup();
    mountDirective(menuPlugin, 'h-menu-radio-item', item, {
      original: 'x-h-menu-radio-item',
      expression: '"option1"',
    });
    expect(item.classList.contains('flex')).toBe(true);
    expect(item.getAttribute('role')).toBe('menuitemradio');
    expect(item.getAttribute('tabindex')).toBe('-1');
    expect(item.getAttribute('data-slot')).toBe('menu-radio-item');
  });

  it('throws if not li or div', () => {
    const el = document.createElement('span');
    expect(() =>
      mountDirective(menuPlugin, 'h-menu-radio-item', el, {
        original: 'x-h-menu-radio-item',
        expression: '"option1"',
      })
    ).toThrow();
  });

  // A radio item adds no element of its own, so a text bound on it replaces nothing.
  it('accepts x-text on the item itself', () => {
    const { item } = createRadioItemSetup();
    item.setAttribute('x-text', 'label');
    expect(() =>
      mountDirective(menuPlugin, 'h-menu-radio-item', item, {
        original: 'x-h-menu-radio-item',
        expression: '"option1"',
      })
    ).not.toThrow();
  });

  // Alpine's .lazy listener would write the change event's undefined target
  // value over the bound state, so the event modifiers are rejected at init.
  it('rejects x-model event modifiers with a console error', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { item } = createRadioItemSetup();
    item.setAttribute('x-model.lazy', 'choice');
    item._x_model = { get: () => 'option1', set: () => {} };
    mountDirective(menuPlugin, 'h-menu-radio-item', item, {
      original: 'x-h-menu-radio-item',
      expression: '"option1"',
    });
    expect(error).toHaveBeenCalledWith('x-h-menu-radio-item: x-model.lazy is not supported, the model always updates immediately', item);
    error.mockRestore();
  });
});

describe('h-menu-sub', () => {
  function createSubSetup({ disabled = false } = {}) {
    const container = document.createElement('div');
    const menu = document.createElement('ul');
    menu.setAttribute('role', 'menu');
    const sub = document.createElement('li');
    if (disabled) sub.setAttribute('aria-disabled', 'true');
    menu.appendChild(sub);
    container.appendChild(menu);
    document.body.appendChild(container);
    mountDirective(menuPlugin, 'h-menu-sub', sub, { original: 'x-h-menu-sub' });
    // The nested x-h-menu claims these when it mounts. Stubbing them keeps the
    // test to the trigger, which is where the disabled guard lives.
    const open = vi.fn();
    sub._menu_sub.open = open;
    sub._menu_sub.close = vi.fn();
    return { menu, sub, open };
  }

  it('sets data-slot="menu-sub"', () => {
    const { sub } = createSubSetup();
    expect(sub.getAttribute('data-slot')).toBe('menu-sub');
  });

  // Each of these replaces the content of its element, and with it the chevron and the submenu written inside.
  it.each(['x-text', 'x-html', 'x-h-translate', 'x-h-date-format', 'x-h-include'])('throws for %s on the item itself', (attribute) => {
    const menu = document.createElement('ul');
    menu.setAttribute('role', 'menu');
    const sub = document.createElement('li');
    sub.setAttribute(attribute, 'label');
    menu.appendChild(sub);
    document.body.appendChild(menu);
    expect(() => mountDirective(menuPlugin, 'h-menu-sub', sub, { original: 'x-h-menu-sub' })).toThrow(`x-h-menu-sub cannot be used on an element with ${attribute}`);
  });

  // A disabled subitem is announced as a submenu that cannot be opened, so it
  // keeps aria-haspopup and the tab stop but never expands.
  it('does not open on mouseenter, click or focus when disabled', () => {
    const { sub, open } = createSubSetup({ disabled: true });
    sub.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    sub.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    sub.dispatchEvent(new FocusEvent('focus'));
    expect(open).not.toHaveBeenCalled();
    expect(sub.getAttribute('aria-expanded')).toBe('false');
  });

  it('does not open on ArrowRight or Enter when disabled', () => {
    const { sub, open } = createSubSetup({ disabled: true });
    sub.dispatchEvent(new FocusEvent('focus'));
    for (const key of ['ArrowRight', 'Enter', ' ']) {
      sub.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    }
    expect(open).not.toHaveBeenCalled();
    expect(sub.getAttribute('aria-expanded')).toBe('false');
  });

  // The parent menu owns the roving stop, so the subitem no longer writes its
  // own. What matters here is that it stays a reachable menuitem announced as a
  // submenu, which is what keeps it in the arrow order.
  it('stays focusable when disabled, so it is still announced', () => {
    const { sub } = createSubSetup({ disabled: true });
    sub.dispatchEvent(new FocusEvent('focus'));
    expect(sub.getAttribute('role')).toBe('menuitem');
    expect(sub.hasAttribute('tabindex')).toBe(true);
    expect(sub.getAttribute('aria-haspopup')).toBe('true');
  });

  it('swallows the expand keys when disabled, so they never reach the menu', () => {
    const { sub } = createSubSetup({ disabled: true });
    sub.dispatchEvent(new FocusEvent('focus'));
    for (const key of ['ArrowRight', 'Enter', ' ']) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      sub.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }
  });

  // A click that reached the page closed the whole menu. The chevron's drawing is a child of its svg, so the opener is found by its role.
  it('opens on a mouse click on its opener and keeps the click from closing the menu', () => {
    const { sub, open } = createSubSetup();
    const reached = vi.fn();
    document.addEventListener('click', reached);
    const chevron = sub.querySelector('svg');
    (chevron.firstElementChild ?? chevron).dispatchEvent(new PointerEvent('click', { bubbles: true, pointerType: 'mouse' }));
    document.removeEventListener('click', reached);
    expect(open).toHaveBeenCalledOnce();
    expect(sub.getAttribute('aria-expanded')).toBe('true');
    expect(reached).not.toHaveBeenCalled();
  });

  it('lets a click on an item of its submenu through', () => {
    const { sub, open } = createSubSetup();
    const submenu = document.createElement('ul');
    submenu.setAttribute('role', 'menu');
    const item = document.createElement('li');
    item.setAttribute('role', 'menuitem');
    submenu.appendChild(item);
    sub.appendChild(submenu);
    const reached = vi.fn();
    document.addEventListener('click', reached);
    item.dispatchEvent(new PointerEvent('click', { bubbles: true, pointerType: 'mouse' }));
    document.removeEventListener('click', reached);
    expect(open).not.toHaveBeenCalled();
    expect(reached).toHaveBeenCalledOnce();
  });

  // A submenu with data-innerclicks stays open on such a click, so its opener must stay expanded.
  it('stays expanded on a click on an item of its submenu', () => {
    const { sub } = createSubSetup();
    const submenu = document.createElement('ul');
    submenu.setAttribute('role', 'menu');
    const item = document.createElement('li');
    item.setAttribute('role', 'menuitemcheckbox');
    submenu.appendChild(item);
    sub.appendChild(submenu);
    sub.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    expect(sub.getAttribute('aria-expanded')).toBe('true');
    item.dispatchEvent(new PointerEvent('click', { bubbles: true, pointerType: 'mouse' }));
    expect(sub.getAttribute('aria-expanded')).toBe('true');
  });

  it('still opens on mouseenter when enabled', () => {
    const { sub, open } = createSubSetup();
    sub.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    expect(open).toHaveBeenCalledOnce();
    expect(sub.getAttribute('aria-expanded')).toBe('true');
  });
});

describe('h-menu point mode', () => {
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
  const key = (target, k) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  const mounted = [];

  afterEach(() => {
    // Run the directives' cleanups so no document dismiss listener outlives its test.
    for (const ctx of mounted.splice(0)) ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    document.body.innerHTML = '';
  });

  function createPointMenuSetup({ items = 2, label = 'Slot actions' } = {}) {
    const container = document.createElement('div');
    const opener = document.createElement('button');
    const other = document.createElement('button');
    const menu = document.createElement('ul');
    if (label) menu.setAttribute('aria-label', label);
    const built = [];
    for (let i = 0; i < items; i++) {
      const item = document.createElement('li');
      item.textContent = `Item ${i}`;
      menu.appendChild(item);
      built.push(item);
    }
    container.append(opener, other, menu);
    document.body.appendChild(container);
    // The mock effect tracks reads through this proxy, so a write re-runs the
    // directive's effect synchronously, like a real right-click where Alpine
    // flushes between the page's listener and the document dismiss.
    const state = createMockAlpine().reactive({ menuAt: null });
    const evaluate = vi.fn((expression) => {
      if (expression === 'menuAt = null') state.menuAt = null;
    });
    const evaluateLater = () => (cb) => cb(state.menuAt);
    const { ctx } = mountDirective(menuPlugin, 'h-menu', menu, { original: 'x-h-menu', modifiers: [], expression: 'menuAt' }, { evaluate, evaluateLater });
    mounted.push(ctx);
    for (const item of built) mountDirective(menuPlugin, 'h-menu-item', item, { original: 'x-h-menu-item', modifiers: [] });
    return { container, opener, other, menu, items: built, state, evaluate, ctx };
  }

  const lastReference = () => computePosition.mock.calls.at(-1)[0].getBoundingClientRect();

  it('mounts without a trigger and opens at the bound point', async () => {
    const { menu, state } = createPointMenuSetup();
    expect(menu.classList.contains('hidden')).toBe(true);
    state.menuAt = { x: 100, y: 200 };
    await flush();
    expect(menu.classList.contains('hidden')).toBe(false);
    const [, floating, options] = computePosition.mock.calls.at(-1);
    expect(floating).toBe(menu);
    expect(options.placement).toBe('right-start');
    expect(lastReference()).toEqual({ width: 0, height: 0, x: 100, y: 200, top: 200, left: 100, right: 100, bottom: 200 });
    expect(document.activeElement).toBe(menu);
  });

  it('limits the menu to the room in view, 4px from the edge', async () => {
    const { menu, state } = createPointMenuSetup();
    state.menuAt = { x: 100, y: 200 };
    await flush();
    const { apply } = size.mock.calls.at(-1)[0];
    apply({ availableWidth: 300, availableHeight: 200, elements: { floating: menu } });
    expect(menu.style.maxWidth).toBe('296px');
    expect(menu.style.maxHeight).toBe('196px');
    // Less room than the 4px left to the edge is no room at all, never a
    // negative size the browser would ignore.
    apply({ availableWidth: 2, availableHeight: -8, elements: { floating: menu } });
    expect(menu.style.maxWidth).toBe('0px');
    expect(menu.style.maxHeight).toBe('0px');
  });

  it('throws without aria-label or aria-labelledby, like a context menu', () => {
    expect(() => createPointMenuSetup({ label: null })).toThrow(/aria-label/);
  });

  it('leaves the menu closed for a point without numeric coordinates', async () => {
    const { menu, state } = createPointMenuSetup();
    state.menuAt = { x: '1', y: 2 };
    await flush();
    expect(menu.classList.contains('hidden')).toBe(true);
  });

  it('moves to a new point while open instead of reopening', async () => {
    const { menu, state, evaluate } = createPointMenuSetup();
    state.menuAt = { x: 100, y: 200 };
    await flush();
    computePosition.mockClear();
    state.menuAt = { x: 300, y: 400 };
    await flush();
    expect(computePosition).toHaveBeenCalledOnce();
    expect(lastReference()).toMatchObject({ x: 300, y: 400 });
    expect(menu.classList.contains('hidden')).toBe(false);
    expect(evaluate).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(menu);
  });

  it('closes when the point becomes null', async () => {
    const { menu, state } = createPointMenuSetup();
    state.menuAt = { x: 100, y: 200 };
    await flush();
    state.menuAt = null;
    expect(menu.classList.contains('pointer-events-none')).toBe(true);
    expect(menu.classList.contains('scale-95')).toBe(true);
  });

  it('writes null back and returns focus on Escape', async () => {
    const { menu, opener, state, evaluate } = createPointMenuSetup();
    opener.focus();
    state.menuAt = { x: 100, y: 200 };
    await flush();
    expect(document.activeElement).toBe(menu);
    key(menu, 'Escape');
    expect(evaluate).toHaveBeenCalledWith('menuAt = null');
    expect(state.menuAt).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('writes null back on an outside click', async () => {
    const { state, evaluate } = createPointMenuSetup();
    state.menuAt = { x: 100, y: 200 };
    await flush();
    document.body.click();
    expect(evaluate).toHaveBeenCalledWith('menuAt = null');
  });

  it('activates the item, writes null back and returns focus on Enter', async () => {
    const { items, opener, state, evaluate } = createPointMenuSetup();
    opener.focus();
    state.menuAt = { x: 100, y: 200 };
    await flush();
    const clicked = vi.fn();
    items[0].addEventListener('click', clicked);
    key(items[0], 'Enter');
    expect(clicked).toHaveBeenCalledOnce();
    expect(evaluate).toHaveBeenCalledWith('menuAt = null');
    expect(document.activeElement).toBe(opener);
  });

  it('writes null back on an item click', async () => {
    const { items, state, evaluate } = createPointMenuSetup();
    state.menuAt = { x: 100, y: 200 };
    await flush();
    items[0].click();
    expect(evaluate).toHaveBeenCalledWith('menuAt = null');
  });

  it('leaves focus alone when it already left the menu', async () => {
    const { opener, other, state } = createPointMenuSetup();
    opener.focus();
    state.menuAt = { x: 100, y: 200 };
    await flush();
    other.focus();
    document.body.click();
    expect(document.activeElement).toBe(other);
  });

  it('moves instead of dismissing on a right-click the page handled', async () => {
    const { container, menu, state, evaluate } = createPointMenuSetup();
    state.menuAt = { x: 100, y: 200 };
    await flush();
    container.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      state.menuAt = { x: 5, y: 6 };
    });
    computePosition.mockClear();
    container.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    await flush();
    expect(menu.classList.contains('scale-95')).toBe(false);
    expect(evaluate).not.toHaveBeenCalled();
    expect(lastReference()).toMatchObject({ x: 5, y: 6 });
  });

  it('dismisses on an unhandled right-click and keeps the native menu away', async () => {
    const { state, evaluate } = createPointMenuSetup();
    state.menuAt = { x: 100, y: 200 };
    await flush();
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(evaluate).toHaveBeenCalledWith('menuAt = null');
  });

  it('cleans up without a trigger', () => {
    const { ctx } = createPointMenuSetup();
    const [[dispose]] = ctx.cleanup.mock.calls;
    expect(() => dispose()).not.toThrow();
  });
});
