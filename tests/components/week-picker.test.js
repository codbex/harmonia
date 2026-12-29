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

import weekPickerPlugin from '../../src/components/week-picker.js';
import { resolveLocale } from '../../src/utils/language.js';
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
// (mirrors the date-picker popup tests).
// A test that needs a real input, such as one in a form, hands its own over as `input`.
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
  wrapper._h_weekpicker = {
    state: { expanded: false },
    input,
    controls: 'ctrl-1',
  };
  const popup = document.createElement('div');
  wrapper.appendChild(popup);
  document.body.appendChild(wrapper);
  return { wrapper, popup, input, getHandler: () => inputChangeHandler };
}

function withModel(popup, expression = 'form.week', attribute = 'x-model') {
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

function bodyRows(popup) {
  return [...popup.querySelectorAll('[role="row"]')].filter((row) => row.hasAttribute('data-week'));
}

describe('h-week-picker', () => {
  it('registers the three week-picker directives', () => {
    const el = createWrapper();
    const { alpine } = mountDirective(weekPickerPlugin, 'h-week-picker', el, { original: 'h-week-picker' });
    expect(alpine._directives['h-week-picker']).toBeDefined();
    expect(alpine._directives['h-week-picker-trigger']).toBeDefined();
    expect(alpine._directives['h-week-picker-popup']).toBeDefined();
  });

  it('throws when the wrapper has no input', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    expect(() => mountDirective(weekPickerPlugin, 'h-week-picker', el, { original: 'h-week-picker' })).toThrow();
  });

  it('sets data-slot="week-picker" (standalone) and forces the input to type=text', () => {
    const el = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', el, { original: 'h-week-picker' });
    expect(el.getAttribute('data-slot')).toBe('week-picker');
    expect(el.querySelector('input').getAttribute('type')).toBe('text');
  });

  it('lays out left to right even on a right-to-left page', () => {
    const el = createWrapper();
    el.setAttribute('dir', 'rtl');
    mountDirective(weekPickerPlugin, 'h-week-picker', el, { original: 'h-week-picker' });
    expect(el.getAttribute('dir')).toBe('ltr');
  });

  it('sets data-slot="cell-input-week" with the table modifier', () => {
    const el = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', el, { original: 'h-week-picker', modifiers: ['table'] });
    expect(el.getAttribute('data-slot')).toBe('cell-input-week');
  });

  it('lets the input shrink in table mode but not by default', () => {
    const plain = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', plain, { original: 'h-week-picker' });
    expect(plain.querySelector('input').classList.contains('min-w-0')).toBe(false);

    const table = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', table, { original: 'h-week-picker', modifiers: ['table'] });
    expect(table.querySelector('input').classList.contains('min-w-0')).toBe(true);
  });

  it('gates the input-to-trigger divider on the table having horizontal borders', () => {
    const plain = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', plain, { original: 'h-week-picker' });
    expect(plain.querySelector('input').classList.contains('border-r')).toBe(true);

    const table = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', table, { original: 'h-week-picker', modifiers: ['table'] });
    const input = table.querySelector('input');
    expect(input.classList.contains('border-r')).toBe(false);
    expect(input.classList.contains('[table[data-borders=rows]_&]:border-r')).toBe(true);
    expect(input.classList.contains('[table[data-borders=both]_&]:border-r')).toBe(true);
  });

  it('applies the shared validation frame classes of the date picker', () => {
    const el = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', el, { original: 'h-week-picker' });
    expect(el.classList.contains('has-[input:user-invalid]:border-negative')).toBe(true);
    expect(el.querySelector('input').classList.contains('user-invalid:border-negative')).toBe(true);
  });
});

describe('h-week-picker-trigger', () => {
  let wrapper;
  let trigger;

  beforeEach(() => {
    wrapper = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', wrapper, { original: 'h-week-picker' });
    trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose week');
    wrapper.appendChild(trigger);
  });

  it('sets data-slot + aria-haspopup="dialog"', () => {
    mountDirective(weekPickerPlugin, 'h-week-picker-trigger', trigger, { original: 'h-week-picker-trigger' });
    expect(trigger.getAttribute('data-slot')).toBe('week-picker-trigger');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
  });

  it('throws without an accessible name', () => {
    const bare = document.createElement('button');
    wrapper.appendChild(bare);
    expect(() => mountDirective(weekPickerPlugin, 'h-week-picker-trigger', bare, { original: 'h-week-picker-trigger' })).toThrow(/aria-label/);
  });

  it('throws when not inside a week picker', () => {
    const orphan = document.createElement('button');
    orphan.setAttribute('aria-label', 'Choose week');
    document.body.appendChild(orphan);
    expect(() => mountDirective(weekPickerPlugin, 'h-week-picker-trigger', orphan, { original: 'h-week-picker-trigger' })).toThrow(/x-h-week-picker/);
  });

  it('names the week picker with the prefix the page set', () => {
    const orphan = document.createElement('button');
    orphan.setAttribute('aria-label', 'Choose week');
    document.body.appendChild(orphan);
    expect(() => mountDirective(weekPickerPlugin, 'h-week-picker-trigger', orphan, { original: 'data-x-h-week-picker-trigger' }, {}, { prefix: 'data-x-' })).toThrow(
      'data-x-h-week-picker-trigger must be inside an data-x-h-week-picker element'
    );
  });
});

