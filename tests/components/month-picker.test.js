import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@floating-ui/dom', () => ({
  computePosition: vi.fn().mockResolvedValue({ x: 0, y: 0, placement: 'bottom' }),
  // Places the popup once at the start, as the real one does.
  autoUpdate: vi.fn((reference, floating, update) => {
    update();
    return () => {};
  }),
  flip: vi.fn(),
  offset: vi.fn(),
  shift: vi.fn(),
  size: vi.fn(),
}));

import monthPickerPlugin from '../../src/components/month-picker.js';
import { cleanupMounted, collectForm, createMockAlpine, mountDirective } from '../test-utils.js';

// A change of `<html lang>` then reaches only the directives of the test that makes it.
afterEach(cleanupMounted);

function createWrapper() {
  const el = document.createElement('div');
  const input = document.createElement('input');
  el.appendChild(input);
  document.body.appendChild(el);
  return el;
}

// Popup mounted on a hand-built picker state with a fabricated input, so the
// input's change handler and setCustomValidity calls can be asserted directly
// (mirrors the date-picker popup tests). A test that needs a real input, such
// as one in a form, hands its own over as `input`.
function createPopupSetup({ input: field } = {}) {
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
  wrapper._h_monthpicker = {
    state: { expanded: false },
    input,
    controls: 'ctrl-1',
  };
  const popup = document.createElement('div');
  wrapper.appendChild(popup);
  document.body.appendChild(wrapper);
  return { wrapper, popup, input, getHandler: () => inputChangeHandler };
}

function withModel(popup, expression = 'form.month', attribute = 'x-model') {
  popup._x_model = {
    value: '',
    get() {
      return this.value;
    },
    set(v) {
      this.value = v;
    },
  };
  popup.setAttribute(attribute, expression);
}

describe('h-month-picker', () => {
  it('registers the three month-picker directives', () => {
    const el = createWrapper();
    const { alpine } = mountDirective(monthPickerPlugin, 'h-month-picker', el, { original: 'h-month-picker' });
    expect(alpine._directives['h-month-picker']).toBeDefined();
    expect(alpine._directives['h-month-picker-trigger']).toBeDefined();
    expect(alpine._directives['h-month-picker-popup']).toBeDefined();
  });

  it('throws when the wrapper has no input', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    expect(() => mountDirective(monthPickerPlugin, 'h-month-picker', el, { original: 'h-month-picker' })).toThrow();
  });

  it('sets data-slot="month-picker" (standalone) and forces the input to type=text', () => {
    const el = createWrapper();
    mountDirective(monthPickerPlugin, 'h-month-picker', el, { original: 'h-month-picker' });
    expect(el.getAttribute('data-slot')).toBe('month-picker');
    expect(el.querySelector('input').getAttribute('type')).toBe('text');
    expect(el.querySelector('input').getAttribute('id')).toBeTruthy();
  });

  it('lays out left to right even on a right-to-left page', () => {
    const el = createWrapper();
    el.setAttribute('dir', 'rtl');
    mountDirective(monthPickerPlugin, 'h-month-picker', el, { original: 'h-month-picker' });
    expect(el.getAttribute('dir')).toBe('ltr');
  });

  it('sets data-slot="cell-input-month" with the table modifier', () => {
    const el = createWrapper();
    mountDirective(monthPickerPlugin, 'h-month-picker', el, { original: 'h-month-picker', modifiers: ['table'] });
    expect(el.getAttribute('data-slot')).toBe('cell-input-month');
  });

  it('lets the input shrink in table mode but not by default', () => {
    const plain = createWrapper();
    mountDirective(monthPickerPlugin, 'h-month-picker', plain, { original: 'h-month-picker' });
    expect(plain.querySelector('input').classList.contains('min-w-0')).toBe(false);

    const table = createWrapper();
    mountDirective(monthPickerPlugin, 'h-month-picker', table, { original: 'h-month-picker', modifiers: ['table'] });
    expect(table.querySelector('input').classList.contains('min-w-0')).toBe(true);
  });

  it('gates the input-to-trigger divider on the table having horizontal borders', () => {
    const plain = createWrapper();
    mountDirective(monthPickerPlugin, 'h-month-picker', plain, { original: 'h-month-picker' });
    expect(plain.querySelector('input').classList.contains('border-r')).toBe(true);

    const table = createWrapper();
    mountDirective(monthPickerPlugin, 'h-month-picker', table, { original: 'h-month-picker', modifiers: ['table'] });
    const input = table.querySelector('input');
    expect(input.classList.contains('border-r')).toBe(false);
    expect(input.classList.contains('[table[data-borders=rows]_&]:border-r')).toBe(true);
    expect(input.classList.contains('[table[data-borders=both]_&]:border-r')).toBe(true);
  });

  it('applies the shared validation frame classes of the date picker', () => {
    const el = createWrapper();
    mountDirective(monthPickerPlugin, 'h-month-picker', el, { original: 'h-month-picker' });
    expect(el.classList.contains('has-[input:user-invalid]:border-negative')).toBe(true);
    expect(el.querySelector('input').classList.contains('user-invalid:border-negative')).toBe(true);
  });
});

