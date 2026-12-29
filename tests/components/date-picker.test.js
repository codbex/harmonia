import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@floating-ui/dom', () => ({
  computePosition: vi.fn().mockResolvedValue({ x: 0, y: 0, placement: 'bottom' }),
  autoUpdate: vi.fn().mockReturnValue(() => {}),
  flip: vi.fn(),
  offset: vi.fn(),
  shift: vi.fn(),
  size: vi.fn(),
}));

import datepickerPlugin from '../../src/components/date-picker.js';
import { cleanupMounted, collectForm, createMockAlpine, mountDirective } from '../test-utils.js';

// A change of `<html lang>` then reaches only the directives of the test that makes it.
afterEach(cleanupMounted);

function createDatePickerEl() {
  const el = document.createElement('div');
  const input = document.createElement('input');
  el.appendChild(input);
  document.body.appendChild(el);
  return el;
}

describe('h-date-picker', () => {
  it('registers h-date-picker and h-date-picker-trigger directives', () => {
    const el = createDatePickerEl();
    const { alpine } = mountDirective(datepickerPlugin, 'h-date-picker', el, { original: 'h-date-picker' });
    expect(alpine._directives['h-date-picker']).toBeDefined();
    expect(alpine._directives['h-date-picker-trigger']).toBeDefined();
  });

  it('adds base classes', () => {
    const el = createDatePickerEl();
    mountDirective(datepickerPlugin, 'h-date-picker', el, { original: 'h-date-picker' });
    expect(el.classList.contains('overflow-hidden')).toBe(true);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('pl-3')).toBe(true);
  });

  it('sets data-slot="date-picker" when not table variant', () => {
    const el = createDatePickerEl();
    mountDirective(datepickerPlugin, 'h-date-picker', el, { original: 'h-date-picker' });
    expect(el.getAttribute('data-slot')).toBe('date-picker');
  });

  it('lays out left to right even on a right-to-left page', () => {
    const el = createDatePickerEl();
    el.setAttribute('dir', 'rtl');
    mountDirective(datepickerPlugin, 'h-date-picker', el, { original: 'h-date-picker' });
    expect(el.getAttribute('dir')).toBe('ltr');
  });

  it('sets data-slot="cell-input-date" with table modifier', () => {
    const el = createDatePickerEl();
    mountDirective(datepickerPlugin, 'h-date-picker', el, { original: 'h-date-picker', modifiers: ['table'] });
    expect(el.getAttribute('data-slot')).toBe('cell-input-date');
  });

  it('sets up _h_datepicker state', () => {
    const el = createDatePickerEl();
    mountDirective(datepickerPlugin, 'h-date-picker', el, { original: 'h-date-picker' });
    expect(el._h_datepicker).toBeDefined();
    expect(el._h_datepicker.state).toBeDefined();
    expect(el._h_datepicker.state.expanded).toBe(false);
  });

  it('throws if no input child found', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    expect(() => mountDirective(datepickerPlugin, 'h-date-picker', el, { original: 'h-date-picker' })).toThrow();
  });

  it('assigns id to input if it does not have one', () => {
    const el = createDatePickerEl();
    mountDirective(datepickerPlugin, 'h-date-picker', el, { original: 'h-date-picker' });
    expect(el._h_datepicker.input.hasAttribute('id')).toBe(true);
  });

  it('uses existing input id if present', () => {
    const el = document.createElement('div');
    const input = document.createElement('input');
    input.setAttribute('id', 'my-input');
    el.appendChild(input);
    document.body.appendChild(el);
    mountDirective(datepickerPlugin, 'h-date-picker', el, { original: 'h-date-picker' });
    expect(el._h_datepicker.id).toBe('my-input');
  });

  it('calls cleanup', () => {
    const el = createDatePickerEl();
    const { ctx } = mountDirective(datepickerPlugin, 'h-date-picker', el, { original: 'h-date-picker' });
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  it('styles the input element', () => {
    const el = createDatePickerEl();
    mountDirective(datepickerPlugin, 'h-date-picker', el, { original: 'h-date-picker' });
    const input = el.querySelector('input');
    expect(input.classList.contains('bg-transparent')).toBe(true);
    expect(input.classList.contains('outline-none')).toBe(true);
  });

  it('lets the input shrink in table mode but not by default', () => {
    const plain = createDatePickerEl();
    mountDirective(datepickerPlugin, 'h-date-picker', plain, { original: 'h-date-picker' });
    expect(plain.querySelector('input').classList.contains('min-w-0')).toBe(false);

    const table = createDatePickerEl();
    mountDirective(datepickerPlugin, 'h-date-picker', table, { original: 'h-date-picker', modifiers: ['table'] });
    expect(table.querySelector('input').classList.contains('min-w-0')).toBe(true);
  });

  it('gates the input-to-trigger divider on the table having horizontal borders', () => {
    const plain = createDatePickerEl();
    mountDirective(datepickerPlugin, 'h-date-picker', plain, { original: 'h-date-picker' });
    expect(plain.querySelector('input').classList.contains('border-r')).toBe(true);

    const table = createDatePickerEl();
    mountDirective(datepickerPlugin, 'h-date-picker', table, { original: 'h-date-picker', modifiers: ['table'] });
    const input = table.querySelector('input');
    expect(input.classList.contains('border-r')).toBe(false);
    expect(input.classList.contains('[table[data-borders=rows]_&]:border-r')).toBe(true);
    expect(input.classList.contains('[table[data-borders=both]_&]:border-r')).toBe(true);
  });

  it('sets input type to text', () => {
    const el = createDatePickerEl();
    mountDirective(datepickerPlugin, 'h-date-picker', el, { original: 'h-date-picker' });
    const input = el.querySelector('input');
    expect(input.getAttribute('type')).toBe('text');
  });
});

