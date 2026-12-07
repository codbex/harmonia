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

import timepickerPlugin from '../../src/components/time-picker.js';
import { createMockAlpine, mountDirective } from '../test-utils.js';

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
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(el._h_timepicker.expanded).toBe(false);
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(el._h_timepicker.expanded).toBe(false);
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

    input.disabled = true;
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(el._h_timepicker.expanded).toBe(false);

    input.disabled = false;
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
    ).toThrow();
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
describe('day periods', () => {
  // `config` may be a function, so a test can bind it to a mock reactive object and change it after mounting.
  function mountPicker(config, value) {
    const root = document.createElement('div');
    const input = document.createElement('input');
    const store = { value };
    Object.defineProperty(input, '_x_model', { value: { get: () => store.value, set: (v) => (store.value = v) }, configurable: true });
    const popup = document.createElement('div');
    root.append(input, popup);
    document.body.appendChild(root);
    mountDirective(timepickerPlugin, 'h-time-picker', root, { modifiers: [], expression: 'config' }, { evaluateLater: () => (cb) => cb(typeof config === 'function' ? config() : config) });
    mountDirective(timepickerPlugin, 'h-time-picker-input', input, { original: 'x-h-time-picker-input' });
    mountDirective(timepickerPlugin, 'h-time-picker-popup', popup, { original: 'x-h-time-picker-popup' });
    root._h_timepicker.expanded = true;
    const options = [...popup.querySelectorAll('[data-type="period"] [role="option"]')];
    return { root, input, popup, options, store };
  }

  afterEach(() => {
    document.body.replaceChildren();
  });

  it('writes the words of the locale after the time', () => {
    const { input, options } = mountPicker({ locale: 'bg-BG', is12Hour: true }, '14:30');
    expect(input.value).toBe('02:30 pm');
    expect(input.getAttribute('placeholder')).toBe('--:-- --');
    expect(options.map((option) => option.textContent)).toEqual(['am', 'pm']);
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
