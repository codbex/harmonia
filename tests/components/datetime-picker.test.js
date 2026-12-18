import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@floating-ui/dom', () => ({
  computePosition: vi.fn().mockResolvedValue({ x: 0, y: 0, placement: 'bottom' }),
  autoUpdate: vi.fn().mockReturnValue(() => {}),
  flip: vi.fn(),
  offset: vi.fn(),
  shift: vi.fn(),
  size: vi.fn(),
}));

import datetimePlugin from '../../src/components/datetime-picker.js';
import { cleanupMounted, collectForm, createMockAlpine, mountDirective } from '../test-utils.js';

// A change of `<html lang>` then reaches only the directives of the test that makes it.
afterEach(cleanupMounted);

function createWrapperEl() {
  const el = document.createElement('div');
  const input = document.createElement('input');
  el.appendChild(input);
  document.body.appendChild(el);
  return el;
}

const pad = (n) => (n < 10 ? `0${n}` : `${n}`);

describe('h-datetime-picker', () => {
  it('registers all three directives', () => {
    const el = createWrapperEl();
    const { alpine } = mountDirective(datetimePlugin, 'h-datetime-picker', el, { original: 'h-datetime-picker' });
    expect(alpine._directives['h-datetime-picker']).toBeDefined();
    expect(alpine._directives['h-datetime-picker-trigger']).toBeDefined();
    expect(alpine._directives['h-datetime-picker-popup']).toBeDefined();
  });

  it('sets data-slot="datetime-picker" and base classes', () => {
    const el = createWrapperEl();
    mountDirective(datetimePlugin, 'h-datetime-picker', el, { original: 'h-datetime-picker' });
    expect(el.getAttribute('data-slot')).toBe('datetime-picker');
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
  });

  it('lays out left to right even on a right-to-left page', () => {
    const el = createWrapperEl();
    el.setAttribute('dir', 'rtl');
    mountDirective(datetimePlugin, 'h-datetime-picker', el, { original: 'h-datetime-picker' });
    expect(el.getAttribute('dir')).toBe('ltr');
  });

  it('sets data-slot="cell-input-datetime" with table modifier', () => {
    const el = createWrapperEl();
    mountDirective(datetimePlugin, 'h-datetime-picker', el, { original: 'h-datetime-picker', modifiers: ['table'] });
    expect(el.getAttribute('data-slot')).toBe('cell-input-datetime');
  });

  it('lets the input shrink in table mode but not by default', () => {
    const plain = createWrapperEl();
    mountDirective(datetimePlugin, 'h-datetime-picker', plain, { original: 'h-datetime-picker' });
    expect(plain.querySelector('input').classList.contains('min-w-0')).toBe(false);

    const table = createWrapperEl();
    mountDirective(datetimePlugin, 'h-datetime-picker', table, { original: 'h-datetime-picker', modifiers: ['table'] });
    expect(table.querySelector('input').classList.contains('min-w-0')).toBe(true);
  });

  it('gates the input-to-trigger divider on the table having horizontal borders', () => {
    const plain = createWrapperEl();
    mountDirective(datetimePlugin, 'h-datetime-picker', plain, { original: 'h-datetime-picker' });
    expect(plain.querySelector('input').classList.contains('border-r')).toBe(true);

    const table = createWrapperEl();
    mountDirective(datetimePlugin, 'h-datetime-picker', table, { original: 'h-datetime-picker', modifiers: ['table'] });
    const input = table.querySelector('input');
    expect(input.classList.contains('border-r')).toBe(false);
    expect(input.classList.contains('[table[data-borders=rows]_&]:border-r')).toBe(true);
    expect(input.classList.contains('[table[data-borders=both]_&]:border-r')).toBe(true);
  });

  it('throws if no input child found', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    expect(() => mountDirective(datetimePlugin, 'h-datetime-picker', el, { original: 'h-datetime-picker' })).toThrow();
  });

  it('assigns an id to the input if missing', () => {
    const el = createWrapperEl();
    mountDirective(datetimePlugin, 'h-datetime-picker', el, { original: 'h-datetime-picker' });
    expect(el._h_datetimepicker.input.hasAttribute('id')).toBe(true);
  });

  it('calls cleanup', () => {
    const el = createWrapperEl();
    const { ctx } = mountDirective(datetimePlugin, 'h-datetime-picker', el, { original: 'h-datetime-picker' });
    expect(ctx.cleanup).toHaveBeenCalled();
  });
});