describe('h-month-picker-trigger', () => {
  let wrapper;
  let trigger;

  beforeEach(() => {
    wrapper = createWrapper();
    mountDirective(monthPickerPlugin, 'h-month-picker', wrapper, { original: 'h-month-picker' });
    trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose month');
    wrapper.appendChild(trigger);
  });

  it('sets data-slot + aria-haspopup="dialog"', () => {
    mountDirective(monthPickerPlugin, 'h-month-picker-trigger', trigger, { original: 'h-month-picker-trigger' });
    expect(trigger.getAttribute('data-slot')).toBe('month-picker-trigger');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
  });

  it('throws when not a button', () => {
    const div = document.createElement('div');
    div.setAttribute('aria-label', 'Choose month');
    wrapper.appendChild(div);
    expect(() => mountDirective(monthPickerPlugin, 'h-month-picker-trigger', div, { original: 'h-month-picker-trigger' })).toThrow();
  });

  it('throws without an accessible name', () => {
    const bare = document.createElement('button');
    wrapper.appendChild(bare);
    expect(() => mountDirective(monthPickerPlugin, 'h-month-picker-trigger', bare, { original: 'h-month-picker-trigger' })).toThrow(/aria-label/);
  });

  it('throws when not inside a month picker', () => {
    const orphan = document.createElement('button');
    orphan.setAttribute('aria-label', 'Choose month');
    document.body.appendChild(orphan);
    expect(() => mountDirective(monthPickerPlugin, 'h-month-picker-trigger', orphan, { original: 'h-month-picker-trigger' })).toThrow(/x-h-month-picker/);
  });

  it('names the month picker with the prefix the page set', () => {
    const orphan = document.createElement('button');
    orphan.setAttribute('aria-label', 'Choose month');
    document.body.appendChild(orphan);
    expect(() => mountDirective(monthPickerPlugin, 'h-month-picker-trigger', orphan, { original: 'data-x-h-month-picker-trigger' }, {}, { prefix: 'data-x-' })).toThrow(
      'data-x-h-month-picker-trigger must be inside an data-x-h-month-picker element'
    );
  });
});

