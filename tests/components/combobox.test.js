import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@floating-ui/dom', () => ({
  computePosition: vi.fn().mockResolvedValue({ x: 10, y: 20, placement: 'bottom-start' }),
  // Each run hands back its own stop function, so a test can tell them apart.
  autoUpdate: vi.fn(() => vi.fn()),
  flip: vi.fn(),
  offset: vi.fn(),
  shift: vi.fn(),
  size: vi.fn(),
}));

import { autoUpdate, size } from '@floating-ui/dom';
import comboboxPlugin from '../../src/components/combobox.js';
import listPlugin from '../../src/components/list.js';
import { mountDirective } from '../test-utils.js';

describe('h-combobox', () => {
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
  const activeOf = (options) => options.findIndex((option) => option.getAttribute('data-active') === 'true');

  // Mirrors the real markup: a text field elsewhere in the document, handed to
  // the popup through the directive's expression.
  async function createCombobox({ count = 3, hint = false, disabled = [], variant } = {}) {
    const control = document.createElement('input');
    document.body.appendChild(control);
    const combobox = document.createElement('div');
    document.body.appendChild(combobox);
    if (variant) combobox.setAttribute('data-variant', variant);
    const { ctx } = mountDirective(comboboxPlugin, 'h-combobox', combobox, { expression: '$refs.query', original: 'x-h-combobox' }, { evaluate: () => control });
    const list = document.createElement('ul');
    combobox.appendChild(list);
    mountDirective(listPlugin, 'h-list', list);
    if (hint) {
      // An empty-state row is not an option and must not be treated as one.
      list.appendChild(document.createElement('li'));
    }
    const options = [];
    for (let i = 0; i < count; i++) {
      const item = document.createElement('li');
      item.textContent = `Item ${i + 1}`;
      if (disabled.includes(i)) item.setAttribute('aria-disabled', 'true');
      list.appendChild(item);
      mountDirective(listPlugin, 'h-list-item', item, { modifiers: [] });
      options.push(item);
    }
    await flush();
    const press = (key) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      control.dispatchEvent(event);
      return event;
    };
    return { control, combobox, list, options, press, ctx };
  }

  afterEach(() => {
    document.body.innerHTML = '';
  });

  describe('setup', () => {
    it('applies the same shell as a listbox', async () => {
      const { combobox } = await createCombobox();
      expect(combobox.classList.contains('bg-background')).toBe(true);
      expect(combobox.classList.contains('rounded-control')).toBe(true);
    });

    it('is a listbox in ARIA and a combobox slot for styling', async () => {
      const { combobox } = await createCombobox();
      expect(combobox.getAttribute('role')).toBe('listbox');
      expect(combobox.getAttribute('data-slot')).toBe('combobox');
    });

    it('wires the combobox roles onto the control', async () => {
      const { control, combobox } = await createCombobox();
      expect(control.getAttribute('role')).toBe('combobox');
      expect(control.getAttribute('aria-controls')).toBe(combobox.getAttribute('id'));
      expect(combobox.getAttribute('id')).toBeTruthy();
      expect(control.getAttribute('aria-autocomplete')).toBe('list');
    });

    it('leaves roles the author already set alone', async () => {
      const control = document.createElement('input');
      control.setAttribute('role', 'searchbox');
      control.setAttribute('aria-autocomplete', 'both');
      document.body.appendChild(control);
      const combobox = document.createElement('div');
      document.body.appendChild(combobox);
      mountDirective(comboboxPlugin, 'h-combobox', combobox, { expression: '$refs.query', original: 'x-h-combobox' }, { evaluate: () => control });
      await flush();
      expect(control.getAttribute('role')).toBe('searchbox');
      expect(control.getAttribute('aria-autocomplete')).toBe('both');
    });

    it('does not set aria-expanded, which the author owns', async () => {
      const { control } = await createCombobox();
      expect(control.hasAttribute('aria-expanded')).toBe(false);
    });

    it('throws when no control is given', () => {
      const combobox = document.createElement('div');
      expect(() => mountDirective(comboboxPlugin, 'h-combobox', combobox, { expression: '', original: 'x-h-combobox' })).toThrow(/text field/);
    });

    it('keeps every option out of the tab order', async () => {
      // A combobox popup is reached with the arrow keys, never with Tab.
      const { options } = await createCombobox();
      expect(options.map((option) => option.getAttribute('tabindex'))).toEqual(['-1', '-1', '-1']);
    });
  });

  describe('variants', () => {
    it('swaps the shell for a popover surface', async () => {
      const { combobox } = await createCombobox({ variant: 'popover' });
      expect(combobox.classList.contains('bg-popover')).toBe(true);
      expect(combobox.classList.contains('[--fade-color:var(--popover)]')).toBe(true);
      expect(combobox.classList.contains('rounded-md')).toBe(true);
      expect(combobox.classList.contains('shadow-md')).toBe(true);
      expect(combobox.classList.contains('border')).toBe(true);
      expect(combobox.classList.contains('bg-background')).toBe(false);
      expect(combobox.classList.contains('rounded-control')).toBe(false);
      expect(combobox.classList.contains('shadow-input')).toBe(false);
    });

    it('strips the shell for the inline variant', async () => {
      const { combobox } = await createCombobox({ variant: 'inline' });
      expect(combobox.classList.contains('bg-background')).toBe(false);
      expect(combobox.classList.contains('border')).toBe(false);
      expect(combobox.classList.contains('rounded-control')).toBe(false);
      expect(combobox.classList.contains('shadow-input')).toBe(false);
      expect(combobox.classList.contains('divide-y')).toBe(true);
    });

    it('follows data-variant changing after mount', async () => {
      const { combobox } = await createCombobox();
      combobox.setAttribute('data-variant', 'popover');
      await flush();
      expect(combobox.classList.contains('rounded-md')).toBe(true);
      expect(combobox.classList.contains('rounded-control')).toBe(false);
      combobox.removeAttribute('data-variant');
      await flush();
      expect(combobox.classList.contains('rounded-control')).toBe(true);
      expect(combobox.classList.contains('rounded-md')).toBe(false);
    });

    it('stops watching data-variant on cleanup', async () => {
      const { combobox, ctx } = await createCombobox();
      ctx.cleanup.mock.calls.at(-1)[0]();
      combobox.setAttribute('data-variant', 'inline');
      await flush();
      expect(combobox.classList.contains('rounded-control')).toBe(true);
    });
  });

  describe('the dropdown variant', () => {
    let observers;
    let OriginalResizeObserver;
    // The observer leaves its work to the next frame, so the frames are queued
    // and run on demand.
    let frames;

    beforeEach(() => {
      autoUpdate.mockClear();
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
      frames = new Map();
      let lastFrame = 0;
      vi.stubGlobal('requestAnimationFrame', (callback) => {
        frames.set(++lastFrame, callback);
        return lastFrame;
      });
      vi.stubGlobal('cancelAnimationFrame', (id) => frames.delete(id));
    });

    afterEach(() => {
      global.ResizeObserver = OriginalResizeObserver;
      vi.unstubAllGlobals();
    });

    const runFrames = () => {
      const pending = [...frames.values()];
      frames.clear();
      for (const callback of pending) callback();
    };

    // The observer watching the panel's own box, fired as the browser would
    // when the panel is shown, hidden or resized.
    const panelObserver = (combobox) => observers.find((observer) => observer.observe.mock.calls.some(([target]) => target === combobox));
    let height = 0;
    const observe = (combobox) => panelObserver(combobox).callback([{ contentRect: { width: 100, height: ++height } }]);
    // The observer's callback and the frame after it.
    const resize = (combobox) => {
      observe(combobox);
      runFrames();
    };
    const stopOf = (run) => autoUpdate.mock.results[run].value;

    it('takes the popover surface and leaves the flow', async () => {
      const { combobox } = await createCombobox({ variant: 'dropdown' });
      expect(combobox.getAttribute('data-slot')).toBe('combobox');
      for (const name of ['bg-popover', 'rounded-md', 'shadow-md', 'border', 'absolute', 'z-50', 'overflow-y-auto']) {
        expect(combobox.classList.contains(name), name).toBe(true);
      }
      expect(combobox.classList.contains('rounded-control')).toBe(false);
    });

    it('leaves a popover panel to be placed by the author', async () => {
      // The Popover variant example places the panel with its own classes.
      const control = document.createElement('input');
      document.body.appendChild(control);
      const combobox = document.createElement('div');
      combobox.className = 'absolute z-50 mt-4 w-full';
      combobox.setAttribute('data-variant', 'popover');
      document.body.appendChild(combobox);
      mountDirective(comboboxPlugin, 'h-combobox', combobox, { expression: '$refs.query', original: 'x-h-combobox' }, { evaluate: () => control });
      await flush();
      resize(combobox);
      expect(autoUpdate).not.toHaveBeenCalled();
      expect(combobox.classList.contains('absolute')).toBe(true);
      expect(combobox.classList.contains('z-50')).toBe(true);
    });

    it('places the panel against its field while it is shown', async () => {
      const { control, combobox } = await createCombobox({ variant: 'dropdown' });
      expect(autoUpdate).toHaveBeenCalledTimes(1);
      const [reference, floating, update] = autoUpdate.mock.calls[0];
      expect(reference).toBe(control);
      expect(floating).toBe(combobox);
      update();
      await flush();
      expect(combobox.style.left).toBe('10px');
      expect(combobox.style.top).toBe('20px');
    });

    it('sizes the panel to its field and to the room in view, 4px from the edge', async () => {
      const { combobox } = await createCombobox({ variant: 'dropdown' });
      autoUpdate.mock.calls[0][2]();
      const { apply } = size.mock.calls.at(-1)[0];
      const rects = { reference: { width: 120 } };
      apply({ availableWidth: 300, availableHeight: 200, rects, elements: { floating: combobox } });
      expect(combobox.style.width).toBe('120px');
      expect(combobox.style.maxWidth).toBe('296px');
      expect(combobox.style.maxHeight).toBe('196px');
      // Less room than the 4px left to the edge is no room at all, never a
      // negative size the browser would ignore.
      apply({ availableWidth: 2, availableHeight: -8, rects, elements: { floating: combobox } });
      expect(combobox.style.maxWidth).toBe('0px');
      expect(combobox.style.maxHeight).toBe('0px');
    });

    it('places the panel against the input group that frames its field', async () => {
      const group = document.createElement('div');
      group.setAttribute('data-slot', 'input-group');
      const control = document.createElement('input');
      group.appendChild(control);
      document.body.appendChild(group);
      const combobox = document.createElement('div');
      combobox.setAttribute('data-variant', 'dropdown');
      document.body.appendChild(combobox);
      mountDirective(comboboxPlugin, 'h-combobox', combobox, { expression: '$refs.query', original: 'x-h-combobox' }, { evaluate: () => control });
      await flush();
      expect(autoUpdate.mock.calls[0][0]).toBe(group);
    });

    it('stops placing the panel while it is hidden and starts again once it is shown', async () => {
      const { combobox } = await createCombobox({ variant: 'dropdown' });
      combobox.checkVisibility = () => false;
      resize(combobox);
      expect(stopOf(0)).toHaveBeenCalledTimes(1);
      resize(combobox);
      expect(stopOf(0)).toHaveBeenCalledTimes(1);
      combobox.checkVisibility = () => true;
      resize(combobox);
      expect(autoUpdate).toHaveBeenCalledTimes(2);
    });

    it('starts and stops placing in the frame after the panel shows or hides, not in the observer callback', async () => {
      // Placing the panel inside the observer's callback is what the browser
      // reports as a ResizeObserver loop error.
      const { combobox } = await createCombobox({ variant: 'dropdown' });
      combobox.checkVisibility = () => false;
      observe(combobox);
      expect(stopOf(0)).not.toHaveBeenCalled();
      runFrames();
      expect(stopOf(0)).toHaveBeenCalledTimes(1);
      combobox.checkVisibility = () => true;
      observe(combobox);
      expect(autoUpdate).toHaveBeenCalledTimes(1);
      runFrames();
      expect(autoUpdate).toHaveBeenCalledTimes(2);
    });

    it('keeps the panel out of sight until it is placed, from the start and after each hide', async () => {
      const { combobox } = await createCombobox({ variant: 'dropdown' });
      expect(combobox.style.visibility).toBe('hidden');
      autoUpdate.mock.calls[0][2]();
      await flush();
      expect(combobox.style.visibility).toBe('');
      combobox.checkVisibility = () => false;
      resize(combobox);
      expect(combobox.style.visibility).toBe('hidden');
      combobox.checkVisibility = () => true;
      resize(combobox);
      expect(combobox.style.visibility).toBe('hidden');
      autoUpdate.mock.calls[1][2]();
      await flush();
      expect(combobox.style.visibility).toBe('');
    });

    it('does not observe the panel while a change of its size is being handled, nor act on the same size twice', async () => {
      // The placement resizes the panel in the same round of callbacks, which
      // the browser reports as a ResizeObserver loop error for one observed.
      const { combobox } = await createCombobox({ variant: 'dropdown' });
      const observer = panelObserver(combobox);
      const entries = [{ contentRect: { width: 100, height: 40 } }];
      observer.callback(entries);
      expect(observer.unobserve).toHaveBeenCalledTimes(1);
      expect(observer.observe).toHaveBeenCalledTimes(1);
      runFrames();
      expect(observer.observe).toHaveBeenCalledTimes(2);
      // Observing again reports the size once more, which must not start another round.
      observer.callback(entries);
      expect(observer.unobserve).toHaveBeenCalledTimes(1);
      expect(frames.size).toBe(0);
    });

    it('does not start a second placement when the shown panel resizes', async () => {
      // A change of the results resizes the panel, which the running placement
      // already follows.
      const { combobox } = await createCombobox({ variant: 'dropdown' });
      resize(combobox);
      resize(combobox);
      expect(autoUpdate).toHaveBeenCalledTimes(1);
    });

    it('lets go of the panel when the variant changes, and takes it back', async () => {
      const { combobox } = await createCombobox({ variant: 'dropdown' });
      autoUpdate.mock.calls[0][2]();
      await flush();
      combobox.style.maxHeight = '100px';
      combobox.style.width = '50px';
      combobox.style.maxWidth = '200px';
      combobox.setAttribute('data-variant', 'popover');
      await flush();
      expect(stopOf(0)).toHaveBeenCalledTimes(1);
      expect(combobox.classList.contains('absolute')).toBe(false);
      expect(combobox.classList.contains('overflow-y-auto')).toBe(false);
      expect(combobox.classList.contains('bg-popover')).toBe(true);
      expect(combobox.getAttribute('style') ?? '').toBe('');
      combobox.setAttribute('data-variant', 'dropdown');
      await flush();
      expect(autoUpdate).toHaveBeenCalledTimes(2);
      expect(combobox.classList.contains('absolute')).toBe(true);
    });

    it('stops placing the panel and watching its box on cleanup', async () => {
      const { combobox, ctx } = await createCombobox({ variant: 'dropdown' });
      ctx.cleanup.mock.calls.at(-1)[0]();
      expect(stopOf(0)).toHaveBeenCalledTimes(1);
      expect(panelObserver(combobox).disconnect).toHaveBeenCalled();
    });

    it('drops a placement still waiting for its frame on cleanup', async () => {
      const { combobox, ctx } = await createCombobox({ variant: 'dropdown' });
      combobox.checkVisibility = () => false;
      resize(combobox);
      combobox.checkVisibility = () => true;
      observe(combobox);
      ctx.cleanup.mock.calls.at(-1)[0]();
      runFrames();
      expect(autoUpdate).toHaveBeenCalledTimes(1);
    });
  });

  describe('the highlight', () => {
    it('starts with nothing highlighted', async () => {
      const { control, options } = await createCombobox();
      expect(activeOf(options)).toBe(-1);
      expect(control.hasAttribute('aria-activedescendant')).toBe(false);
    });

    it('enters from the top on the first ArrowDown, without taking focus', async () => {
      const { control, options, press } = await createCombobox();
      control.focus();
      press('ArrowDown');
      expect(activeOf(options)).toBe(0);
      expect(control.getAttribute('aria-activedescendant')).toBe(options[0].getAttribute('id'));
      expect(document.activeElement).toBe(control);
    });

    it('enters from the bottom on the first ArrowUp', async () => {
      const { options, press } = await createCombobox();
      press('ArrowUp');
      expect(activeOf(options)).toBe(2);
    });

    it('wraps at both ends', async () => {
      const { options, press } = await createCombobox();
      press('ArrowDown');
      press('ArrowDown');
      press('ArrowDown');
      expect(activeOf(options)).toBe(2);
      press('ArrowDown');
      expect(activeOf(options)).toBe(0);
      press('ArrowUp');
      expect(activeOf(options)).toBe(2);
    });

    it('moves the mark rather than leaving two options highlighted', async () => {
      const { options, press } = await createCombobox();
      press('ArrowDown');
      press('ArrowDown');
      expect(options[0].hasAttribute('data-active')).toBe(false);
      expect(options[1].getAttribute('data-active')).toBe('true');
    });

    it('skips a row that is not an option', async () => {
      const { options, press } = await createCombobox({ hint: true });
      press('ArrowDown');
      expect(activeOf(options)).toBe(0);
    });

    it('lands on a disabled option, which is still announced', async () => {
      const { options, press } = await createCombobox({ disabled: [0] });
      press('ArrowDown');
      expect(activeOf(options)).toBe(0);
    });

    it('clears the mark when its option is removed by a re-render', async () => {
      // Retyping swaps the whole result set, and a mark left behind would point
      // Enter and aria-activedescendant at a row that is gone.
      const { control, list, options } = await createCombobox();
      control.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
      expect(control.getAttribute('aria-activedescendant')).toBe(options[0].getAttribute('id'));
      list.removeChild(options[0]);
      await flush();
      expect(control.hasAttribute('aria-activedescendant')).toBe(false);
    });

    it('does not promote a new option when the results change', async () => {
      // The mark is the user's to set, so a re-render leaves the list unmarked
      // rather than guessing at one.
      const { list, options } = await createCombobox();
      list.removeChild(options[0]);
      await flush();
      expect(activeOf(options.slice(1))).toBe(-1);
    });

    it('never writes aria-selected, which the author binds instead', async () => {
      const { options, press } = await createCombobox();
      press('ArrowDown');
      press('Enter');
      expect(options.some((option) => option.hasAttribute('aria-selected'))).toBe(false);
    });
  });

  describe('losing focus', () => {
    // focusout rather than blur, because it is what bubbles and what carries the
    // element focus is heading to.
    const leave = (from, to = null) => from.dispatchEvent(new window.FocusEvent('focusout', { relatedTarget: to, bubbles: true }));

    it('drops the mark when focus leaves for something else', async () => {
      const { control, options, press } = await createCombobox();
      const elsewhere = document.createElement('button');
      document.body.appendChild(elsewhere);
      press('ArrowDown');
      expect(activeOf(options)).toBe(0);
      leave(control, elsewhere);
      expect(activeOf(options)).toBe(-1);
      expect(control.hasAttribute('aria-activedescendant')).toBe(false);
    });

    it('drops the mark when focus goes nowhere at all', async () => {
      // Clicking plain page content blurs the field with no relatedTarget, which
      // is also what hiding or removing the widget looks like.
      const { control, options, press } = await createCombobox();
      press('ArrowDown');
      leave(control);
      expect(activeOf(options)).toBe(-1);
      expect(control.hasAttribute('aria-activedescendant')).toBe(false);
    });

    it('keeps the mark when focus moves into the popup', async () => {
      // Focus can still reach the popup, such as a button the author placed
      // there. That is a move within the widget, not a departure.
      const { control, options, press } = await createCombobox();
      press('ArrowDown');
      leave(control, options[1]);
      expect(activeOf(options)).toBe(0);
      expect(control.getAttribute('aria-activedescendant')).toBe(options[0].getAttribute('id'));
    });

    it('drops the mark when focus leaves from an option rather than the field', async () => {
      const { combobox, control, options, press } = await createCombobox();
      const elsewhere = document.createElement('button');
      document.body.appendChild(elsewhere);
      press('ArrowDown');
      leave(options[0], elsewhere);
      expect(combobox.contains(options[0])).toBe(true);
      expect(activeOf(options)).toBe(-1);
      expect(control.hasAttribute('aria-activedescendant')).toBe(false);
    });

    it('keeps the mark when focus returns to the field from the popup', async () => {
      const { control, options, press } = await createCombobox();
      press('ArrowDown');
      leave(options[0], control);
      expect(activeOf(options)).toBe(0);
    });

    it('stops watching focus on cleanup', async () => {
      const { control, options, press, ctx } = await createCombobox();
      press('ArrowDown');
      ctx.cleanup.mock.calls.at(-1)[0]();
      // Cleanup clears the mark itself, so put one back by hand. A handler still
      // attached would take it away again on the focusout below.
      options[0].setAttribute('data-active', 'true');
      leave(control);
      expect(activeOf(options)).toBe(0);
    });

    // Pressing the mouse button or a finger on an element moves focus to it,
    // unless the mousedown is prevented.
    const mouseDown = (target) => {
      const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event;
    };

    it('keeps focus off an option that is clicked or tapped', async () => {
      // The author's click handler may hide the popup, which would drop focus
      // from the option to the page.
      const { options } = await createCombobox();
      const label = document.createElement('span');
      options[1].appendChild(label);
      expect(mouseDown(options[0]).defaultPrevented).toBe(true);
      expect(mouseDown(label).defaultPrevented).toBe(true);
    });

    it('leaves a press on the rest of the popup alone', async () => {
      // The popup's own box holds its scrollbar.
      const { combobox, list } = await createCombobox({ hint: true });
      expect(mouseDown(combobox).defaultPrevented).toBe(false);
      expect(mouseDown(list.firstElementChild).defaultPrevented).toBe(false);
    });

    it('stops keeping focus off the options on cleanup', async () => {
      const { options, ctx } = await createCombobox();
      ctx.cleanup.mock.calls.at(-1)[0]();
      expect(mouseDown(options[0]).defaultPrevented).toBe(false);
    });
  });

  it('takes aria-activedescendant off the field on cleanup', async () => {
    // The field outlives the popup, so a reference left on it would name an id
    // that has gone. The mutation observer cannot see this, since it watches the
    // popup's children rather than the popup itself being removed.
    const { control, press, ctx } = await createCombobox();
    press('ArrowDown');
    expect(control.hasAttribute('aria-activedescendant')).toBe(true);
    ctx.cleanup.mock.calls.at(-1)[0]();
    expect(control.hasAttribute('aria-activedescendant')).toBe(false);
  });

  describe('the keys it claims', () => {
    it('takes the arrows and leaves the editing keys to the field', async () => {
      const { press } = await createCombobox();
      expect(press('ArrowDown').defaultPrevented).toBe(true);
      expect(press('ArrowUp').defaultPrevented).toBe(true);
      // Home, End and typing belong to the text the user is entering.
      expect(press('Home').defaultPrevented).toBe(false);
      expect(press('End').defaultPrevented).toBe(false);
      expect(press('a').defaultPrevented).toBe(false);
      expect(press(' ').defaultPrevented).toBe(false);
      expect(press('Escape').defaultPrevented).toBe(false);
    });

    it('leaves the arrows alone when there is nothing to move through', async () => {
      const { press } = await createCombobox({ count: 0, hint: true });
      expect(press('ArrowDown').defaultPrevented).toBe(false);
    });

    it('activates the highlighted option on Enter', async () => {
      const { options, press } = await createCombobox();
      const clicked = [];
      options.forEach((option, index) => option.addEventListener('click', () => clicked.push(index)));
      press('ArrowDown');
      press('ArrowDown');
      expect(press('Enter').defaultPrevented).toBe(true);
      expect(clicked).toEqual([1]);
    });

    it('leaves Enter completely alone when nothing is highlighted', async () => {
      // This is what lets an author bind their own Enter handler for the
      // un-navigated case, for example opening the top result.
      const { press } = await createCombobox();
      const event = press('Enter');
      expect(event.defaultPrevented).toBe(false);
      expect(event.cancelBubble).toBe(false);
    });

    it('leaves Enter alone on a disabled option', async () => {
      const { options, press } = await createCombobox({ disabled: [0] });
      const clicked = [];
      options[0].addEventListener('click', () => clicked.push(0));
      press('ArrowDown');
      expect(press('Enter').defaultPrevented).toBe(false);
      expect(clicked).toEqual([]);
    });

    it('stops the keys it handles from reaching handlers on the field', async () => {
      const { control, press } = await createCombobox();
      const seen = [];
      control.addEventListener('keydown', (event) => seen.push(event.key));
      press('ArrowDown');
      press('Enter');
      press('Escape');
      expect(seen).toEqual(['Escape']);
    });
  });

  it('stops listening to the control on cleanup', async () => {
    const { options, press, ctx } = await createCombobox();
    ctx.cleanup.mock.calls.at(-1)[0]();
    press('ArrowDown');
    expect(activeOf(options)).toBe(-1);
  });
});