describe('h-datetime-picker-trigger', () => {
  let wrapperEl, triggerEl;

  beforeEach(() => {
    wrapperEl = document.createElement('div');
    wrapperEl._h_datetimepicker = { state: { expanded: false }, controls: 'dtp-1', inTable: false };
    triggerEl = document.createElement('button');
    triggerEl.setAttribute('aria-label', 'Choose date and time');
    wrapperEl.appendChild(triggerEl);
    document.body.appendChild(wrapperEl);
  });

  it('sets aria-haspopup="dialog", aria-controls and data-slot', () => {
    mountDirective(datetimePlugin, 'h-datetime-picker-trigger', triggerEl, { original: 'h-datetime-picker-trigger' });
    expect(triggerEl.getAttribute('aria-haspopup')).toBe('dialog');
    expect(triggerEl.getAttribute('aria-controls')).toBe('dtp-1');
    expect(triggerEl.getAttribute('data-slot')).toBe('datetime-picker-trigger');
  });

  it('throws if not a button', () => {
    const div = document.createElement('div');
    div.setAttribute('aria-label', 'x');
    wrapperEl.appendChild(div);
    expect(() => mountDirective(datetimePlugin, 'h-datetime-picker-trigger', div, { original: 'h-datetime-picker-trigger' })).toThrow();
  });

  it('keeps an id written on the trigger, and gives it one back when a bound id is removed', async () => {
    triggerEl.setAttribute('id', 'own');
    mountDirective(datetimePlugin, 'h-datetime-picker-trigger', triggerEl, { original: 'h-datetime-picker-trigger' });
    expect(triggerEl.id).toBe('own');
    triggerEl.removeAttribute('id');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(triggerEl.id).not.toBe('');
  });

  it('readonly input: a click does not open the popover and the trigger is aria-disabled', () => {
    const input = document.createElement('input');
    input.setAttribute('readonly', '');
    wrapperEl.insertBefore(input, triggerEl);
    wrapperEl._h_datetimepicker.input = input;
    mountDirective(datetimePlugin, 'h-datetime-picker-trigger', triggerEl, { original: 'h-datetime-picker-trigger' });

    expect(triggerEl.getAttribute('aria-disabled')).toBe('true');

    triggerEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(wrapperEl._h_datetimepicker.state.expanded).toBe(false);
  });

  it('a click inside the picker keeps the popover open; an outside click closes it', () => {
    const inside = document.createElement('div');
    wrapperEl.appendChild(inside);
    mountDirective(datetimePlugin, 'h-datetime-picker-trigger', triggerEl, { original: 'h-datetime-picker-trigger' });

    triggerEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(wrapperEl._h_datetimepicker.state.expanded).toBe(true);

    inside.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(wrapperEl._h_datetimepicker.state.expanded).toBe(true);

    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(wrapperEl._h_datetimepicker.state.expanded).toBe(false);
  });
});