describe('h-month-picker-popup', () => {
  it('sets role="dialog", data-slot and the popover classes', () => {
    const { popup } = createPopupSetup();
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    expect(popup.getAttribute('role')).toBe('dialog');
    expect(popup.getAttribute('data-slot')).toBe('month-picker-calendar');
    expect(popup.classList.contains('absolute')).toBe(true);
    expect(popup.classList.contains('hidden')).toBe(true);
  });

  it('carries the id the trigger names in aria-controls', () => {
    const el = createWrapper();
    mountDirective(monthPickerPlugin, 'h-month-picker', el, { original: 'h-month-picker' });
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose month');
    const popup = document.createElement('div');
    el.append(trigger, popup);
    mountDirective(monthPickerPlugin, 'h-month-picker-trigger', trigger, { original: 'h-month-picker-trigger' });
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    expect(document.getElementById(trigger.getAttribute('aria-controls'))).toBe(popup);
  });

  it('keeps an id written on the popup, and the trigger names it', () => {
    const el = createWrapper();
    mountDirective(monthPickerPlugin, 'h-month-picker', el, { original: 'h-month-picker' });
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose month');
    const popup = document.createElement('div');
    popup.setAttribute('id', 'own');
    el.append(trigger, popup);
    mountDirective(monthPickerPlugin, 'h-month-picker-trigger', trigger, { original: 'h-month-picker-trigger' });
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    expect(popup.getAttribute('id')).toBe('own');
    expect(trigger.getAttribute('aria-controls')).toBe('own');
  });

  it('is named after its trigger while it is open', () => {
    const el = createWrapper();
    mountDirective(monthPickerPlugin, 'h-month-picker', el, { original: 'h-month-picker' });
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose month');
    const popup = document.createElement('div');
    el.append(trigger, popup);
    mountDirective(monthPickerPlugin, 'h-month-picker-trigger', trigger, { original: 'h-month-picker-trigger' });
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    el._h_monthpicker.state.expanded = true;
    expect(document.getElementById(popup.getAttribute('aria-labelledby'))).toBe(trigger);
  });

  it('warns and returns early when not inside a month picker', () => {
    const orphan = document.createElement('div');
    document.body.appendChild(orphan);
    const consoleSpy = vi.spyOn(console, 'warn');
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', orphan, { original: 'h-month-picker-popup' });
    expect(consoleSpy).toHaveBeenCalled();
    expect(orphan.querySelector('[role="grid"]')).toBeNull();
    consoleSpy.mockRestore();
  });

  it('names the month picker with the prefix the page set when not inside one', () => {
    const orphan = document.createElement('div');
    document.body.appendChild(orphan);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', orphan, { original: 'data-x-h-month-picker-popup' }, {}, { prefix: 'data-x-' });
    expect(warn).toHaveBeenCalledWith('data-x-h-month-picker-popup: must be used inside an data-x-h-month-picker element');
    warn.mockRestore();
  });

  it('renders a labelled table grid of four rows with three month gridcells each', () => {
    const { popup } = createPopupSetup();
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    const grid = popup.querySelector('table[role="grid"]');
    expect(grid).not.toBeNull();
    const labelId = grid.getAttribute('aria-labelledby');
    expect(popup.querySelector(`#${labelId}`)).not.toBeNull();
    const rows = grid.querySelectorAll('tr[role="row"]');
    expect(rows.length).toBe(4);
    rows.forEach((row) => expect(row.querySelectorAll('td[role="gridcell"]').length).toBe(3));
    expect(popup.querySelectorAll('[data-month]').length).toBe(12);
  });

  it('names each month cell with its long month and year', () => {
    const { popup } = createPopupSetup();
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup', expression: 'config' }, { evaluateLater: () => (cb) => cb({ locale: 'en-US' }) });
    const year = new Date().getFullYear();
    expect(popup.querySelector('[data-month="8"]').getAttribute('aria-label')).toBe(`September ${year}`);
    expect(popup.querySelector('[data-month="8"]').textContent).toBe('Sep');
  });

  it('Enter or Space on a focused month cell selects it and closes', () => {
    const { wrapper, popup } = createPopupSetup();
    withModel(popup);
    wrapper._h_monthpicker.state.expanded = true;
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    const cells = [...popup.querySelectorAll('[data-month]')];

    cells[3].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(popup._x_model.value).toMatch(/^\d{4}-04$/);
    expect(wrapper._h_monthpicker.state.expanded).toBe(false);

    wrapper._h_monthpicker.state.expanded = true;
    cells[8].dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(popup._x_model.value).toMatch(/^\d{4}-09$/);
    expect(wrapper._h_monthpicker.state.expanded).toBe(false);
  });

  it('gives exactly one month button the roving tabindex and marks the current month', () => {
    const { popup } = createPopupSetup();
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    const focusable = popup.querySelectorAll('[data-month][tabindex="0"]');
    expect(focusable.length).toBe(1);
    const now = new Date();
    expect(focusable[0].dataset.month).toBe(String(now.getMonth()));
    expect(focusable[0].getAttribute('aria-current')).toBe('date');
  });

  it('selecting a month writes a YYYY-MM model value, closes and emits a change', () => {
    const { wrapper, popup, input } = createPopupSetup();
    withModel(popup);
    wrapper._h_monthpicker.state.expanded = true;
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });

    popup.querySelector('[data-month="5"]').click(); // June (0-based)

    expect(popup._x_model.value).toMatch(/^\d{4}-06$/);
    expect(wrapper._h_monthpicker.state.expanded).toBe(false);
    expect(input.value).not.toBe('');
    expect(input.dispatchEvent).toHaveBeenCalled();
    expect(input.dispatchEvent.mock.calls[0][0].type).toBe('change');
  });

  it('clicking the year navigation does not close the popup', () => {
    const wrapper = createWrapper();
    mountDirective(monthPickerPlugin, 'h-month-picker', wrapper, { original: 'h-month-picker' });
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose month');
    wrapper.appendChild(trigger);
    mountDirective(monthPickerPlugin, 'h-month-picker-trigger', trigger, { original: 'h-month-picker-trigger' });
    const popup = document.createElement('div');
    wrapper.appendChild(popup);
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });

    // Non-bubbling click: the mock Alpine's nextTick is synchronous, so a
    // bubbling click would reach the just-added outside-click dismiss listener
    // and close the popover again within the same dispatch.
    trigger.dispatchEvent(new MouseEvent('click'));
    expect(wrapper._h_monthpicker.state.expanded).toBe(true);

    const yearBefore = popup.querySelector('h2').textContent;
    popup.querySelector('button[aria-label="previous year"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(wrapper._h_monthpicker.state.expanded).toBe(true);
    expect(popup.querySelector('h2').textContent).not.toBe(yearBefore);

    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(wrapper._h_monthpicker.state.expanded).toBe(false);
  });

  it('Escape disarms the outside-click dismiss so the popup can reopen', () => {
    const wrapper = createWrapper();
    mountDirective(monthPickerPlugin, 'h-month-picker', wrapper, { original: 'h-month-picker' });
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose month');
    wrapper.appendChild(trigger);
    mountDirective(monthPickerPlugin, 'h-month-picker-trigger', trigger, { original: 'h-month-picker-trigger' });
    const popup = document.createElement('div');
    wrapper.appendChild(popup);
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });

    trigger.dispatchEvent(new MouseEvent('click'));
    expect(wrapper._h_monthpicker.state.expanded).toBe(true);
    popup.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(wrapper._h_monthpicker.state.expanded).toBe(false);

    // Reopen: a stale dismiss listener from the first open would close the
    // popup again on the very next document click.
    wrapper._h_monthpicker.state.expanded = true;
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(wrapper._h_monthpicker.state.expanded).toBe(true);
  });

  it('Escape closes the popup', () => {
    const { wrapper, popup } = createPopupSetup();
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    wrapper._h_monthpicker.state.expanded = true;
    popup.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(wrapper._h_monthpicker.state.expanded).toBe(false);
  });

  it('arrow keys move the roving focus through the twelve months', () => {
    const { popup } = createPopupSetup();
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    const buttons = [...popup.querySelectorAll('[data-month]')];

    buttons[4].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(buttons[0].getAttribute('tabindex')).toBe('0');

    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(buttons[1].getAttribute('tabindex')).toBe('0');

    buttons[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(buttons[4].getAttribute('tabindex')).toBe('0');

    buttons[4].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(buttons[11].getAttribute('tabindex')).toBe('0');
  });

  it('ArrowLeft from January wraps to December of the previous year', () => {
    const { popup } = createPopupSetup();
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    const buttons = [...popup.querySelectorAll('[data-month]')];
    const yearBefore = popup.querySelector('h2').textContent;

    buttons[4].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));

    expect(buttons[11].getAttribute('tabindex')).toBe('0');
    expect(popup.querySelector('h2').textContent).not.toBe(yearBefore);
  });

  it('PageUp/PageDown move a year keeping the focused month', () => {
    const { popup } = createPopupSetup();
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    const buttons = [...popup.querySelectorAll('[data-month]')];
    const yearBefore = popup.querySelector('h2').textContent;

    buttons[4].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true }));

    expect(buttons[0].getAttribute('tabindex')).toBe('0');
    expect(popup.querySelector('h2').textContent).not.toBe(yearBefore);

    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));
    expect(popup.querySelector('h2').textContent).toBe(yearBefore);
  });

  it('applies an external model value to the input, selection and view year', () => {
    const { popup, input } = createPopupSetup();
    withModel(popup);
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' }, { evaluateLater: () => (cb) => cb('2025-06') });

    const june = popup.querySelector('[data-month="5"]');
    expect(june.getAttribute('aria-selected')).toBe('true');
    expect(june.getAttribute('tabindex')).toBe('0');
    expect(input.value).not.toBe('');
  });

  // A page can set another prefix with `Alpine.prefix()`, and `x-model` can carry a modifier.
  it.each([
    ['data-x-', 'data-x-model'],
    ['x-', 'x-model.fill'],
  ])('reads the model with the prefix %s from %s', (prefix, attribute) => {
    const { popup } = createPopupSetup();
    withModel(popup, 'form.month', attribute);
    const evaluateLater = (expression) => (cb) => cb(expression === 'form.month' ? '2025-06' : undefined);
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: `${prefix}h-month-picker-popup` }, { evaluateLater }, { prefix });
    expect(popup.querySelector('[data-month="5"]').getAttribute('aria-selected')).toBe('true');
  });

  // The month picked before is not shown as the selected one, as in the date picker.
  it('reports a model value that is not a month and clears the selection', () => {
    const { popup, input } = createPopupSetup();
    withModel(popup);
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let model = '2025-06';
    // Kept so the model can be read again, as Alpine does when it changes.
    const effects = [];
    const effect = (fn) => {
      effects.push(fn);
      fn();
    };
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' }, { evaluateLater: () => (cb) => cb(model), effect });
    expect(popup.querySelector('[aria-selected="true"]').dataset.month).toBe('5');
    expect(consoleSpy).not.toHaveBeenCalled();

    model = '2025-13';
    effects.forEach((fn) => fn());

    expect(consoleSpy).toHaveBeenCalled();
    expect(input.setCustomValidity).toHaveBeenLastCalledWith('Input value is not a valid month.');
    expect(popup.querySelector('[aria-selected="true"]')).toBeNull();
    // The input keeps its text.
    expect(input.value).toBe('June 2025');
    consoleSpy.mockRestore();
  });

  // Without x-model the input is the only place the month is kept. Its text is a
  // `value` attribute, or what a browser wrote back after a reload.
  it('reads the text its input holds at the start, in the model and the display form', () => {
    for (const [text, month] of [
      ['2025-06', '5'],
      ['March 2025', '2'],
    ]) {
      const { popup, input } = createPopupSetup();
      input.value = text;
      mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
      expect(popup.querySelector('[aria-selected="true"]').dataset.month).toBe(month);
      expect(input.value).toBe(month === '5' ? 'June 2025' : 'March 2025');
      expect(input.dispatchEvent).not.toHaveBeenCalled();
    }
  });

  // `Date` reads month names in English only, so the text is compared with the months as the picker writes them.
  it('reads its own text back in a language other than English, whatever the case', () => {
    const shown = new Intl.DateTimeFormat('bg-BG', { year: 'numeric', month: 'long' }).format(new Date(2025, 11, 1));
    for (const text of [shown, shown.toLocaleUpperCase('bg-BG')]) {
      const { popup, input } = createPopupSetup();
      input.value = text;
      mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup', expression: "{ locale: 'bg-BG' }" }, { evaluateLater: () => (cb) => cb({ locale: 'bg-BG' }) });
      expect(popup.querySelector('[aria-selected="true"]').dataset.month).toBe('11');
      expect(input.value).toBe(shown);
      expect(input.setCustomValidity).toHaveBeenLastCalledWith('');
    }
  });

  it('reads a typed month in the language of the picker', () => {
    const { popup, input, getHandler } = createPopupSetup();
    withModel(popup);
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup', expression: "{ locale: 'bg-BG' }" }, { evaluateLater: () => (cb) => cb({ locale: 'bg-BG' }) });

    input.value = new Intl.DateTimeFormat('bg-BG', { year: 'numeric', month: 'long' }).format(new Date(2025, 5, 1));
    getHandler()({ isTrusted: true });

    expect(popup._x_model.value).toBe('2025-06');
  });

  it('writes its model over the text its input holds at the start', () => {
    const { popup, input } = createPopupSetup();
    input.value = 'March 2025';
    withModel(popup);
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' }, { evaluateLater: () => (cb) => cb('2025-06') });
    expect(popup.querySelector('[aria-selected="true"]').dataset.month).toBe('5');
    expect(input.value).toBe('June 2025');
  });

  // A reset writes the input's default value over the text shown and fires no change.
  it('takes the default value of its input after a form reset', () => {
    vi.useFakeTimers();
    try {
      const form = document.body.appendChild(document.createElement('form'));
      const field = form.appendChild(document.createElement('input'));
      const { popup } = createPopupSetup({ input: field });
      withModel(popup);
      mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
      popup.querySelectorAll('[data-month]')[5].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      expect(popup._x_model.value).toMatch(/^\d{4}-06$/);

      // A dispatched reset changes no field here, so the input is emptied by hand, as a browser does before the picker reads it.
      field.value = '';
      form.dispatchEvent(new Event('reset'));
      vi.runAllTimers();

      expect(popup._x_model.value).toBe('');
      expect(popup.querySelector('[aria-selected="true"]')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('skips a locale tag that cannot be read', () => {
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { popup } = createPopupSetup();
    expect(() => mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup', expression: "{ locale: 'en_US' }" }, { evaluateLater: () => (cb) => cb({ locale: 'en_US' }) })).not.toThrow();
    expect(popup.querySelectorAll('[data-month]')).toHaveLength(12);
    consoleSpy.mockRestore();
  });

  it('reports a month it refuses with data-invalid-label, from the model and from the input', () => {
    const { popup, input, getHandler } = createPopupSetup();
    popup.setAttribute('data-invalid-label', 'Невалиден месец.');
    withModel(popup);
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' }, { evaluateLater: () => (cb) => cb('2025-13') });
    expect(input.setCustomValidity).toHaveBeenLastCalledWith('Невалиден месец.');

    input.value = 'garbage';
    getHandler()({ isTrusted: true });
    expect(input.setCustomValidity).toHaveBeenLastCalledWith('Невалиден месец.');
    consoleSpy.mockRestore();
  });

  it('parses a typed YYYY-MM value and syncs the model', () => {
    const { popup, input, getHandler } = createPopupSetup();
    withModel(popup);
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });

    input.value = '2025-06';
    getHandler()({ isTrusted: true });

    expect(popup._x_model.value).toBe('2025-06');
    expect(popup.querySelector('[data-month="5"]').getAttribute('aria-selected')).toBe('true');
  });

  // A form gets the month as the model holds it, not the text the input shows.
  it('sends its model value in a form', () => {
    const form = document.body.appendChild(document.createElement('form'));
    const field = form.appendChild(document.createElement('input'));
    field.name = 'period';
    const { popup } = createPopupSetup({ input: field });
    withModel(popup);
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    expect(collectForm(form)).toEqual([['period', '']]);

    popup.querySelectorAll('[data-month]')[5].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(popup._x_model.value).toMatch(/^\d{4}-06$/);
    expect(field.value).toMatch(/^June \d{4}$/);
    expect(collectForm(form)).toEqual([['period', popup._x_model.value]]);
  });

  it('rejects invalid typed values with a custom validity', () => {
    const { input, popup, getHandler } = createPopupSetup();
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    input.value = '2025-13';
    getHandler()({ isTrusted: true });
    expect(input.setCustomValidity).toHaveBeenCalledWith('Input value is not a valid month.');

    input.value = 'garbage';
    getHandler()({ isTrusted: true });
    expect(consoleSpy).toHaveBeenCalledTimes(2);
    consoleSpy.mockRestore();
  });

  it('ignores non-trusted change events', () => {
    const { input, popup, getHandler } = createPopupSetup();
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    input.value = 'garbage';
    getHandler()({ isTrusted: false });

    expect(consoleSpy).not.toHaveBeenCalled();
    expect(input.setCustomValidity).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it('renders localized month names from the configuration', () => {
    const { popup } = createPopupSetup();
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup', expression: "{ locale: 'bg-BG' }" }, { evaluateLater: () => (cb) => cb({ locale: 'bg-BG' }) });
    const expected = new Intl.DateTimeFormat('bg-BG', { month: 'short' }).format(new Date(2020, 0, 1));
    expect(popup.querySelector('[data-month="0"]').textContent).toBe(expected);
  });

  it('nav buttons reuse the button component and the header is initialized as an Alpine tree', () => {
    const { popup } = createPopupSetup();
    const { alpine } = mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    const navButtons = [popup.querySelector('button[aria-label="previous year"]'), popup.querySelector('button[aria-label="next year"]')];
    navButtons.forEach((btn) => {
      expect(btn.hasAttribute('x-h-button')).toBe(true);
      expect(btn.getAttribute('data-variant')).toBe('transparent');
      expect(btn.getAttribute('data-size')).toBe('icon');
    });
    expect(alpine.initTree).toHaveBeenCalledWith(navButtons[0].parentElement);
  });

  it('honours the data-aria-prev-year / data-aria-next-year overrides', () => {
    const { popup } = createPopupSetup();
    popup.setAttribute('data-aria-prev-year', 'Predishna godina');
    popup.setAttribute('data-aria-next-year', 'Sledvashta godina');
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    expect(popup.querySelector('button[aria-label="Predishna godina"]')).not.toBeNull();
    expect(popup.querySelector('button[aria-label="Sledvashta godina"]')).not.toBeNull();
  });

  it('follows a later change of the nav labels and of a shown data-invalid-label, until cleanup', async () => {
    const input = document.createElement('input');
    const { popup } = createPopupSetup({ input });
    withModel(popup);
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { ctx } = mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' }, { evaluateLater: () => (cb) => cb('2025-13') });
    consoleSpy.mockRestore();
    const [prev, next] = popup.querySelectorAll('button');
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    expect(input.validationMessage).toBe('Input value is not a valid month.');

    popup.setAttribute('data-aria-prev-year', 'предишна година');
    popup.setAttribute('data-aria-next-year', 'следваща година');
    popup.setAttribute('data-invalid-label', 'Невалиден месец.');
    await flush();
    expect(prev.getAttribute('aria-label')).toBe('предишна година');
    expect(next.getAttribute('aria-label')).toBe('следваща година');
    expect(input.validationMessage).toBe('Невалиден месец.');

    popup.removeAttribute('data-aria-prev-year');
    await flush();
    expect(prev.getAttribute('aria-label')).toBe('previous year');

    // A message the page set in place of the component's is kept.
    input.setCustomValidity('Choose a month in this year.');
    popup.setAttribute('data-invalid-label', 'Месецът не е валиден.');
    await flush();
    expect(input.validationMessage).toBe('Choose a month in this year.');

    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    popup.setAttribute('data-aria-next-year', 'next');
    await flush();
    expect(next.getAttribute('aria-label')).toBe('следваща година');
  });

  it('writes the month again when <html lang> changes, until cleanup', async () => {
    document.documentElement.setAttribute('lang', 'en-US');
    try {
      const input = document.createElement('input');
      const { popup } = createPopupSetup({ input });
      withModel(popup);
      popup._x_model.value = '2026-06';
      const { ctx } = mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' }, { evaluateLater: () => (cb) => cb('2026-06') });
      const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
      expect(input.value).toBe('June 2026');
      expect(popup.textContent).toContain('Mar');

      document.documentElement.setAttribute('lang', 'de-DE');
      await flush();
      expect(input.value).toBe('Juni 2026');
      expect(popup.textContent).toContain('Mär');

      ctx.cleanup.mock.calls.forEach(([fn]) => fn());
      document.documentElement.setAttribute('lang', 'en-US');
      await flush();
      expect(input.value).toBe('Juni 2026');
    } finally {
      document.documentElement.removeAttribute('lang');
    }
  });

  it('keeps a configured locale when <html lang> changes', async () => {
    document.documentElement.setAttribute('lang', 'en-US');
    try {
      const input = document.createElement('input');
      const { popup } = createPopupSetup({ input });
      withModel(popup);
      popup._x_model.value = '2026-06';
      mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup', expression: 'config' }, { evaluateLater: (expression) => (cb) => cb(expression === 'config' ? { locale: 'en-US' } : '2026-06') });
      document.documentElement.setAttribute('lang', 'de-DE');
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(input.value).toBe('June 2026');
    } finally {
      document.documentElement.removeAttribute('lang');
    }
  });

  it('keeps text the picker refused and its message across <html lang> and a new locale', async () => {
    document.documentElement.setAttribute('lang', 'en-US');
    try {
      const input = document.createElement('input');
      let changeHandler;
      const add = input.addEventListener.bind(input);
      input.addEventListener = (type, fn, options) => {
        if (type === 'change') changeHandler = fn;
        add(type, fn, options);
      };
      const { popup } = createPopupSetup({ input });
      withModel(popup);
      popup._x_model.value = '2026-06';
      const state = createMockAlpine().reactive({ config: {} });
      mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup', expression: 'config' }, { evaluateLater: (expression) => (cb) => cb(expression === 'config' ? state.config : '2026-06') });
      expect(input.value).toBe('June 2026');
      vi.spyOn(console, 'error').mockImplementation(() => {});
      input.value = 'not a month';
      changeHandler({ isTrusted: true });
      expect(input.validationMessage).toBe('Input value is not a valid month.');

      document.documentElement.setAttribute('lang', 'de-DE');
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(input.value).toBe('not a month');
      expect(input.validationMessage).toBe('Input value is not a valid month.');
      expect(popup.textContent).toContain('Mär');

      state.config = { locale: 'en-US' };
      expect(input.value).toBe('not a month');
      expect(input.validationMessage).toBe('Input value is not a valid month.');
    } finally {
      document.documentElement.removeAttribute('lang');
      vi.restoreAllMocks();
    }
  });

  // The popup shows its value and takes focus once it is placed, which the mocked `computePosition` resolves a microtask after the open.
  const placed = () => Promise.resolve();

  it('opening focuses the selected month button', async () => {
    // Real wrapper mount so the picker state is reactive and the popover's
    // expanded effect (which runs onOpen) actually fires.
    const wrapper = createWrapper();
    mountDirective(monthPickerPlugin, 'h-month-picker', wrapper, { original: 'h-month-picker' });
    const popup = document.createElement('div');
    wrapper.appendChild(popup);
    withModel(popup);
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' }, { evaluateLater: () => (cb) => cb('2025-06') });

    wrapper._h_monthpicker.state.expanded = true;
    await placed();
    expect(document.activeElement).toBe(popup.querySelector('[data-month="5"]'));
  });

  // A view left on another year would show no selection and put focus on January.
  it('reopens on the year of the selected month after the view was moved', async () => {
    const wrapper = createWrapper();
    mountDirective(monthPickerPlugin, 'h-month-picker', wrapper, { original: 'h-month-picker' });
    const popup = document.createElement('div');
    wrapper.appendChild(popup);
    withModel(popup);
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' }, { evaluateLater: () => (cb) => cb('2025-06') });

    wrapper._h_monthpicker.state.expanded = true;
    await placed();
    popup.querySelector('button[aria-label="next year"]').click();
    popup.querySelector('button[aria-label="next year"]').click();
    expect(popup.querySelector('h2').textContent).toBe('2027');
    wrapper._h_monthpicker.state.expanded = false;
    wrapper._h_monthpicker.state.expanded = true;
    await placed();

    expect(popup.querySelector('h2').textContent).toBe('2025');
    expect(document.activeElement).toBe(popup.querySelector('[data-month="5"]'));
    expect(document.activeElement.getAttribute('aria-selected')).toBe('true');
  });

  it('reopens on the current year when no month is selected', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 3, 12, 0, 0));
    try {
      const wrapper = createWrapper();
      mountDirective(monthPickerPlugin, 'h-month-picker', wrapper, { original: 'h-month-picker' });
      const popup = document.createElement('div');
      wrapper.appendChild(popup);
      mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });

      wrapper._h_monthpicker.state.expanded = true;
      await placed();
      popup.querySelector('button[aria-label="previous year"]').click();
      expect(popup.querySelector('h2').textContent).toBe('2025');
      wrapper._h_monthpicker.state.expanded = false;
      wrapper._h_monthpicker.state.expanded = true;
      await placed();

      expect(popup.querySelector('h2').textContent).toBe('2026');
      expect(document.activeElement).toBe(popup.querySelector('[data-month="7"]'));
    } finally {
      vi.useRealTimers();
    }
  });

  it('cleanup removes the keyboard and click listeners', () => {
    const { wrapper, popup, getHandler } = createPopupSetup();
    const { ctx } = mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    for (const [fn] of ctx.cleanup.mock.calls) fn();

    wrapper._h_monthpicker.state.expanded = true;
    popup.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(wrapper._h_monthpicker.state.expanded).toBe(true);
    expect(getHandler()).toBeDefined();
    expect(wrapper._h_monthpicker.input.removeEventListener).toHaveBeenCalledWith('change', getHandler());
  });

  it('clicking the selected month again deselects it and clears the value', () => {
    const { wrapper, popup, input } = createPopupSetup();
    withModel(popup);
    wrapper._h_monthpicker.state.expanded = true;
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    const cells = [...popup.querySelectorAll('[data-month]')];

    cells[3].click();
    expect(popup._x_model.value).toMatch(/^\d{4}-04$/);
    expect(cells[3].getAttribute('aria-selected')).toBe('true');

    wrapper._h_monthpicker.state.expanded = true;
    cells[3].click();
    expect(popup._x_model.value).toBe('');
    expect(input.value).toBe('');
    expect(cells[3].getAttribute('aria-selected')).not.toBe('true');
    expect(wrapper._h_monthpicker.state.expanded).toBe(false);
    expect(input.setCustomValidity).toHaveBeenLastCalledWith('');
  });

  it('Enter on the selected month deselects it', () => {
    const { wrapper, popup } = createPopupSetup();
    withModel(popup);
    mountDirective(monthPickerPlugin, 'h-month-picker-popup', popup, { original: 'h-month-picker-popup' });
    const cells = [...popup.querySelectorAll('[data-month]')];

    cells[3].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(popup._x_model.value).toMatch(/^\d{4}-04$/);
    cells[3].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(popup._x_model.value).toBe('');
  });
});