describe('h-week-picker-popup', () => {
  it('sets role="dialog", data-slot and the popover classes', () => {
    const { popup } = createPopupSetup();
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    expect(popup.getAttribute('role')).toBe('dialog');
    expect(popup.getAttribute('data-slot')).toBe('week-picker-calendar');
    expect(popup.classList.contains('absolute')).toBe(true);
    expect(popup.classList.contains('hidden')).toBe(true);
  });

  it('carries the id the trigger names in aria-controls', () => {
    const el = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', el, { original: 'h-week-picker' });
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose week');
    const popup = document.createElement('div');
    el.append(trigger, popup);
    mountDirective(weekPickerPlugin, 'h-week-picker-trigger', trigger, { original: 'h-week-picker-trigger' });
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    expect(document.getElementById(trigger.getAttribute('aria-controls'))).toBe(popup);
  });

  it('keeps an id written on the popup, and the trigger names it', () => {
    const el = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', el, { original: 'h-week-picker' });
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose week');
    const popup = document.createElement('div');
    popup.setAttribute('id', 'own');
    el.append(trigger, popup);
    mountDirective(weekPickerPlugin, 'h-week-picker-trigger', trigger, { original: 'h-week-picker-trigger' });
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    expect(popup.getAttribute('id')).toBe('own');
    expect(trigger.getAttribute('aria-controls')).toBe('own');
  });

  it('is named after its trigger while it is open', () => {
    const el = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', el, { original: 'h-week-picker' });
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose week');
    const popup = document.createElement('div');
    el.append(trigger, popup);
    mountDirective(weekPickerPlugin, 'h-week-picker-trigger', trigger, { original: 'h-week-picker-trigger' });
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    el._h_weekpicker.state.expanded = true;
    expect(document.getElementById(popup.getAttribute('aria-labelledby'))).toBe(trigger);
  });

  it('warns and returns early when not inside a week picker', () => {
    const orphan = document.createElement('div');
    document.body.appendChild(orphan);
    const consoleSpy = vi.spyOn(console, 'warn');
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', orphan, { original: 'h-week-picker-popup' });
    expect(consoleSpy).toHaveBeenCalled();
    expect(orphan.querySelector('[role="grid"]')).toBeNull();
    consoleSpy.mockRestore();
  });

  it('names the week picker with the prefix the page set when not inside one', () => {
    const orphan = document.createElement('div');
    document.body.appendChild(orphan);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', orphan, { original: 'data-x-h-week-picker-popup' }, {}, { prefix: 'data-x-' });
    expect(warn).toHaveBeenCalledWith('data-x-h-week-picker-popup: must be used inside an data-x-h-week-picker element');
    warn.mockRestore();
  });

  it('renders a labelled table grid: a header row of columnheaders plus six week rows', () => {
    const { popup } = createPopupSetup();
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    const grid = popup.querySelector('table[role="grid"]');
    expect(grid).not.toBeNull();
    const labelId = grid.getAttribute('aria-labelledby');
    expect(popup.querySelector(`#${labelId}`)).not.toBeNull();

    const headers = grid.querySelectorAll('thead th[role="columnheader"]');
    expect(headers.length).toBe(8);
    expect(headers[0].textContent).toBe('#');
    expect(headers[0].getAttribute('aria-label')).toBe('Week number');
    expect(headers[1].getAttribute('aria-label')).toBeTruthy();

    const weeks = bodyRows(popup);
    expect(weeks.length).toBe(6);
    weeks.forEach((row) => {
      expect(row.tagName).toBe('TR');
      expect(row.querySelectorAll('th[role="rowheader"]').length).toBe(1);
      expect(row.querySelectorAll('td[role="gridcell"]').length).toBe(7);
      expect(row.getAttribute('aria-label')).toMatch(/^Week \d+, \d{4}$/);
    });
  });

  it('gives exactly one week row the roving tabindex and marks the current week', () => {
    const { popup } = createPopupSetup();
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    const focusable = bodyRows(popup).filter((row) => row.getAttribute('tabindex') === '0');
    expect(focusable.length).toBe(1);
    expect(focusable[0].getAttribute('aria-current')).toBe('date');
  });

  it('selecting a week writes a YYYY-Www model value, closes and emits a change', () => {
    const { wrapper, popup, input } = createPopupSetup();
    withModel(popup);
    wrapper._h_weekpicker.state.expanded = true;
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });

    bodyRows(popup)[0].click();

    expect(popup._x_model.value).toMatch(/^\d{4}-W\d{2}$/);
    expect(wrapper._h_weekpicker.state.expanded).toBe(false);
    expect(input.value).toMatch(/^Week \d+, \d{4}$/);
    expect(input.dispatchEvent).toHaveBeenCalled();
    expect(input.dispatchEvent.mock.calls[0][0].type).toBe('change');
  });

  it('a click on a day cell selects the whole week (event delegation to the row)', () => {
    const { popup } = createPopupSetup();
    withModel(popup);
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });

    const row = bodyRows(popup)[2];
    row.querySelector('[role="gridcell"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(popup._x_model.value).toBe(`${row.dataset.year}-W${row.dataset.week.padStart(2, '0')}`);
    expect(row.getAttribute('aria-selected')).toBe('true');
  });

  it('clicking the month navigation does not close the popup', () => {
    const wrapper = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', wrapper, { original: 'h-week-picker' });
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose week');
    wrapper.appendChild(trigger);
    mountDirective(weekPickerPlugin, 'h-week-picker-trigger', trigger, { original: 'h-week-picker-trigger' });
    const popup = document.createElement('div');
    wrapper.appendChild(popup);
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });

    // Non-bubbling click: the mock Alpine's nextTick is synchronous, so a
    // bubbling click would reach the just-added outside-click dismiss listener
    // and close the popover again within the same dispatch.
    trigger.dispatchEvent(new MouseEvent('click'));
    expect(wrapper._h_weekpicker.state.expanded).toBe(true);

    const labelBefore = popup.querySelector('h2').textContent;
    popup.querySelector('button[aria-label="previous month"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(wrapper._h_weekpicker.state.expanded).toBe(true);
    expect(popup.querySelector('h2').textContent).not.toBe(labelBefore);

    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(wrapper._h_weekpicker.state.expanded).toBe(false);
  });

  it('Escape disarms the outside-click dismiss so the popup can reopen', () => {
    const wrapper = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', wrapper, { original: 'h-week-picker' });
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose week');
    wrapper.appendChild(trigger);
    mountDirective(weekPickerPlugin, 'h-week-picker-trigger', trigger, { original: 'h-week-picker-trigger' });
    const popup = document.createElement('div');
    wrapper.appendChild(popup);
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });

    trigger.dispatchEvent(new MouseEvent('click'));
    expect(wrapper._h_weekpicker.state.expanded).toBe(true);
    popup.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(wrapper._h_weekpicker.state.expanded).toBe(false);

    // Reopen: a stale dismiss listener from the first open would close the
    // popup again on the very next document click.
    wrapper._h_weekpicker.state.expanded = true;
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(wrapper._h_weekpicker.state.expanded).toBe(true);
  });

  it('Escape closes the popup', () => {
    const { wrapper, popup } = createPopupSetup();
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    wrapper._h_weekpicker.state.expanded = true;
    popup.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(wrapper._h_weekpicker.state.expanded).toBe(false);
  });

  it('ArrowUp/ArrowDown move the roving focus a week at a time', () => {
    const { popup } = createPopupSetup();
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    const rows = bodyRows(popup);
    const start = rows.findIndex((row) => row.getAttribute('tabindex') === '0');

    rows[start].dispatchEvent(new KeyboardEvent('keydown', { key: start < 5 ? 'ArrowDown' : 'ArrowUp', bubbles: true }));

    const next = bodyRows(popup).findIndex((row) => row.getAttribute('tabindex') === '0');
    expect(next).toBe(start < 5 ? start + 1 : start - 1);
  });

  it('ArrowUp from the first row moves the visible month back', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 3, 12, 0, 0));
    try {
      const { popup } = createPopupSetup();
      mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
      const first = bodyRows(popup)[0];

      first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
      bodyRows(popup)[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));

      expect(popup.querySelector('h2').textContent).toBe('July 2026');
      expect(bodyRows(popup).some((row) => row.getAttribute('tabindex') === '0')).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  // Pinned to a date whose current week is the second row of the grid. A month
  // step from there used to be snapped back into the same visible month, so the
  // header never advanced.
  it('PageDown moves the visible month forward keeping a focused week', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 3, 12, 0, 0));
    try {
      const { popup } = createPopupSetup();
      mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
      const before = bodyRows(popup).findIndex((row) => row.getAttribute('tabindex') === '0');
      const focused = bodyRows(popup)[before];

      focused.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));

      expect(popup.querySelector('h2').textContent).toBe('September 2026');
      const focusedRows = bodyRows(popup).filter((row) => row.getAttribute('tabindex') === '0');
      expect(focusedRows).toHaveLength(1);
      expect(bodyRows(popup).indexOf(focusedRows[0])).toBe(before);
    } finally {
      vi.useRealTimers();
    }
  });

  it('PageUp moves the visible month back keeping a focused week', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 3, 12, 0, 0));
    try {
      const { popup } = createPopupSetup();
      mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
      const before = bodyRows(popup).findIndex((row) => row.getAttribute('tabindex') === '0');
      const focused = bodyRows(popup)[before];

      focused.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true }));

      expect(popup.querySelector('h2').textContent).toBe('July 2026');
      const focusedRows = bodyRows(popup).filter((row) => row.getAttribute('tabindex') === '0');
      expect(focusedRows).toHaveLength(1);
      expect(bodyRows(popup).indexOf(focusedRows[0])).toBe(before);
    } finally {
      vi.useRealTimers();
    }
  });

  it('repeated PageDown steps one month at a time', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 3, 12, 0, 0));
    try {
      const { popup } = createPopupSetup();
      mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
      const labels = [];

      for (let i = 0; i < 3; i++) {
        const focused = bodyRows(popup).find((row) => row.getAttribute('tabindex') === '0');
        focused.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));
        labels.push(popup.querySelector('h2').textContent);
      }

      expect(labels).toEqual(['September 2026', 'October 2026', 'November 2026']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('Enter on a focused week row selects it and closes the popup', () => {
    const { wrapper, popup } = createPopupSetup();
    withModel(popup);
    wrapper._h_weekpicker.state.expanded = true;
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });

    const row = bodyRows(popup)[1];
    row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(popup._x_model.value).toBe(`${row.dataset.year}-W${row.dataset.week.padStart(2, '0')}`);
    expect(wrapper._h_weekpicker.state.expanded).toBe(false);
  });

  it('applies an external model value: selection, view month and input display', () => {
    const { popup, input } = createPopupSetup();
    withModel(popup);
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' }, { evaluateLater: () => (cb) => cb('2025-W01') });

    // Week 1 of 2025 starts on Monday 2024-12-30, so the view shows December 2024.
    const expectedLabel = new Intl.DateTimeFormat(resolveLocale(), { month: 'long', year: 'numeric' }).format(new Date(2024, 11, 30));
    expect(popup.querySelector('h2').textContent).toBe(expectedLabel);
    const selected = bodyRows(popup).find((row) => row.getAttribute('aria-selected') === 'true');
    expect(selected.dataset.year).toBe('2025');
    expect(selected.dataset.week).toBe('1');
    expect(input.value).toBe('Week 1, 2025');
  });

  // A page can set another prefix with `Alpine.prefix()`, and `x-model` can carry a modifier.
  it.each([
    ['data-x-', 'data-x-model'],
    ['x-', 'x-model.fill'],
  ])('reads the model with the prefix %s from %s', (prefix, attribute) => {
    const { popup } = createPopupSetup();
    withModel(popup, 'form.week', attribute);
    const evaluateLater = (expression) => (cb) => cb(expression === 'form.week' ? '2025-W01' : undefined);
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: `${prefix}h-week-picker-popup` }, { evaluateLater }, { prefix });
    const selected = bodyRows(popup).find((row) => row.getAttribute('aria-selected') === 'true');
    expect(selected?.dataset.week).toBe('1');
  });

  // The week picked before is not shown as the selected one, as in the date picker.
  it('reports a model value that is not a week and clears the selection', () => {
    const { popup, input } = createPopupSetup();
    withModel(popup);
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let model = '2025-W24';
    // Kept so the model can be read again, as Alpine does when it changes.
    const effects = [];
    const effect = (fn) => {
      effects.push(fn);
      fn();
    };
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' }, { evaluateLater: () => (cb) => cb(model), effect });
    expect(popup.querySelector('[aria-selected="true"]').dataset.week).toBe('24');
    expect(consoleSpy).not.toHaveBeenCalled();

    model = '2025-W99';
    effects.forEach((fn) => fn());

    expect(consoleSpy).toHaveBeenCalled();
    expect(input.setCustomValidity).toHaveBeenLastCalledWith('Input value is not a valid week.');
    expect(popup.querySelector('[aria-selected="true"]')).toBeNull();
    // The input keeps its text.
    expect(input.value).toBe('Week 24, 2025');
    consoleSpy.mockRestore();
  });

  // Without x-model the input is the only place the week is kept. Its text is a
  // `value` attribute, or what a browser wrote back after a reload.
  it('reads the text its input holds at the start, in the model and the display form', () => {
    for (const [text, week] of [
      ['2025-W24', '24'],
      ['Week 30, 2025', '30'],
    ]) {
      const { popup, input } = createPopupSetup();
      input.value = text;
      mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
      expect(popup.querySelector('[aria-selected="true"]').dataset.week).toBe(week);
      expect(input.value).toBe(`Week ${week}, 2025`);
      expect(input.dispatchEvent).not.toHaveBeenCalled();
    }
  });

  // The configuration is applied first, and must not write over text that is still to be read.
  it('reads the text its input holds at the start with a configuration too', () => {
    const { popup, input } = createPopupSetup();
    input.value = '2025-W24';
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup', expression: "{ locale: 'bg-BG' }" }, { evaluateLater: () => (cb) => cb({ locale: 'bg-BG' }) });
    expect(popup.querySelector('[aria-selected="true"]').dataset.week).toBe('24');
    expect(input.value).toBe('Week 24, 2025');
  });

  it('writes its model over the text its input holds at the start', () => {
    const { popup, input } = createPopupSetup();
    input.value = 'Week 30, 2025';
    withModel(popup);
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' }, { evaluateLater: () => (cb) => cb('2025-W24') });
    expect(popup.querySelector('[aria-selected="true"]').dataset.week).toBe('24');
    expect(input.value).toBe('Week 24, 2025');
  });

  // A reset writes the input's default value over the text shown and fires no change.
  it('takes the default value of its input after a form reset', () => {
    vi.useFakeTimers();
    try {
      const form = document.body.appendChild(document.createElement('form'));
      const field = form.appendChild(document.createElement('input'));
      const { popup } = createPopupSetup({ input: field });
      withModel(popup);
      mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
      bodyRows(popup)[2].click();
      expect(popup._x_model.value).toMatch(/^\d{4}-W\d{2}$/);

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
    expect(() => mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup', expression: "{ locale: 'en_US' }" }, { evaluateLater: () => (cb) => cb({ locale: 'en_US' }) })).not.toThrow();
    expect(popup.querySelectorAll('[role="columnheader"]')).toHaveLength(8);
    consoleSpy.mockRestore();
  });

  it('reports a week it refuses with data-invalid-label, from the model and from the input', () => {
    const { popup, input, getHandler } = createPopupSetup();
    popup.setAttribute('data-invalid-label', 'Невалидна седмица.');
    withModel(popup);
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' }, { evaluateLater: () => (cb) => cb('2025-W99') });
    expect(input.setCustomValidity).toHaveBeenLastCalledWith('Невалидна седмица.');

    input.value = 'garbage';
    getHandler()({ isTrusted: true });
    expect(input.setCustomValidity).toHaveBeenLastCalledWith('Невалидна седмица.');
    consoleSpy.mockRestore();
  });

  it('parses typed values in both the model and the display format', () => {
    const { popup, input, getHandler } = createPopupSetup();
    withModel(popup);
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });

    input.value = '2025-W24';
    getHandler()({ isTrusted: true });
    expect(popup._x_model.value).toBe('2025-W24');

    input.value = 'Week 30, 2025';
    getHandler()({ isTrusted: true });
    expect(popup._x_model.value).toBe('2025-W30');
  });

  // A form gets the week as the model holds it, not the text the input shows.
  it('sends its model value in a form', () => {
    const form = document.body.appendChild(document.createElement('form'));
    const field = form.appendChild(document.createElement('input'));
    field.name = 'sprint';
    const { popup } = createPopupSetup({ input: field });
    withModel(popup);
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    expect(collectForm(form)).toEqual([['sprint', '']]);

    bodyRows(popup)[2].click();
    expect(popup._x_model.value).toMatch(/^\d{4}-W\d{2}$/);
    expect(field.value).toMatch(/^Week \d+, \d{4}$/);
    expect(collectForm(form)).toEqual([['sprint', popup._x_model.value]]);
  });

  it('rejects invalid typed values with a custom validity', () => {
    const { popup, input, getHandler } = createPopupSetup();
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    input.value = '2025-W60';
    getHandler()({ isTrusted: true });
    expect(input.setCustomValidity).toHaveBeenCalledWith('Input value is not a valid week.');

    input.value = 'garbage';
    getHandler()({ isTrusted: true });
    expect(consoleSpy).toHaveBeenCalledTimes(2);
    consoleSpy.mockRestore();
  });

  it('ignores non-trusted change events', () => {
    const { popup, input, getHandler } = createPopupSetup();
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    input.value = 'garbage';
    getHandler()({ isTrusted: false });

    expect(consoleSpy).not.toHaveBeenCalled();
    expect(input.setCustomValidity).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it('honours data-week-label for the display value, row labels and typed input', () => {
    const { popup, input, getHandler } = createPopupSetup();
    withModel(popup);
    popup.setAttribute('data-week-label', 'KW');
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });

    expect(bodyRows(popup)[0].getAttribute('aria-label')).toMatch(/^KW \d+, \d{4}$/);

    bodyRows(popup)[0].click();
    expect(input.value).toMatch(/^KW \d+, \d{4}$/);

    input.value = 'KW 24, 2025';
    getHandler()({ isTrusted: true });
    expect(popup._x_model.value).toBe('2025-W24');
  });

  it('names the month and the days again when <html lang> changes, unless a locale is configured, until cleanup', async () => {
    document.documentElement.setAttribute('lang', 'en-US');
    try {
      const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
      const { popup, input, getHandler } = createPopupSetup();
      withModel(popup);
      const { ctx } = mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
      input.value = '2026-W24';
      getHandler()({ isTrusted: true });
      const pinned = createPopupSetup().popup;
      mountDirective(weekPickerPlugin, 'h-week-picker-popup', pinned, { original: 'h-week-picker-popup', expression: 'config' }, { evaluateLater: () => (cb) => cb({ locale: 'en-US' }) });
      const heading = (host) => host.querySelector('h2').textContent;
      const monday = () => popup.querySelectorAll('th[role="columnheader"]')[1].getAttribute('aria-label');
      expect(heading(popup)).toBe('June 2026');
      expect(monday()).toBe('Monday');

      document.documentElement.setAttribute('lang', 'de-DE');
      await flush();
      expect(heading(popup)).toBe('Juni 2026');
      expect(monday()).toBe('Montag');
      expect(input.value).toBe('Week 24, 2026');
      expect(heading(pinned)).not.toContain('Juni');

      ctx.cleanup.mock.calls.forEach(([fn]) => fn());
      document.documentElement.setAttribute('lang', 'en-US');
      await flush();
      expect(heading(popup)).toBe('Juni 2026');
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
      const state = createMockAlpine().reactive({ config: {} });
      mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup', expression: 'config' }, { evaluateLater: (expression) => (cb) => cb(expression === 'config' ? state.config : '') });
      input.value = '2026-W24';
      changeHandler({ isTrusted: true });
      expect(input.value).toBe('Week 24, 2026');
      vi.spyOn(console, 'error').mockImplementation(() => {});
      input.value = 'not a week';
      changeHandler({ isTrusted: true });
      expect(input.validationMessage).toBe('Input value is not a valid week.');

      document.documentElement.setAttribute('lang', 'de-DE');
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(input.value).toBe('not a week');
      expect(input.validationMessage).toBe('Input value is not a valid week.');
      expect(popup.querySelector('h2').textContent).toBe('Juni 2026');

      state.config = { locale: 'en-US' };
      expect(input.value).toBe('not a week');
      expect(input.validationMessage).toBe('Input value is not a valid week.');
    } finally {
      document.documentElement.removeAttribute('lang');
      vi.restoreAllMocks();
    }
  });

  it('follows a later change of its labels in the shown value, the rows, the header and typed input, until cleanup', async () => {
    const { popup, input, getHandler } = createPopupSetup();
    withModel(popup);
    const { ctx } = mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    const [prev, next] = popup.querySelectorAll('button');
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    input.value = '2025-W24';
    getHandler()({ isTrusted: true });
    expect(input.value).toBe('Week 24, 2025');

    popup.setAttribute('data-week-label', 'KW');
    popup.setAttribute('data-week-column-label', 'Kalenderwoche');
    popup.setAttribute('data-aria-prev-month', 'vorheriger Monat');
    popup.setAttribute('data-aria-next-month', 'nächster Monat');
    await flush();
    expect(input.value).toBe('KW 24, 2025');
    expect(bodyRows(popup)[0].getAttribute('aria-label')).toMatch(/^KW \d+, \d{4}$/);
    expect(popup.querySelector('[role="columnheader"]').getAttribute('aria-label')).toBe('Kalenderwoche');
    expect(prev.getAttribute('aria-label')).toBe('vorheriger Monat');
    expect(next.getAttribute('aria-label')).toBe('nächster Monat');
    input.value = 'KW 30, 2025';
    getHandler()({ isTrusted: true });
    expect(popup._x_model.value).toBe('2025-W30');

    // Text the user typed and has not committed stays.
    input.value = 'KW 3';
    popup.setAttribute('data-week-label', 'Woche');
    await flush();
    expect(input.value).toBe('KW 3');

    popup.removeAttribute('data-week-column-label');
    await flush();
    expect(popup.querySelector('[role="columnheader"]').getAttribute('aria-label')).toBe('Week number');

    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    popup.setAttribute('data-aria-next-month', 'next');
    await flush();
    expect(next.getAttribute('aria-label')).toBe('nächster Monat');
  });

  it('replaces a shown data-invalid-label message when it changes, but keeps one the page set', async () => {
    const input = document.createElement('input');
    const { popup } = createPopupSetup({ input });
    withModel(popup);
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' }, { evaluateLater: () => (cb) => cb('2025-W99') });
    consoleSpy.mockRestore();
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    expect(input.validationMessage).toBe('Input value is not a valid week.');
    popup.setAttribute('data-invalid-label', 'Ungültige Woche.');
    await flush();
    expect(input.validationMessage).toBe('Ungültige Woche.');
    input.setCustomValidity('Choose a week in this year.');
    popup.setAttribute('data-invalid-label', 'Keine gültige Woche.');
    await flush();
    expect(input.validationMessage).toBe('Choose a week in this year.');
  });

  it('honours data-week-column-label for the week number column header', () => {
    const { popup } = createPopupSetup();
    popup.setAttribute('data-week-column-label', 'Kalenderwoche');
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    expect(popup.querySelector('[role="columnheader"]').getAttribute('aria-label')).toBe('Kalenderwoche');
  });

  it('nav buttons reuse the button component and the header is initialized as an Alpine tree', () => {
    const { popup } = createPopupSetup();
    const { alpine } = mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    const navButtons = [popup.querySelector('button[aria-label="previous month"]'), popup.querySelector('button[aria-label="next month"]')];
    navButtons.forEach((btn) => {
      expect(btn.hasAttribute('x-h-button')).toBe(true);
      expect(btn.getAttribute('data-variant')).toBe('transparent');
      expect(btn.getAttribute('data-size')).toBe('icon');
    });
    expect(alpine.initTree).toHaveBeenCalledWith(navButtons[0].parentElement);
  });

  it('honours the data-aria-prev-month / data-aria-next-month overrides', () => {
    const { popup } = createPopupSetup();
    popup.setAttribute('data-aria-prev-month', 'Predishen mesets');
    popup.setAttribute('data-aria-next-month', 'Sledvasht mesets');
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    expect(popup.querySelector('button[aria-label="Predishen mesets"]')).not.toBeNull();
    expect(popup.querySelector('button[aria-label="Sledvasht mesets"]')).not.toBeNull();
  });

  it('renders localized weekday names from the configuration (Monday-first)', () => {
    const { popup } = createPopupSetup();
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup', expression: "{ locale: 'bg-BG' }" }, { evaluateLater: () => (cb) => cb({ locale: 'bg-BG' }) });
    // 2020-06-01 is a Monday.
    const expected = new Intl.DateTimeFormat('bg-BG', { weekday: 'short' }).format(new Date(2020, 5, 1));
    expect(popup.querySelectorAll('[role="columnheader"]')[1].textContent).toBe(expected);
  });

  // The popup shows its value and takes focus once it is placed, which the mocked `computePosition` resolves a microtask after the open.
  const placed = () => Promise.resolve();

  it('opening focuses the selected week row', async () => {
    // Real wrapper mount so the picker state is reactive and the popover's
    // expanded effect (which runs onOpen) actually fires.
    const wrapper = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', wrapper, { original: 'h-week-picker' });
    const popup = document.createElement('div');
    wrapper.appendChild(popup);
    withModel(popup);
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' }, { evaluateLater: () => (cb) => cb('2025-W24') });

    wrapper._h_weekpicker.state.expanded = true;
    await placed();
    const selected = bodyRows(popup).find((row) => row.getAttribute('aria-selected') === 'true');
    expect(document.activeElement).toBe(selected);
  });

  // A tick that never comes stands for a key pressed before it: focus must be in the popup by then.
  it('moves focus in without waiting for a tick', async () => {
    const wrapper = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', wrapper, { original: 'h-week-picker' });
    const popup = document.createElement('div');
    wrapper.appendChild(popup);
    withModel(popup);
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' }, { evaluateLater: () => (cb) => cb('2025-W24'), Alpine: { ...createMockAlpine(), nextTick: () => {} } });

    wrapper._h_weekpicker.state.expanded = true;
    await placed();
    expect(popup.contains(document.activeElement)).toBe(true);
  });

  it('leaves focus alone when the popup closed before it was placed', async () => {
    const wrapper = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', wrapper, { original: 'h-week-picker' });
    const popup = document.createElement('div');
    wrapper.appendChild(popup);
    withModel(popup);
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' }, { evaluateLater: () => (cb) => cb('2025-W24') });

    wrapper._h_weekpicker.state.expanded = true;
    wrapper._h_weekpicker.state.expanded = false;
    await placed();
    expect(popup.contains(document.activeElement)).toBe(false);
  });

  // A view left on another month would show no selection and put focus on its first week.
  it('reopens on the month of the selected week after the view was moved', async () => {
    const wrapper = createWrapper();
    mountDirective(weekPickerPlugin, 'h-week-picker', wrapper, { original: 'h-week-picker' });
    const popup = document.createElement('div');
    wrapper.appendChild(popup);
    withModel(popup);
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' }, { evaluateLater: () => (cb) => cb('2025-W24') });

    wrapper._h_weekpicker.state.expanded = true;
    await placed();
    expect(popup.querySelector('h2').textContent).toBe('June 2025');
    popup.querySelector('button[aria-label="next month"]').click();
    popup.querySelector('button[aria-label="next month"]').click();
    expect(popup.querySelector('h2').textContent).toBe('August 2025');
    wrapper._h_weekpicker.state.expanded = false;
    wrapper._h_weekpicker.state.expanded = true;
    await placed();

    expect(popup.querySelector('h2').textContent).toBe('June 2025');
    expect(document.activeElement.getAttribute('aria-selected')).toBe('true');
  });

  it('reopens on the current month when no week is selected', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 3, 12, 0, 0));
    try {
      const wrapper = createWrapper();
      mountDirective(weekPickerPlugin, 'h-week-picker', wrapper, { original: 'h-week-picker' });
      const popup = document.createElement('div');
      wrapper.appendChild(popup);
      mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });

      wrapper._h_weekpicker.state.expanded = true;
      await placed();
      popup.querySelector('button[aria-label="previous month"]').click();
      expect(popup.querySelector('h2').textContent).toBe('July 2026');
      wrapper._h_weekpicker.state.expanded = false;
      wrapper._h_weekpicker.state.expanded = true;
      await placed();

      expect(popup.querySelector('h2').textContent).toBe('August 2026');
      expect(document.activeElement.getAttribute('aria-current')).toBe('date');
    } finally {
      vi.useRealTimers();
    }
  });

  it('cleanup removes the keyboard and click listeners', () => {
    const { wrapper, popup, getHandler } = createPopupSetup();
    withModel(popup);
    const { ctx } = mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    for (const [fn] of ctx.cleanup.mock.calls) fn();

    wrapper._h_weekpicker.state.expanded = true;
    popup.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(wrapper._h_weekpicker.state.expanded).toBe(true);

    bodyRows(popup)[0].click();
    expect(popup._x_model.value).toBe('');
    expect(wrapper._h_weekpicker.input.removeEventListener).toHaveBeenCalledWith('change', getHandler());
  });

  it('clicking the selected week again deselects it and clears the value', () => {
    const { wrapper, popup, input } = createPopupSetup();
    withModel(popup);
    wrapper._h_weekpicker.state.expanded = true;
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    const row = bodyRows(popup)[2];

    row.click();
    expect(popup._x_model.value).toBe(`${row.dataset.year}-W${row.dataset.week.padStart(2, '0')}`);
    expect(row.getAttribute('aria-selected')).toBe('true');

    wrapper._h_weekpicker.state.expanded = true;
    row.click();
    expect(popup._x_model.value).toBe('');
    expect(input.value).toBe('');
    expect(row.getAttribute('aria-selected')).not.toBe('true');
    expect(wrapper._h_weekpicker.state.expanded).toBe(false);
    expect(input.setCustomValidity).toHaveBeenLastCalledWith('');
  });

  it('Enter on the selected week deselects it', () => {
    const { popup } = createPopupSetup();
    withModel(popup);
    mountDirective(weekPickerPlugin, 'h-week-picker-popup', popup, { original: 'h-week-picker-popup' });
    const row = bodyRows(popup)[2];

    row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(popup._x_model.value).toBe(`${row.dataset.year}-W${row.dataset.week.padStart(2, '0')}`);
    row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(popup._x_model.value).toBe('');
  });
});