describe('h-datetime-picker-popup', () => {
  // `config` may be a function, and `scope` a mock reactive object holding the model in `dt`, so a test can change either after mounting.
  // `form` is a form to put the picker in. `prefix` stands for the one a page sets with `Alpine.prefix()`.
  function createPopup({ config = {}, model, attrs = {}, scope, form, modelAttribute = 'x-model', prefix } = {}) {
    const wrapper = document.createElement('div');
    const input = document.createElement('input');
    wrapper.appendChild(input);
    const changeEvents = [];
    wrapper.addEventListener('change', (event) => changeEvents.push(event));
    wrapper._h_datetimepicker = { state: { expanded: false }, input, controls: 'c1' };
    const popupEl = document.createElement('div');
    popupEl.setAttribute(modelAttribute, 'dt');
    Object.entries(attrs).forEach(([k, v]) => popupEl.setAttribute(k, v));
    wrapper.appendChild(popupEl);
    (form ?? document.body).appendChild(wrapper);

    let modelValue = model;
    const getValue = () => (scope ? scope.dt : modelValue);
    const setValue = (v) => (scope ? (scope.dt = v) : (modelValue = v));
    if (model !== undefined || scope) {
      Object.defineProperty(popupEl, '_x_model', {
        value: { get: getValue, set: setValue },
        configurable: true,
      });
    }

    const { ctx } = mountDirective(
      datetimePlugin,
      'h-datetime-picker-popup',
      popupEl,
      { original: 'h-datetime-picker-popup', expression: 'config' },
      { evaluateLater: (expr) => (cb) => cb(expr === 'dt' ? getValue() : typeof config === 'function' ? config() : config) },
      { prefix }
    );

    const seg = (type) => popupEl.querySelector(`[role="spinbutton"][data-part="${type}"]`);
    const disp = (type) => {
      const s = seg(type);
      return s.tagName === 'INPUT' ? s.value : s.textContent;
    };
    const dayCell = (d) => popupEl.querySelector(`td[data-day="${d}"]`);
    const key = (target, k) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    const type = (target, digits) => {
      for (const ch of digits) {
        target.dispatchEvent(new InputEvent('beforeinput', { data: ch, inputType: 'insertText', bubbles: true, cancelable: true }));
      }
    };
    return { wrapper, popupEl, input, seg, disp, dayCell, key, type, ctx, changeEvents, getModel: getValue };
  }

  it('sets data-slot="datetime-picker-calendar"', () => {
    const { popupEl } = createPopup();
    expect(popupEl.getAttribute('data-slot')).toBe('datetime-picker-calendar');
  });

  // A form gets the date and time as the model holds them, not the text the input shows.
  it('sends its model value in a form', () => {
    const form = document.body.appendChild(document.createElement('form'));
    const { input } = createPopup({ model: '2025-06-25T14:30', form });
    input.name = 'when';
    expect(input.value).not.toBe('2025-06-25T14:30');
    expect(collectForm(form)).toEqual([['when', '2025-06-25T14:30']]);
  });

  // The input already shows the day, and the model is still empty.
  it('sends nothing in a form until a date and a complete time are chosen', () => {
    const form = document.body.appendChild(document.createElement('form'));
    const { input, dayCell, getModel } = createPopup({ model: '', form });
    input.name = 'when';
    dayCell(12).click();
    expect(input.value).not.toBe('');
    expect(getModel()).toBe('');
    expect(collectForm(form)).toEqual([['when', '']]);
  });

  // A popup without x-model, whose input holds `text` when the popup starts.
  function createPlainPopup(text, config = { locale: 'en-US' }, form) {
    const wrapper = document.createElement('div');
    const input = document.createElement('input');
    input.value = text;
    const changeEvents = [];
    wrapper.addEventListener('change', (event) => changeEvents.push(event));
    wrapper._h_datetimepicker = { state: { expanded: false }, input, controls: 'c1' };
    const popupEl = document.createElement('div');
    wrapper.append(input, popupEl);
    (form ?? document.body).appendChild(wrapper);
    mountDirective(datetimePlugin, 'h-datetime-picker-popup', popupEl, { original: 'h-datetime-picker-popup', expression: 'config' }, { evaluateLater: () => (cb) => cb(config) });
    const selectedDay = () => popupEl.querySelector('td[aria-selected="true"]')?.dataset.day;
    return { popupEl, input, changeEvents, selectedDay, dayCell: (d) => popupEl.querySelector(`td[data-day="${d}"]`) };
  }

  // Without x-model the input is the only place the value is kept. A `value` attribute holds the model format.
  it('reads the model format its input holds at the start', () => {
    const form = document.body.appendChild(document.createElement('form'));
    const { input, changeEvents, selectedDay } = createPlainPopup('2025-06-25T14:30', undefined, form);
    input.name = 'when';
    expect(selectedDay()).toBe('25');
    expect(input.value).toBe('6/25/2025 14:30');
    expect(collectForm(form)).toEqual([['when', '2025-06-25T14:30']]);
    expect(changeEvents).toHaveLength(0);
  });

  // A browser that restores the fields of a page after a reload writes back the text the picker showed.
  it('reads its own text back at the start, on either clock', () => {
    for (const [text, config, value] of [
      ['6/25/2025 14:30', { locale: 'en-US' }, '2025-06-25T14:30'],
      ['6/25/2025 14:30:05', { locale: 'en-US', seconds: true }, '2025-06-25T14:30:05'],
      ['6/25/2025 02:30 PM', { locale: 'en-US', is12Hour: true }, '2025-06-25T14:30'],
      // A day period written before the time, with a space of its own.
      [
        `2025/6/25 ${new Intl.DateTimeFormat('ja-JP', { hour: 'numeric', hour12: true }).formatToParts(new Date(2025, 5, 25, 14)).find((part) => part.type === 'dayPeriod').value} 02:30`,
        { locale: 'ja-JP', is12Hour: true },
        '2025-06-25T14:30',
      ],
    ]) {
      const form = document.body.appendChild(document.createElement('form'));
      const { input, selectedDay } = createPlainPopup(text, config, form);
      input.name = 'when';
      expect(selectedDay(), text).toBe('25');
      expect(input.value, text).toBe(text);
      expect(collectForm(form), text).toEqual([['when', value]]);
    }
  });

  // The input cannot be typed into, so text the picker cannot read is not left in it.
  it('clears text at the start that it cannot read', () => {
    const { input, selectedDay } = createPlainPopup('sometime soon');
    expect(input.value).toBe('');
    expect(selectedDay()).toBeUndefined();
  });

  // A reset writes the input's default value over the text shown and fires no change.
  it('takes the default value of its input after a form reset', () => {
    vi.useFakeTimers();
    try {
      const form = document.body.appendChild(document.createElement('form'));
      const { popupEl, input, getModel, changeEvents } = createPopup({ model: '2025-06-25T14:30', form });

      // A dispatched reset changes no field here, so the input is emptied by hand, as a browser does before the picker reads it.
      input.value = '';
      form.dispatchEvent(new Event('reset'));
      vi.runAllTimers();

      expect(getModel()).toBe('');
      expect(input.value).toBe('');
      expect(popupEl.querySelector('td[aria-selected="true"]')).toBeNull();
      expect(changeEvents).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  // A day picked without a time is no value yet, but the input shows it, and a reset takes it away too.
  it('a form reset clears a day picked without a time', () => {
    vi.useFakeTimers();
    try {
      const form = document.body.appendChild(document.createElement('form'));
      const { input, dayCell, selectedDay } = createPlainPopup('', undefined, form);
      dayCell(12).click();
      expect(input.value).not.toBe('');

      input.value = '';
      form.dispatchEvent(new Event('reset'));
      vi.runAllTimers();

      expect(input.value).toBe('');
      expect(selectedDay()).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it('carries the id the trigger names in aria-controls', () => {
    const el = createWrapperEl();
    mountDirective(datetimePlugin, 'h-datetime-picker', el, { original: 'h-datetime-picker' });
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose date and time');
    const popup = document.createElement('div');
    el.append(trigger, popup);
    mountDirective(datetimePlugin, 'h-datetime-picker-trigger', trigger, { original: 'h-datetime-picker-trigger' });
    mountDirective(datetimePlugin, 'h-datetime-picker-popup', popup, { original: 'h-datetime-picker-popup' });
    expect(document.getElementById(trigger.getAttribute('aria-controls'))).toBe(popup);
  });

  it('keeps an id written on the popup, and the trigger names it', () => {
    const el = createWrapperEl();
    mountDirective(datetimePlugin, 'h-datetime-picker', el, { original: 'h-datetime-picker' });
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose date and time');
    const popup = document.createElement('div');
    popup.setAttribute('id', 'own');
    el.append(trigger, popup);
    mountDirective(datetimePlugin, 'h-datetime-picker-trigger', trigger, { original: 'h-datetime-picker-trigger' });
    mountDirective(datetimePlugin, 'h-datetime-picker-popup', popup, { original: 'h-datetime-picker-popup' });
    expect(popup.getAttribute('id')).toBe('own');
    expect(trigger.getAttribute('aria-controls')).toBe('own');
  });

  it('is named after its trigger while it is open', () => {
    const el = createWrapperEl();
    mountDirective(datetimePlugin, 'h-datetime-picker', el, { original: 'h-datetime-picker' });
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-label', 'Choose date and time');
    const popup = document.createElement('div');
    el.append(trigger, popup);
    mountDirective(datetimePlugin, 'h-datetime-picker-trigger', trigger, { original: 'h-datetime-picker-trigger' });
    mountDirective(datetimePlugin, 'h-datetime-picker-popup', popup, { original: 'h-datetime-picker-popup' });
    el._h_datetimepicker.state.expanded = true;
    expect(document.getElementById(popup.getAttribute('aria-labelledby'))).toBe(trigger);
  });

  it('forwards data-aria-* labels onto the calendar nav buttons', () => {
    const { popupEl } = createPopup({
      attrs: {
        'data-aria-prev-year': 'Go back a year',
        'data-aria-prev-month': 'Go back a month',
        'data-aria-next-month': 'Go forward a month',
        'data-aria-next-year': 'Go forward a year',
      },
    });
    const labels = Array.from(popupEl.querySelectorAll('button')).map((b) => b.getAttribute('aria-label'));
    expect(labels).toEqual(expect.arrayContaining(['Go back a year', 'Go back a month', 'Go forward a month', 'Go forward a year']));
  });

  it('falls back to default English calendar nav labels when none are set', () => {
    const { popupEl } = createPopup();
    const labels = Array.from(popupEl.querySelectorAll('button')).map((b) => b.getAttribute('aria-label'));
    expect(labels).toEqual(expect.arrayContaining(['previous year', 'previous month', 'next month', 'next year']));
  });

  it('forwards the data-aria-choose-* labels onto the calendar view toggles', () => {
    const { popupEl } = createPopup({ attrs: { 'data-aria-choose-month': 'pick a month', 'data-aria-choose-year': 'pick a year' } });
    const labels = Array.from(popupEl.querySelectorAll('button[aria-pressed]')).map((b) => b.getAttribute('aria-label'));
    expect(labels).toHaveLength(2);
    expect(labels.some((l) => l.endsWith(', pick a month'))).toBe(true);
    expect(labels.some((l) => l.endsWith(', pick a year'))).toBe(true);
  });

  it('writes the date and time again when <html lang> changes, unless a locale is configured, until cleanup', async () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    document.documentElement.setAttribute('lang', 'en-US');
    try {
      const { input, popupEl, ctx } = createPopup({ config: {}, model: '2025-06-25T14:30' });
      const { input: clock } = createPopup({ config: { is12Hour: true }, model: '2025-06-25T14:30' });
      const { input: pinned, popupEl: pinnedPopup } = createPopup({ config: { locale: 'en-US' }, model: '2025-06-25T14:30' });
      // A configuration applied again builds the time segments anew.
      const pinnedHour = pinnedPopup.querySelector('[data-part="hour"]');
      expect(input.value).toBe('6/25/2025 14:30');
      expect(clock.value).toBe('6/25/2025 02:30 PM');
      expect(popupEl.textContent).toContain('June');

      document.documentElement.setAttribute('lang', 'de-DE');
      await flush();
      expect(input.value).toBe('25.6.2025 14:30');
      expect(popupEl.textContent).toContain('Juni');
      expect(pinned.value).toBe('6/25/2025 14:30');
      expect(pinnedPopup.querySelector('[data-part="hour"]')).toBe(pinnedHour);

      document.documentElement.setAttribute('lang', 'ja-JP');
      await flush();
      expect(clock.value).toBe('2025/6/25 午後 02:30');

      ctx.cleanup.mock.calls.forEach(([fn]) => fn());
      document.documentElement.setAttribute('lang', 'en-US');
      await flush();
      expect(input.value).toBe('2025/6/25 14:30');
    } finally {
      document.documentElement.removeAttribute('lang');
    }
  });

  it('follows a later change of its labels and of the calendar nav labels, until cleanup', async () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    const { popupEl, seg, ctx } = createPopup({ config: { is12Hour: true, seconds: true } });
    const group = popupEl.querySelector('[role="group"]');
    const now = [...popupEl.querySelectorAll('button')].find((b) => b.textContent === 'Now');
    const bg = {
      'data-label-time': 'Час',
      'data-label-now': 'Сега',
      'data-label-meridiem': 'Част от деня',
      'data-label-hours': 'Часове',
      'data-label-minutes': 'Минути',
      'data-label-seconds': 'Секунди',
      'data-label-empty': 'празно',
      'data-aria-prev-month': 'предишен месец',
    };
    for (const [name, value] of Object.entries(bg)) popupEl.setAttribute(name, value);
    await flush();
    // One more turn for the calendar, which hears the forwarded attribute after the picker does.
    await flush();
    expect(group.getAttribute('aria-label')).toBe('Час');
    expect(now.textContent).toBe('Сега');
    expect(['period', 'hour', 'minute', 'second'].map((type) => seg(type).getAttribute('aria-label'))).toEqual(['Част от деня', 'Часове', 'Минути', 'Секунди']);
    expect(seg('hour').getAttribute('aria-valuetext')).toBe('празно');
    expect(popupEl.querySelector('button[aria-label="предишен месец"]')).not.toBeNull();

    popupEl.removeAttribute('data-label-time');
    await flush();
    expect(group.getAttribute('aria-label')).toBe('Time');

    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    popupEl.setAttribute('data-label-now', 'Now');
    await flush();
    expect(now.textContent).toBe('Сега');
  });

  it('keeps the time editor as the only group in the popup', () => {
    const { popupEl } = createPopup();
    expect(popupEl.querySelectorAll('[role="group"]').length).toBe(1);
  });

  it('builds a calendar and a time group with hour and minute spinbuttons', () => {
    const { popupEl, seg } = createPopup();
    expect(popupEl.querySelector('table')).toBeTruthy();
    expect(popupEl.querySelector('[role="group"]')).toBeTruthy();
    expect(seg('hour')).toBeTruthy();
    expect(seg('minute')).toBeTruthy();
    expect(seg('second')).toBeNull();
    expect(seg('period')).toBeNull();
  });

  it('adds a seconds segment when configured', () => {
    const { seg } = createPopup({ config: { seconds: true } });
    expect(seg('second')).toBeTruthy();
  });

  it('adds a period segment in 12-hour mode', () => {
    const { seg } = createPopup({ config: { is12Hour: true } });
    expect(seg('period')).toBeTruthy();
  });

  it('ArrowUp/Down on a segment changes and wraps the value', () => {
    const { seg, key, disp } = createPopup();
    const hour = seg('hour');
    key(hour, 'ArrowUp');
    expect(disp('hour')).toBe('00');
    expect(hour.getAttribute('aria-valuenow')).toBe('0');
    key(hour, 'ArrowDown');
    expect(disp('hour')).toBe('23');
    expect(hour.getAttribute('aria-valuenow')).toBe('23');
  });

  it('exposes numeric segments as inputs with inputmode="numeric" for the mobile keyboard', () => {
    const { seg } = createPopup();
    expect(seg('hour').tagName).toBe('INPUT');
    expect(seg('hour').getAttribute('inputmode')).toBe('numeric');
    expect(seg('minute').getAttribute('inputmode')).toBe('numeric');
  });

  it('accepts typed digits and auto-advances when the segment is full', () => {
    const { seg, disp, type } = createPopup();
    type(seg('hour'), '1'); // could still take a second digit
    expect(disp('hour')).toBe('01');
    type(seg('hour'), '4'); // 14 -> complete
    expect(disp('hour')).toBe('14');
    type(seg('minute'), '3'); // 3x > 59 -> commits and advances
    expect(disp('minute')).toBe('03');
  });

  it('restarts typing when the running value would exceed the maximum', () => {
    const { seg, disp, type } = createPopup();
    // minute: typing 7 cannot be a tens digit (>59), so it commits as 07
    type(seg('minute'), '7');
    expect(disp('minute')).toBe('07');
  });

  it('seeds the segments and main input from an ISO model', () => {
    const now = new Date();
    const iso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-15T14:30`;
    const { disp, input } = createPopup({ model: iso });
    expect(disp('hour')).toBe('14');
    expect(disp('minute')).toBe('30');
    expect(input.value).toContain('14:30');
  });

  it('infers a seconds segment from a model value carrying seconds', () => {
    const now = new Date();
    const iso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-15T14:30:05`;
    const { seg, disp } = createPopup({ model: iso });
    expect(seg('second')).toBeTruthy();
    expect(disp('second')).toBe('05');
  });

  it('writes a model from typed digits plus a picked day', () => {
    const now = new Date();
    const { seg, type, dayCell, getModel } = createPopup({ model: '' });
    type(seg('hour'), '14');
    type(seg('minute'), '30');
    dayCell(20).click();
    expect(getModel()).toBe(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-20T14:30`);
  });

  it('writes a YYYY-MM-DDTHH:mm model only once both date and time are set', () => {
    const now = new Date();
    const { seg, dayCell, key, getModel } = createPopup({ model: '' });
    // time only -> no date yet -> model empty
    key(seg('hour'), 'ArrowUp');
    key(seg('minute'), 'ArrowUp');
    expect(getModel()).toBe('');
    // pick a day -> now complete
    dayCell(15).click();
    expect(getModel()).toBe(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-15T00:00`);
  });

  it('dispatches a bubbling change event once user interaction completes the value', () => {
    const { seg, key, dayCell, changeEvents } = createPopup({ model: '' });
    // time only -> value still incomplete -> no event
    key(seg('hour'), 'ArrowUp');
    key(seg('minute'), 'ArrowUp');
    expect(changeEvents.length).toBe(0);
    // picking a day completes the value -> one bubbling change on the input
    dayCell(15).click();
    expect(changeEvents.length).toBe(1);
    expect(changeEvents[0].type).toBe('change');
    expect(changeEvents[0].bubbles).toBe(true);
    // adjusting a segment now changes the complete value -> another event
    key(seg('hour'), 'ArrowUp');
    expect(changeEvents.length).toBe(2);
  });

  it('does not dispatch a change event for a programmatic model update', () => {
    const now = new Date();
    const iso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-15T14:30`;
    const { changeEvents } = createPopup({ model: iso });
    expect(changeEvents.length).toBe(0);
  });

  it('writes a 24-hour model from 12-hour segments', () => {
    const now = new Date();
    const { seg, dayCell, key, getModel } = createPopup({ config: { is12Hour: true }, model: '' });
    key(seg('hour'), 'ArrowUp'); // 01
    key(seg('minute'), 'ArrowUp'); // 00
    key(seg('period'), 'ArrowUp'); // AM
    key(seg('period'), 'ArrowUp'); // PM -> 13:00
    dayCell(10).click();
    expect(getModel()).toBe(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-10T13:00`);
  });

  it('announces a segment without a value with data-label-empty, "empty" by default', () => {
    const english = createPopup({ config: { is12Hour: true } });
    const translated = createPopup({ config: { is12Hour: true }, attrs: { 'data-label-empty': 'празно' } });
    for (const type of ['hour', 'minute', 'period']) {
      expect(english.seg(type).getAttribute('aria-valuetext'), type).toBe('empty');
      expect(translated.seg(type).getAttribute('aria-valuetext'), type).toBe('празно');
    }
  });

  it('writes the day period after the time where the locale does', () => {
    const now = new Date();
    const day = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-15`;
    const { seg, disp, input, key, getModel } = createPopup({ config: { locale: 'en-US', is12Hour: true }, model: `${day}T14:30` });
    expect(disp('period')).toBe('PM');
    expect(seg('period').getAttribute('aria-valuetext')).toBe('PM');
    expect(input.value.endsWith(' 02:30 PM')).toBe(true);
    key(seg('period'), 'a');
    expect(disp('period')).toBe('AM');
    expect(getModel()).toBe(`${day}T02:30`);
  });

  it('counts the hours from 0 where the locale does', () => {
    const now = new Date();
    const day = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-15`;
    const { seg, disp, input, key, getModel } = createPopup({ config: { locale: 'ja-JP', is12Hour: true }, model: `${day}T00:05` });
    expect(disp('hour')).toBe('00');
    expect(seg('hour').getAttribute('aria-valuemin')).toBe('0');
    expect(seg('hour').getAttribute('aria-valuemax')).toBe('11');
    expect(input.value.endsWith(' 午前 00:05')).toBe(true);
    key(seg('hour'), 'ArrowDown');
    expect(disp('hour')).toBe('11');
    key(seg('hour'), 'ArrowUp');
    expect(disp('hour')).toBe('00');
    expect(getModel()).toBe(`${day}T00:05`);

    const noon = createPopup({ config: { locale: 'ja-JP', is12Hour: true }, model: `${day}T12:30` });
    expect(noon.disp('hour')).toBe('00');
    expect(noon.disp('period')).toBe('午後');
    expect(noon.getModel()).toBe(`${day}T12:30`);
  });

  it('shows the value in a bound locale and clock that change', () => {
    const now = new Date();
    const scope = createMockAlpine().reactive({ locale: 'en-US', is12Hour: true });
    const { seg, input } = createPopup({
      config: () => ({ locale: scope.locale, is12Hour: scope.is12Hour }),
      model: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-15T14:30`,
    });
    expect(input.value).toBe(`${now.getMonth() + 1}/15/${now.getFullYear()} 02:30 PM`);
    scope.locale = 'ja-JP';
    expect(input.value).toBe(`${now.getFullYear()}/${now.getMonth() + 1}/15 午後 02:30`);
    scope.is12Hour = false;
    expect(input.value).toBe(`${now.getFullYear()}/${now.getMonth() + 1}/15 14:30`);
    expect(seg('hour').value).toBe('14');
    expect(seg('period')).toBeNull();
  });

  it('clears the day of a model whose date is not valid', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const now = new Date();
    const scope = createMockAlpine().reactive({ dt: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-15T14:30` });
    const { popupEl, input, getModel } = createPopup({ config: { locale: 'en-US' }, scope });
    expect(popupEl.querySelector('td[aria-selected="true"]')).not.toBeNull();
    scope.dt = '2026-02-31T15:00';
    expect(popupEl.querySelector('td[aria-selected="true"]')).toBeNull();
    expect(input.value).toBe('15:00');
    expect(getModel()).toBe('2026-02-31T15:00');
    expect(error).toHaveBeenCalledWith(expect.stringContaining('2026-02-31T15:00'));
    error.mockRestore();
  });

  it('writes the day period before the time where the locale does', () => {
    const now = new Date();
    const { seg, disp, input } = createPopup({ config: { locale: 'ja-JP', is12Hour: true }, model: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-15T14:30` });
    expect(disp('period')).toBe('午後');
    expect(seg('period').getAttribute('aria-valuetext')).toBe('午後');
    expect(input.value.endsWith(' 午後 02:30')).toBe(true);
  });

  it('places the day period segment on the side the locale writes it', () => {
    const order = (popup) => [...popup.querySelectorAll('[data-part]')].map((segment) => segment.getAttribute('data-part'));
    expect(order(createPopup({ config: { locale: 'en-US', is12Hour: true } }).popupEl)).toEqual(['hour', 'minute', 'period']);
    expect(order(createPopup({ config: { locale: 'bg-BG', is12Hour: true, seconds: true } }).popupEl)).toEqual(['hour', 'minute', 'second', 'period']);
    expect(order(createPopup({ config: { locale: 'ja-JP', is12Hour: true } }).popupEl)).toEqual(['period', 'hour', 'minute']);
  });

  it('moves between a day period segment written first and the hour with Left and Right', () => {
    const { seg, key } = createPopup({ config: { locale: 'ja-JP', is12Hour: true } });
    seg('period').focus();
    key(seg('period'), 'ArrowRight');
    expect(document.activeElement).toBe(seg('hour'));
    key(seg('hour'), 'ArrowLeft');
    expect(document.activeElement).toBe(seg('period'));
  });

  it('does not close the popover when a day is selected', () => {
    const { wrapper, dayCell } = createPopup({ model: '' });
    wrapper._h_datetimepicker.state.expanded = true;
    dayCell(12).click();
    expect(wrapper._h_datetimepicker.state.expanded).toBe(true);
  });

  it('clicking the selected day again deselects it and empties the model', () => {
    const now = new Date();
    const { wrapper, input, seg, dayCell, key, changeEvents, getModel } = createPopup({ model: '' });
    wrapper._h_datetimepicker.state.expanded = true;
    key(seg('hour'), 'ArrowUp');
    key(seg('minute'), 'ArrowUp');
    dayCell(20).click();
    expect(getModel()).toBe(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-20T00:00`);
    expect(changeEvents.length).toBe(1);

    dayCell(20).click();
    expect(getModel()).toBe('');
    expect(changeEvents.length).toBe(2);
    expect(dayCell(20).getAttribute('aria-selected')).toBe('false');
    // The popover stays open and the main input degrades to the time only.
    expect(wrapper._h_datetimepicker.state.expanded).toBe(true);
    expect(input.value).toBe('00:00');
  });

  it('Escape on a time segment closes the popover', () => {
    const { wrapper, seg, key } = createPopup({ model: '' });
    wrapper._h_datetimepicker.state.expanded = true;
    key(seg('hour'), 'Escape');
    expect(wrapper._h_datetimepicker.state.expanded).toBe(false);
  });

  // The calendar half already stops its Escape. The time half has to as well,
  // or a dialog or sheet around the picker closes with the popover.
  it('keeps an Escape on a time segment from reaching the page', () => {
    const { wrapper, seg } = createPopup({ model: '' });
    wrapper._h_datetimepicker.state.expanded = true;
    const reachedPage = vi.fn();
    document.addEventListener('keydown', reachedPage);
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    seg('hour').dispatchEvent(event);
    document.removeEventListener('keydown', reachedPage);
    expect(event.defaultPrevented).toBe(true);
    expect(reachedPage).not.toHaveBeenCalled();
  });

  it('warns and returns early when not inside a datetime-picker', () => {
    const orphan = document.createElement('div');
    document.body.appendChild(orphan);
    const consoleSpy = vi.spyOn(console, 'warn');
    mountDirective(datetimePlugin, 'h-datetime-picker-popup', orphan, { original: 'h-datetime-picker-popup', expression: '' });
    expect(consoleSpy).toHaveBeenCalled();
    expect(orphan.querySelector('table')).toBeNull();
    consoleSpy.mockRestore();
  });

  it('names the datetime picker with the prefix the page set when not inside one', () => {
    const orphan = document.createElement('div');
    document.body.appendChild(orphan);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mountDirective(datetimePlugin, 'h-datetime-picker-popup', orphan, { original: 'data-x-h-datetime-picker-popup', expression: '' }, {}, { prefix: 'data-x-' });
    expect(warn).toHaveBeenCalledWith('data-x-h-datetime-picker-popup: must be used inside an data-x-h-datetime-picker element');
    warn.mockRestore();
  });

  // A page can set another prefix with `Alpine.prefix()`, and `x-model` can carry a modifier.
  it.each([
    ['data-x-', 'data-x-model'],
    ['x-', 'x-model.fill'],
  ])('reads the model with the prefix %s from %s', (prefix, modelAttribute) => {
    const { dayCell } = createPopup({ model: '2025-06-25T14:30', modelAttribute, prefix });
    expect(dayCell(25).getAttribute('aria-selected')).toBe('true');
  });

  it('calls cleanup', () => {
    const { ctx } = createPopup();
    expect(ctx.cleanup).toHaveBeenCalled();
  });
});
