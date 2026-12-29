import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@floating-ui/dom', () => ({
  computePosition: vi.fn().mockResolvedValue({ x: 10, y: 20, placement: 'bottom' }),
  autoUpdate: vi.fn().mockReturnValue(() => {}),
  flip: vi.fn(),
  offset: vi.fn(),
  shift: vi.fn(),
  arrow: vi.fn(),
}));

vi.mock('../../src/common/input-size.js', () => ({
  sizeObserver: vi.fn().mockReturnValue({ disconnect: vi.fn() }),
}));

import { autoUpdate } from '@floating-ui/dom';
import timepickerPlugin from '../../src/components/time-picker.js';
import { collectForm, createMockAlpine, mountDirective } from '../test-utils.js';

describe('h-time-picker', () => {
  it('initializes _h_timepicker reactive state', () => {
    const el = document.createElement('div');
    mountDirective(timepickerPlugin, 'h-time-picker', el, {
      modifiers: [],
      expression: '',
    });
    expect(el._h_timepicker).toBeDefined();
    expect(el._h_timepicker.expanded).toBe(false);
    expect(el._h_timepicker.controls).toMatch(/^htpc/);
    expect(typeof el._h_timepicker.close).toBe('function');
  });

  it('initializes _h_time parts state', () => {
    const el = document.createElement('div');
    mountDirective(timepickerPlugin, 'h-time-picker', el, {
      modifiers: [],
      expression: '',
    });
    expect(el._h_time).toBeDefined();
    expect(el._h_time.parts.hour).toBeNull();
    expect(el._h_time.parts.minute).toBeNull();
    expect(el._h_time.parts.second).toBeNull();
    expect(el._h_time.parts.period).toBeNull();
  });

  it('applies base classes', () => {
    const el = document.createElement('div');
    mountDirective(timepickerPlugin, 'h-time-picker', el, {
      modifiers: [],
      expression: '',
    });
    expect(el.classList.contains('cursor-pointer')).toBe(true);
    expect(el.classList.contains('border-input')).toBe(true);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('time-picker');
  });

  it('applies table-specific classes for table modifier', () => {
    const el = document.createElement('div');
    mountDirective(timepickerPlugin, 'h-time-picker', el, {
      modifiers: ['table'],
      expression: '',
    });
    expect(el.getAttribute('data-slot')).toBe('cell-input-time');
    expect(el.classList.contains('h-10')).toBe(true);
  });

  it('sets tabindex=-1', () => {
    const el = document.createElement('div');
    mountDirective(timepickerPlugin, 'h-time-picker', el, {
      modifiers: [],
      expression: '',
    });
    expect(el.getAttribute('tabindex')).toBe('-1');
  });

  it('keeps its left-to-right layout on a right-to-left page', () => {
    const el = document.createElement('div');
    mountDirective(timepickerPlugin, 'h-time-picker', el, {
      modifiers: [],
      expression: '',
    });
    expect(el.getAttribute('dir')).toBe('ltr');
  });

  it('appends a clock icon svg', () => {
    const el = document.createElement('div');
    mountDirective(timepickerPlugin, 'h-time-picker', el, {
      modifiers: [],
      expression: '',
    });
    const svg = el.querySelector('svg');
    expect(svg).toBeTruthy();
  });

  it('calls cleanup', () => {
    const el = document.createElement('div');
    const { ctx } = mountDirective(timepickerPlugin, 'h-time-picker', el, {
      modifiers: [],
      expression: '',
    });
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  it('applies the readonly classes', () => {
    const el = document.createElement('div');
    mountDirective(timepickerPlugin, 'h-time-picker', el, {
      modifiers: [],
      expression: '',
    });
    expect(el.classList.contains('has-[input[readonly]]:bg-muted')).toBe(true);
    expect(el.classList.contains('has-[input[readonly]]:cursor-default')).toBe(true);
  });

  it('readonly input: click and Enter do not open the popover', () => {
    const el = document.createElement('div');
    const input = document.createElement('input');
    input.setAttribute('readonly', '');
    el.appendChild(input);
    document.body.appendChild(el);
    mountDirective(timepickerPlugin, 'h-time-picker', el, {
      modifiers: [],
      expression: '',
    });
    mountDirective(timepickerPlugin, 'h-time-picker-input', input, { original: 'x-h-time-picker-input' });
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(el._h_timepicker.expanded).toBe(false);
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(el._h_timepicker.expanded).toBe(false);
  });

  // Enter on a text field also submits the form around it. Here the key opens the popup, so it is cancelled.
  it('cancels the Enter that opens the popover, and leaves it to the browser on a readonly input', () => {
    const mount = (readonly) => {
      const el = document.createElement('div');
      const input = document.createElement('input');
      if (readonly) input.setAttribute('readonly', '');
      el.appendChild(input);
      document.body.appendChild(el);
      mountDirective(timepickerPlugin, 'h-time-picker', el, { modifiers: [], expression: '' });
      mountDirective(timepickerPlugin, 'h-time-picker-input', input, { original: 'x-h-time-picker-input' });
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      input.dispatchEvent(event);
      return { el, event };
    };

    const editable = mount(false);
    expect(editable.el._h_timepicker.expanded).toBe(true);
    expect(editable.event.defaultPrevented).toBe(true);

    const locked = mount(true);
    expect(locked.el._h_timepicker.expanded).toBe(false);
    expect(locked.event.defaultPrevented).toBe(false);
  });

  it('disabled input: a click does not open the popover, also when toggled after init', () => {
    const el = document.createElement('div');
    const input = document.createElement('input');
    el.appendChild(input);
    document.body.appendChild(el);
    mountDirective(timepickerPlugin, 'h-time-picker', el, {
      modifiers: [],
      expression: '',
    });
    mountDirective(timepickerPlugin, 'h-time-picker-input', input, { original: 'x-h-time-picker-input' });

    input.disabled = true;
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(el._h_timepicker.expanded).toBe(false);

    input.disabled = false;
    el.dispatchEvent(new MouseEvent('click'));
    expect(el._h_timepicker.expanded).toBe(true);
  });

  it('takes readonly and disabled from its own input, not from another input inside it', () => {
    const el = document.createElement('div');
    const other = document.createElement('input');
    other.setAttribute('readonly', '');
    const input = document.createElement('input');
    el.append(other, input);
    document.body.appendChild(el);
    mountDirective(timepickerPlugin, 'h-time-picker', el, {
      modifiers: [],
      expression: '',
    });
    mountDirective(timepickerPlugin, 'h-time-picker-input', input, { original: 'x-h-time-picker-input' });

    el.dispatchEvent(new MouseEvent('click'));
    expect(el._h_timepicker.expanded).toBe(true);
  });

  it('editable input: a click opens the popover', () => {
    const el = document.createElement('div');
    const input = document.createElement('input');
    el.appendChild(input);
    document.body.appendChild(el);
    mountDirective(timepickerPlugin, 'h-time-picker', el, {
      modifiers: [],
      expression: '',
    });
    // Non-bubbling click: the mock Alpine's nextTick is synchronous, so a
    // bubbling click would reach the just-added outside-click dismiss listener
    // and close the popover again within the same dispatch.
    el.dispatchEvent(new MouseEvent('click'));
    expect(el._h_timepicker.expanded).toBe(true);
    // The input carries aria-expanded. On the wrapper it has no role to belong to, and nothing took it back on close.
    expect(el.hasAttribute('aria-expanded')).toBe(false);
  });

  // Alpine runs a tick a task later, and the picker can be gone by then.
  it('adds no outside-click listener when it is removed before its tick runs', () => {
    const ticks = [];
    const el = document.createElement('div');
    el.appendChild(document.createElement('input'));
    document.body.appendChild(el);
    const { ctx } = mountDirective(timepickerPlugin, 'h-time-picker', el, { modifiers: [], expression: '' }, { Alpine: { ...createMockAlpine(), nextTick: (fn) => ticks.push(fn) } });
    el.dispatchEvent(new MouseEvent('click'));
    expect(el._h_timepicker.expanded).toBe(true);
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    const added = vi.spyOn(document, 'addEventListener');
    ticks.forEach((fn) => fn());
    expect(added).not.toHaveBeenCalled();
    added.mockRestore();
  });

  describe('clock', () => {
    const mountWith = (config) => {
      const el = document.createElement('div');
      mountDirective(timepickerPlugin, 'h-time-picker', el, { modifiers: [], expression: 'config' }, { evaluateLater: () => (cb) => cb(config) });
      return el;
    };

    afterEach(() => {
      document.documentElement.lang = '';
    });

    it('takes the clock of the configured locale', () => {
      expect(mountWith({ locale: 'en-US' })._h_timepicker.is12Hour).toBe(true);
      expect(mountWith({ locale: 'bg-BG' })._h_timepicker.is12Hour).toBe(false);
    });

    it('lets an explicit is12Hour decide over the locale', () => {
      expect(mountWith({ locale: 'en-US', is12Hour: false })._h_timepicker.is12Hour).toBe(false);
      expect(mountWith({ locale: 'bg-BG', is12Hour: true })._h_timepicker.is12Hour).toBe(true);
    });

    it('takes the clock of the page language without a configuration', () => {
      for (const [lang, is12Hour] of [
        ['bg-BG', false],
        ['en-US', true],
      ]) {
        document.documentElement.lang = lang;
        const el = document.createElement('div');
        mountDirective(timepickerPlugin, 'h-time-picker', el, { modifiers: [], expression: '' });
        expect(el._h_timepicker.is12Hour, lang).toBe(is12Hour);
      }
    });

    it('follows a later change of the page language, until cleanup', async () => {
      const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
      document.documentElement.lang = 'en-US';
      const el = document.createElement('div');
      const { ctx } = mountDirective(timepickerPlugin, 'h-time-picker', el, { modifiers: [], expression: '' });
      expect(el._h_timepicker.is12Hour).toBe(true);

      document.documentElement.lang = 'bg-BG';
      await flush();
      expect(el._h_timepicker.locale).toBe('bg-BG');
      expect(el._h_timepicker.is12Hour).toBe(false);

      ctx.cleanup.mock.calls.forEach(([fn]) => fn());
      document.documentElement.lang = 'en-US';
      await flush();
      expect(el._h_timepicker.is12Hour).toBe(false);
    });

    it('keeps a configured locale and an explicit is12Hour when the page language changes', async () => {
      document.documentElement.lang = 'en-US';
      const pinned = mountWith({ locale: 'en-US' });
      const clock = mountWith({ is12Hour: true });
      const free = mountWith({ seconds: true });
      document.documentElement.lang = 'bg-BG';
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(pinned._h_timepicker.locale).toBe('en-US');
      expect(pinned._h_timepicker.is12Hour).toBe(true);
      expect(clock._h_timepicker.locale).toBe('bg-BG');
      expect(clock._h_timepicker.is12Hour).toBe(true);
      expect(free._h_timepicker.locale).toBe('bg-BG');
      expect(free._h_timepicker.is12Hour).toBe(false);
    });
  });
});

describe('h-time-picker-input', () => {
  function createTimePickerInputSetup() {
    const container = document.createElement('div');
    const timepicker = document.createElement('div');
    timepicker._h_timepicker = {
      controls: 'htpc-test',
      expanded: false,
      is12Hour: false,
      periods: { am: 'AM', pm: 'PM', first: false },
      seconds: false,
      focusInput: undefined,
      close: vi.fn(),
    };
    timepicker._h_time = {
      changed: undefined,
      model: undefined,
      lastModelValue: '',
      parts: { hour: null, minute: null, second: null, period: null },
    };
    const input = document.createElement('input');
    input.type = 'text';
    timepicker.appendChild(input);
    container.appendChild(timepicker);
    document.body.appendChild(container);
    return { container, timepicker, input };
  }

  it('applies base classes', () => {
    const { input } = createTimePickerInputSetup();
    mountDirective(timepickerPlugin, 'h-time-picker-input', input, {
      original: 'x-h-time-picker-input',
    });
    expect(input.classList.contains('cursor-pointer')).toBe(true);
    expect(input.classList.contains('bg-transparent')).toBe(true);
    expect(input.classList.contains('outline-none')).toBe(true);
  });

  it("follows the popup's id in aria-controls", () => {
    const { input, timepicker } = createTimePickerInputSetup();
    timepicker._h_timepicker = createMockAlpine().reactive(timepicker._h_timepicker);
    mountDirective(timepickerPlugin, 'h-time-picker-input', input, { original: 'x-h-time-picker-input' });
    timepicker._h_timepicker.controls = 'own';
    expect(input.getAttribute('aria-controls')).toBe('own');
  });

  it('sets ARIA attributes', () => {
    const { input, timepicker } = createTimePickerInputSetup();
    mountDirective(timepickerPlugin, 'h-time-picker-input', input, {
      original: 'x-h-time-picker-input',
    });
    expect(input.getAttribute('aria-autocomplete')).toBe('none');
    expect(input.getAttribute('aria-controls')).toBe(timepicker._h_timepicker.controls);
    expect(input.getAttribute('aria-haspopup')).toBe('dialog');
    expect(input.getAttribute('type')).toBe('text');
    expect(input.getAttribute('data-slot')).toBe('time-picker-input');
  });

  it('throws if element is not an input', () => {
    const el = document.createElement('div');
    expect(() =>
      mountDirective(timepickerPlugin, 'h-time-picker-input', el, {
        original: 'x-h-time-picker-input',
      })
    ).toThrow('x-h-time-picker-input must be an input of type "text"');
  });

  it('calls cleanup', () => {
    const { input } = createTimePickerInputSetup();
    const { ctx } = mountDirective(timepickerPlugin, 'h-time-picker-input', input, {
      original: 'x-h-time-picker-input',
    });
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  it('registers on the picker and takes the registration back on cleanup', () => {
    const { input, timepicker } = createTimePickerInputSetup();
    const { ctx } = mountDirective(timepickerPlugin, 'h-time-picker-input', input, {
      original: 'x-h-time-picker-input',
    });
    expect(timepicker._h_timepicker.input).toBe(input);
    for (const [fn] of ctx.cleanup.mock.calls) fn();
    expect(timepicker._h_timepicker.input).toBeUndefined();
  });

  it('sets focusInput and changed functions on timepicker', () => {
    const { input, timepicker } = createTimePickerInputSetup();
    mountDirective(timepickerPlugin, 'h-time-picker-input', input, {
      original: 'x-h-time-picker-input',
    });
    expect(typeof timepicker._h_timepicker.focusInput).toBe('function');
    expect(typeof timepicker._h_time.changed).toBe('function');
  });

  it('dispatches a bubbling change event on the input when the time changes', () => {
    const { input, timepicker } = createTimePickerInputSetup();
    mountDirective(timepickerPlugin, 'h-time-picker-input', input, {
      original: 'x-h-time-picker-input',
    });
    const events = [];
    timepicker.addEventListener('change', (event) => events.push(event));
    timepicker._h_time.changed();
    expect(events.length).toBe(1);
    expect(events[0].type).toBe('change');
    expect(events[0].bubbles).toBe(true);
    expect(events[0].target).toBe(input);
  });

  // A cleared model must also drop the parts, or the popup reopens on the old
  // time and the next pick recombines with it.
  it('resets the selected parts when the model is cleared programmatically', () => {
    const { input, timepicker } = createTimePickerInputSetup();
    const store = createMockAlpine().reactive({ value: '10:30' });
    Object.defineProperty(input, '_x_model', {
      value: { get: () => store.value, set: (v) => (store.value = v) },
      configurable: true,
    });
    mountDirective(timepickerPlugin, 'h-time-picker-input', input, {
      original: 'x-h-time-picker-input',
    });
    expect(timepicker._h_time.parts.hour).not.toBeNull();
    expect(timepicker._h_time.parts.minute).not.toBeNull();
    const refresh = vi.fn();
    timepicker._h_time.refresh = refresh;

    store.value = '';
    expect(timepicker._h_time.parts.hour).toBeNull();
    expect(timepicker._h_time.parts.minute).toBeNull();
    expect(timepicker._h_time.parts.second).toBeNull();
    expect(timepicker._h_time.parts.period).toBeNull();
    expect(refresh).toHaveBeenCalled();
    expect(input.value).toBe('');
  });

  // A picker mounted with an empty model must pick up a later programmatic
  // write, or the popup opens with nothing selected and an hour-only pick is
  // silently dropped by updateModel's completeness check.
  it('seeds the selected parts when the model is set programmatically after an empty init', () => {
    const { input, timepicker } = createTimePickerInputSetup();
    const store = createMockAlpine().reactive({ value: '' });
    Object.defineProperty(input, '_x_model', {
      value: { get: () => store.value, set: (v) => (store.value = v) },
      configurable: true,
    });
    mountDirective(timepickerPlugin, 'h-time-picker-input', input, {
      original: 'x-h-time-picker-input',
    });
    expect(timepicker._h_time.parts.hour).toBeNull();
    const refresh = vi.fn();
    timepicker._h_time.refresh = refresh;

    store.value = '09:00';
    expect(timepicker._h_time.parts.hour).toBe('09');
    expect(timepicker._h_time.parts.minute).toBe('00');
    expect(refresh).toHaveBeenCalled();
    expect(input.value).toBe('09:00');
  });

  // Swapping the model to another record's value must replace the parts, or
  // the next pick recombines with the previous record's stale parts.
  it('re-seeds the selected parts when the model is replaced programmatically', () => {
    const { input, timepicker } = createTimePickerInputSetup();
    const store = createMockAlpine().reactive({ value: '10:00' });
    Object.defineProperty(input, '_x_model', {
      value: { get: () => store.value, set: (v) => (store.value = v) },
      configurable: true,
    });
    mountDirective(timepickerPlugin, 'h-time-picker-input', input, {
      original: 'x-h-time-picker-input',
    });
    expect(timepicker._h_time.parts.hour).toBe('10');
    expect(timepicker._h_time.parts.minute).toBe('00');

    store.value = '14:30';
    expect(timepicker._h_time.parts.hour).toBe('14');
    expect(timepicker._h_time.parts.minute).toBe('30');
    expect(input.value).toBe('14:30');
  });

  it('seeds 12-hour parts from a programmatic 24-hour model write', () => {
    const { input, timepicker } = createTimePickerInputSetup();
    timepicker._h_timepicker.is12Hour = true;
    const store = createMockAlpine().reactive({ value: '' });
    Object.defineProperty(input, '_x_model', {
      value: { get: () => store.value, set: (v) => (store.value = v) },
      configurable: true,
    });
    mountDirective(timepickerPlugin, 'h-time-picker-input', input, {
      original: 'x-h-time-picker-input',
    });

    store.value = '14:30';
    expect(timepicker._h_time.parts.hour).toBe('02');
    expect(timepicker._h_time.parts.minute).toBe('30');
    expect(timepicker._h_time.parts.period).toBe('pm');
    expect(input.value).toBe('02:30 PM');
  });

  it('auto-detects seconds from a programmatic write when unset at init', () => {
    const { input, timepicker } = createTimePickerInputSetup();
    timepicker._h_timepicker.seconds = undefined;
    const store = createMockAlpine().reactive({ value: '' });
    Object.defineProperty(input, '_x_model', {
      value: { get: () => store.value, set: (v) => (store.value = v) },
      configurable: true,
    });
    mountDirective(timepickerPlugin, 'h-time-picker-input', input, {
      original: 'x-h-time-picker-input',
    });

    store.value = '09:00:30';
    expect(timepicker._h_timepicker.seconds).toBe(true);
    expect(timepicker._h_time.parts.second).toBe('30');
    expect(input.value).toBe('09:00:30');
  });

  // The seconds are taken from the value before it is shown, or a 12-hour clock,
  // which writes the time itself, shows the first value with seconds without them.
  it('shows the seconds of a value that arrives after load on a 12-hour clock', () => {
    const { input, timepicker } = createTimePickerInputSetup();
    timepicker._h_timepicker.seconds = undefined;
    timepicker._h_timepicker.is12Hour = true;
    const store = createMockAlpine().reactive({ value: '' });
    Object.defineProperty(input, '_x_model', {
      value: { get: () => store.value, set: (v) => (store.value = v) },
      configurable: true,
    });
    mountDirective(timepickerPlugin, 'h-time-picker-input', input, {
      original: 'x-h-time-picker-input',
    });

    store.value = '13:33:20';
    expect(input.value).toBe('01:33:20 PM');
  });
});

describe('h-time-picker-popup', () => {
  function createTimepickerPopupSetup() {
    const container = document.createElement('div');
    const timepicker = document.createElement('div');
    timepicker._h_timepicker = {
      controls: 'htpc-test',
      expanded: false,
      is12Hour: false,
      seconds: false,
      close: vi.fn(),
    };
    timepicker._h_time = {
      changed: vi.fn(),
      model: { get: vi.fn().mockReturnValue(''), set: vi.fn() },
      lastModelValue: '',
      parts: { hour: null, minute: null, second: null, period: null },
    };
    const popup = document.createElement('div');
    timepicker.appendChild(popup);
    container.appendChild(timepicker);
    document.body.appendChild(container);
    return { container, timepicker, popup };
  }

  it('throws a descriptive error outside a time picker', () => {
    const popup = document.body.appendChild(document.createElement('div'));
    expect(() => mountDirective(timepickerPlugin, 'h-time-picker-popup', popup, { original: 'x-h-time-picker-popup' })).toThrow('x-h-time-picker-popup must be inside a time-picker element');
  });

  it('applies base classes', () => {
    const { popup } = createTimepickerPopupSetup();
    mountDirective(timepickerPlugin, 'h-time-picker-popup', popup, {});
    expect(popup.classList.contains('overflow-hidden')).toBe(true);
    expect(popup.classList.contains('border')).toBe(true);
    expect(popup.classList.contains('rounded-control')).toBe(true);
    expect(popup.classList.contains('absolute')).toBe(true);
    expect(popup.classList.contains('bg-popover')).toBe(true);
    expect(popup.classList.contains('hidden')).toBe(true);
  });

  it('keeps an id written on the popup, and follows a bound one that changes', async () => {
    const { popup, timepicker } = createTimepickerPopupSetup();
    popup.setAttribute('id', 'own');
    mountDirective(timepickerPlugin, 'h-time-picker-popup', popup, {});
    expect(popup.getAttribute('id')).toBe('own');
    expect(timepicker._h_timepicker.controls).toBe('own');
    popup.setAttribute('id', 'bound');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(timepicker._h_timepicker.controls).toBe('bound');
  });

  it('follows a later change of its labels, until cleanup', async () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    const { popup } = createTimepickerPopupSetup();
    const { ctx } = mountDirective(timepickerPlugin, 'h-time-picker-popup', popup, {});
    const list = (type) => popup.querySelector(`[data-type="${type}"]`);
    const button = (action) => popup.querySelector(`button[data-action="${action}"]`);
    expect(list('hours').getAttribute('aria-label')).toBe('Select hour');
    expect(button('time').innerText).toBe('Now');
    const bg = {
      'data-label-hours': 'Изберете час',
      'data-label-minutes': 'Изберете минута',
      'data-label-seconds': 'Изберете секунда',
      'data-label-meridiem': 'Изберете част от деня',
      'data-label-now': 'Сега',
      'data-label-ok': 'Добре',
    };
    for (const [name, value] of Object.entries(bg)) popup.setAttribute(name, value);
    await flush();
    expect(['hours', 'minutes', 'seconds', 'period'].map((type) => list(type).getAttribute('aria-label'))).toEqual(['Изберете час', 'Изберете минута', 'Изберете секунда', 'Изберете част от деня']);
    expect(button('time').innerText).toBe('Сега');
    expect(button('close').innerText).toBe('Добре');
    popup.removeAttribute('data-label-ok');
    await flush();
    expect(button('close').innerText).toBe('OK');
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    popup.setAttribute('data-label-now', 'Now');
    await flush();
    expect(button('time').innerText).toBe('Сега');
  });

  it('sets role, aria-modal, tabindex, data-slot, and id attributes', () => {
    const { popup, timepicker } = createTimepickerPopupSetup();
    mountDirective(timepickerPlugin, 'h-time-picker-popup', popup, {});
    expect(popup.getAttribute('role')).toBe('dialog');
    expect(popup.getAttribute('aria-modal')).toBe('true');
    expect(popup.getAttribute('tabindex')).toBe('-1');
    expect(popup.getAttribute('data-slot')).toBe('time-picker-popup');
    expect(popup.getAttribute('id')).toBe(timepicker._h_timepicker.controls);
    // The name is written when the popup opens.
    expect(popup.hasAttribute('aria-labelledby')).toBe(false);
    expect(popup.hasAttribute('aria-label')).toBe(false);
  });

  it('creates hours, minutes, seconds, period lists', () => {
    const { popup } = createTimepickerPopupSetup();
    mountDirective(timepickerPlugin, 'h-time-picker-popup', popup, {});
    const hoursList = popup.querySelector('[data-type="hours"]');
    const minutesList = popup.querySelector('[data-type="minutes"]');
    const secondsList = popup.querySelector('[data-type="seconds"]');
    const periodList = popup.querySelector('[data-type="period"]');
    expect(hoursList).toBeTruthy();
    expect(minutesList).toBeTruthy();
    expect(secondsList).toBeTruthy();
    expect(periodList).toBeTruthy();
  });

  it('creates 24 hour options and 60 minute options', () => {
    const { popup } = createTimepickerPopupSetup();
    mountDirective(timepickerPlugin, 'h-time-picker-popup', popup, {});
    const hours = popup.querySelectorAll('[data-type="hours"] [role="option"]');
    const minutes = popup.querySelectorAll('[data-type="minutes"] [role="option"]');
    expect(hours.length).toBe(24);
    expect(minutes.length).toBe(60);
  });

  it('calls cleanup', () => {
    const { popup } = createTimepickerPopupSetup();
    const { ctx } = mountDirective(timepickerPlugin, 'h-time-picker-popup', popup, {});
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  it('exposes a refresh hook that re-renders the lists from the parts', () => {
    const { timepicker, popup } = createTimepickerPopupSetup();
    mountDirective(timepickerPlugin, 'h-time-picker-popup', popup, {});
    expect(typeof timepicker._h_time.refresh).toBe('function');
    const okButton = popup.querySelector('button[data-action="close"]');

    timepicker._h_time.parts.hour = '10';
    timepicker._h_time.parts.minute = '30';
    timepicker._h_time.refresh();
    expect(popup.querySelectorAll('[aria-selected="true"]').length).toBe(2);
    expect(okButton.disabled).toBe(false);

    // The cleared-model state: no selection left and OK disabled again.
    timepicker._h_time.parts.hour = null;
    timepicker._h_time.parts.minute = null;
    timepicker._h_time.refresh();
    expect(popup.querySelectorAll('[aria-selected="true"]').length).toBe(0);
    expect(okButton.disabled).toBe(true);
  });

  // The committed value is recorded in lastModelValue so the input's model
  // effect can tell a user pick from an external programmatic write.
  it('records a committed pick in lastModelValue', () => {
    const { timepicker, popup } = createTimepickerPopupSetup();
    mountDirective(timepickerPlugin, 'h-time-picker-popup', popup, {});
    const hours = popup.querySelectorAll('[data-type="hours"] [role="option"]');
    const minutes = popup.querySelectorAll('[data-type="minutes"] [role="option"]');

    hours[9].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    // An hour-only pick does not commit and must not record anything.
    expect(timepicker._h_time.model.set).not.toHaveBeenCalled();
    expect(timepicker._h_time.lastModelValue).toBe('');

    minutes[30].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(timepicker._h_time.model.set).toHaveBeenCalledWith('09:30');
    expect(timepicker._h_time.lastModelValue).toBe('09:30');
  });

  // A dialog or sheet around the picker can close on any Escape that reaches
  // the page, so the one that closes the popup has to stop at the popup.
  it('keeps an Escape that closes the popup from reaching the page', () => {
    const { popup, timepicker } = createTimepickerPopupSetup();
    mountDirective(timepickerPlugin, 'h-time-picker-popup', popup, {});
    const reachedPage = vi.fn();
    document.addEventListener('keydown', reachedPage);
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    popup.dispatchEvent(event);
    document.removeEventListener('keydown', reachedPage);
    expect(timepicker._h_timepicker.close).toHaveBeenCalledWith(true);
    expect(event.defaultPrevented).toBe(true);
    expect(reachedPage).not.toHaveBeenCalled();
  });

  // The picker toggles its popup on an Enter that reaches it, which is meant for the input.
  // One pressed on a button of the popup is the browser's, which turns it into a press of that button.
  it('leaves an Enter on a button of the popup to the browser, and the popup open', () => {
    const el = document.createElement('div');
    const input = document.createElement('input');
    const popup = document.createElement('div');
    el.append(input, popup);
    document.body.appendChild(el);
    mountDirective(timepickerPlugin, 'h-time-picker', el, { modifiers: [], expression: '' });
    mountDirective(timepickerPlugin, 'h-time-picker-input', input, { original: 'x-h-time-picker-input' });
    mountDirective(timepickerPlugin, 'h-time-picker-popup', popup, {});
    el._h_timepicker.expanded = true;
    for (const action of ['time', 'close']) {
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      popup.querySelector(`button[data-action="${action}"]`).dispatchEvent(event);
      expect(el._h_timepicker.expanded).toBe(true);
      expect(event.defaultPrevented).toBe(false);
    }
  });

  describe('open and close', () => {
    function mountReactivePopup() {
      const { timepicker, popup } = createTimepickerPopupSetup();
      timepicker._h_timepicker = createMockAlpine().reactive(timepicker._h_timepicker);
      mountDirective(timepickerPlugin, 'h-time-picker-popup', popup, {});
      return { timepicker, popup };
    }

    afterEach(() => {
      vi.useRealTimers();
    });

    it('stops intercepting pointer events the moment the close starts', () => {
      const { timepicker, popup } = mountReactivePopup();
      timepicker._h_timepicker.expanded = true;
      expect(popup.classList.contains('hidden')).toBe(false);
      expect(popup.classList.contains('pointer-events-none')).toBe(false);
      timepicker._h_timepicker.expanded = false;
      expect(popup.classList.contains('pointer-events-none')).toBe(true);
      expect(popup.classList.contains('hidden')).toBe(false);
      popup.dispatchEvent(new Event('transitionend'));
      expect(popup.classList.contains('hidden')).toBe(true);
    });

    it('hides via the fallback timer when transitionend never fires', () => {
      vi.useFakeTimers();
      const { timepicker, popup } = mountReactivePopup();
      timepicker._h_timepicker.expanded = true;
      timepicker._h_timepicker.expanded = false;
      expect(popup.classList.contains('hidden')).toBe(false);
      vi.advanceTimersByTime(250);
      expect(popup.classList.contains('hidden')).toBe(true);
    });

    // A transitionend from the abandoned close used to pass the old opacity-0
    // class guard and wedge the reopened popup hidden.
    it('ignores a late transitionend when reopened mid-fade', () => {
      const { timepicker, popup } = mountReactivePopup();
      timepicker._h_timepicker.expanded = true;
      timepicker._h_timepicker.expanded = false;
      timepicker._h_timepicker.expanded = true;
      expect(popup.classList.contains('pointer-events-none')).toBe(false);
      popup.dispatchEvent(new Event('transitionend'));
      expect(popup.classList.contains('hidden')).toBe(false);
    });

    // The popup takes focus where it is placed. `autoUpdate` places it at once, as the real one does, and the mocked `computePosition` resolves a microtask later.
    const placeAtOnce = () =>
      autoUpdate.mockImplementation((reference, floating, update) => {
        update();
        return () => {};
      });
    const placed = () => Promise.resolve();
    const focusedColumn = () => document.activeElement.parentElement?.getAttribute('data-type');

    // A tick that never comes stands for a key pressed before it: focus must be in the popup by then.
    it('moves focus into the first column where the popup is placed, without waiting for a tick', async () => {
      placeAtOnce();
      try {
        const { timepicker, popup } = createTimepickerPopupSetup();
        timepicker._h_timepicker = createMockAlpine().reactive(timepicker._h_timepicker);
        mountDirective(timepickerPlugin, 'h-time-picker-popup', popup, {}, { Alpine: { ...createMockAlpine(), nextTick: () => {} } });
        timepicker._h_timepicker.expanded = true;
        await placed();
        expect(focusedColumn()).toBe('hours');
      } finally {
        autoUpdate.mockReturnValue(() => {});
      }
    });

    it('takes no focus when it closed before it was placed, and takes it on the next opening', async () => {
      placeAtOnce();
      try {
        const { timepicker, popup } = mountReactivePopup();
        timepicker._h_timepicker.expanded = true;
        timepicker._h_timepicker.expanded = false;
        await placed();
        expect(popup.contains(document.activeElement)).toBe(false);

        timepicker._h_timepicker.expanded = true;
        await placed();
        expect(focusedColumn()).toBe('hours');
      } finally {
        autoUpdate.mockReturnValue(() => {});
      }
    });
  });

  // The dialog is named like the input that opens it. It never points at the
  // input, since a referenced text field gives its value as the name.
  describe('dialog name', () => {
    // An earlier label with the same `for` would be counted among the input's.
    beforeEach(() => {
      document.body.replaceChildren();
    });

    // The real root, input and popup, in the document so a label finds its input.
    function mountPicker({ input: inputAttrs = {}, popup: popupAttrs = {}, labels: labelAttrs = [], popupFirst = false } = {}) {
      const create = (tag, attrs) => {
        const element = document.createElement(tag);
        for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
        return element;
      };
      const root = document.createElement('div');
      const input = create('input', inputAttrs);
      const popup = create('div', popupAttrs);
      const labels = labelAttrs.map((attrs) => create('label', attrs));
      root.append(input, popup);
      document.body.append(...labels, root);
      mountDirective(timepickerPlugin, 'h-time-picker', root);
      const parts = [
        ['h-time-picker-input', input],
        ['h-time-picker-popup', popup],
      ];
      if (popupFirst) parts.reverse();
      for (const [name, el] of parts) mountDirective(timepickerPlugin, name, el, { original: `x-${name}` });
      return { state: root._h_timepicker, input, popup, labels };
    }

    it('is named after the label of its input while it is open', () => {
      const { state, popup } = mountPicker({ input: { id: 'start' }, labels: [{ for: 'start', id: 'start-label' }] });
      expect(popup.hasAttribute('aria-labelledby')).toBe(false);
      state.expanded = true;
      expect(popup.getAttribute('aria-labelledby')).toBe('start-label');
      expect(popup.hasAttribute('aria-label')).toBe(false);
      state.expanded = false;
      expect(popup.hasAttribute('aria-labelledby')).toBe(false);
    });

    it('gives a label without an id one, keeps the id of another, and refers to both in order', () => {
      const { state, popup, labels } = mountPicker({ input: { id: 'start' }, labels: [{ for: 'start' }, { for: 'start', id: 'second-label' }] });
      state.expanded = true;
      expect(labels[0].id).toMatch(/^htpl/);
      expect(labels[1].id).toBe('second-label');
      expect(popup.getAttribute('aria-labelledby')).toBe(`${labels[0].id} second-label`);
    });

    it('copies the aria-label of its input, which comes before a label', () => {
      const { state, popup } = mountPicker({ input: { id: 'start', 'aria-label': 'End time' }, labels: [{ for: 'start', id: 'start-label' }] });
      state.expanded = true;
      expect(popup.getAttribute('aria-label')).toBe('End time');
      expect(popup.hasAttribute('aria-labelledby')).toBe(false);
      state.expanded = false;
      expect(popup.hasAttribute('aria-label')).toBe(false);
    });

    it('takes the reference of an input named with aria-labelledby, which comes before the other two', () => {
      const { state, popup } = mountPicker({ input: { id: 'start', 'aria-labelledby': 'reminder-label', 'aria-label': 'End time' }, labels: [{ for: 'start', id: 'start-label' }] });
      state.expanded = true;
      expect(popup.getAttribute('aria-labelledby')).toBe('reminder-label');
      expect(popup.hasAttribute('aria-label')).toBe(false);
    });

    it('takes a default name when its input has no label, and still does not point at the input', () => {
      const { state, popup } = mountPicker({ input: { id: 'start' } });
      state.expanded = true;
      expect(popup.getAttribute('aria-label')).toBe('Select time');
      expect(popup.hasAttribute('aria-labelledby')).toBe(false);
      state.expanded = false;
      expect(popup.hasAttribute('aria-label')).toBe(false);
    });

    it('reads the input again on every open', () => {
      const { state, popup } = mountPicker({ input: { id: 'start' } });
      state.expanded = true;
      expect(popup.getAttribute('aria-label')).toBe('Select time');
      state.expanded = false;

      const label = document.createElement('label');
      label.setAttribute('for', 'start');
      label.setAttribute('id', 'late-label');
      document.body.appendChild(label);
      state.expanded = true;
      expect(popup.getAttribute('aria-labelledby')).toBe('late-label');
      expect(popup.hasAttribute('aria-label')).toBe(false);
    });

    // Firefox and WebKit can keep the list of `input.labels` as it was after a `for` or an `id` changed, which no test DOM shows.
    it('asks each label for its control, and never the input for its labels', () => {
      const lists = vi.spyOn(HTMLInputElement.prototype, 'labels', 'get');
      const { state, popup } = mountPicker({
        input: { id: 'start' },
        labels: [
          { for: 'start', id: 'start-label' },
          { for: 'other', id: 'other-label' },
        ],
      });
      state.expanded = true;
      expect(popup.getAttribute('aria-labelledby')).toBe('start-label');
      expect(lists).not.toHaveBeenCalled();
      lists.mockRestore();
    });

    it('keeps an aria-label written on the popup', () => {
      const { state, popup } = mountPicker({ input: { 'aria-label': 'End time' }, popup: { 'aria-label': 'Pick a start time' } });
      state.expanded = true;
      expect(popup.getAttribute('aria-label')).toBe('Pick a start time');
      expect(popup.hasAttribute('aria-labelledby')).toBe(false);
      state.expanded = false;
      expect(popup.getAttribute('aria-label')).toBe('Pick a start time');
    });

    it('keeps an aria-labelledby written on the popup', () => {
      const { state, popup } = mountPicker({ input: { 'aria-label': 'Time' }, popup: { 'aria-labelledby': 'departure-heading' } });
      state.expanded = true;
      expect(popup.getAttribute('aria-labelledby')).toBe('departure-heading');
      expect(popup.hasAttribute('aria-label')).toBe(false);
      state.expanded = false;
      expect(popup.getAttribute('aria-labelledby')).toBe('departure-heading');
    });

    it('gives way to a name that reaches the popup after it was open once', () => {
      const { state, popup } = mountPicker({ input: { id: 'start' }, labels: [{ for: 'start', id: 'start-label' }] });
      state.expanded = true;
      state.expanded = false;
      popup.setAttribute('aria-label', 'Late popup name');
      state.expanded = true;
      expect(popup.getAttribute('aria-label')).toBe('Late popup name');
      expect(popup.hasAttribute('aria-labelledby')).toBe(false);
      state.expanded = false;
      expect(popup.getAttribute('aria-label')).toBe('Late popup name');
    });

    it('is named when it is mounted before its input', () => {
      const { state, popup } = mountPicker({ input: { 'aria-label': 'Popup first' }, popupFirst: true });
      state.expanded = true;
      expect(popup.getAttribute('aria-label')).toBe('Popup first');
      expect(popup.hasAttribute('aria-labelledby')).toBe(false);
    });
  });
});

// The words of the day periods and their side come from the locale. ko-KR is
// left to the e2e suite, since Node's locale data has no Korean words for them.
// A whole picker with its popup open.
// `config` may be a function, so a test can bind it to a mock reactive object and change it after mounting.
// `bound: false` leaves x-model out and writes the value in the input's `value` attribute, as markup does.
// `form: true` puts the picker in a form.
function mountPicker(config, value, { bound = true, form = false } = {}) {
  const root = document.createElement('div');
  const input = document.createElement('input');
  const store = { value };
  if (bound) Object.defineProperty(input, '_x_model', { value: { get: () => store.value, set: (v) => (store.value = v) }, configurable: true });
  else input.setAttribute('value', value);
  const popup = document.createElement('div');
  root.append(input, popup);
  const parent = form ? document.body.appendChild(document.createElement('form')) : document.body;
  parent.appendChild(root);
  mountDirective(timepickerPlugin, 'h-time-picker', root, { modifiers: [], expression: 'config' }, { evaluateLater: () => (cb) => cb(typeof config === 'function' ? config() : config) });
  const { ctx: inputCtx } = mountDirective(timepickerPlugin, 'h-time-picker-input', input, { original: 'x-h-time-picker-input' });
  mountDirective(timepickerPlugin, 'h-time-picker-popup', popup, { original: 'x-h-time-picker-popup' });
  root._h_timepicker.expanded = true;
  const options = [...popup.querySelectorAll('[data-type="period"] [role="option"]')];
  return { root, input, popup, options, store, inputCtx };
}

// The text of the option a popup column selects, and a click on one of its options.
const selected = (popup, type) => popup.querySelector(`[data-type="${type}"] [aria-selected="true"]`)?.textContent;
const clickOption = (popup, type, index) => popup.querySelector(`[data-type="${type}"]`).children[index].dispatchEvent(new MouseEvent('click', { bubbles: true }));
// A day period as the engine writes it. The Bulgarian words depend on the version of the engine's
// locale data (`am` and `pm` in some, `пр.об.` and `сл.об.` in others), so no test spells them out.
const dayPeriodWord = (locale, hour) => new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true }).formatToParts(new Date(2000, 0, 1, hour)).find((part) => part.type === 'dayPeriod').value;
// A reset handler reads the input a task later, once a browser has reset it.
const nextTask = () => new Promise((resolve) => setTimeout(resolve, 0));
// The `value` every input has, which a picker without x-model covers with one of its own.
const nativeValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');

describe('day periods', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('writes the time again in the clock of a new page language', async () => {
    document.documentElement.lang = 'en-US';
    try {
      const { input } = mountPicker({}, '14:30');
      expect(input.value).toBe('02:30 PM');
      document.documentElement.lang = 'bg-BG';
      await nextTask();
      expect(input.value).toBe('14:30');
    } finally {
      document.documentElement.removeAttribute('lang');
    }
  });

  it('writes the words of the locale after the time', () => {
    const { input, options } = mountPicker({ locale: 'bg-BG', is12Hour: true }, '14:30');
    expect(input.value).toBe(`02:30 ${dayPeriodWord('bg-BG', 14)}`);
    expect(input.getAttribute('placeholder')).toBe('--:-- --');
    expect(options.map((option) => option.textContent)).toEqual([dayPeriodWord('bg-BG', 10), dayPeriodWord('bg-BG', 14)]);
    expect(options[1].getAttribute('aria-selected')).toBe('true');
  });

  it('writes the day period before the time where the locale does', () => {
    const { input, options } = mountPicker({ locale: 'ja-JP', is12Hour: true }, '14:30');
    expect(input.value).toBe('午後 02:30');
    expect(input.getAttribute('placeholder')).toBe('-- --:--');
    expect(options.map((option) => option.textContent)).toEqual(['午前', '午後']);
    expect(options[1].getAttribute('aria-selected')).toBe('true');
  });

  it('writes the 24-hour value of a picked day period', () => {
    const { root, input, options, store } = mountPicker({ locale: 'ja-JP', is12Hour: true }, '14:30');
    options[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(root._h_time.parts.period).toBe('am');
    expect(store.value).toBe('02:30');
    expect(input.value).toBe('午前 02:30');
  });

  const columns = (popup) => [...popup.querySelector('[role="group"]').children].map((list) => list.getAttribute('data-type'));
  const column = (popup, type) => popup.querySelector(`[data-type="${type}"]`);
  const press = (target, key) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

  it('lists the day period column on the side the locale writes it', () => {
    expect(columns(mountPicker({ locale: 'bg-BG', is12Hour: true }, '14:30').popup)).toEqual(['hours', 'minutes', 'seconds', 'period']);
    expect(columns(mountPicker({ locale: 'ja-JP', is12Hour: true }, '14:30').popup)).toEqual(['period', 'hours', 'minutes', 'seconds']);
  });

  it('hides a column it does not show with the hidden attribute', () => {
    const { root, popup } = mountPicker({ locale: 'bg-BG', is12Hour: true }, '14:30');
    expect(column(popup, 'seconds').hidden).toBe(true);
    expect(column(popup, 'period').hidden).toBe(false);
    // A later switch of the clock and the seconds is drawn the same way.
    root._h_timepicker.is12Hour = false;
    root._h_timepicker.seconds = true;
    root._h_time.refresh();
    expect(column(popup, 'period').hidden).toBe(true);
    expect(column(popup, 'seconds').hidden).toBe(false);
    root._h_timepicker.seconds = false;
    root._h_time.refresh();
    expect(column(popup, 'seconds').hidden).toBe(true);
  });

  it('moves between the columns shown with Left and Right, past a hidden seconds column', () => {
    const { popup } = mountPicker({ locale: 'bg-BG', is12Hour: true }, '14:30');
    const minute = column(popup, 'minutes').querySelector('[aria-selected="true"]');
    minute.focus();
    press(minute, 'ArrowRight');
    expect(document.activeElement).toBe(column(popup, 'period').querySelector('[aria-selected="true"]'));
    press(document.activeElement, 'ArrowLeft');
    expect(document.activeElement).toBe(minute);
  });

  it('moves from the hours to a day period column written first with Left', () => {
    const { popup } = mountPicker({ locale: 'ja-JP', is12Hour: true }, '14:30');
    const hour = column(popup, 'hours').querySelector('[aria-selected="true"]');
    hour.focus();
    press(hour, 'ArrowLeft');
    expect(document.activeElement.textContent).toBe('午後');
    press(document.activeElement, 'ArrowRight');
    expect(document.activeElement).toBe(hour);
  });

  const shownHours = (popup) => [...column(popup, 'hours').children].filter((option) => !option.classList.contains('hidden')).map((option) => option.textContent);
  const selectedHour = (popup) => column(popup, 'hours').querySelector('[aria-selected="true"]')?.textContent;
  const hourNames = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String(from + i).padStart(2, '0'));

  it('lists the hours from 0 to 11 where the locale counts its 12-hour clock from 0', () => {
    const { input, popup, store, root } = mountPicker({ locale: 'ja-JP', is12Hour: true }, '00:05');
    expect(input.value).toBe('午前 00:05');
    expect(shownHours(popup)).toEqual(hourNames(0, 11));
    expect(selectedHour(popup)).toBe('00');
    // Noon is 0 in the afternoon, and picking it keeps the 24-hour value.
    column(popup, 'hours').children[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    root.querySelector('[data-type="period"]').children[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(store.value).toBe('12:05');
    expect(input.value).toBe('午後 00:05');
  });

  it('lists the hours from 1 to 12 elsewhere', () => {
    const { popup } = mountPicker({ locale: 'en-US', is12Hour: true }, '00:05');
    expect(shownHours(popup)).toEqual(hourNames(1, 12));
    expect(selectedHour(popup)).toBe('12');
  });

  it('wraps and jumps within the hours 0 to 11', () => {
    const { popup } = mountPicker({ locale: 'ja-JP', is12Hour: true }, '00:05');
    const hour = column(popup, 'hours').querySelector('[aria-selected="true"]');
    hour.focus();
    press(hour, 'ArrowUp');
    expect(document.activeElement.textContent).toBe('11');
    press(document.activeElement, 'ArrowDown');
    expect(document.activeElement.textContent).toBe('00');
    press(document.activeElement, 'End');
    expect(document.activeElement.textContent).toBe('11');
    press(document.activeElement, 'Home');
    expect(document.activeElement.textContent).toBe('00');
  });

  it('selects the hour again when a bound locale changes where the clock starts', () => {
    const scope = createMockAlpine().reactive({ locale: 'en-US' });
    const { popup } = mountPicker(() => ({ locale: scope.locale, is12Hour: true }), '00:05');
    expect(selectedHour(popup)).toBe('12');
    scope.locale = 'ja-JP';
    expect(shownHours(popup)).toEqual(hourNames(0, 11));
    expect(selectedHour(popup)).toBe('00');
  });
});

describe('a configuration read again', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  // A configuration that reads data of the page is read again whenever that data changes.
  // One that leaves `seconds` out must not take back the seconds the input took from its value.
  it('keeps the seconds taken from the value when it leaves `seconds` out', () => {
    const scope = createMockAlpine().reactive({ tick: 0 });
    const { root, input, popup, store } = mountPicker(() => ({ locale: 'en-US', tag: scope.tick }), '13:33:20');
    expect(input.value).toBe('01:33:20 PM');
    scope.tick++;
    expect(root._h_timepicker.seconds).toBe(true);
    expect(input.value).toBe('01:33:20 PM');
    expect(popup.querySelector('[data-type="seconds"]').hidden).toBe(false);
    // A pick still writes the seconds. 09 in the afternoon is 21.
    popup.querySelector('[data-type="hours"]').children[9].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(store.value).toBe('21:33:20');
  });

  it('takes a `seconds` it sets', () => {
    const scope = createMockAlpine().reactive({ seconds: false });
    const { root, input } = mountPicker(() => ({ locale: 'en-US', seconds: scope.seconds }), '13:33');
    expect(input.value).toBe('01:33 PM');
    scope.seconds = true;
    expect(root._h_timepicker.seconds).toBe(true);
    expect(input.value).toBe('01:33:00 PM');
  });

  // The input shows `:00` for a value without seconds, so the popup must select it too.
  // Left without a second, the popup keeps OK disabled and writes no pick.
  it('selects the seconds in the popup when `seconds` is switched on', () => {
    const scope = createMockAlpine().reactive({ seconds: false });
    const { popup, store } = mountPicker(() => ({ locale: 'en-US', seconds: scope.seconds }), '13:33');
    scope.seconds = true;
    expect(selected(popup, 'seconds')).toBe('00');
    expect(popup.querySelector('button[data-action="close"]').disabled).toBe(false);
    // 02 in the afternoon is 14.
    clickOption(popup, 'hours', 2);
    expect(store.value).toBe('14:33:00');
  });

  it('writes the placeholder again for a new clock, day period side and seconds', () => {
    const scope = createMockAlpine().reactive({ locale: 'bg-BG', is12Hour: undefined, seconds: false });
    const { input } = mountPicker(() => ({ locale: scope.locale, is12Hour: scope.is12Hour, seconds: scope.seconds }), '');
    expect(input.getAttribute('placeholder')).toBe('--:--');
    scope.locale = 'en-US';
    expect(input.getAttribute('placeholder')).toBe('--:-- --');
    scope.locale = 'ja-JP';
    expect(input.getAttribute('placeholder')).toBe('--:--');
    scope.is12Hour = true;
    expect(input.getAttribute('placeholder')).toBe('-- --:--');
    scope.seconds = true;
    expect(input.getAttribute('placeholder')).toBe('-- --:--:--');
  });

  // The popup is open in these tests. An option that has focus and is hidden by the redraw
  // would drop focus to the page, where Esc no longer reaches the popup.
  const focusedColumn = () => document.activeElement.parentElement.getAttribute('data-type');
  const focusSelected = (popup, type) => popup.querySelector(`[data-type="${type}"] [aria-selected="true"]`).focus();

  it('moves focus to the selected hour when a new clock hides the focused hour', () => {
    const scope = createMockAlpine().reactive({ is12Hour: false });
    const { popup } = mountPicker(() => ({ locale: 'en-US', is12Hour: scope.is12Hour }), '13:33');
    focusSelected(popup, 'hours');
    expect(document.activeElement.textContent).toBe('13');
    scope.is12Hour = true;
    expect(focusedColumn()).toBe('hours');
    expect(document.activeElement.textContent).toBe('01');
    expect(document.activeElement.classList.contains('hidden')).toBe(false);
  });

  it('moves focus to the first column when the focused seconds column is hidden', () => {
    const scope = createMockAlpine().reactive({ seconds: true });
    const { popup } = mountPicker(() => ({ locale: 'en-US', seconds: scope.seconds }), '13:33:20');
    focusSelected(popup, 'seconds');
    scope.seconds = false;
    expect(focusedColumn()).toBe('hours');
    expect(document.activeElement.textContent).toBe('01');
  });

  it('moves focus to the day periods where the locale writes them first', () => {
    const scope = createMockAlpine().reactive({ seconds: true });
    const { popup } = mountPicker(() => ({ locale: 'ja-JP', is12Hour: true, seconds: scope.seconds }), '13:33:20');
    focusSelected(popup, 'seconds');
    scope.seconds = false;
    expect(focusedColumn()).toBe('period');
    expect(document.activeElement.textContent).toBe('午後');
  });

  it('moves focus to the first hour shown when the time has none', () => {
    const scope = createMockAlpine().reactive({ is12Hour: false });
    const { popup } = mountPicker(() => ({ locale: 'en-US', is12Hour: scope.is12Hour }), '');
    const hour = popup.querySelector('[data-type="hours"]').children[13];
    hour.focus();
    scope.is12Hour = true;
    expect(focusedColumn()).toBe('hours');
    expect(document.activeElement.textContent).toBe('01');
  });

  it('leaves focus on an option the redraw still shows', () => {
    const scope = createMockAlpine().reactive({ is12Hour: false });
    const { popup } = mountPicker(() => ({ locale: 'en-US', is12Hour: scope.is12Hour }), '13:33');
    focusSelected(popup, 'minutes');
    const minute = document.activeElement;
    scope.is12Hour = true;
    expect(document.activeElement).toBe(minute);
  });

  // Firefox keeps focus on an element for a moment after it was hidden, so one the page
  // hid itself in the same pass can still have it. It is not the popup's to move.
  it('leaves focus outside the popup where it is', () => {
    const scope = createMockAlpine().reactive({ is12Hour: false });
    mountPicker(() => ({ locale: 'en-US', is12Hour: scope.is12Hour }), '13:33');
    const outside = document.body.appendChild(document.createElement('button'));
    outside.classList.add('hidden');
    outside.focus();
    scope.is12Hour = true;
    expect(document.activeElement).toBe(outside);
  });
});

// Without x-model the input is the only place the time is kept, and its value is the text shown.
// The picker keeps the 24-hour value itself, so it can show the same time on another clock.
describe('a picker without x-model', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  const unbound = { bound: false };

  it('shows its value on a new clock, in the input and in the popup', () => {
    const scope = createMockAlpine().reactive({ is12Hour: false });
    const { input, popup } = mountPicker(() => ({ locale: 'en-US', is12Hour: scope.is12Hour }), '13:33', unbound);
    expect(input.value).toBe('13:33');
    expect(selected(popup, 'hours')).toBe('13');
    scope.is12Hour = true;
    expect(input.value).toBe('01:33 PM');
    expect(selected(popup, 'hours')).toBe('01');
    expect(selected(popup, 'period')).toBe('PM');
    scope.is12Hour = false;
    expect(input.value).toBe('13:33');
    expect(selected(popup, 'hours')).toBe('13');
  });

  it('follows a bound locale', () => {
    const scope = createMockAlpine().reactive({ locale: 'en-US' });
    const { input, popup } = mountPicker(() => ({ locale: scope.locale }), '13:33', unbound);
    expect(input.value).toBe('01:33 PM');
    scope.locale = 'bg-BG';
    expect(input.value).toBe('13:33');
    expect(selected(popup, 'hours')).toBe('13');
  });

  // With the hour left at 01 from the 12-hour clock, the pick would write 01:40, a time in the night.
  it('writes a pick made after the change on the new clock', () => {
    const scope = createMockAlpine().reactive({ is12Hour: true });
    const { input, popup } = mountPicker(() => ({ locale: 'en-US', is12Hour: scope.is12Hour }), '13:33', unbound);
    scope.is12Hour = false;
    clickOption(popup, 'minutes', 40);
    expect(input.value).toBe('13:40');
    // The picked time is the one kept, so it is shown on the next clock too.
    scope.is12Hour = true;
    expect(input.value).toBe('01:40 PM');
  });

  it('shows and selects the seconds when `seconds` is switched on', () => {
    const scope = createMockAlpine().reactive({ seconds: false });
    const { input, popup } = mountPicker(() => ({ locale: 'en-US', seconds: scope.seconds }), '13:33', unbound);
    expect(input.value).toBe('01:33 PM');
    scope.seconds = true;
    expect(input.value).toBe('01:33:00 PM');
    expect(selected(popup, 'seconds')).toBe('00');
  });

  it('takes a value somebody else wrote to the input as the 24-hour value', () => {
    const scope = createMockAlpine().reactive({ is12Hour: false });
    const { input, popup } = mountPicker(() => ({ locale: 'en-US', is12Hour: scope.is12Hour }), '13:33', unbound);
    input.value = '15:00';
    scope.is12Hour = true;
    expect(input.value).toBe('03:00 PM');
    expect(selected(popup, 'hours')).toBe('03');
    expect(selected(popup, 'minutes')).toBe('00');
  });

  // A browser that restores the fields of a reloaded page, as Firefox does, writes the text the picker
  // showed back into the input before the picker starts. Read as a 24-hour value, `09:33 PM` would be
  // shown as `09:33 PM AM` and sent to a form as text.
  it('reads the text a browser restored back into its time', () => {
    const { input, popup } = mountPicker({ locale: 'en-US' }, '09:33 PM', { bound: false, form: true });
    input.name = 'start';
    expect(input.value).toBe('09:33 PM');
    expect(selected(popup, 'hours')).toBe('09');
    expect(selected(popup, 'minutes')).toBe('33');
    expect(selected(popup, 'period')).toBe('PM');
    expect(collectForm(input.form)).toEqual([['start', '21:33']]);
  });

  it('reads back a restored text with the day period first and seconds', () => {
    const { root, input, popup } = mountPicker({ locale: 'ja-JP', is12Hour: true }, '午後 09:33:20', { bound: false, form: true });
    input.name = 'start';
    expect(input.value).toBe('午後 09:33:20');
    expect(root._h_timepicker.seconds).toBe(true);
    expect(selected(popup, 'hours')).toBe('09');
    expect(selected(popup, 'seconds')).toBe('20');
    expect(collectForm(input.form)).toEqual([['start', '21:33:20']]);
  });
});

// A value that is not a 24-hour time was split at its colons anyway, which showed `abc` as `12:undefined AM`.
describe('a value that is not a time', () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it('leaves the picker empty and is reported once', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const scope = createMockAlpine().reactive({ is12Hour: true });
    const { input, popup } = mountPicker(() => ({ locale: 'en-US', is12Hour: scope.is12Hour }), 'abc');
    expect(input.value).toBe('');
    expect(selected(popup, 'hours')).toBeUndefined();
    expect(selected(popup, 'minutes')).toBeUndefined();
    expect(popup.querySelector('button[data-action="close"]').disabled).toBe(true);
    // Another pass over the same value reports nothing more.
    scope.is12Hour = false;
    expect(input.value).toBe('');
    expect(error).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledWith('x-h-time-picker-input: value is not a valid time - abc');
  });

  it.each(['25:99', '13:60', '7:5', '13:33:99', '01:33 PM AM'])('refuses %s', (value) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { input, popup } = mountPicker({ locale: 'en-US' }, value);
    expect(input.value).toBe('');
    expect(selected(popup, 'hours')).toBeUndefined();
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('reports it again after the picker held a time', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { input } = mountPicker({ locale: 'en-US' }, 'abc', { bound: false });
    const write = async (value) => {
      input.value = value;
      await Promise.resolve();
    };
    return write('13:33')
      .then(() => {
        expect(input.value).toBe('01:33 PM');
        return write('abc');
      })
      .then(() => {
        expect(input.value).toBe('');
        expect(error).toHaveBeenCalledTimes(2);
      });
  });

  it('reports nothing for an empty value', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { input } = mountPicker({ locale: 'en-US' }, '');
    expect(input.value).toBe('');
    expect(error).not.toHaveBeenCalled();
  });

  it('takes an hour written with one digit', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { input, popup } = mountPicker({ locale: 'bg-BG' }, '9:30');
    expect(input.value).toBe('09:30');
    expect(selected(popup, 'hours')).toBe('09');
    expect(error).not.toHaveBeenCalled();
  });

  it('sends an empty value to a form', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { input } = mountPicker({ locale: 'en-US' }, 'abc', { bound: false, form: true });
    input.name = 'start';
    expect(collectForm(input.form)).toEqual([['start', '']]);
  });
});