describe('h-date-picker-trigger', () => {
  let wrapperEl, triggerEl;

  beforeEach(() => {
    wrapperEl = document.createElement('div');
    wrapperEl._h_datepicker = {
      state: { expanded: false },
      controls: 'cal-1',
      id: 'dp-input',
      inTable: false,
    };

    triggerEl = document.createElement('button');
    triggerEl.setAttribute('aria-label', 'Open calendar');
    wrapperEl.appendChild(triggerEl);
    document.body.appendChild(wrapperEl);
  });

  it('throws if element is not a button', () => {
    const div = document.createElement('div');
    div.setAttribute('aria-label', 'Open calendar');
    wrapperEl.appendChild(div);
    expect(() => mountDirective(datepickerPlugin, 'h-date-picker-trigger', div, { original: 'h-date-picker-trigger' })).toThrow();
  });

  it('throws if no aria-label or aria-labelledby', () => {
    const btn = document.createElement('button');
    wrapperEl.appendChild(btn);
    expect(() => mountDirective(datepickerPlugin, 'h-date-picker-trigger', btn, { original: 'h-date-picker-trigger' })).toThrow();
  });

  it('throws if not inside a datepicker', () => {
    const orphan = document.createElement('button');
    orphan.setAttribute('aria-label', 'Open calendar');
    document.body.appendChild(orphan);
    expect(() => mountDirective(datepickerPlugin, 'h-date-picker-trigger', orphan, { original: 'h-date-picker-trigger' })).toThrow();
  });

  it('adds base classes', () => {
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });
    expect(triggerEl.classList.contains('cursor-pointer')).toBe(true);
    expect(triggerEl.classList.contains('inline-flex')).toBe(true);
    expect(triggerEl.classList.contains('h-full')).toBe(true);
    expect(triggerEl.classList.contains('outline-none')).toBe(true);
  });

  it('keeps the square rounded trigger and stays non-shrinking when not in a table', () => {
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });
    expect(triggerEl.classList.contains('rounded-r-control')).toBe(true);
    expect(triggerEl.classList.contains('min-w-6')).toBe(false);
  });

  it('lets the trigger shrink below its square in table mode', () => {
    wrapperEl._h_datepicker.inTable = true;
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });
    // Shrinkable down to a tappable floor, and never pinned with shrink-0.
    expect(triggerEl.classList.contains('min-w-6')).toBe(true);
    expect(triggerEl.classList.contains('shrink-0')).toBe(false);
    expect(triggerEl.classList.contains('rounded-r-control')).toBe(false);
  });

  it('keeps the icon from distorting when the trigger narrows', () => {
    wrapperEl._h_datepicker.inTable = true;
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });
    const svg = triggerEl.querySelector('svg');
    expect(svg.classList.contains('shrink-0')).toBe(true);
  });

  it('sets data-slot="date-picker-trigger"', () => {
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });
    expect(triggerEl.getAttribute('data-slot')).toBe('date-picker-trigger');
  });

  it('sets aria-controls', () => {
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });
    expect(triggerEl.getAttribute('aria-controls')).toBe('cal-1');
  });

  it('is given an id, which the popup names itself by', () => {
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });
    expect(triggerEl.getAttribute('id')).toMatch(/^hpt/);
  });

  it('keeps an id of its own', () => {
    triggerEl.setAttribute('id', 'open-calendar');
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });
    expect(triggerEl.getAttribute('id')).toBe('open-calendar');
  });

  it('registers on the picker and takes the registration back on cleanup', () => {
    const { ctx } = mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });
    expect(wrapperEl._h_datepicker.trigger).toBe(triggerEl);
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    expect(wrapperEl._h_datepicker.trigger).toBeUndefined();
  });

  it('sets aria-haspopup="dialog"', () => {
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });
    expect(triggerEl.getAttribute('aria-haspopup')).toBe('dialog');
  });

  it('sets initial aria-expanded="false"', () => {
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });
    expect(triggerEl.getAttribute('aria-expanded')).toBe('false');
  });

  it('appends an svg icon', () => {
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });
    const svg = triggerEl.querySelector('svg');
    expect(svg).toBeTruthy();
  });

  it('calls cleanup', () => {
    const { ctx } = mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  it('readonly input: a click does not open the popover and the trigger is aria-disabled', () => {
    const input = document.createElement('input');
    input.setAttribute('readonly', '');
    wrapperEl.insertBefore(input, triggerEl);
    wrapperEl._h_datepicker.input = input;
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });

    expect(triggerEl.getAttribute('aria-disabled')).toBe('true');
    expect(triggerEl.classList.contains('[input[readonly]~&]:pointer-events-none')).toBe(true);

    triggerEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(wrapperEl._h_datepicker.state.expanded).toBe(false);
  });

  it('editable input: a click still opens the popover and no aria-disabled is set', () => {
    const input = document.createElement('input');
    wrapperEl.insertBefore(input, triggerEl);
    wrapperEl._h_datepicker.input = input;
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });

    expect(triggerEl.hasAttribute('aria-disabled')).toBe(false);

    // Non-bubbling click: the mock Alpine's nextTick is synchronous, so a
    // bubbling click would reach the just-added outside-click dismiss listener
    // and close the popover again within the same dispatch.
    triggerEl.dispatchEvent(new MouseEvent('click'));
    expect(wrapperEl._h_datepicker.state.expanded).toBe(true);
  });

  // Alpine runs a tick a task later, and the trigger can be gone by then.
  it('adds no outside-click listener when it is removed before its tick runs', () => {
    const ticks = [];
    const { ctx } = mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' }, { Alpine: { ...createMockAlpine(), nextTick: (fn) => ticks.push(fn) } });
    triggerEl.dispatchEvent(new MouseEvent('click'));
    expect(wrapperEl._h_datepicker.state.expanded).toBe(true);
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    const added = vi.spyOn(document, 'addEventListener');
    ticks.forEach((fn) => fn());
    expect(added).not.toHaveBeenCalled();
    added.mockRestore();
  });

  it('toggling readonly at runtime updates aria-disabled on the trigger', async () => {
    const input = document.createElement('input');
    wrapperEl.insertBefore(input, triggerEl);
    wrapperEl._h_datepicker.input = input;
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });

    input.setAttribute('readonly', '');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(triggerEl.getAttribute('aria-disabled')).toBe('true');

    input.removeAttribute('readonly');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(triggerEl.hasAttribute('aria-disabled')).toBe(false);
  });

  it('disabled input: a click does not open the popover, also when toggled after init', async () => {
    const input = document.createElement('input');
    wrapperEl.insertBefore(input, triggerEl);
    wrapperEl._h_datepicker.input = input;
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });

    input.setAttribute('disabled', '');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(triggerEl.getAttribute('aria-disabled')).toBe('true');
    triggerEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(wrapperEl._h_datepicker.state.expanded).toBe(false);

    input.removeAttribute('disabled');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(triggerEl.hasAttribute('aria-disabled')).toBe(false);
    triggerEl.dispatchEvent(new MouseEvent('click'));
    expect(wrapperEl._h_datepicker.state.expanded).toBe(true);
  });

  it('range mode: a click inside the picker keeps the popover open; an outside click closes it', () => {
    wrapperEl._h_datepicker.range = true;
    const inside = document.createElement('div');
    wrapperEl.appendChild(inside);
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', triggerEl, { original: 'h-date-picker-trigger' });

    triggerEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(wrapperEl._h_datepicker.state.expanded).toBe(true);

    inside.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(wrapperEl._h_datepicker.state.expanded).toBe(true);

    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(wrapperEl._h_datepicker.state.expanded).toBe(false);
  });

  it('range mode: a click inside a shadow tree keeps the popover open (composedPath, not retargeted target)', () => {
    // In the docs, examples render inside a shadow-DOM component-container. A click
    // bubbling out of the shadow tree gets its target retargeted to the host, which
    // the picker does not contain - so the outside-click handler must use
    // composedPath() to recognise the click as originating inside the picker.
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = host.attachShadow({ mode: 'open' });

    const shadowWrapper = document.createElement('div');
    shadowWrapper._h_datepicker = { state: { expanded: false }, controls: 'c', id: 'i', inTable: false, range: true };
    const shadowTrigger = document.createElement('button');
    shadowTrigger.setAttribute('aria-label', 'open');
    const inside = document.createElement('div');
    shadowWrapper.append(shadowTrigger, inside);
    root.appendChild(shadowWrapper);

    mountDirective(datepickerPlugin, 'h-date-picker-trigger', shadowTrigger, { original: 'h-date-picker-trigger' });

    shadowTrigger.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
    expect(shadowWrapper._h_datepicker.state.expanded).toBe(true);

    inside.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
    expect(shadowWrapper._h_datepicker.state.expanded).toBe(true);

    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(shadowWrapper._h_datepicker.state.expanded).toBe(false);
  });
});