// The input shows a value with seconds when the picker has them and without them when it has none, on both clocks.
describe('seconds on a 24-hour clock', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('shows the seconds the popup selects for a value without them', () => {
    const { input, popup } = mountPicker({ locale: 'bg-BG', seconds: true }, '13:33');
    expect(input.value).toBe('13:33:00');
    expect(selected(popup, 'seconds')).toBe('00');
  });

  it('leaves out the seconds of a value when the picker has none', () => {
    const { input, popup } = mountPicker({ locale: 'bg-BG', seconds: false }, '13:33:45', { form: true });
    input.name = 'start';
    expect(input.value).toBe('13:33');
    expect(popup.querySelector('[data-type="seconds"]').hidden).toBe(true);
    // The form still gets the value the model holds.
    expect(collectForm(input.form)).toEqual([['start', '13:33:45']]);
  });
});

describe('a form reset', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  const unbound = { bound: false, form: true };

  // A browser writes the input's default value on a reset. happy-dom writes nothing
  // for a dispatched event, so the test writes that value itself. It goes through the
  // native setter, as the browser's reset does, and not through the `value` property
  // the picker gives its input, which would show the value without any reset handler.
  const reset = async (input, value) => {
    nativeValue.set.call(input, value);
    input.form.dispatchEvent(new Event('reset'));
    await nextTask();
  };

  it('shows the value of a picker without x-model on its clock and selects it in the popup', async () => {
    const { input, popup } = mountPicker({ locale: 'en-US' }, '13:33', unbound);
    // 09 in the afternoon.
    clickOption(popup, 'hours', 9);
    expect(input.value).toBe('09:33 PM');
    await reset(input, '13:33');
    expect(input.value).toBe('01:33 PM');
    expect(selected(popup, 'hours')).toBe('01');
  });

  it('clears the popup of a picker without x-model when the reset value is empty', async () => {
    const { input, popup } = mountPicker({ locale: 'en-US' }, '13:33', unbound);
    await reset(input, '');
    expect(input.value).toBe('');
    expect(selected(popup, 'hours')).toBeUndefined();
    expect(selected(popup, 'minutes')).toBeUndefined();
  });

  it('is no longer listened for after cleanup', async () => {
    const { input, inputCtx } = mountPicker({ locale: 'en-US' }, '13:33', unbound);
    for (const [fn] of inputCtx.cleanup.mock.calls) fn();
    await reset(input, '15:00');
    expect(input.value).toBe('15:00');
  });

  // Alpine takes the reset value into the model itself. Text written before it reads the input would become the model's value.
  it('is left to Alpine for an input with x-model', async () => {
    const { input } = mountPicker({ locale: 'en-US' }, '13:33', { form: true });
    await reset(input, '15:00');
    expect(input.value).toBe('15:00');
  });
});

// A bound `:value` that changes and a script that sets the value fire no event.
// The picker sees the assignment itself and takes the value a microtask later.
describe('a value written to the input of a picker without x-model', () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  const unbound = { bound: false };
  const microtask = () => Promise.resolve();

  it('is shown on the clock and selected in the popup', async () => {
    const { input, popup } = mountPicker({ locale: 'en-US' }, '13:33', unbound);
    input.value = '15:00';
    await microtask();
    expect(input.value).toBe('03:00 PM');
    expect(selected(popup, 'hours')).toBe('03');
    expect(selected(popup, 'minutes')).toBe('00');
    expect(selected(popup, 'period')).toBe('PM');
  });

  it('clears the input and the popup when it is empty', async () => {
    const { input, popup } = mountPicker({ locale: 'en-US' }, '13:33', unbound);
    input.value = '';
    await microtask();
    expect(input.value).toBe('');
    expect(selected(popup, 'hours')).toBeUndefined();
    expect(selected(popup, 'minutes')).toBeUndefined();
  });

  it('is taken once for several writes in a row', async () => {
    const { input } = mountPicker({ locale: 'en-US' }, '13:33', unbound);
    const queue = vi.spyOn(globalThis, 'queueMicrotask');
    input.value = '15:00';
    input.value = '16:00';
    expect(queue).toHaveBeenCalledTimes(1);
    await microtask();
    expect(input.value).toBe('04:00 PM');
  });

  // The text the picker writes itself is no new value. Taken for one, every clock change would queue another pass.
  it('is not what the picker writes itself', () => {
    const scope = createMockAlpine().reactive({ is12Hour: false });
    const { input, popup } = mountPicker(() => ({ locale: 'en-US', is12Hour: scope.is12Hour }), '13:33', unbound);
    const queue = vi.spyOn(globalThis, 'queueMicrotask');
    scope.is12Hour = true;
    clickOption(popup, 'hours', 9);
    expect(input.value).toBe('09:33 PM');
    expect(queue).not.toHaveBeenCalled();
  });

  it('is no longer followed after cleanup', async () => {
    const { input, inputCtx } = mountPicker({ locale: 'en-US' }, '13:33', unbound);
    expect(Object.getOwnPropertyDescriptor(input, 'value')).toBeDefined();
    // Written before the cleanup, so its pass is still waiting when the cleanup runs.
    input.value = '15:00';
    for (const [fn] of inputCtx.cleanup.mock.calls) fn();
    expect(Object.getOwnPropertyDescriptor(input, 'value')).toBeUndefined();
    await microtask();
    expect(input.value).toBe('15:00');
  });

  // With x-model the model is the value, and the input keeps the `value` every input has.
  it('is not watched on an input with x-model', () => {
    const { input } = mountPicker({ locale: 'en-US' }, '13:33');
    expect(Object.getOwnPropertyDescriptor(input, 'value')).toBeUndefined();
  });
});