describe('h-date-picker-popup', () => {
  function createPopupSetup() {
    const wrapper = document.createElement('div');
    let inputChangeHandler;
    const input = {
      addEventListener: vi.fn((event, handler) => {
        if (event === 'change') inputChangeHandler = handler;
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      value: '',
      setCustomValidity: vi.fn(),
    };
    wrapper._h_datepicker = {
      state: { expanded: false },
      input,
      controls: 'ctrl-1',
    };
    const calEl = document.createElement('div');
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);
    return { wrapper, calEl, input, getHandler: () => inputChangeHandler };
  }

  it('registers h-date-picker-popup directive', () => {
    const { calEl } = createPopupSetup();
    const { alpine } = mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: '' });
    expect(alpine._directives['h-date-picker-popup']).toBeDefined();
  });

  it('adds absolute and hidden classes', () => {
    const { calEl } = createPopupSetup();
    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: '' });
    expect(calEl.classList.contains('absolute')).toBe(true);
    expect(calEl.classList.contains('hidden')).toBe(true);
  });

  it('sets role="dialog" and data-slot="date-picker-calendar"', () => {
    const { calEl } = createPopupSetup();
    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: '' });
    expect(calEl.getAttribute('role')).toBe('dialog');
    expect(calEl.getAttribute('data-slot')).toBe('date-picker-calendar');
  });

  it('carries the id the trigger names in aria-controls', () => {
    const el = createDatePickerEl();
    mountDirective(datepickerPlugin, 'h-date-picker', el, { original: 'h-date-picker' });
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose date');
    const popup = document.createElement('div');
    el.append(trigger, popup);
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', trigger, { original: 'h-date-picker-trigger' });
    mountDirective(datepickerPlugin, 'h-date-picker-popup', popup, { original: 'h-date-picker-popup', expression: '' });
    expect(document.getElementById(trigger.getAttribute('aria-controls'))).toBe(popup);
  });

  function mountTriggerAndPopup(popupId) {
    const el = createDatePickerEl();
    mountDirective(datepickerPlugin, 'h-date-picker', el, { original: 'h-date-picker' });
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose date');
    const popup = document.createElement('div');
    if (popupId) popup.setAttribute('id', popupId);
    el.append(trigger, popup);
    mountDirective(datepickerPlugin, 'h-date-picker-trigger', trigger, { original: 'h-date-picker-trigger' });
    mountDirective(datepickerPlugin, 'h-date-picker-popup', popup, { original: 'h-date-picker-popup', expression: '' });
    return { trigger, popup };
  }

  it('keeps an id written on the popup, and the trigger names it', () => {
    const { trigger, popup } = mountTriggerAndPopup('own');
    expect(popup.getAttribute('id')).toBe('own');
    expect(trigger.getAttribute('aria-controls')).toBe('own');
  });

  it('follows a bound id on the popup that arrives or changes later', async () => {
    const { trigger, popup } = mountTriggerAndPopup();
    popup.setAttribute('id', 'bound');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(trigger.getAttribute('aria-controls')).toBe('bound');
    // A bound id set back to null leaves the popup with its own id again.
    popup.removeAttribute('id');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.getElementById(trigger.getAttribute('aria-controls'))).toBe(popup);
  });

  // The dialog's name comes from the shared picker popover helper
  // (src/common/picker-popover.js), exercised here through its consumer with
  // the real root, trigger and popup mounted together.
  describe('dialog name', () => {
    function mountPicker({ trigger: triggerAttrs = { 'aria-label': 'Choose date' }, popup: popupAttrs = {} } = {}) {
      const el = createDatePickerEl();
      mountDirective(datepickerPlugin, 'h-date-picker', el, { original: 'h-date-picker' });
      const trigger = document.createElement('button');
      for (const [name, value] of Object.entries(triggerAttrs)) trigger.setAttribute(name, value);
      const popup = document.createElement('div');
      for (const [name, value] of Object.entries(popupAttrs)) popup.setAttribute(name, value);
      el.append(trigger, popup);
      mountDirective(datepickerPlugin, 'h-date-picker-trigger', trigger, { original: 'h-date-picker-trigger' });
      mountDirective(datepickerPlugin, 'h-date-picker-popup', popup, { original: 'h-date-picker-popup', expression: '' });
      return { state: el._h_datepicker.state, trigger, popup };
    }

    it('is named after its trigger while it is open', () => {
      const { state, trigger, popup } = mountPicker();
      expect(popup.hasAttribute('aria-labelledby')).toBe(false);
      state.expanded = true;
      expect(document.getElementById(popup.getAttribute('aria-labelledby'))).toBe(trigger);
      state.expanded = false;
      expect(popup.hasAttribute('aria-labelledby')).toBe(false);
    });

    it('takes the reference of a trigger named with aria-labelledby, which is not followed through the trigger', () => {
      const { state, popup } = mountPicker({ trigger: { 'aria-labelledby': 'delivery-label' } });
      state.expanded = true;
      expect(popup.getAttribute('aria-labelledby')).toBe('delivery-label');
    });

    it('reads the trigger again on every open', () => {
      const { state, trigger, popup } = mountPicker();
      state.expanded = true;
      state.expanded = false;
      trigger.setAttribute('id', 'late-id');
      state.expanded = true;
      expect(popup.getAttribute('aria-labelledby')).toBe('late-id');
    });

    it('keeps an aria-label written on the popup', () => {
      const { state, popup } = mountPicker({ popup: { 'aria-label': 'Departure calendar' } });
      state.expanded = true;
      expect(popup.getAttribute('aria-label')).toBe('Departure calendar');
      expect(popup.hasAttribute('aria-labelledby')).toBe(false);
    });

    it('keeps an aria-labelledby written on the popup, open and closed', () => {
      const { state, popup } = mountPicker({ popup: { 'aria-labelledby': 'own-title' } });
      state.expanded = true;
      expect(popup.getAttribute('aria-labelledby')).toBe('own-title');
      state.expanded = false;
      expect(popup.getAttribute('aria-labelledby')).toBe('own-title');
    });

    it('gives way to a label that reaches the popup after it was open once', () => {
      const { state, popup } = mountPicker();
      state.expanded = true;
      state.expanded = false;
      popup.setAttribute('aria-label', 'Trip dates');
      state.expanded = true;
      expect(popup.hasAttribute('aria-labelledby')).toBe(false);
    });

    it('writes nothing when no trigger is registered', () => {
      const { wrapper, calEl } = createPopupSetup();
      wrapper._h_datepicker.state = createMockAlpine().reactive({ expanded: false });
      mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: '' });
      wrapper._h_datepicker.state.expanded = true;
      expect(calEl.hasAttribute('aria-labelledby')).toBe(false);
    });
  });

  it('does not add shadow-input class', () => {
    const { calEl } = createPopupSetup();
    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: '' });
    expect(calEl.classList.contains('shadow-input')).toBe(false);
  });

  it('appends header with navigation buttons', () => {
    const { calEl } = createPopupSetup();
    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: '' });
    expect(calEl.querySelectorAll('button').length).toBeGreaterThanOrEqual(4);
  });

  it('appends a table with 6 rows of 7 cells', () => {
    const { calEl } = createPopupSetup();
    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: '' });
    const rows = calEl.querySelectorAll('tbody tr');
    expect(rows.length).toBe(6);
    rows.forEach((row) => expect(row.querySelectorAll('td').length).toBe(7));
  });

  it('warns and returns early when not inside a datepicker', () => {
    const orphan = document.createElement('div');
    document.body.appendChild(orphan);
    const consoleSpy = vi.spyOn(console, 'warn');
    mountDirective(datepickerPlugin, 'h-date-picker-popup', orphan, { original: 'h-date-picker-popup', expression: '' });
    expect(consoleSpy).toHaveBeenCalled();
    expect(orphan.querySelector('table')).toBeNull();
    consoleSpy.mockRestore();
  });

  it('names the date picker with the prefix the page set when not inside one', () => {
    const orphan = document.createElement('div');
    document.body.appendChild(orphan);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mountDirective(datepickerPlugin, 'h-date-picker-popup', orphan, { original: 'data-x-h-date-picker-popup', expression: '' }, {}, { prefix: 'data-x-' });
    expect(warn).toHaveBeenCalledWith('data-x-h-date-picker-popup: must be used inside an data-x-h-date-picker element');
    warn.mockRestore();
  });

  it('reports a model value that is not a date under the name the page wrote', () => {
    const { calEl } = createPopupSetup();
    Object.defineProperty(calEl, '_x_model', { value: { get: () => 'not a date', set: vi.fn() }, configurable: true });
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'data-x-h-date-picker-popup', expression: '' }, {}, { prefix: 'data-x-' });
    expect(error).toHaveBeenCalledWith('data-x-h-date-picker-popup: input value is not a valid date - not a date');
    error.mockRestore();
  });

  it('calls cleanup', () => {
    const { calEl } = createPopupSetup();
    const { ctx } = mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: '' });
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  // The open/close mechanics live in the shared picker popover helper
  // (src/common/picker-popover.js), exercised here through its consumer.
  describe('open and close', () => {
    function mountReactivePopup() {
      const setup = createPopupSetup();
      setup.wrapper._h_datepicker.state = createMockAlpine().reactive({ expanded: false });
      mountDirective(datepickerPlugin, 'h-date-picker-popup', setup.calEl, { original: 'h-date-picker-popup', expression: '' });
      return setup;
    }

    afterEach(() => {
      vi.useRealTimers();
    });

    it('stops intercepting pointer events the moment the close starts', () => {
      const { wrapper, calEl } = mountReactivePopup();
      wrapper._h_datepicker.state.expanded = true;
      expect(calEl.classList.contains('hidden')).toBe(false);
      expect(calEl.classList.contains('pointer-events-none')).toBe(false);
      wrapper._h_datepicker.state.expanded = false;
      expect(calEl.classList.contains('pointer-events-none')).toBe(true);
      expect(calEl.classList.contains('hidden')).toBe(false);
      calEl.dispatchEvent(new Event('transitionend'));
      expect(calEl.classList.contains('hidden')).toBe(true);
    });

    it('closing with focus inside returns it to the opener', () => {
      const { wrapper, calEl } = mountReactivePopup();
      const opener = document.createElement('button');
      document.body.appendChild(opener);
      opener.focus();
      wrapper._h_datepicker.state.expanded = true;
      calEl.querySelector('td[role=gridcell]').focus();
      wrapper._h_datepicker.state.expanded = false;
      expect(document.activeElement).toBe(opener);
    });

    it('closing after focus moved outside leaves it there', () => {
      const { wrapper } = mountReactivePopup();
      const opener = document.createElement('button');
      const elsewhere = document.createElement('button');
      document.body.append(opener, elsewhere);
      opener.focus();
      wrapper._h_datepicker.state.expanded = true;
      elsewhere.focus();
      wrapper._h_datepicker.state.expanded = false;
      expect(document.activeElement).toBe(elsewhere);
    });

    it('hides via the fallback timer when transitionend never fires', () => {
      vi.useFakeTimers();
      const { wrapper, calEl } = mountReactivePopup();
      wrapper._h_datepicker.state.expanded = true;
      wrapper._h_datepicker.state.expanded = false;
      expect(calEl.classList.contains('hidden')).toBe(false);
      vi.advanceTimersByTime(250);
      expect(calEl.classList.contains('hidden')).toBe(true);
    });

    // A transitionend from the abandoned close used to pass the old opacity-0
    // class guard and wedge the reopened popup hidden.
    it('ignores a late transitionend when reopened mid-fade', () => {
      const { wrapper, calEl } = mountReactivePopup();
      wrapper._h_datepicker.state.expanded = true;
      wrapper._h_datepicker.state.expanded = false;
      wrapper._h_datepicker.state.expanded = true;
      expect(calEl.classList.contains('pointer-events-none')).toBe(false);
      calEl.dispatchEvent(new Event('transitionend'));
      expect(calEl.classList.contains('hidden')).toBe(false);
    });
  });

  it('parses manual input that includes a locale suffix (e.g. bg-BG "18.06.2027 г.")', () => {
    // Regression: buildInputParser must include trailing locale literals (like " г.") in its
    // regex so that the value the formatter produces can be round-tripped back through the parser.
    const wrapper = document.createElement('div');
    let inputChangeHandler;
    const input = {
      addEventListener: vi.fn((event, handler) => {
        if (event === 'change') inputChangeHandler = handler;
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      value: '18.06.2027 г.',
      setCustomValidity: vi.fn(),
    };
    wrapper._h_datepicker = { state: { expanded: false }, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);

    const modelSet = vi.fn();
    Object.defineProperty(calEl, '_x_model', {
      value: { get: () => '', set: modelSet },
      configurable: true,
    });

    mountDirective(
      datepickerPlugin,
      'h-date-picker-popup',
      calEl,
      {
        original: 'h-date-picker-popup',
        expression: 'config',
      },
      {
        evaluateLater: () => (cb) => cb({ locale: 'bg-BG' }),
      }
    );

    const consoleSpy = vi.spyOn(console, 'error');
    inputChangeHandler();

    expect(consoleSpy).not.toHaveBeenCalled();
    expect(modelSet).toHaveBeenCalledWith('2027-06-18');
    consoleSpy.mockRestore();
  });

  it('refuses a typed day that does not exist in its month (de-DE "31.02.2026")', () => {
    const wrapper = document.createElement('div');
    let inputChangeHandler;
    const input = {
      addEventListener: vi.fn((event, handler) => {
        if (event === 'change') inputChangeHandler = handler;
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      value: '31.02.2026',
      setCustomValidity: vi.fn(),
    };
    wrapper._h_datepicker = { state: { expanded: false }, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);

    const modelSet = vi.fn();
    Object.defineProperty(calEl, '_x_model', { value: { get: () => '', set: modelSet }, configurable: true });

    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: 'config' }, { evaluateLater: () => (cb) => cb({ locale: 'de-DE' }) });

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    inputChangeHandler();

    expect(consoleSpy).toHaveBeenCalledTimes(1);
    expect(input.setCustomValidity).toHaveBeenCalledWith('Input value is not a valid date.');
    expect(modelSet).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it('reports a date it refuses with data-invalid-label, from the input and from the model', () => {
    const wrapper = document.createElement('div');
    let inputChangeHandler;
    const input = {
      addEventListener: vi.fn((event, handler) => {
        if (event === 'change') inputChangeHandler = handler;
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      value: '31.02.2026',
      setCustomValidity: vi.fn(),
    };
    wrapper._h_datepicker = { state: { expanded: false }, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    calEl.setAttribute('data-invalid-label', 'Невалидна дата.');
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);
    Object.defineProperty(calEl, '_x_model', { value: { get: () => 'not-a-date', set: vi.fn() }, configurable: true });

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: 'config' }, { evaluateLater: () => (cb) => cb({ locale: 'de-DE' }) });
    expect(input.setCustomValidity).toHaveBeenLastCalledWith('Невалидна дата.');

    input.setCustomValidity.mockClear();
    inputChangeHandler();
    expect(input.setCustomValidity).toHaveBeenLastCalledWith('Невалидна дата.');
    consoleSpy.mockRestore();
  });

  it('replaces a shown data-invalid-label message when it changes, but keeps one the page set, until cleanup', async () => {
    const wrapper = document.createElement('div');
    const input = document.createElement('input');
    wrapper._h_datepicker = { state: { expanded: false }, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);
    Object.defineProperty(calEl, '_x_model', { value: { get: () => 'not-a-date', set: vi.fn() }, configurable: true });
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { ctx } = mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: 'config' }, { evaluateLater: () => (cb) => cb({ locale: 'en-US' }) });
    consoleSpy.mockRestore();
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    expect(input.validationMessage).toBe('Input value is not a valid date.');

    calEl.setAttribute('data-invalid-label', 'Невалидна дата.');
    await flush();
    expect(input.validationMessage).toBe('Невалидна дата.');

    input.setCustomValidity('Choose a weekday.');
    calEl.setAttribute('data-invalid-label', 'Датата не е валидна.');
    await flush();
    expect(input.validationMessage).toBe('Choose a weekday.');

    input.setCustomValidity('Датата не е валидна.');
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    calEl.setAttribute('data-invalid-label', 'Грешна дата.');
    await flush();
    expect(input.validationMessage).toBe('Датата не е валидна.');
  });

  // Like Alpine, the mock reads the configuration again on a model change, before the model's own update.
  it('makes the input valid again once a model that was not a date holds a date', () => {
    const wrapper = document.createElement('div');
    const input = { addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(), value: '', setCustomValidity: vi.fn() };
    wrapper._h_datepicker = { state: { expanded: false }, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    calEl.setAttribute('x-model', 'date');
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);
    const state = createMockAlpine().reactive({ date: 'not a date' });
    Object.defineProperty(calEl, '_x_model', { value: { get: () => state.date, set: (v) => (state.date = v) }, configurable: true });

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: 'config' }, { evaluateLater: (expression) => (cb) => cb(expression === 'date' ? state.date : { locale: 'en-US' }) });
    expect(input.setCustomValidity).toHaveBeenLastCalledWith('Input value is not a valid date.');

    state.date = '2026-06-10';
    expect(input.value).toBe('6/10/2026');
    expect(input.setCustomValidity).toHaveBeenLastCalledWith('');
    consoleSpy.mockRestore();
  });

  it('refuses a typed date that does not match the display format (de-DE "06/09/2026")', () => {
    const wrapper = document.createElement('div');
    let inputChangeHandler;
    const input = {
      addEventListener: vi.fn((event, handler) => {
        if (event === 'change') inputChangeHandler = handler;
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      value: '06/09/2026',
      setCustomValidity: vi.fn(),
    };
    wrapper._h_datepicker = { state: { expanded: false }, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);

    const modelSet = vi.fn();
    Object.defineProperty(calEl, '_x_model', { value: { get: () => '', set: modelSet }, configurable: true });

    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: 'config' }, { evaluateLater: () => (cb) => cb({ locale: 'de-DE' }) });

    // The browser's own parser would read this as 9 June and write it to the model.
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    inputChangeHandler();

    expect(consoleSpy).toHaveBeenCalledTimes(1);
    expect(input.setCustomValidity).toHaveBeenCalledWith('Input value is not a valid date.');
    expect(modelSet).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  // Mounts a popup with an empty model, types `value` into its input, and returns what the `change` does.
  function typeInto(config, value) {
    const wrapper = document.createElement('div');
    let inputChangeHandler;
    const input = {
      addEventListener: vi.fn((event, handler) => {
        if (event === 'change') inputChangeHandler = handler;
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      value: '',
      setCustomValidity: vi.fn(),
    };
    wrapper._h_datepicker = { state: { expanded: false }, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);

    const modelSet = vi.fn();
    Object.defineProperty(calEl, '_x_model', { value: { get: () => '', set: modelSet }, configurable: true });

    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: 'config' }, { evaluateLater: () => (cb) => cb(config) });

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    input.value = value;
    inputChangeHandler();
    const errors = consoleSpy.mock.calls.length;
    consoleSpy.mockRestore();
    return { input, modelSet, errors };
  }

  it('reads a typed date with the weekday its format shows (en-US "Fri, 6/19/2026")', () => {
    // The text the picker itself writes for a pick, with one digit edited.
    const options = { weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric' };
    const { modelSet, errors } = typeInto({ locale: 'en-US', options }, 'Fri, 6/19/2026');
    expect(errors).toBe(0);
    expect(modelSet).toHaveBeenCalledWith('2026-06-19');
  });

  it('refuses a typed date in a calendar other than the Gregorian one (th-TH "5/3/2570")', () => {
    // The browser's own parser would read this Buddhist year as 3 May 2570 and write it to the model.
    const { input, modelSet, errors } = typeInto({ locale: 'th-TH' }, '5/3/2570');
    expect(errors).toBe(1);
    expect(input.setCustomValidity).toHaveBeenCalledWith('Input value is not a valid date.');
    expect(modelSet).not.toHaveBeenCalled();
  });

  it('reads a typed ISO date in a calendar other than the Gregorian one (th-TH "2027-03-05")', () => {
    const { modelSet, errors } = typeInto({ locale: 'th-TH' }, '2027-03-05');
    expect(errors).toBe(0);
    expect(modelSet).toHaveBeenCalledWith('2027-03-05');
  });

  it('refuses a typed range with a third date', () => {
    const { input, modelSet, errors } = typeInto({ locale: 'en-US', range: true }, '6/1/2026 - 6/5/2026 - 6/9/2026');
    expect(errors).toBe(1);
    expect(input.setCustomValidity).toHaveBeenCalledWith('Input value is not a valid date range.');
    expect(modelSet).not.toHaveBeenCalled();
  });

  it('parses manual input typed without the locale suffix (bg-BG "07.06.1990")', () => {
    const wrapper = document.createElement('div');
    let inputChangeHandler;
    const input = {
      addEventListener: vi.fn((event, handler) => {
        if (event === 'change') inputChangeHandler = handler;
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      value: '07.06.1990',
      setCustomValidity: vi.fn(),
    };
    wrapper._h_datepicker = { state: { expanded: false }, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);

    const modelSet = vi.fn();
    Object.defineProperty(calEl, '_x_model', { value: { get: () => '', set: modelSet }, configurable: true });

    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: 'config' }, { evaluateLater: () => (cb) => cb({ locale: 'bg-BG' }) });

    const consoleSpy = vi.spyOn(console, 'error');
    inputChangeHandler();

    expect(consoleSpy).not.toHaveBeenCalled();
    expect(modelSet).toHaveBeenCalledWith('1990-06-07');
    consoleSpy.mockRestore();
  });

  it('refuses a model day that does not exist in its month', () => {
    const wrapper = document.createElement('div');
    const input = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      value: '',
      setCustomValidity: vi.fn(),
    };
    wrapper._h_datepicker = { state: { expanded: false }, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    calEl.setAttribute('x-model', 'd');
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);

    const store = createMockAlpine().reactive({ value: '2026-02-31' });
    Object.defineProperty(calEl, '_x_model', { value: { get: () => store.value, set: (v) => (store.value = v) }, configurable: true });

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: '' }, { evaluateLater: () => (cb) => cb(store.value) });

    expect(input.setCustomValidity).toHaveBeenCalledWith('Input value is not a valid date.');
    expect(calEl.querySelector('td[aria-selected="true"]')).toBeNull();
    consoleSpy.mockRestore();
  });

  it('does not error when a calendar day click fires a synthetic change event (ar-SA)', () => {
    // Regression: dayClick -> modelChange(true) -> onSelectionChanged fires synthetic change on input.
    // onInputChange must skip non-trusted events (isTrusted: false) to avoid parsing errors.
    const wrapper = document.createElement('div');
    let inputChangeHandler;
    const input = {
      addEventListener: vi.fn((event, handler) => {
        if (event === 'change') inputChangeHandler = handler;
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      value: '١٩\u200F/٦\u200F/٢٠٢٦',
      setCustomValidity: vi.fn(),
    };
    wrapper._h_datepicker = { state: { expanded: false }, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);
    Object.defineProperty(calEl, '_x_model', { value: { get: () => '', set: vi.fn() }, configurable: true });

    mountDirective(
      datepickerPlugin,
      'h-date-picker-popup',
      calEl,
      { original: 'h-date-picker-popup', expression: 'config' },
      {
        evaluateLater: () => (cb) => cb({ locale: 'ar-SA' }),
      }
    );

    const consoleSpy = vi.spyOn(console, 'error');
    inputChangeHandler({ isTrusted: false });
    expect(consoleSpy).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it('parses pasted Arabic-Indic date input (ar-SA "١٩\u200F/٦\u200F/٢٠٢٦")', () => {
    // Regression: pasting a locale-formatted ar-SA date (Arabic-Indic digits + RTL marks) into the
    // input was failing with "input value is not a valid date". Fix: buildInputParser strips
    // invisible directional marks and builds a digit normalizer; parseDisplayValue applies both.
    const wrapper = document.createElement('div');
    let inputChangeHandler;
    const input = {
      addEventListener: vi.fn((event, handler) => {
        if (event === 'change') inputChangeHandler = handler;
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      value: '١٩\u200F/٦\u200F/٢٠٢٦',
      setCustomValidity: vi.fn(),
    };
    wrapper._h_datepicker = { state: { expanded: false }, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);

    const modelSet = vi.fn();
    Object.defineProperty(calEl, '_x_model', { value: { get: () => '', set: modelSet }, configurable: true });

    mountDirective(
      datepickerPlugin,
      'h-date-picker-popup',
      calEl,
      { original: 'h-date-picker-popup', expression: 'config' },
      {
        evaluateLater: () => (cb) => cb({ locale: 'ar-SA' }),
      }
    );

    const consoleSpy = vi.spyOn(console, 'error');
    inputChangeHandler({ isTrusted: true });

    expect(consoleSpy).not.toHaveBeenCalled();
    expect(modelSet).toHaveBeenCalledWith('2026-06-19');
    consoleSpy.mockRestore();
  });

  // A real input in a form, for a test of what the picker hands the form.
  function formField(name) {
    const form = document.body.appendChild(document.createElement('form'));
    const field = form.appendChild(document.createElement('input'));
    field.name = name;
    return field;
  }

  // Single-mode popup with a model harness, for the clear paths.
  // A test that needs a real input hands its own over as `input`.
  function createSingleModelPopup({ input: field } = {}) {
    const wrapper = document.createElement('div');
    let inputChangeHandler;
    const input = field ?? {
      addEventListener: vi.fn((event, handler) => {
        if (event === 'change') inputChangeHandler = handler;
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      value: '',
      setCustomValidity: vi.fn(),
    };
    const state = { expanded: true };
    wrapper._h_datepicker = { state, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);

    let model = '';
    const modelSet = vi.fn((v) => (model = v));
    Object.defineProperty(calEl, '_x_model', {
      value: { get: () => model, set: modelSet },
      configurable: true,
    });

    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: '' });

    const cell = (day) => calEl.querySelector(`td[data-day="${day}"]`);
    return { calEl, input, state, modelSet, getModel: () => model, getHandler: () => inputChangeHandler, cell };
  }

  it('an emptied input clears the value instead of erroring', () => {
    const { cell, input, getHandler, getModel } = createSingleModelPopup();
    cell(12).click();
    expect(getModel()).toBeTruthy();
    input.value = '   ';
    const consoleSpy = vi.spyOn(console, 'error');
    getHandler()({ isTrusted: true });
    expect(consoleSpy).not.toHaveBeenCalled();
    expect(getModel()).toBe('');
    expect(input.value).toBe('');
    expect(input.setCustomValidity).toHaveBeenLastCalledWith('');
    consoleSpy.mockRestore();
  });

  it('clicking the selected day again deselects it and clears the value', () => {
    const { cell, input, state, getModel } = createSingleModelPopup();
    cell(12).click();
    expect(getModel()).toBeTruthy();
    expect(state.expanded).toBe(false);
    expect(input.value).not.toBe('');
    state.expanded = true;
    cell(12).click();
    expect(getModel()).toBe('');
    expect(input.value).toBe('');
    expect(state.expanded).toBe(false);
    expect(cell(12).getAttribute('aria-selected')).toBe('false');
  });

  it('a programmatic model clear blanks the input and resets validity', () => {
    const wrapper = document.createElement('div');
    const input = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      value: '',
      setCustomValidity: vi.fn(),
    };
    wrapper._h_datepicker = { state: { expanded: false }, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    calEl.setAttribute('x-model', 'd');
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);

    const store = createMockAlpine().reactive({ value: '2026-06-10' });
    Object.defineProperty(calEl, '_x_model', {
      value: { get: () => store.value, set: (v) => (store.value = v) },
      configurable: true,
    });

    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: '' }, { evaluateLater: () => (cb) => cb(store.value) });
    expect(input.value).not.toBe('');

    store.value = '';
    expect(input.value).toBe('');
    expect(input.setCustomValidity).toHaveBeenLastCalledWith('');
    expect(calEl.querySelector('td[aria-selected="true"]')).toBeNull();
  });

  function createRangePopup({ attrs = {}, model: initialModel, input: field } = {}) {
    const wrapper = document.createElement('div');
    let inputChangeHandler;
    const input = field ?? {
      addEventListener: vi.fn((event, handler) => {
        if (event === 'change') inputChangeHandler = handler;
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      value: '',
      setCustomValidity: vi.fn(),
    };
    const state = { expanded: true };
    wrapper._h_datepicker = { state, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    for (const [name, value] of Object.entries(attrs)) calEl.setAttribute(name, value);
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);

    let model = initialModel;
    const modelSet = vi.fn((v) => (model = v));
    Object.defineProperty(calEl, '_x_model', {
      value: { get: () => model, set: modelSet },
      configurable: true,
    });

    const config = { range: true, locale: 'en-US', order: 'YMD', delimiter: '-' };
    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: 'config' }, { evaluateLater: (expression) => (cb) => cb(expression === 'config' ? config : model) });

    const cell = (day) => calEl.querySelector(`td[data-day="${day}"]`);
    return { calEl, input, state, modelSet, getModel: () => model, getHandler: () => inputChangeHandler, cell };
  }

  // A form gets the date as the model holds it, not the text the input shows.
  it('sends its model value in a form', () => {
    const input = formField('due');
    const { cell, getModel } = createSingleModelPopup({ input });
    expect(collectForm(input.form)).toEqual([['due', '']]);
    cell(12).click();
    expect(getModel()).toMatch(/^\d{4}-\d{2}-12$/);
    expect(input.value).not.toBe(getModel());
    expect(collectForm(input.form)).toEqual([['due', getModel()]]);
  });

  // A popup without x-model, whose input holds `text` when the popup starts.
  function createPlainPopup(text, config) {
    const wrapper = document.createElement('div');
    const input = document.createElement('input');
    input.value = text;
    wrapper._h_datepicker = { state: { expanded: false }, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    wrapper.append(input, calEl);
    document.body.appendChild(wrapper);
    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: 'config' }, { evaluateLater: () => (cb) => cb(config) });
    return { calEl, input };
  }

  // Without x-model the input is the only place the date is kept. Its text is a
  // `value` attribute, or what a browser wrote back after a reload.
  it('reads the date its input holds at the start, in the model and the display format', () => {
    for (const text of ['2026-06-18', '6/18/2026']) {
      const { calEl, input } = createPlainPopup(text, { locale: 'en-US' });
      expect(calEl.querySelector('td[aria-selected="true"]').dataset.day).toBe('18');
      expect(input.value).toBe('6/18/2026');
      expect(input.validationMessage).toBe('');
    }
  });

  it('range mode: reads the range its input holds at the start', () => {
    const { calEl, input } = createPlainPopup('2026-06-18 - 2026-06-25', { range: true, locale: 'en-US' });
    expect(calEl.querySelectorAll('td[aria-selected="true"]')).toHaveLength(8);
    expect(input.value).toBe('6/18/2026 - 6/25/2026');
  });

  it('reports text at the start that is not a date', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { calEl, input } = createPlainPopup('someday', { locale: 'en-US' });
    expect(consoleSpy).toHaveBeenCalled();
    expect(calEl.querySelector('td[aria-selected="true"]')).toBeNull();
    expect(input.value).toBe('someday');
    expect(input.validationMessage).toBe('Input value is not a valid date.');
    consoleSpy.mockRestore();
  });

  // A reset writes the input's default value over the text shown and fires no change.
  it('takes the default value of its input after a form reset', () => {
    vi.useFakeTimers();
    try {
      const input = formField('due');
      const { calEl, cell, getModel } = createSingleModelPopup({ input });
      cell(12).click();
      expect(getModel()).toMatch(/^\d{4}-\d{2}-12$/);

      // A dispatched reset changes no field here, so the input is emptied by hand, as a browser does before the picker reads it.
      input.value = '';
      input.form.dispatchEvent(new Event('reset'));
      vi.runAllTimers();

      expect(getModel()).toBe('');
      expect(calEl.querySelector('td[aria-selected="true"]')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  // A range has no single value, so it goes as one ISO 8601 interval, with the end left empty until it is picked.
  it('range mode: sends one ISO 8601 interval in a form', () => {
    const input = formField('stay');
    const { cell, getModel } = createRangePopup({ input });
    cell(5).click();
    expect(getModel().start).toMatch(/^\d{4}-\d{2}-05$/);
    expect(collectForm(input.form)).toEqual([['stay', `${getModel().start}/`]]);
    cell(9).click();
    expect(collectForm(input.form)).toEqual([['stay', `${getModel().start}/${getModel().end}`]]);
    expect(getModel().end).toMatch(/^\d{4}-\d{2}-09$/);
  });

  it('range mode: a partial pick keeps the popover open and writes a partial model', () => {
    const { cell, state, getModel } = createRangePopup();
    cell(5).click();
    expect(state.expanded).toBe(true);
    expect(getModel().start).toBeDefined();
    expect(getModel().end).toBeUndefined();
  });

  it('range mode: completing a range fills the input, closes the popover and writes {start,end}', () => {
    const { cell, state, input, getModel } = createRangePopup();
    cell(5).click();
    cell(9).click();
    expect(state.expanded).toBe(false);
    expect(input.value).toContain(' - ');
    expect(input.dispatchEvent).toHaveBeenCalled();
    expect(getModel().start).toBeDefined();
    expect(getModel().end).toBeDefined();
  });

  it('range mode: typing a range string parses both ends into the model', () => {
    const { input, getHandler, modelSet } = createRangePopup();
    input.value = '2026-06-10 - 2026-06-20';
    const consoleSpy = vi.spyOn(console, 'error');
    getHandler()({ isTrusted: true });
    expect(consoleSpy).not.toHaveBeenCalled();
    expect(modelSet).toHaveBeenCalledWith({ start: '2026-06-10', end: '2026-06-20' });
    consoleSpy.mockRestore();
  });

  it('range mode: an invalid range string sets a validity error', () => {
    const { input, getHandler } = createRangePopup();
    input.value = 'not a date - also bad';
    const consoleSpy = vi.spyOn(console, 'error');
    getHandler()({ isTrusted: true });
    expect(input.setCustomValidity).toHaveBeenCalledWith('Input value is not a valid date range.');
    consoleSpy.mockRestore();
  });

  it('range mode: an invalid range model sets the date range message', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { input } = createRangePopup({ model: { start: 'bad', end: '2026-06-20' } });
    expect(input.setCustomValidity).toHaveBeenLastCalledWith('Input value is not a valid date range.');
    consoleSpy.mockRestore();
  });

  it('range mode: data-invalid-label replaces the date range message', () => {
    const { input, getHandler } = createRangePopup({ attrs: { 'data-invalid-label': 'Невалиден период.' } });
    input.value = 'not a date - also bad';
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    getHandler()({ isTrusted: true });
    expect(input.setCustomValidity).toHaveBeenLastCalledWith('Невалиден период.');
    consoleSpy.mockRestore();
  });

  it('range mode: an emptied input clears both ends of the model', () => {
    const { cell, input, getHandler, modelSet } = createRangePopup();
    cell(5).click();
    cell(9).click();
    input.value = '';
    const consoleSpy = vi.spyOn(console, 'error');
    getHandler()({ isTrusted: true });
    expect(consoleSpy).not.toHaveBeenCalled();
    expect(modelSet).toHaveBeenLastCalledWith({ start: undefined, end: undefined });
    expect(input.value).toBe('');
    consoleSpy.mockRestore();
  });
});

describe('h-date-picker-popup placeholder', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  function mountWithConfig(config, ownPlaceholder) {
    const wrapper = document.createElement('div');
    const input = document.createElement('input');
    if (ownPlaceholder !== undefined) input.setAttribute('placeholder', ownPlaceholder);
    wrapper.appendChild(input);
    wrapper._h_datepicker = { state: { expanded: false }, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);
    const cfg = createMockAlpine().reactive({ value: config });
    mountDirective(datepickerPlugin, 'h-date-picker-popup', calEl, { original: 'h-date-picker-popup', expression: 'config' }, { evaluateLater: () => (cb) => cb(cfg.value) });
    return { input, cfg };
  }

  it('shows the display format with placeholder: true', () => {
    const { input } = mountWithConfig({ locale: 'en-US', placeholder: true });
    expect(input.getAttribute('placeholder')).toBe('mm/dd/yyyy');
  });

  it('shows the format twice in range mode', () => {
    const { input } = mountWithConfig({ locale: 'en-US', range: true, placeholder: true });
    expect(input.getAttribute('placeholder')).toBe('mm/dd/yyyy - mm/dd/yyyy');
  });

  it('leaves the input alone without the key', () => {
    const { input } = mountWithConfig({ locale: 'en-US' });
    expect(input.hasAttribute('placeholder')).toBe(false);
  });

  it("replaces the input's own placeholder and restores it once the key is removed", () => {
    const { input, cfg } = mountWithConfig({ locale: 'en-US', placeholder: true }, 'Birthday');
    expect(input.getAttribute('placeholder')).toBe('mm/dd/yyyy');
    cfg.value = { locale: 'de-DE', placeholder: true };
    expect(input.getAttribute('placeholder')).toBe('TT.MM.JJJJ');
    cfg.value = { locale: 'de-DE' };
    expect(input.getAttribute('placeholder')).toBe('Birthday');
  });

  it('removes the placeholder it set from an input that had none', () => {
    const { input, cfg } = mountWithConfig({ locale: 'en-US', placeholder: true });
    cfg.value = { locale: 'en-US', placeholder: false };
    expect(input.hasAttribute('placeholder')).toBe(false);
  });

  it("keeps the input's own placeholder for a format with a month name", () => {
    const { input } = mountWithConfig({ locale: 'en-US', placeholder: true, options: { year: 'numeric', month: 'long', day: 'numeric' } }, 'Birthday');
    expect(input.getAttribute('placeholder')).toBe('Birthday');
  });
});

describe('h-date-picker-popup and a later change', () => {
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  afterEach(() => {
    document.documentElement.removeAttribute('lang');
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  // A real input, with its change handler kept, so a test can send the change a user makes.
  function mountPopup({ config = {}, model, attrs = {} } = {}) {
    const wrapper = document.createElement('div');
    const input = document.createElement('input');
    let changeHandler;
    const add = input.addEventListener.bind(input);
    input.addEventListener = (type, fn, options) => {
      if (type === 'change') changeHandler = fn;
      add(type, fn, options);
    };
    wrapper.appendChild(input);
    wrapper._h_datepicker = { state: { expanded: false }, input, controls: 'ctrl-1' };
    const calEl = document.createElement('div');
    for (const [name, value] of Object.entries(attrs)) calEl.setAttribute(name, value);
    wrapper.appendChild(calEl);
    document.body.appendChild(wrapper);
    const state = createMockAlpine().reactive({ config, model });
    if (model !== undefined) Object.defineProperty(calEl, '_x_model', { value: { get: () => state.model, set: (v) => (state.model = v) }, configurable: true });
    const { ctx } = mountDirective(
      datepickerPlugin,
      'h-date-picker-popup',
      calEl,
      { original: 'h-date-picker-popup', expression: 'config' },
      { evaluateLater: (expression) => (cb) => cb(expression === 'config' ? state.config : state.model) }
    );
    const change = (text) => {
      input.value = text;
      changeHandler({ isTrusted: true });
    };
    return { calEl, input, state, ctx, change, cell: (day) => calEl.querySelector(`td[data-day="${day}"]`) };
  }

  it('formats the date, the calendar and the placeholder again when <html lang> changes, until cleanup', async () => {
    document.documentElement.setAttribute('lang', 'en-US');
    const { calEl, input, ctx } = mountPopup({ config: { placeholder: true }, model: '2026-06-19' });
    expect(input.value).toBe('6/19/2026');
    expect(input.getAttribute('placeholder')).toBe('mm/dd/yyyy');
    expect(calEl.textContent).toContain('June');

    document.documentElement.setAttribute('lang', 'de-DE');
    await flush();
    expect(input.value).toBe('19.6.2026');
    expect(input.getAttribute('placeholder')).toBe('TT.MM.JJJJ');
    expect(calEl.textContent).toContain('Juni');

    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    document.documentElement.setAttribute('lang', 'en-US');
    await flush();
    expect(input.value).toBe('19.6.2026');
  });

  it('keeps a configured locale when <html lang> changes', async () => {
    document.documentElement.setAttribute('lang', 'en-US');
    const { input } = mountPopup({ config: { locale: 'en-US' }, model: '2026-06-19' });
    document.documentElement.setAttribute('lang', 'de-DE');
    await flush();
    expect(input.value).toBe('6/19/2026');
  });

  it('formats a picked date again without x-model, for <html lang> and for a bound locale', async () => {
    document.documentElement.setAttribute('lang', 'en-US');
    const { input, state, cell } = mountPopup();
    cell(12).click();
    expect(input.value).toMatch(/^\d{1,2}\/12\/\d{4}$/);

    document.documentElement.setAttribute('lang', 'de-DE');
    await flush();
    expect(input.value).toMatch(/^12\.\d{1,2}\.\d{4}$/);

    state.config = { locale: 'en-US' };
    expect(input.value).toMatch(/^\d{1,2}\/12\/\d{4}$/);
  });

  it('keeps text the picker refused and its message, with x-model, across <html lang> and a new configuration', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    document.documentElement.setAttribute('lang', 'en-US');
    const { input, state, change } = mountPopup({ model: '2026-06-19' });
    change('not a date');
    expect(input.validationMessage).toBe('Input value is not a valid date.');

    document.documentElement.setAttribute('lang', 'de-DE');
    await flush();
    expect(input.value).toBe('not a date');
    expect(input.validationMessage).toBe('Input value is not a valid date.');

    state.config = { max: '2026-12-31' };
    expect(input.value).toBe('not a date');
    expect(input.validationMessage).toBe('Input value is not a valid date.');
  });

  it('writes a picked date with x-model in the format of a new bound locale', () => {
    const { input, state } = mountPopup({ config: { locale: 'en-US' }, model: '2026-06-19' });
    expect(input.value).toBe('6/19/2026');
    state.config = { locale: 'de-DE' };
    expect(input.value).toBe('19.6.2026');
  });

  it('keeps the month shown in an open popover when <html lang> changes', async () => {
    document.documentElement.setAttribute('lang', 'en-US');
    const { calEl } = mountPopup({ model: '2026-06-19' });
    const heading = () => calEl.querySelector('h2').textContent;
    calEl.querySelector('button[aria-label="next month"]').click();
    expect(heading()).toBe('July 2026');

    document.documentElement.setAttribute('lang', 'de-DE');
    await flush();
    expect(heading()).toBe('Juli 2026');
  });

  it('replaces the shown date range message with a data-invalid-label that comes later', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { calEl, input } = mountPopup({ config: { range: true, locale: 'en-US' }, model: { start: 'bad', end: '2026-06-20' } });
    expect(input.validationMessage).toBe('Input value is not a valid date range.');
    calEl.setAttribute('data-invalid-label', 'Невалиден период.');
    await flush();
    expect(input.validationMessage).toBe('Невалиден период.');
  });

  it('replaces the shown message with the one of the new mode', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { input, state, change } = mountPopup({ config: { range: true, locale: 'en-US' } });
    change('not a date');
    expect(input.validationMessage).toBe('Input value is not a valid date range.');
    state.config = { range: false, locale: 'en-US' };
    expect(input.validationMessage).toBe('Input value is not a valid date.');

    // A message the page set is kept.
    input.setCustomValidity('Choose a weekday.');
    state.config = { range: true, locale: 'en-US' };
    expect(input.validationMessage).toBe('Choose a weekday.');
  });
});