// A form gets the time as the model holds it, not the text the input shows.
describe('a time picker in a form', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('sends the 24-hour value of its model', () => {
    const { input, popup } = mountPicker({ locale: 'en-US' }, '13:33', { form: true });
    input.name = 'start';
    expect(input.value).toBe('01:33 PM');
    expect(collectForm(input.form)).toEqual([['start', '13:33']]);
    // 09 in the afternoon is 21.
    clickOption(popup, 'hours', 9);
    expect(collectForm(input.form)).toEqual([['start', '21:33']]);
    expect(input.value).toBe('09:33 PM');
  });

  it('sends the 24-hour value without x-model', () => {
    const { input, popup } = mountPicker({ locale: 'ja-JP', is12Hour: true }, '13:33', { bound: false, form: true });
    input.name = 'start';
    expect(input.value).toBe('午後 01:33');
    expect(collectForm(input.form)).toEqual([['start', '13:33']]);
    clickOption(popup, 'minutes', 40);
    expect(collectForm(input.form)).toEqual([['start', '13:40']]);
  });

  it('sends an empty value for an empty picker', () => {
    const { input } = mountPicker({ locale: 'en-US' }, '', { form: true });
    input.name = 'start';
    expect(collectForm(input.form)).toEqual([['start', '']]);
  });
});
