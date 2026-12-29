import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@floating-ui/dom', () => ({
  computePosition: vi.fn().mockResolvedValue({ x: 10, y: 20, placement: 'bottom' }),
  autoUpdate: vi.fn().mockReturnValue(() => {}),
  flip: vi.fn(),
  offset: vi.fn(),
  shift: vi.fn(),
  size: vi.fn(),
}));

vi.mock('../../src/common/input-size.js', () => ({
  sizeObserver: vi.fn().mockReturnValue({ disconnect: vi.fn() }),
}));

import { autoUpdate, size } from '@floating-ui/dom';
import fieldsetPlugin from '../../src/components/fieldset.js';
import labelPlugin from '../../src/components/label.js';
import selectPlugin from '../../src/components/select.js';
import { createMockAlpine, createMockContext, mountDirective } from '../test-utils.js';

// The label refresh an option schedules runs in a microtask queued behind this one.
const flushMicrotasks = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('h-select', () => {
  it('initializes _h_select reactive state', () => {
    const el = document.createElement('div');
    mountDirective(selectPlugin, 'h-select', el, { modifiers: [] });
    expect(el._h_select).toBeDefined();
    expect(el._h_select.expanded).toBe(false);
    expect(el._h_select.multiple).toBe(false);
    expect(el._h_select.controls).toMatch(/^hsc/);
  });

  it('applies base classes', () => {
    const el = document.createElement('div');
    mountDirective(selectPlugin, 'h-select', el, { modifiers: [] });
    expect(el.classList.contains('cursor-pointer')).toBe(true);
    expect(el.classList.contains('w-full')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('select');
  });

  it('applies table-specific classes and data-slot for table modifier', () => {
    const el = document.createElement('div');
    mountDirective(selectPlugin, 'h-select', el, { modifiers: ['table'] });
    expect(el.getAttribute('data-slot')).toBe('cell-input-select');
    expect(el.classList.contains('h-10')).toBe(true);
  });

  it('calls cleanup', () => {
    const el = document.createElement('div');
    const { ctx } = mountDirective(selectPlugin, 'h-select', el, { modifiers: [] });
    expect(ctx.cleanup).toHaveBeenCalled();
  });
});

describe('h-select-input', () => {
  function createSelectInputSetup({ field = false, label = field } = {}) {
    const container = document.createElement('div');
    const selectEl = document.createElement('div');
    selectEl._h_select = {
      labelId: undefined,
      ariaLabelledby: undefined,
      ariaLabel: undefined,
      trigger: undefined,
      controls: 'hsc-test',
      expanded: false,
      multiple: false,
      label: [],
      refreshLabel: undefined,
      listeners: [],
      search: '',
      focusSearch: undefined,
      filterType: 0,
    };
    selectEl._h_model = { set: undefined, get: undefined };
    const input = document.createElement('input');
    input.type = 'text';
    selectEl.appendChild(input);
    // The real field and label, so the select joins its field as it does in a page.
    if (field) mountDirective(fieldsetPlugin, 'h-field', container);
    let fieldLabel;
    if (label) {
      fieldLabel = document.createElement('label');
      container.appendChild(fieldLabel);
      mountDirective(labelPlugin, 'h-label', fieldLabel);
    }
    container.appendChild(selectEl);
    document.body.appendChild(container);
    return { container, selectEl, input, fieldLabel };
  }

  // display:none would stop the browser focusing the input on a failed submit,
  // so it stays rendered and only visually hidden. It stays in normal flow too,
  // so it cannot escape a scrolling ancestor and stretch the page.
  it('hides the input without display:none and keeps it out of the a11y tree', () => {
    const { input } = createSelectInputSetup();
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    expect(input.classList.contains('hidden')).toBe(false);
    expect(input.classList.contains('sr-only')).toBe(false);
    expect(input.classList.contains('absolute')).toBe(false);
    for (const cls of ['block', 'p-0', 'border-0', 'opacity-0', 'pointer-events-none']) {
      expect(input.classList.contains(cls)).toBe(true);
    }
    expect(input.style.width).toBe('1px');
    expect(input.style.height).toBe('1px');
    expect(input.style.marginBottom).toBe('-1px');
    expect(input.style.getPropertyValue('margin-inline-end')).toBe('-1px');
    expect(input.getAttribute('tabindex')).toBe('-1');
    expect(input.getAttribute('aria-hidden')).toBe('true');
    expect(input.getAttribute('type')).toBe('text');
  });

  // happy-dom never reports :user-invalid, so a submit attempt is simulated by
  // making the input claim it. The real timing is covered by the e2e suite.
  describe('native validity', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    function reportUserInvalid(input) {
      const matches = input.matches.bind(input);
      input.matches = (selector) => selector === ':user-invalid' || matches(selector);
    }

    it('marks the trigger invalid after a submit attempt', () => {
      vi.useFakeTimers();
      const { input, selectEl } = createSelectInputSetup();
      input.required = true;
      mountDirective(selectPlugin, 'h-select-input', input, {
        original: 'x-h-select-input',
        expression: '',
      });
      expect(selectEl._h_select.trigger.hasAttribute('aria-invalid')).toBe(false);
      reportUserInvalid(input);
      input.dispatchEvent(new Event('invalid'));
      vi.runAllTimers();
      expect(selectEl._h_select.trigger.getAttribute('aria-invalid')).toBe('true');
    });

    it('ignores an invalid event from checkValidity()', () => {
      vi.useFakeTimers();
      const { input, selectEl } = createSelectInputSetup();
      mountDirective(selectPlugin, 'h-select-input', input, {
        original: 'x-h-select-input',
        expression: '',
      });
      input.dispatchEvent(new Event('invalid'));
      vi.runAllTimers();
      expect(selectEl._h_select.trigger.hasAttribute('aria-invalid')).toBe(false);
    });

    it('marks the trigger invalid on an invalid event under data-validate="immediate"', () => {
      vi.useFakeTimers();
      const { container, input, selectEl } = createSelectInputSetup();
      container.setAttribute('data-validate', 'immediate');
      input.required = true;
      mountDirective(selectPlugin, 'h-select-input', input, {
        original: 'x-h-select-input',
        expression: '',
      });
      input.dispatchEvent(new Event('invalid'));
      vi.runAllTimers();
      expect(selectEl._h_select.trigger.getAttribute('aria-invalid')).toBe('true');
    });

    it('lets an explicit aria-invalid win over tracked native validity', () => {
      vi.useFakeTimers();
      const { input, selectEl } = createSelectInputSetup();
      input.setAttribute('aria-invalid', 'false');
      mountDirective(selectPlugin, 'h-select-input', input, {
        original: 'x-h-select-input',
        expression: '',
      });
      reportUserInvalid(input);
      input.dispatchEvent(new Event('invalid'));
      vi.runAllTimers();
      expect(selectEl._h_select.trigger.getAttribute('aria-invalid')).toBe('false');
    });

    // A reactive _h_select lets a test open and close the list the way the
    // trigger and the dismiss handlers do.
    function mountRequired({ inForm = false } = {}) {
      const setup = createSelectInputSetup();
      setup.input.required = true;
      setup.selectEl._h_select = createMockAlpine().reactive(setup.selectEl._h_select);
      if (inForm) {
        setup.form = document.createElement('form');
        document.body.appendChild(setup.form);
        setup.form.appendChild(setup.container);
      }
      mountDirective(selectPlugin, 'h-select-input', setup.input, {
        original: 'x-h-select-input',
        expression: '',
      });
      return setup;
    }

    function openAndClose(selectEl) {
      selectEl._h_select.expanded = true;
      selectEl._h_select.expanded = false;
    }

    it('shows a failed constraint once the list has been opened and closed', () => {
      const { selectEl } = mountRequired();
      expect(selectEl._h_select.trigger.hasAttribute('aria-invalid')).toBe(false);
      openAndClose(selectEl);
      expect(selectEl._h_select.trigger.getAttribute('aria-invalid')).toBe('true');
    });

    it('stays neutral when the list is closed with a value', () => {
      const { input, selectEl } = mountRequired();
      input.value = 'apple';
      openAndClose(selectEl);
      expect(selectEl._h_select.trigger.hasAttribute('aria-invalid')).toBe(false);
    });

    it('stays neutral on a change before the list was ever opened', () => {
      const { input, selectEl } = mountRequired();
      input.dispatchEvent(new Event('change'));
      expect(selectEl._h_select.trigger.hasAttribute('aria-invalid')).toBe(false);
    });

    it('clears the error and the interaction on a form reset', () => {
      const { form, input, selectEl } = mountRequired({ inForm: true });
      openAndClose(selectEl);
      expect(selectEl._h_select.trigger.getAttribute('aria-invalid')).toBe('true');
      form.reset();
      expect(selectEl._h_select.trigger.hasAttribute('aria-invalid')).toBe(false);
      input.dispatchEvent(new Event('change'));
      expect(selectEl._h_select.trigger.hasAttribute('aria-invalid')).toBe(false);
    });

    // A form @change handler calling checkValidity() runs before x-model has
    // written the picked value, so the invalid event it fires is already stale
    // by the time the deferred check reads the input.
    it('does not flag a value that became valid before the invalid check ran', () => {
      vi.useFakeTimers();
      const { input, selectEl } = mountRequired();
      openAndClose(selectEl);
      input.dispatchEvent(new Event('invalid'));
      input.value = 'apple';
      input.dispatchEvent(new Event('change'));
      vi.runAllTimers();
      expect(selectEl._h_select.trigger.hasAttribute('aria-invalid')).toBe(false);
    });

    it('shows the error again when the value is cleared after a submit attempt', () => {
      vi.useFakeTimers();
      const { input, selectEl } = mountRequired();
      reportUserInvalid(input);
      input.dispatchEvent(new Event('invalid'));
      vi.runAllTimers();
      input.value = 'apple';
      input.dispatchEvent(new Event('change'));
      expect(selectEl._h_select.trigger.hasAttribute('aria-invalid')).toBe(false);
      input.value = '';
      input.dispatchEvent(new Event('change'));
      expect(selectEl._h_select.trigger.getAttribute('aria-invalid')).toBe('true');
    });
  });

  // A dialog or sheet around the select can close on any Escape that reaches
  // the page, so the one that closes the list has to stop at the select.
  describe('Escape', () => {
    function pressEscape(selectEl) {
      const reachedPage = vi.fn();
      document.addEventListener('keydown', reachedPage);
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      selectEl._h_select.trigger.dispatchEvent(event);
      document.removeEventListener('keydown', reachedPage);
      return { event, reachedPage };
    }

    it('keeps an Escape that closes the list from reaching the page', () => {
      const { input, selectEl } = createSelectInputSetup();
      mountDirective(selectPlugin, 'h-select-input', input, {
        original: 'x-h-select-input',
        expression: '',
      });
      selectEl._h_select.expanded = true;
      const { event, reachedPage } = pressEscape(selectEl);
      expect(selectEl._h_select.expanded).toBe(false);
      expect(event.defaultPrevented).toBe(true);
      expect(reachedPage).not.toHaveBeenCalled();
    });

    it('lets Escape through when the list is closed', () => {
      const { input, selectEl } = createSelectInputSetup();
      mountDirective(selectPlugin, 'h-select-input', input, {
        original: 'x-h-select-input',
        expression: '',
      });
      const { event, reachedPage } = pressEscape(selectEl);
      expect(event.defaultPrevented).toBe(false);
      expect(reachedPage).toHaveBeenCalledTimes(1);
    });
  });

  it('sets data-slot="select-native-input" on the native input', () => {
    const { input } = createSelectInputSetup();
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    expect(input.getAttribute('data-slot')).toBe('select-native-input');
  });

  it('creates a fake trigger with data-slot=select-input', () => {
    const { input, selectEl } = createSelectInputSetup();
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    const trigger = selectEl.querySelector('[data-slot="select-input"]');
    expect(trigger).toBeTruthy();
    expect(trigger.getAttribute('role')).toBe('combobox');
    // A button so it is labelable by a "<label for>" and focusable without a
    // tabindex, with type=button so it never submits a surrounding form.
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger.getAttribute('type')).toBe('button');
  });

  // The same size as a text field's, which stays at 16px on small screens.
  it('gives the trigger the text size of the text fields', () => {
    const { input, selectEl } = createSelectInputSetup();
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    const trigger = selectEl.querySelector('[data-slot="select-input"]');
    expect(trigger.classList.contains('text-base')).toBe(true);
    expect(trigger.classList.contains('md:text-sm')).toBe(true);
  });

  it('forwards aria-label and aria-labelledby from the input to the trigger', () => {
    const { input, selectEl } = createSelectInputSetup();
    input.setAttribute('aria-label', 'Country');
    input.setAttribute('aria-labelledby', 'outside-label');
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    expect(selectEl._h_select.trigger.getAttribute('aria-label')).toBe('Country');
    expect(selectEl._h_select.trigger.getAttribute('aria-labelledby')).toBe('outside-label');
  });

  it('leaves the trigger unnamed when the author names nothing', () => {
    const { input, selectEl } = createSelectInputSetup();
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    expect(selectEl._h_select.trigger.hasAttribute('aria-label')).toBe(false);
    expect(selectEl._h_select.trigger.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('names the trigger from a field label', () => {
    const { input, selectEl, fieldLabel } = createSelectInputSetup({ field: true });
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    expect(fieldLabel.getAttribute('id')).toMatch(/^hfl/);
    expect(selectEl._h_select.trigger.getAttribute('aria-labelledby')).toBe(fieldLabel.getAttribute('id'));
  });

  it('prefers an author aria-labelledby over the field label', () => {
    const { input, selectEl } = createSelectInputSetup({ field: true });
    input.setAttribute('aria-labelledby', 'my-label');
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    expect(selectEl._h_select.trigger.getAttribute('aria-labelledby')).toBe('my-label');
  });

  it('prefers an author aria-label over the field label', () => {
    const { input, selectEl } = createSelectInputSetup({ field: true });
    input.setAttribute('aria-label', 'Country');
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    expect(selectEl._h_select.trigger.getAttribute('aria-label')).toBe('Country');
    expect(selectEl._h_select.trigger.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('takes a field label that mounts after it, and gives it up when the label leaves', () => {
    const { container, input, selectEl } = createSelectInputSetup({ field: true, label: false });
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    const trigger = selectEl._h_select.trigger;
    expect(trigger.hasAttribute('aria-labelledby')).toBe(false);

    const late = document.createElement('label');
    container.appendChild(late);
    const { ctx } = mountDirective(labelPlugin, 'h-label', late);
    expect(trigger.getAttribute('aria-labelledby')).toBe(late.id);

    ctx.cleanup.mock.calls[0][0]();
    expect(trigger.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('takes no label and joins nothing outside a field', () => {
    const { input, selectEl, fieldLabel } = createSelectInputSetup({ label: true });
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    expect(selectEl._h_select.trigger.hasAttribute('aria-labelledby')).toBe(false);
    expect(fieldLabel.hasAttribute('id')).toBe(false);
  });

  // No label can point at the trigger through the id of the input, so the select passes it on.
  describe('a label whose for points at the input, with no field', () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve));

    // A label left in the document would still point at the id the next test uses.
    afterEach(() => {
      document.body.innerHTML = '';
    });

    function pointed({ inputAttrs = {} } = {}) {
      const { input, selectEl, fieldLabel } = createSelectInputSetup({ label: true });
      input.id = 'fruit';
      for (const [name, value] of Object.entries(inputAttrs)) input.setAttribute(name, value);
      fieldLabel.setAttribute('for', 'fruit');
      const { ctx } = mountDirective(selectPlugin, 'h-select-input', input, { original: 'x-h-select-input', expression: '' });
      return { trigger: selectEl._h_select.trigger, label: fieldLabel, ctx };
    }

    it('names the trigger', () => {
      const { trigger, label } = pointed();
      expect(label.id).toMatch(/^hfl/);
      expect(trigger.getAttribute('aria-labelledby')).toBe(label.id);
    });

    it('gives way to an aria-label or aria-labelledby on the input', () => {
      const labelled = pointed({ inputAttrs: { 'aria-label': 'Country' } });
      expect(labelled.trigger.getAttribute('aria-label')).toBe('Country');
      expect(labelled.trigger.hasAttribute('aria-labelledby')).toBe(false);
      document.body.innerHTML = '';

      const referenced = pointed({ inputAttrs: { 'aria-labelledby': 'heading-id' } });
      expect(referenced.trigger.getAttribute('aria-labelledby')).toBe('heading-id');
    });

    it('is given up when the label is removed, and no longer followed after cleanup', async () => {
      const { trigger, label, ctx } = pointed();
      label.remove();
      await flush();
      expect(trigger.hasAttribute('aria-labelledby')).toBe(false);

      for (const [cleanup] of ctx.cleanup.mock.calls) cleanup();
      document.body.appendChild(label);
      await flush();
      expect(trigger.hasAttribute('aria-labelledby')).toBe(false);
    });
  });

  it('names its trigger as the element a field describes', () => {
    const { container, input, selectEl } = createSelectInputSetup({ field: true });
    const register = vi.spyOn(container._h_field, 'register');
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    const [, control] = register.mock.calls.find(([name]) => name === 'control');
    expect(control.targets()).toEqual([selectEl._h_select.trigger]);
  });

  // The browser focuses the input on a failed submit, and a label pointing at it does too.
  it('hands focus that lands on the input over to the trigger', async () => {
    const { input, selectEl } = createSelectInputSetup();
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    input.focus();
    await flushMicrotasks();
    expect(document.activeElement).toBe(selectEl._h_select.trigger);
  });

  it('leaves its field and stops handing focus over on cleanup', async () => {
    const { container, input } = createSelectInputSetup({ field: true });
    const unregister = vi.spyOn(container._h_field, 'unregister');
    const { ctx } = mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    ctx.cleanup.mock.calls[0][0]();
    expect(unregister.mock.calls.map(([name]) => name)).toEqual(['control']);
    input.focus();
    await flushMicrotasks();
    expect(document.activeElement).toBe(input);
  });

  it('sets the trigger id from data-id and leaves the input id alone', () => {
    const { input, selectEl } = createSelectInputSetup();
    input.setAttribute('data-id', 'country-trigger');
    input.setAttribute('id', 'country-value');
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    expect(selectEl._h_select.trigger.getAttribute('id')).toBe('country-trigger');
    expect(input.getAttribute('id')).toBe('country-value');
  });

  it('mirrors aria-invalid and required onto the trigger', () => {
    const { input, selectEl } = createSelectInputSetup();
    input.setAttribute('aria-invalid', 'true');
    input.required = true;
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    expect(selectEl._h_select.trigger.getAttribute('aria-invalid')).toBe('true');
    expect(selectEl._h_select.trigger.getAttribute('aria-required')).toBe('true');
  });

  it('disables the trigger with the input, so it cannot be opened', () => {
    const { input, selectEl } = createSelectInputSetup();
    input.disabled = true;
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    expect(selectEl._h_select.trigger.disabled).toBe(true);
    selectEl._h_select.trigger.click();
    expect(selectEl._h_select.expanded).toBe(false);
  });

  it('keeps the trigger in sync when the input attributes change', async () => {
    const { input, selectEl } = createSelectInputSetup();
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    input.setAttribute('aria-label', 'Country');
    input.setAttribute('data-id', 'country-trigger');
    input.disabled = true;
    // MutationObserver callbacks are asynchronous.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(selectEl._h_select.trigger.getAttribute('aria-label')).toBe('Country');
    expect(selectEl._h_select.trigger.getAttribute('id')).toBe('country-trigger');
    expect(selectEl._h_select.trigger.disabled).toBe(true);
  });

  it('throws if element is not an input', () => {
    const el = document.createElement('div');
    expect(() =>
      mountDirective(selectPlugin, 'h-select-input', el, {
        original: 'x-h-select-input',
        expression: '',
      })
    ).toThrow();
  });

  // The option's multiple-mode activation delegates the whole toggle to this
  // setter, so its contract is what keeps the model array flat.
  it('toggles an array model value in and out through _h_model.set and dispatches change', () => {
    const { input, selectEl } = createSelectInputSetup();
    const model = ['apple'];
    input._x_model = { get: () => model, set: vi.fn() };
    mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    expect(selectEl._h_select.multiple).toBe(true);
    const onChange = vi.fn();
    input.addEventListener('change', onChange);
    selectEl._h_model.set('apple');
    expect(model).toEqual([]);
    expect(onChange).toHaveBeenCalledTimes(1);
    selectEl._h_model.set('banana');
    expect(model).toEqual(['banana']);
    expect(onChange).toHaveBeenCalledTimes(2);
    input.removeEventListener('change', onChange);
  });

  it('calls cleanup', () => {
    const { input } = createSelectInputSetup();
    const { ctx } = mountDirective(selectPlugin, 'h-select-input', input, {
      original: 'x-h-select-input',
      expression: '',
    });
    expect(ctx.cleanup).toHaveBeenCalled();
  });
});

// Programmatic writes to the bound property (a reusable dialog swapping its
// record) dispatch no change event, so the select has to follow the model
// itself. The stub's getter reads a reactive store so the directive's model
// effect re-runs when the test reassigns it, like Alpine's scope would.
describe('h-select-input model binding', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  function createModelSelect(initialValue, { labels = { apple: 'Apple', banana: 'Banana' }, model = true, number = false } = {}) {
    const store = createMockAlpine().reactive({ value: initialValue });
    const root = document.createElement('div');
    document.body.appendChild(root);
    mountDirective(selectPlugin, 'h-select', root, { modifiers: [] });

    // Real Alpine makes the label array reactive. The mock is shallow, so the
    // trigger text only follows the label once it is made reactive here.
    root._h_select.label = createMockAlpine().reactive([]);

    const input = document.createElement('input');
    input.type = 'text';
    input.setAttribute('placeholder', 'Select');
    // x-model writes the value to the input as well.
    if (model) {
      input._x_model = { get: () => store.value, set: (value) => (store.value = value) };
      // The modifier lives in the attribute name, which is where the directive reads it.
      if (number) input.setAttribute('x-model.number', 'value');
      input.value = initialValue ?? '';
    } else input.value = initialValue;
    root.appendChild(input);
    mountDirective(selectPlugin, 'h-select-input', input, { original: 'x-h-select-input', expression: '' });

    const options = {};
    const contexts = {};
    for (const value of Object.keys(labels)) {
      const option = document.createElement('div');
      option.setAttribute('data-value', value);
      root.appendChild(option);
      const { ctx } = mountDirective(selectPlugin, 'h-select-option', option, { original: 'x-h-select-option', expression: `labels.${value}` }, { evaluateLater: () => (cb) => cb(labels[value]) });
      options[value] = option;
      contexts[value] = ctx;
    }
    return { root, input, store, options, contexts, state: root._h_select };
  }

  const isSelected = (option) => option.getAttribute('aria-selected') === 'true' && !option.querySelector('span[aria-hidden]').classList.contains('invisible');

  const display = (root) => root.querySelector('[data-slot=select-input] > span');

  // Alpine runs the directive's cleanup when it removes the element.
  function removeOption({ options, contexts }, value) {
    options[value].remove();
    contexts[value].cleanup.mock.calls[0][0]();
  }

  it('reflects a programmatic model replacement without any change event', () => {
    const { store, options, state } = createModelSelect([]);
    expect(state.label).toEqual([]);
    store.value = ['apple'];
    expect(state.label).toEqual(['Apple']);
    expect(isSelected(options.apple)).toBe(true);
    expect(isSelected(options.banana)).toBe(false);
  });

  // The mode used to be read once at init, so a property that only became an
  // array later locked the select into single mode, and a toggle then replaced
  // the consumer's array with a plain string.
  it('recomputes multiple from the model type and appends on toggle', () => {
    const { root, store, options, state } = createModelSelect(undefined);
    expect(state.multiple).toBe(false);
    store.value = ['apple'];
    expect(state.multiple).toBe(true);
    expect(state.label).toEqual(['Apple']);
    expect(isSelected(options.apple)).toBe(true);
    root._h_model.set('banana');
    expect(store.value).toEqual(['apple', 'banana']);
  });

  // Each option registers its listener before its own label effect, so the last
  // option to mount still resolves a preselected value pointing at it. The
  // label refresh an option schedules runs once its microtask is reached.
  it('resolves a preselected value whose option registers last at mount', async () => {
    const { options, state } = createModelSelect('banana');
    await flushMicrotasks();
    expect(state.label).toEqual(['Banana']);
    expect(isSelected(options.banana)).toBe(true);
    expect(isSelected(options.apple)).toBe(false);
  });

  // x-html sets up the markup it inserts inside its own effect. A select that
  // read its label there subscribed that effect, so resolving the label made
  // x-html insert a new select, which subscribed it again, without end.
  it('subscribes no enclosing effect to its label while it mounts', async () => {
    const { effect } = createMockContext(createMockAlpine());
    let runs = 0;
    let mounted;
    effect(() => {
      runs++;
      if (!mounted) mounted = createModelSelect('banana');
    });
    await flushMicrotasks();
    expect(mounted.state.label).toEqual(['Banana']);
    expect(runs).toBe(1);
  });

  // An option's label can be reactive. Renaming the selected one reaches the
  // trigger through the refresh the option's label effect schedules.
  it('updates the trigger label when the selected option is renamed', async () => {
    const labels = createMockAlpine().reactive({ apple: 'Apple', banana: 'Banana' });
    const { state } = createModelSelect('banana', { labels });
    await flushMicrotasks();
    expect(state.label).toEqual(['Banana']);
    labels.banana = 'Yellow banana';
    await flushMicrotasks();
    expect(state.label).toEqual(['Yellow banana']);
  });

  // Without x-model there is no model effect, so the scheduled refresh is the
  // only thing that resolves a value the input already holds.
  it('resolves a preselected value on an input without x-model once the scheduled refresh runs', async () => {
    const { options, state } = createModelSelect('banana', { model: false });
    await flushMicrotasks();
    expect(state.label).toEqual(['Banana']);
    expect(isSelected(options.banana)).toBe(true);
    expect(isSelected(options.apple)).toBe(false);
  });

  // The input keeps the model value even when no option carries it, so the
  // old label must not survive on the trigger. Without x-model there is no
  // model effect, and the option leaving is what refreshes the label.
  it.each([
    ['with x-model', true],
    ['without x-model', false],
  ])('shows the placeholder when the selected option is removed, %s', async (_, model) => {
    const mounted = createModelSelect('banana', { model });
    const { root, state } = mounted;
    await flushMicrotasks();
    expect(display(root).innerText).toBe('Banana');
    removeOption(mounted, 'banana');
    await flushMicrotasks();
    expect(state.label).toEqual([]);
    expect(display(root).innerText).toBe('Select');
    expect(display(root).classList.contains('text-muted-foreground')).toBe(true);
  });

  it('shows the placeholder when the value matches no option', async () => {
    const { root, input, store, state } = createModelSelect('banana');
    await flushMicrotasks();
    input.value = 'nope';
    store.value = 'nope';
    expect(state.label).toEqual([]);
    expect(display(root).innerText).toBe('Select');
    expect(display(root).classList.contains('text-muted-foreground')).toBe(true);
    input.value = 'apple';
    store.value = 'apple';
    expect(display(root).innerText).toBe('Apple');
    expect(display(root).classList.contains('text-muted-foreground')).toBe(false);
  });

  it('keeps the selected label when the placeholder attribute changes', async () => {
    const { root, input } = createModelSelect('banana');
    await flushMicrotasks();
    input.setAttribute('placeholder', 'Pick');
    await flushMicrotasks();
    expect(display(root).innerText).toBe('Banana');
  });

  // data-value is an attribute, so it is always a string, while an id from a
  // JSON API is a number. The option has to be found by the string form.
  it('selects the option whose data-value is the string form of a number model', async () => {
    const { root, store, options, state } = createModelSelect(2, { labels: { 1: 'One', 2: 'Two' } });
    await flushMicrotasks();
    expect(state.label).toEqual(['Two']);
    expect(isSelected(options[2])).toBe(true);
    expect(isSelected(options[1])).toBe(false);
    expect(display(root).innerText).toBe('Two');
    store.value = 1;
    expect(state.label).toEqual(['One']);
    expect(isSelected(options[1])).toBe(true);
    expect(isSelected(options[2])).toBe(false);
  });

  it('selects the options of an array of numbers', async () => {
    const { store, options, state } = createModelSelect([1, 2], { labels: { 1: 'One', 2: 'Two' } });
    await flushMicrotasks();
    expect(state.multiple).toBe(true);
    expect(state.label).toEqual(['One', 'Two']);
    store.value = [2];
    expect(state.label).toEqual(['Two']);
    expect(isSelected(options[1])).toBe(false);
    expect(isSelected(options[2])).toBe(true);
  });

  // Without x-model.number a pick is a string, like on a native select, and a
  // string pick still removes the number item it names.
  it('writes a pick back as a string without x-model.number', () => {
    const single = createModelSelect(2, { labels: { 1: 'One', 2: 'Two' } });
    single.root._h_model.set('1');
    expect(single.store.value).toBe('1');
    const multiple = createModelSelect([1], { labels: { 1: 'One', 2: 'Two' } });
    multiple.root._h_model.set('2');
    expect(multiple.store.value).toEqual([1, '2']);
    multiple.root._h_model.set('1');
    expect(multiple.store.value).toEqual(['2']);
  });

  it('writes a pick back as a number with x-model.number', () => {
    const { root, store, state } = createModelSelect(2, { labels: { 1: 'One', 2: 'Two' }, number: true });
    root._h_model.set('1');
    expect(store.value).toBe(1);
    expect(state.label).toEqual(['One']);
  });

  it('pushes and removes numbers in an array model with x-model.number', () => {
    const { root, store } = createModelSelect([], { labels: { 1: 'One', 2: 'Two' }, number: true });
    root._h_model.set('2');
    expect(store.value).toEqual([2]);
    root._h_model.set('1');
    expect(store.value).toEqual([2, 1]);
    root._h_model.set('2');
    expect(store.value).toEqual([1]);
  });

  it('keeps a data-value that does not read as a number a string under x-model.number', () => {
    const { root, store } = createModelSelect('', { labels: { apple: 'Apple' }, number: true });
    root._h_model.set('apple');
    expect(store.value).toBe('apple');
  });

  // A re-click of the selected option clears only a clearable select, and a
  // cleared number model is null, the value Alpine's own .number writes for
  // an empty one. A string model still clears to ''.
  it('clears a number model to null on a clearable re-click and leaves it alone otherwise', async () => {
    const kept = createModelSelect(2, { labels: { 1: 'One', 2: 'Two' }, number: true });
    await flushMicrotasks();
    kept.options[2].click();
    expect(kept.store.value).toBe(2);
    expect(kept.state.label).toEqual(['Two']);

    const cleared = createModelSelect(2, { labels: { 1: 'One', 2: 'Two' }, number: true });
    cleared.root.setAttribute('data-clearable', 'true');
    await flushMicrotasks();
    cleared.options[2].click();
    expect(cleared.store.value).toBe(null);
    expect(cleared.state.label).toEqual([]);

    const string = createModelSelect('banana');
    string.root.setAttribute('data-clearable', 'true');
    await flushMicrotasks();
    string.options.banana.click();
    expect(string.store.value).toBe('');
  });
});

// The trigger label is refreshed once per select per microtask, not once per
// option: a refresh walks every option, so refreshing from each option's label
// effect made mounting n options, and every later value change, cost n * n.
describe('h-select-option label refresh cost', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  function createCountingSelect(count, initialValue) {
    const store = createMockAlpine().reactive({ value: initialValue });
    const root = document.createElement('div');
    document.body.appendChild(root);
    mountDirective(selectPlugin, 'h-select', root, { modifiers: [] });

    const input = document.createElement('input');
    input.type = 'text';
    input._x_model = { get: () => store.value, set: (value) => (store.value = value) };
    root.appendChild(input);
    mountDirective(selectPlugin, 'h-select-input', input, { original: 'x-h-select-input', expression: '' });

    const state = root._h_select;
    const refresh = state.refreshLabel;
    const counter = { refreshes: 0 };
    state.refreshLabel = () => {
      counter.refreshes++;
      refresh();
    };
    for (let i = 1; i <= count; i++) {
      const option = document.createElement('div');
      option.setAttribute('data-value', String(i));
      root.appendChild(option);
      mountDirective(selectPlugin, 'h-select-option', option, { original: 'x-h-select-option', expression: `'Option ${i}'` }, { evaluateLater: () => (cb) => cb(`Option ${i}`) });
    }
    return { store, state, counter };
  }

  it('refreshes the label once for all the options mounted in one turn', async () => {
    const { state, counter } = createCountingSelect(200, '42');
    await flushMicrotasks();
    expect(counter.refreshes).toBe(1);
    expect(state.label).toEqual(['Option 42']);
  });

  it('does not re-run the option label effects when the value changes', async () => {
    const { store, state, counter } = createCountingSelect(200, '42');
    await flushMicrotasks();
    counter.refreshes = 0;
    store.value = '7';
    await flushMicrotasks();
    expect(counter.refreshes).toBe(0);
    expect(state.label).toEqual(['Option 7']);
  });
});

function createSelectPopupSetup(stateOverrides = {}) {
  const container = document.createElement('div');
  const selectEl = document.createElement('div');
  const fakeTrigger = document.createElement('button');
  selectEl._h_select = {
    labelId: undefined,
    ariaLabelledby: undefined,
    ariaLabel: undefined,
    trigger: fakeTrigger,
    controls: 'hsc-test',
    expanded: false,
    multiple: false,
    ...stateOverrides,
  };
  const content = document.createElement('div');
  const list = document.createElement('div');
  content.appendChild(list);
  selectEl.appendChild(content);
  container.appendChild(selectEl);
  document.body.appendChild(container);
  return { container, selectEl, content, list };
}

describe('h-select-content', () => {
  it('applies base classes', () => {
    const { content } = createSelectPopupSetup();
    mountDirective(selectPlugin, 'h-select-content', content, {
      original: 'x-h-select-content',
    });
    expect(content.classList.contains('absolute')).toBe(true);
    expect(content.classList.contains('bg-popover')).toBe(true);
    expect(content.classList.contains('hidden')).toBe(true);
  });

  // The popup is a plain container: the list inside it owns the listbox role and
  // does the scrolling, so a search row above it never scrolls away.
  it('is a column that does not scroll and carries no padding', () => {
    const { content } = createSelectPopupSetup();
    mountDirective(selectPlugin, 'h-select-content', content, {
      original: 'x-h-select-content',
    });
    expect(content.classList.contains('flex')).toBe(true);
    expect(content.classList.contains('flex-col')).toBe(true);
    expect(content.classList.contains('overflow-hidden')).toBe(true);
    expect(content.classList.contains('overflow-y-auto')).toBe(false);
    expect(content.classList.contains('p-1')).toBe(false);
  });

  it('sets data-slot and takes no listbox semantics', () => {
    const { content } = createSelectPopupSetup();
    mountDirective(selectPlugin, 'h-select-content', content, {
      original: 'x-h-select-content',
    });
    expect(content.getAttribute('data-slot')).toBe('select-content');
    expect(content.hasAttribute('role')).toBe(false);
    expect(content.hasAttribute('id')).toBe(false);
    expect(content.hasAttribute('tabindex')).toBe(false);
    expect(content.hasAttribute('aria-labelledby')).toBe(false);
    expect(content.hasAttribute('aria-multiselectable')).toBe(false);
  });

  it('calls cleanup', () => {
    const { content } = createSelectPopupSetup();
    const { ctx } = mountDirective(selectPlugin, 'h-select-content', content, {
      original: 'x-h-select-content',
    });
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  describe('open and close', () => {
    function mountReactiveContent() {
      const { selectEl, content } = createSelectPopupSetup();
      selectEl._h_select = createMockAlpine().reactive(selectEl._h_select);
      mountDirective(selectPlugin, 'h-select-content', content, {
        original: 'x-h-select-content',
      });
      return { selectEl, content };
    }

    afterEach(() => {
      vi.useRealTimers();
    });

    it('stops intercepting pointer events the moment the close starts', () => {
      const { selectEl, content } = mountReactiveContent();
      selectEl._h_select.expanded = true;
      expect(content.classList.contains('hidden')).toBe(false);
      expect(content.classList.contains('pointer-events-none')).toBe(false);
      selectEl._h_select.expanded = false;
      expect(content.classList.contains('pointer-events-none')).toBe(true);
      expect(content.classList.contains('hidden')).toBe(false);
      content.dispatchEvent(new Event('transitionend'));
      expect(content.classList.contains('hidden')).toBe(true);
    });

    it('hides via the fallback timer when transitionend never fires', () => {
      vi.useFakeTimers();
      const { selectEl, content } = mountReactiveContent();
      selectEl._h_select.expanded = true;
      selectEl._h_select.expanded = false;
      expect(content.classList.contains('hidden')).toBe(false);
      vi.advanceTimersByTime(250);
      expect(content.classList.contains('hidden')).toBe(true);
    });

    // A transitionend from the abandoned close used to pass the old opacity-0
    // class guard and wedge the reopened popup hidden.
    it('ignores a late transitionend when reopened mid-fade', () => {
      const { selectEl, content } = mountReactiveContent();
      selectEl._h_select.expanded = true;
      selectEl._h_select.expanded = false;
      selectEl._h_select.expanded = true;
      expect(content.classList.contains('pointer-events-none')).toBe(false);
      content.dispatchEvent(new Event('transitionend'));
      expect(content.classList.contains('hidden')).toBe(false);
    });

    it('limits the popup to the room in view, 4px from the edge', () => {
      const { selectEl, content } = mountReactiveContent();
      selectEl._h_select.expanded = true;
      autoUpdate.mock.calls.at(-1)[2]();
      const { apply } = size.mock.calls.at(-1)[0];
      apply({ availableWidth: 300, availableHeight: 200, elements: { floating: content } });
      expect(content.style.maxWidth).toBe('296px');
      expect(content.style.maxHeight).toBe('196px');
      // Less room than the 4px left to the edge is no room at all, never a
      // negative size the browser would ignore.
      apply({ availableWidth: 2, availableHeight: -8, elements: { floating: content } });
      expect(content.style.maxWidth).toBe('0px');
      expect(content.style.maxHeight).toBe('0px');
    });
  });
});

describe('h-select-list', () => {
  const mountList = (list) => mountDirective(selectPlugin, 'h-select-list', list, { original: 'x-h-select-list' });

  it('keeps an id written on the list, follows a bound one that changes, and registers itself', async () => {
    const { list, selectEl } = createSelectPopupSetup();
    list.setAttribute('id', '1st.list');
    mountList(list);
    expect(list.getAttribute('id')).toBe('1st.list');
    expect(selectEl._h_select.controls).toBe('1st.list');
    expect(selectEl._h_select.list).toBe(list);
    list.setAttribute('id', 'bound');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(selectEl._h_select.controls).toBe('bound');
  });

  it('is the listbox and the scroll container', () => {
    const { list, selectEl } = createSelectPopupSetup();
    mountList(list);
    expect(list.getAttribute('data-slot')).toBe('select-list');
    expect(list.getAttribute('role')).toBe('listbox');
    expect(list.getAttribute('tabindex')).toBe('-1');
    expect(list.getAttribute('id')).toBe(selectEl._h_select.controls);
    expect(list.classList.contains('overflow-y-auto')).toBe(true);
    expect(list.classList.contains('min-h-0')).toBe(true);
    expect(list.classList.contains('p-1')).toBe(true);
  });

  // An unnamed select used to leave aria-labelledby="undefined" on the listbox,
  // pointing it at an id that cannot exist.
  it('leaves the listbox unnamed when the select has no label', () => {
    const { list } = createSelectPopupSetup();
    mountList(list);
    expect(list.hasAttribute('aria-labelledby')).toBe(false);
    expect(list.hasAttribute('aria-label')).toBe(false);
  });

  it('names the listbox from the resolved select label', () => {
    const { list } = createSelectPopupSetup({ ariaLabelledby: 'label-id' });
    mountList(list);
    expect(list.getAttribute('aria-labelledby')).toBe('label-id');
    expect(list.hasAttribute('aria-label')).toBe(false);
  });

  it('falls back to aria-label for the listbox name', () => {
    const { list } = createSelectPopupSetup({ ariaLabel: 'Country' });
    mountList(list);
    expect(list.getAttribute('aria-label')).toBe('Country');
    expect(list.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('marks the listbox multiselectable only for a multiple select', () => {
    const { list } = createSelectPopupSetup();
    mountList(list);
    expect(list.hasAttribute('aria-multiselectable')).toBe(false);

    const multiple = createSelectPopupSetup({ multiple: true });
    mountList(multiple.list);
    expect(multiple.list.getAttribute('aria-multiselectable')).toBe('true');
  });

  it('throws outside a select', () => {
    const el = document.createElement('div');
    expect(() => mountList(el)).toThrow();
  });
});

describe('h-select-separator', () => {
  it('applies base classes and attributes', () => {
    const el = document.createElement('div');
    mountDirective(selectPlugin, 'h-select-separator', el);
    expect(el.classList.contains('bg-border')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('select-separator');
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.getAttribute('role')).toBe('none');
  });
});

describe('h-select-group', () => {
  it('exposes the group role and data-slot', () => {
    const el = document.createElement('div');
    mountDirective(selectPlugin, 'h-select-group', el);
    expect(el.getAttribute('data-slot')).toBe('select-group');
    // Without the role the listbox owns a generic element and the group label is
    // dropped.
    expect(el.getAttribute('role')).toBe('group');
  });

  function mountGroupWithLabel({ groupAttrs = {}, labelId } = {}) {
    const group = document.createElement('div');
    for (const [name, value] of Object.entries(groupAttrs)) group.setAttribute(name, value);
    document.body.appendChild(group);
    mountDirective(selectPlugin, 'h-select-group', group);
    const label = document.createElement('div');
    if (labelId) label.setAttribute('id', labelId);
    group.appendChild(label);
    mountDirective(selectPlugin, 'h-select-label', label);
    return { group, label };
  }

  it('is named by its label, keeping an id written on the label and following a bound one', async () => {
    const { group, label } = mountGroupWithLabel({ labelId: 'own' });
    expect(label.getAttribute('id')).toBe('own');
    expect(group.getAttribute('aria-labelledby')).toBe('own');
    label.setAttribute('id', 'bound');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(group.getAttribute('aria-labelledby')).toBe('bound');
  });

  it('keeps a name written on the group', () => {
    expect(mountGroupWithLabel({ groupAttrs: { 'aria-labelledby': 'heading' } }).group.getAttribute('aria-labelledby')).toBe('heading');
    const { group } = mountGroupWithLabel({ groupAttrs: { 'aria-label': 'Fruits' } });
    expect(group.getAttribute('aria-label')).toBe('Fruits');
    expect(group.hasAttribute('aria-labelledby')).toBe(false);
  });
});

describe('h-select-label', () => {
  it('applies base classes and sets data-slot', () => {
    const el = document.createElement('div');
    mountDirective(selectPlugin, 'h-select-label', el);
    expect(el.classList.contains('text-muted-foreground')).toBe(true);
    expect(el.classList.contains('text-xs')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('select-label');
  });
});

describe('h-select-option', () => {
  // Mount a real h-select on a host so the option gets a genuine reactive
  // _h_select ancestor state (findAncestorState walks parentElement).
  function mountOption(bindings = {}, { description, children = [], value, evaluateLater } = {}) {
    const host = document.createElement('div');
    document.body.appendChild(host);
    mountDirective(selectPlugin, 'h-select', host, { modifiers: [] });
    host._h_model = { get: () => '', set: () => {} };
    host._h_select.refreshLabel = () => {};

    const option = document.createElement('div');
    if (value != null) option.setAttribute('data-value', value);
    if (description != null) option.setAttribute('data-description', description);
    for (const child of children) option.appendChild(child);
    host.appendChild(option);

    const label = bindings.expression ? bindings.expression.replace(/^'|'$/g, '') : '';
    const ctx = mountDirective(selectPlugin, 'h-select-option', option, { original: 'x-h-select-option', expression: bindings.expression ?? '', ...bindings }, { evaluateLater: evaluateLater ?? (() => (cb) => cb(label)) });
    return { host, option, state: host._h_select, ctx: ctx.ctx };
  }

  const labelOf = (option) => option.querySelector(`#${option.getAttribute('aria-labelledby')}`);

  it('lays out the checkmark in flow on the right (order-last + ml-auto, no absolute)', () => {
    const { option } = mountOption({ expression: "'Apple'" });
    const indicator = option.querySelector('span[aria-hidden="true"]');
    expect(indicator).toBeTruthy();
    expect(indicator.classList.contains('order-last')).toBe(true);
    expect(indicator.classList.contains('ml-auto')).toBe(true);
    expect(indicator.classList.contains('absolute')).toBe(false);
    expect(option.classList.contains('relative')).toBe(false);
    expect(option.classList.contains('pr-8')).toBe(false);
  });

  it('pins a leading svg/img first and sizes an image', () => {
    const { option } = mountOption({ expression: "'Apple'" });
    expect(option.classList.contains('[&>svg]:order-first')).toBe(true);
    expect(option.classList.contains('[&>img]:order-first')).toBe(true);
    expect(option.classList.contains('[&>img:not([class*="size-"])]:size-4')).toBe(true);
    expect(option.classList.contains('[&>img]:pointer-events-none')).toBe(true);
  });

  it('leaves consumer-authored media accessibility to the author', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const img = document.createElement('img');
    const { option } = mountOption({ expression: "'Apple'" }, { children: [svg, img] });
    // The component must not inject aria-hidden or alt onto author media.
    expect(option.querySelector('svg').hasAttribute('aria-hidden')).toBe(false);
    expect(option.querySelector('img').hasAttribute('aria-hidden')).toBe(false);
    expect(option.querySelector('img').hasAttribute('alt')).toBe(false);
  });

  it('sets the accessible name from the label only', () => {
    const { option } = mountOption({ expression: "'Apple'" }, { description: 'A red fruit' });
    const labelledby = option.getAttribute('aria-labelledby');
    const labelEl = option.querySelector(`#${labelledby}`);
    expect(labelEl.innerText).toBe('Apple');
    // The description must not leak into the label element.
    expect(labelEl.innerText).not.toContain('red fruit');
  });

  it('takes the text written inside the option as the label when there is no expression', () => {
    const evaluateLater = vi.fn();
    const { option } = mountOption({}, { children: [document.createTextNode('\n  Granny\n  Smith\n')], evaluateLater });
    expect(labelOf(option).textContent).toBe('Granny Smith');
    expect(evaluateLater).not.toHaveBeenCalled();
    // The written text is not shown a second time beside the label.
    expect([...option.childNodes].some((node) => node.nodeType === Node.TEXT_NODE)).toBe(false);
  });

  it.each([null, undefined])('takes the text written inside the option as the label when the expression gives %s', (value) => {
    const { option } = mountOption({ expression: 'label' }, { children: [document.createTextNode('Apple')], evaluateLater: () => (cb) => cb(value) });
    expect(labelOf(option).textContent).toBe('Apple');
  });

  it('replaces the text written inside the option with the label of the expression', () => {
    const { option } = mountOption({ expression: 'label' }, { children: [document.createTextNode('Apple')], evaluateLater: () => (cb) => cb('Pear') });
    expect(labelOf(option).textContent).toBe('Pear');
    expect(option.textContent).not.toContain('Apple');
  });

  it('shows the text written inside the option again when the expression turns null', () => {
    const state = createMockAlpine().reactive({ label: 'Pear' });
    const { option } = mountOption({ expression: 'label' }, { children: [document.createTextNode('Apple')], evaluateLater: () => (cb) => cb(state.label) });
    expect(labelOf(option).textContent).toBe('Pear');
    state.label = null;
    expect(labelOf(option).textContent).toBe('Apple');
  });

  it('keeps a leading svg or img out of the written label and in the option', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
    title.textContent = 'Star';
    svg.appendChild(title);
    const img = document.createElement('img');
    img.setAttribute('alt', 'Flag');
    const span = document.createElement('span');
    span.textContent = 'Smith';
    const { option } = mountOption({}, { children: [svg, document.createTextNode('Granny '), span, img, document.createComment('note')], evaluateLater: vi.fn() });
    expect(labelOf(option).textContent).toBe('Granny Smith');
    expect(svg.parentNode).toBe(option);
    expect(img.parentNode).toBe(option);
    // An element with text is taken into the label, so it is not shown twice.
    expect(span.isConnected).toBe(false);
  });

  // Each of these replaces the content of its element, and the label and check mark with it.
  it.each(['x-text', 'x-html', 'x-h-translate', 'x-h-date-format', 'x-h-include'])('throws for %s on the option itself', (attribute) => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    mountDirective(selectPlugin, 'h-select', host, { modifiers: [] });
    const option = document.createElement('div');
    option.setAttribute(attribute, 'label');
    host.appendChild(option);
    expect(() => mountDirective(selectPlugin, 'h-select-option', option, { original: 'x-h-select-option', expression: '' })).toThrow(`x-h-select-option cannot be used on an element with ${attribute}, give the label as its expression`);
  });

  it('renders a muted description and wires aria-describedby when data-description is set', () => {
    const { option } = mountOption({ expression: "'Apple'" }, { description: 'A red fruit' });
    const describedby = option.getAttribute('aria-describedby');
    expect(describedby).toBeTruthy();
    const descEl = option.querySelector(`#${describedby}`);
    expect(descEl.textContent).toBe('A red fruit');
    expect(descEl.classList.contains('text-muted-foreground')).toBe(true);
    expect(descEl.classList.contains('text-xs')).toBe(true);
  });

  it('shifts the description color to primary-foreground when the option is focused', () => {
    const { option } = mountOption({ expression: "'Apple'" }, { description: 'A red fruit' });
    const descEl = option.querySelector(`#${option.getAttribute('aria-describedby')}`);
    expect(descEl.classList.contains('[[data-slot=select-option]:focus_&]:text-primary-foreground/80')).toBe(true);
  });

  it('adds no description element or aria-describedby without data-description', () => {
    const { option } = mountOption({ expression: "'Apple'" });
    expect(option.hasAttribute('aria-describedby')).toBe(false);
    expect(option.querySelector('.text-xs')).toBeNull();
  });

  // The rendered text needs a fresh layout, which the option before has just
  // undone by hiding itself, so a long list was laid out once per option.
  it.each(['starts-with', 'contains', 'contains-each'])('filters with %s without reading the rendered text', (filter) => {
    const { host, option } = mountOption({ expression: "'Apple'" }, { description: 'A red fruit' });
    const search = document.createElement('div');
    search.setAttribute('data-filter', filter);
    search.setAttribute('data-include-desc', 'true');
    host.appendChild(search);
    mountDirective(selectPlugin, 'h-select-search', search, { original: 'x-h-select-search' });
    const input = search.querySelector('input');
    const read = vi.spyOn(HTMLElement.prototype, 'innerText', 'get');
    try {
      input.value = 'pear';
      input.dispatchEvent(new Event('input'));
      expect(option.classList.contains('hidden')).toBe(true);
      input.value = filter === 'starts-with' ? 'app' : 'red';
      input.dispatchEvent(new Event('input'));
      expect(option.classList.contains('hidden')).toBe(false);
      expect(read).not.toHaveBeenCalled();
    } finally {
      read.mockRestore();
    }
  });

  it('updates the description when the data-description attribute changes', async () => {
    const { option } = mountOption({ expression: "'Apple'" }, { description: 'Old' });
    const describedby = option.getAttribute('aria-describedby');
    option.setAttribute('data-description', 'New');
    // MutationObserver callbacks are microtasks.
    await new Promise((r) => setTimeout(r, 0));
    expect(option.querySelector(`#${describedby}`).textContent).toBe('New');
  });

  it('filters on the label only when the search does not include descriptions', () => {
    const { option, state } = mountOption({ expression: "'Apple'" }, { description: 'A tropical fruit' });
    state.includeDesc = false;
    state.filterType = 1; // contains
    state.search = 'tropical';
    expect(option.classList.contains('hidden')).toBe(true);
    state.search = 'appl';
    expect(option.classList.contains('hidden')).toBe(false);
  });

  it('filters on the description too when includeDesc is set (contains)', () => {
    const { option, state } = mountOption({ expression: "'Apple'" }, { description: 'A tropical fruit' });
    state.includeDesc = true;
    state.filterType = 1; // contains
    state.search = 'tropical';
    expect(option.classList.contains('hidden')).toBe(false);
  });

  it('keeps starts-with keyed on the label even when includeDesc is set', () => {
    const { option, state } = mountOption({ expression: "'Apple'" }, { description: 'tropical fruit' });
    state.includeDesc = true;
    state.filterType = 0; // starts-with
    state.search = 'tropical';
    expect(option.classList.contains('hidden')).toBe(true);
    state.search = 'app';
    expect(option.classList.contains('hidden')).toBe(false);
  });

  it('selects in multiple mode through _h_model.set with the raw value, not a direct push', () => {
    const { host, option } = mountOption({ expression: "'Apple'" }, { value: 'apple' });
    host._h_select.multiple = true;
    const model = [];
    const set = vi.fn();
    host._h_model = { get: () => model, set };
    option.click();
    expect(set).toHaveBeenCalledTimes(1);
    expect(set).toHaveBeenCalledWith('apple');
    // The option must not touch the model array itself.
    expect(model).toEqual([]);
  });

  it('deselects in multiple mode through _h_model.set, never splicing the model itself', () => {
    const { host, option } = mountOption({ expression: "'Apple'" }, { value: 'apple' });
    host._h_select.multiple = true;
    const model = ['apple'];
    const set = vi.fn();
    host._h_model = { get: () => model, set };
    option.click();
    expect(set).toHaveBeenCalledTimes(1);
    expect(set).toHaveBeenCalledWith('apple');
    expect(model).toEqual(['apple']);
  });

  // Encodes the reported corruption: one deselect used to leave [['apple']] in the
  // model (splice's return value pushed back in by set) instead of [].
  it('round-trips select and deselect against the model toggle without nesting arrays', () => {
    const { host, option } = mountOption({ expression: "'Apple'" }, { value: 'apple' });
    host._h_select.multiple = true;
    const model = ['apple'];
    host._h_model = {
      get: () => model,
      set: (value) => {
        const vIndex = model.indexOf(value);
        if (vIndex > -1) model.splice(vIndex, 1);
        else model.push(value);
      },
    };
    option.click();
    expect(model).toEqual([]);
    option.click();
    expect(model).toEqual(['apple']);
  });

  // data-value is always a string, so the listener matches a model value by
  // its string form, and a re-click of the current number never rewrites it.
  it('matches a number model by the string form of data-value', () => {
    const { host, option, state } = mountOption({ expression: "'Two'" }, { value: '2' });
    expect(state.listeners[0](2)).toBe('Two');
    expect(option.getAttribute('aria-selected')).toBe('true');
    expect(state.listeners[0]([2])).toBe('Two');
    expect(state.listeners[0](3)).toBe('');
    expect(option.getAttribute('aria-selected')).toBe('false');
    const set = vi.fn();
    host._h_model = { get: () => 2, set };
    option.click();
    expect(set).not.toHaveBeenCalled();
    host.setAttribute('data-clearable', 'true');
    option.click();
    expect(set).toHaveBeenCalledWith('');
  });

  it('reads data-include-desc on the search element into reactive state', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    mountDirective(selectPlugin, 'h-select', host, { modifiers: [] });
    const search = document.createElement('div');
    search.setAttribute('data-include-desc', 'true');
    host.appendChild(search);
    mountDirective(selectPlugin, 'h-select-search', search, { original: 'x-h-select-search' });
    expect(host._h_select.includeDesc).toBe(true);
  });
});

describe('h-select-search', () => {
  function mountSearch(attrs = {}) {
    const host = document.createElement('div');
    document.body.appendChild(host);
    mountDirective(selectPlugin, 'h-select', host, { modifiers: [] });
    const search = document.createElement('div');
    for (const [name, value] of Object.entries(attrs)) search.setAttribute(name, value);
    host.appendChild(search);
    const { ctx } = mountDirective(selectPlugin, 'h-select-search', search, { original: 'x-h-select-search' });
    return { host, search, ctx, input: search.querySelector('input') };
  }

  // The combobox has to be the focusable input. On the wrapper the role sat on an
  // element no keyboard user could reach.
  it("follows the list's id in aria-controls", () => {
    const { host, input } = mountSearch();
    host._h_select.controls = 'own';
    expect(input.getAttribute('aria-controls')).toBe('own');
  });

  it('puts the combobox semantics on the input, not on the row', () => {
    const { host, search, input } = mountSearch();
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-controls')).toBe(host._h_select.controls);
    expect(input.getAttribute('aria-haspopup')).toBe('listbox');
    expect(input.getAttribute('aria-autocomplete')).toBe('list');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(search.hasAttribute('role')).toBe(false);
    expect(search.hasAttribute('aria-controls')).toBe(false);
    expect(search.hasAttribute('aria-expanded')).toBe(false);
    expect(search.getAttribute('data-slot')).toBe('select-search');
  });

  it('names the search input, overridably', () => {
    expect(mountSearch().input.getAttribute('aria-label')).toBe('Search');
    expect(mountSearch({ 'aria-label': 'Filter fruits' }).input.getAttribute('aria-label')).toBe('Filter fruits');
  });

  it('follows a later change of its name, also while the list is open, until cleanup', async () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    const { host, search, ctx, input } = mountSearch({ 'aria-label': 'Filter fruits' });
    host._h_select.expanded = true;
    search.setAttribute('aria-label', 'Търсене на плод');
    await flush();
    expect(input.getAttribute('aria-label')).toBe('Търсене на плод');

    search.removeAttribute('aria-label');
    await flush();
    expect(input.getAttribute('aria-label')).toBe('Search');

    // The filter the same element sets still applies.
    search.setAttribute('data-filter', 'none');
    await flush();
    expect(input.getAttribute('aria-autocomplete')).toBe('both');

    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    search.setAttribute('aria-label', 'Filter fruits');
    await flush();
    expect(input.getAttribute('aria-label')).toBe('Search');
  });

  // A paste, a drop, dictation, autofill and an input method's commit put
  // text in the field without a key being released.
  it('filters on text that arrives without a key', () => {
    const { host, input } = mountSearch();
    input.value = 'Ban';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(host._h_select.search).toBe('ban');
  });

  it('filters once data-filter changes from none to a filter', async () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    const { host, search, input } = mountSearch({ 'data-filter': 'none' });
    search.setAttribute('data-filter', 'contains');
    await flush();
    input.value = 'an';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(host._h_select.search).toBe('an');
  });

  it('stops listening to the input on cleanup, whatever the filter is then', async () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    const { host, search, ctx, input } = mountSearch();
    search.setAttribute('data-filter', 'none');
    await flush();
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    input.value = 'an';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(host._h_select.search).toBe('');
  });

  it('gives the search input its own data-slot so it cannot be mistaken for the trigger', () => {
    expect(mountSearch().input.getAttribute('data-slot')).toBe('select-search-input');
  });

  // A text field below 16px makes Safari on iPhone zoom the page when it takes focus.
  it('gives the search input the text size of the text fields', () => {
    const { input } = mountSearch();
    expect(input.classList.contains('text-base')).toBe(true);
    expect(input.classList.contains('md:text-sm')).toBe(true);
    expect(input.classList.contains('text-sm')).toBe(false);
  });
});

describe('h-select-input keyboard navigation', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  function keydown(el, key) {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    el.dispatchEvent(event);
    return event;
  }

  // onKeyDown listens on the select root and acts only while the list is open,
  // so the whole chain has to be mounted and the list opened before keys do anything.
  function createOpenSelect({ count = 5, disabled = [], bareDisabled = [], hidden = [], descriptions = {}, labels, search = false, action = false, inputContext = {}, parent = document.body } = {}) {
    const root = document.createElement('div');
    parent.appendChild(root);
    mountDirective(selectPlugin, 'h-select', root, { modifiers: [] });

    const input = document.createElement('input');
    input.type = 'text';
    root.appendChild(input);
    const { ctx: inputCtx } = mountDirective(selectPlugin, 'h-select-input', input, { original: 'x-h-select-input', expression: '' }, inputContext);

    const content = document.createElement('div');
    root.appendChild(content);
    mountDirective(selectPlugin, 'h-select-content', content, { original: 'x-h-select-content' });

    if (search) {
      const searchEl = document.createElement('div');
      content.appendChild(searchEl);
      mountDirective(selectPlugin, 'h-select-search', searchEl, { original: 'x-h-select-search' });
    }

    // The list carries the id the trigger's aria-controls points at, so it is
    // what the keyboard code resolves the options from.
    const list = document.createElement('div');
    content.appendChild(list);
    mountDirective(selectPlugin, 'h-select-list', list, { original: 'x-h-select-list' });

    const options = [];
    for (let i = 0; i < count; i++) {
      const option = document.createElement('div');
      const label = labels?.[i] ?? `Option ${i + 1}`;
      if (disabled.includes(i)) option.setAttribute('aria-disabled', 'true');
      if (bareDisabled.includes(i)) option.setAttribute('aria-disabled', '');
      if (descriptions[i] != null) option.setAttribute('data-description', descriptions[i]);
      list.appendChild(option);
      mountDirective(selectPlugin, 'h-select-option', option, { original: 'x-h-select-option', expression: `'${label}'` }, { evaluateLater: () => (cb) => cb(label) });
      // After mounting: the option's filter effect clears `hidden` while the
      // search is empty, so a class set earlier would be stripped.
      if (hidden.includes(i)) option.classList.add('hidden');
      options.push(option);
    }

    // The action sits in the content after the list, outside the listbox.
    let actionEl, actionCleanup;
    if (action) {
      actionEl = document.createElement('button');
      actionEl.textContent = 'Load more';
      content.appendChild(actionEl);
      const { ctx } = mountDirective(selectPlugin, 'h-select-action', actionEl, { original: 'x-h-select-action' });
      actionCleanup = () => ctx.cleanup.mock.calls[0][0]();
    }

    // Open with Enter on the trigger rather than a click: the mock's nextTick is
    // synchronous, so a click would still be propagating when the outside-dismiss
    // listener lands on the document and would close the list again.
    root._h_select.trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
    return { root, content, list, options, input, inputCtx, action: actionEl, actionCleanup, state: root._h_select };
  }

  const tabIndexes = (options) => options.map((option) => option.getAttribute('tabindex'));

  describe('arrow keys', () => {
    it('ArrowDown focuses the first option when nothing is focused yet', () => {
      const { root, options } = createOpenSelect({ count: 3 });
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[0]);
      expect(tabIndexes(options)).toEqual(['0', '-1', '-1']);
    });

    it('ArrowUp focuses the last option when nothing is focused yet', () => {
      const { root, options } = createOpenSelect({ count: 3 });
      keydown(root, 'ArrowUp');
      expect(document.activeElement).toBe(options[2]);
      expect(tabIndexes(options)).toEqual(['-1', '-1', '0']);
    });

    it('moves the roving tab stop forward and clears the old one', () => {
      const { root, options } = createOpenSelect({ count: 3 });
      keydown(root, 'ArrowDown');
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[1]);
      expect(tabIndexes(options)).toEqual(['-1', '0', '-1']);
    });

    it('wraps from the last option to the first and back', () => {
      const { root, options } = createOpenSelect({ count: 3 });
      keydown(root, 'ArrowUp');
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[0]);
      keydown(root, 'ArrowUp');
      expect(document.activeElement).toBe(options[2]);
    });

    // An x-if can swap the list for another one after the select has opened it.
    it('walks the list that replaced the one it opened with', () => {
      const { root, content, list, options } = createOpenSelect({ count: 1 });
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[0]);

      const next = document.createElement('div');
      content.appendChild(next);
      mountDirective(selectPlugin, 'h-select-list', next, { original: 'x-h-select-list' });
      const option = document.createElement('div');
      next.appendChild(option);
      mountDirective(selectPlugin, 'h-select-option', option, { original: 'x-h-select-option', expression: "'New'" }, { evaluateLater: () => (cb) => cb('New') });
      list.remove();

      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(option);
    });
  });

  describe('when keys are handled', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    // Alpine's nextTick runs in a setTimeout, a task after the list opened, when
    // focus may already be in its search field. A nextTick that never runs
    // stands for a key pressed in between.
    it('handles a key pressed before the next tick', () => {
      const held = createMockAlpine();
      held.nextTick = () => {};
      const { root, options } = createOpenSelect({ count: 3, inputContext: { Alpine: held } });
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[0]);
    });

    // The select can be gone by the time that tick runs.
    it('adds no outside-click listener when it is removed before its tick runs', () => {
      const ticks = [];
      const held = createMockAlpine();
      held.nextTick = (fn) => ticks.push(fn);
      const { inputCtx, state } = createOpenSelect({ count: 3, inputContext: { Alpine: held } });
      expect(state.expanded).toBe(true);
      inputCtx.cleanup.mock.calls.forEach(([fn]) => fn());
      const added = vi.spyOn(document, 'addEventListener');
      ticks.forEach((fn) => fn());
      expect(added).not.toHaveBeenCalled();
      added.mockRestore();
    });

    it('keeps the list open after the Enter on the trigger that opened it', () => {
      const { root, state } = createOpenSelect({ count: 3 });
      keydown(root, 'Escape');
      expect(state.expanded).toBe(false);
      // A bubbling Enter reaches the root after the trigger's own handler opened the list.
      keydown(state.trigger, 'Enter');
      expect(state.expanded).toBe(true);
    });

    // The trigger's own toggle closes the list, and the root handler, which the
    // key reaches next, leaves it closed.
    it('closes the list on Space on the trigger', () => {
      const { state } = createOpenSelect({ count: 3 });
      keydown(state.trigger, ' ');
      expect(state.expanded).toBe(false);
    });

    // A timer that never runs stands for a key pressed right after Space, which must find the list open.
    it('opens the list on Space on the trigger without waiting for a timer', () => {
      vi.useFakeTimers();
      const { root, state } = createOpenSelect({ count: 3 });
      keydown(root, 'Escape');
      expect(state.expanded).toBe(false);
      keydown(state.trigger, ' ');
      expect(state.expanded).toBe(true);
    });

    it('does nothing while the list is closed', () => {
      const { root, options, state } = createOpenSelect({ count: 3 });
      keydown(root, 'Escape');
      keydown(root, 'ArrowDown');
      expect(options).not.toContain(document.activeElement);
      expect(document.activeElement).toBe(state.trigger);
    });

    it('stops listening on cleanup', () => {
      const { root, options, inputCtx } = createOpenSelect({ count: 3 });
      for (const [fn] of inputCtx.cleanup.mock.calls) fn();
      keydown(root, 'ArrowDown');
      expect(options).not.toContain(document.activeElement);
    });
  });

  // The trigger comes after the popup in the DOM, and the popup stays rendered
  // while it fades out. The browser's own Tab has to go on from the trigger,
  // past a popup that can no longer take focus, so the key is never prevented.
  describe('Tab', () => {
    it('closes the list, hands focus to the trigger and takes the popup out of the tab order', () => {
      const { root, content, options, state } = createOpenSelect({ count: 2 });
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[0]);
      const event = keydown(options[0], 'Tab');
      expect(event.defaultPrevented).toBe(false);
      expect(state.expanded).toBe(false);
      expect(document.activeElement).toBe(state.trigger);
      expect(content.hasAttribute('inert')).toBe(true);
    });

    it('lets the popup take focus again on its next opening', () => {
      const { root, content, state } = createOpenSelect({ count: 2 });
      keydown(root, 'Tab');
      expect(content.hasAttribute('inert')).toBe(true);
      keydown(state.trigger, 'Enter');
      expect(state.expanded).toBe(true);
      expect(content.hasAttribute('inert')).toBe(false);
    });

    it('closes the list from the search field', () => {
      const { content, state } = createOpenSelect({ count: 2, search: true });
      const search = content.querySelector('[data-slot=select-search-input]');
      const event = keydown(search, 'Tab');
      expect(event.defaultPrevented).toBe(false);
      expect(state.expanded).toBe(false);
      expect(document.activeElement).toBe(state.trigger);
      expect(content.hasAttribute('inert')).toBe(true);
    });
  });

  // The document click that closes the list arrives for a pick too.
  describe('click that closes the list', () => {
    it('leaves focus where a click outside the select put it', () => {
      const { state } = createOpenSelect({ count: 1 });
      const other = document.createElement('input');
      document.body.appendChild(other);
      other.focus();
      other.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(state.expanded).toBe(false);
      expect(document.activeElement).toBe(other);
    });

    it('hands focus back to the trigger after a click inside the select', () => {
      const { list, state } = createOpenSelect({ count: 1 });
      list.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(state.expanded).toBe(false);
      expect(document.activeElement).toBe(state.trigger);
    });
  });

  describe('disabled options', () => {
    it('ArrowDown lands on a disabled option in the middle', () => {
      const { root, options } = createOpenSelect({ count: 3, disabled: [1] });
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[0]);
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[1]);
    });

    it('ArrowDown wraps instead of landing on a trailing run of hidden options', () => {
      // Browser-verified regression: the old scan-and-wrap left focus on the
      // first skipped option when the skipped run reached the end.
      const { root, options } = createOpenSelect({ count: 5, hidden: [3, 4] });
      const visited = [];
      for (let i = 0; i < 4; i++) {
        keydown(root, 'ArrowDown');
        visited.push(options.indexOf(document.activeElement));
      }
      expect(visited).toEqual([0, 1, 2, 0]);
    });

    it('ArrowUp wraps instead of landing on a leading run of hidden options', () => {
      const { root, options } = createOpenSelect({ count: 5, hidden: [0, 1] });
      const visited = [];
      for (let i = 0; i < 4; i++) {
        keydown(root, 'ArrowUp');
        visited.push(options.indexOf(document.activeElement));
      }
      expect(visited).toEqual([4, 3, 2, 4]);
    });

    it('Home and End land on the first and last option, disabled or not', () => {
      const { root, options } = createOpenSelect({ count: 5, disabled: [0, 4] });
      keydown(root, 'End');
      expect(document.activeElement).toBe(options[4]);
      expect(tabIndexes(options)).toEqual(['-1', '-1', '-1', '-1', '0']);
      keydown(root, 'Home');
      expect(document.activeElement).toBe(options[0]);
      expect(tabIndexes(options)).toEqual(['0', '-1', '-1', '-1', '-1']);
    });

    it('PageUp and PageDown land on the first and last option, disabled or not', () => {
      const { root, options } = createOpenSelect({ count: 5, disabled: [0, 4] });
      keydown(root, 'PageDown');
      expect(document.activeElement).toBe(options[4]);
      keydown(root, 'PageUp');
      expect(document.activeElement).toBe(options[0]);
    });

    it('keeps every option reachable when they are all disabled', () => {
      const { root, options } = createOpenSelect({ count: 3, disabled: [0, 1, 2] });
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[0]);
      keydown(root, 'End');
      expect(document.activeElement).toBe(options[2]);
    });
  });

  describe('filtered options', () => {
    it('ArrowDown skips an option hidden by the search', () => {
      const { root, options } = createOpenSelect({ count: 3, hidden: [1] });
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[0]);
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[2]);
    });

    it('Home and End ignore hidden options at the ends', () => {
      const { root, options } = createOpenSelect({ count: 5, hidden: [0, 4] });
      keydown(root, 'Home');
      expect(document.activeElement).toBe(options[1]);
      keydown(root, 'End');
      expect(document.activeElement).toBe(options[3]);
    });

    it('walks only the options that survive a live search term', () => {
      const { root, options, state } = createOpenSelect({ count: 3, labels: ['Apple', 'Banana', 'Blueberry'] });
      state.search = 'b';
      expect(options[0].classList.contains('hidden')).toBe(true);
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[1]);
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[2]);
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[1]);
    });

    // The stop has to leave with the option. Left on something hidden it sits
    // outside the navigable list, and the arrows lose their place.
    it('drops the tab stop from an option the search hides', () => {
      const { root, options, state } = createOpenSelect({ count: 3, labels: ['Apple', 'Banana', 'Blueberry'] });
      keydown(root, 'ArrowDown');
      expect(tabIndexes(options)).toEqual(['0', '-1', '-1']);
      state.search = 'b';
      expect(options[0].classList.contains('hidden')).toBe(true);
      expect(options[0].getAttribute('tabindex')).toBe('-1');
    });

    it('resumes from the first visible option after the focused one is filtered out', () => {
      const { root, options, state } = createOpenSelect({ count: 3, labels: ['Apple', 'Banana', 'Blueberry'] });
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[0]);
      state.search = 'b';
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[1]);
    });

    // Filtering, then narrowing again without an arrow press in between. The
    // stop is never cleared, so it comes back on an option nobody focused.
    it('does not restore a stale tab stop when the search is cleared', () => {
      const { root, options, state } = createOpenSelect({ count: 3, labels: ['Apple', 'Banana', 'Blueberry'] });
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[0]);
      state.search = 'b';
      state.search = '';
      expect(tabIndexes(options)).toEqual(['-1', '-1', '-1']);
    });
  });

  describe('typeahead', () => {
    it('moves focus to the next option whose label starts with the key', () => {
      const { root, options } = createOpenSelect({ count: 3, labels: ['Apple', 'Banana', 'Cherry'] });
      keydown(root, 'b');
      expect(document.activeElement).toBe(options[1]);
      expect(tabIndexes(options)).toEqual(['-1', '0', '-1']);
    });

    it('cycles through repeated matches instead of sticking on the first', () => {
      const { root, options } = createOpenSelect({ count: 3, labels: ['Apple', 'Banana', 'Blueberry'] });
      keydown(root, 'b');
      expect(document.activeElement).toBe(options[1]);
      keydown(root, 'b');
      expect(document.activeElement).toBe(options[2]);
      keydown(root, 'b');
      expect(document.activeElement).toBe(options[1]);
    });

    it('matches case-insensitively', () => {
      const { root, options } = createOpenSelect({ count: 2, labels: ['Apple', 'Banana'] });
      keydown(root, 'B');
      expect(document.activeElement).toBe(options[1]);
    });

    it('matches a disabled option', () => {
      const { root, options } = createOpenSelect({ count: 3, labels: ['Apple', 'Banana', 'Blueberry'], disabled: [1] });
      keydown(root, 'b');
      expect(document.activeElement).toBe(options[1]);
    });

    it('skips a hidden option', () => {
      const { root, options } = createOpenSelect({ count: 3, labels: ['Apple', 'Banana', 'Blueberry'], hidden: [1] });
      keydown(root, 'b');
      expect(document.activeElement).toBe(options[2]);
    });

    it('does not match on the description text', () => {
      const { root } = createOpenSelect({ count: 2, labels: ['Apple', 'Cherry'], descriptions: { 0: 'Banana flavoured' } });
      const before = document.activeElement;
      keydown(root, 'b');
      expect(document.activeElement).toBe(before);
    });

    it('does nothing when no label matches', () => {
      const { root } = createOpenSelect({ count: 2, labels: ['Apple', 'Cherry'] });
      const before = document.activeElement;
      keydown(root, 'z');
      expect(document.activeElement).toBe(before);
    });

    it('forwards printable keys to the search input when the select has one', () => {
      const { root, options, state } = createOpenSelect({ count: 2, labels: ['Apple', 'Banana'], search: true });
      const focusSearch = vi.fn();
      state.focusSearch = focusSearch;
      keydown(root, 'ArrowDown');
      keydown(root, 'b');
      expect(focusSearch).toHaveBeenCalled();
      // The stop is released so the search input owns focus.
      expect(tabIndexes(options)).toEqual(['-1', '-1']);
    });

    // A modifier pressed on its own, such as the command key of a shortcut, types nothing.
    it('leaves focus on the option when a modifier key is pressed', () => {
      const { root, options } = createOpenSelect({ count: 2, search: true });
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[0]);
      for (const key of ['Control', 'Shift', 'Alt', 'Meta']) keydown(options[0], key);
      expect(document.activeElement).toBe(options[0]);
      expect(tabIndexes(options)).toEqual(['0', '-1']);
    });
  });

  describe('activation guard', () => {
    function setupWithModel(options) {
      const setup = createOpenSelect(options);
      const set = vi.fn();
      setup.root._h_model.set = set;
      setup.root._h_model.get = () => '';
      return { ...setup, set };
    }

    it('does not select a disabled option on Enter', () => {
      const { options, set } = setupWithModel({ count: 2, disabled: [1] });
      keydown(options[1], 'Enter');
      expect(set).not.toHaveBeenCalled();
    });

    it('does not select a disabled option on click', () => {
      const { options, set } = setupWithModel({ count: 2, disabled: [1] });
      options[1].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(set).not.toHaveBeenCalled();
    });

    it('still selects an enabled option on Enter and on click', () => {
      const { options, set } = setupWithModel({ count: 2 });
      keydown(options[0], 'Enter');
      expect(set).toHaveBeenCalled();
      set.mockClear();
      options[1].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(set).toHaveBeenCalled();
    });

    it('requires the explicit "true" value, so a bare aria-disabled is selectable', () => {
      const { options, set } = setupWithModel({ count: 3, bareDisabled: [1] });
      options[1].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(set).toHaveBeenCalled();
    });

    // The whole point of aria-disabled over the native attribute. Focus lands on
    // the option so it is announced, and Enter then does nothing.
    it('is reachable by the arrow keys but still cannot be selected', () => {
      const { root, options, set } = setupWithModel({ count: 2, disabled: [1] });
      keydown(root, 'ArrowDown');
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[1]);
      keydown(options[1], 'Enter');
      expect(set).not.toHaveBeenCalled();
    });

    // Activating a disabled option is a complete no-op. Closing the list would
    // read as though the key had done something.
    it('leaves the list open on Enter and Space over a disabled option', () => {
      for (const key of ['Enter', ' ']) {
        const { options, set, state } = setupWithModel({ count: 2, disabled: [1] });
        keydown(options[1], key);
        expect(set).not.toHaveBeenCalled();
        expect(state.expanded).toBe(true);
      }
    });

    it('still closes the list on Enter over an enabled option', () => {
      const { options, state } = setupWithModel({ count: 2 });
      keydown(options[0], 'Enter');
      expect(state.expanded).toBe(false);
    });
  });

  describe('custom action', () => {
    it('throws outside a select', () => {
      const button = document.createElement('button');
      document.body.appendChild(button);
      expect(() => mountDirective(selectPlugin, 'h-select-action', button, { original: 'x-h-select-action' })).toThrow('must be inside');
    });

    it('throws on an element that is not a button', () => {
      const { content } = createOpenSelect({ count: 1 });
      const div = document.createElement('div');
      content.appendChild(div);
      expect(() => mountDirective(selectPlugin, 'h-select-action', div, { original: 'x-h-select-action' })).toThrow('must be a button');
    });

    it('is a button styled like an option, under a hairline, and not a tab stop', () => {
      const { action, list } = createOpenSelect({ count: 1, action: true });
      expect(action.getAttribute('data-slot')).toBe('select-action');
      expect(action.getAttribute('type')).toBe('button');
      expect(action.getAttribute('tabindex')).toBe('-1');
      expect(action.classList.contains('rounded-sm')).toBe(true);
      expect(action.classList.contains('m-1')).toBe(true);
      expect(action.classList.contains('border-t')).toBe(false);
      expect(list.classList.contains('[&:has(~[data-slot=select-action])]:border-b')).toBe(true);
    });

    // The highlight is the action's only focus indicator, so the busy look
    // must not take it from an action that holds keyboard focus.
    it('goes plain while busy only when it does not hold keyboard focus', () => {
      const { action } = createOpenSelect({ count: 1, action: true });
      expect(action.classList.contains('aria-busy:not-focus-visible:bg-transparent')).toBe(true);
      expect(action.classList.contains('aria-busy:not-focus-visible:text-foreground')).toBe(true);
      expect(action.classList.contains('aria-busy:bg-transparent')).toBe(false);
      expect(action.classList.contains('aria-busy:text-foreground')).toBe(false);
    });

    it('registers with the select and leaves on cleanup', () => {
      const { action, state, actionCleanup } = createOpenSelect({ count: 1, action: true });
      expect(state.actions.length).toBe(1);
      expect(state.actions[0]).toBe(action);
      actionCleanup();
      expect(state.actions.length).toBe(0);
    });

    it('a click on the action leaves the list open', () => {
      const { action, list, state } = createOpenSelect({ count: 1, action: true });
      action.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(state.expanded).toBe(true);
      // The document dismiss is live: a click elsewhere in the panel still closes.
      list.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(state.expanded).toBe(false);
    });

    // The native button must get to fire its own click, so the root handler
    // may neither prevent the key nor close the list.
    it('Enter and Space on the action leave the list open and the key unprevented', () => {
      for (const key of ['Enter', ' ']) {
        const { action, state } = createOpenSelect({ count: 1, action: true });
        const event = keydown(action, key);
        expect(event.defaultPrevented).toBe(false);
        expect(state.expanded).toBe(true);
      }
    });

    it('ArrowDown moves from the last option to the action and on to the first option', () => {
      const { root, options, action } = createOpenSelect({ count: 2, action: true });
      keydown(root, 'ArrowDown');
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[1]);
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(action);
      expect(action.getAttribute('tabindex')).toBe('0');
      expect(tabIndexes(options)).toEqual(['-1', '-1']);
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[0]);
      expect(action.getAttribute('tabindex')).toBe('-1');
    });

    it('ArrowUp lands on the action from the first option and when nothing is focused yet', () => {
      const { root, options, action } = createOpenSelect({ count: 2, action: true });
      keydown(root, 'ArrowUp');
      expect(document.activeElement).toBe(action);
      keydown(root, 'ArrowUp');
      expect(document.activeElement).toBe(options[1]);
      keydown(root, 'Home');
      expect(document.activeElement).toBe(options[0]);
      keydown(root, 'ArrowUp');
      expect(document.activeElement).toBe(action);
    });

    it('End stays on the last option', () => {
      const { root, options } = createOpenSelect({ count: 2, action: true });
      keydown(root, 'End');
      expect(document.activeElement).toBe(options[1]);
    });

    it('skips a disabled action', () => {
      const { root, options, action } = createOpenSelect({ count: 2, action: true });
      action.disabled = true;
      keydown(root, 'ArrowUp');
      expect(document.activeElement).toBe(options[1]);
      keydown(root, 'ArrowDown');
      expect(document.activeElement).toBe(options[0]);
    });

    it('typeahead ignores the action', () => {
      const { root, options, action } = createOpenSelect({ count: 2, labels: ['Apple', 'Banana'], action: true });
      keydown(root, 'l');
      expect(document.activeElement).not.toBe(action);
      keydown(root, 'b');
      expect(document.activeElement).toBe(options[1]);
    });

    it('a printable key drops the tab stop from the action on its way to the search', () => {
      const { root, content, action } = createOpenSelect({ count: 1, action: true, search: true });
      keydown(root, 'ArrowUp');
      expect(document.activeElement).toBe(action);
      keydown(root, 'a');
      expect(action.getAttribute('tabindex')).toBe('-1');
      expect(document.activeElement).toBe(content.querySelector('[data-slot=select-search-input]'));
    });

    // Alpine destroys a tree before removing it, so the action still holds
    // focus when its cleanup runs.
    it('hands focus to the list when removed while focused', () => {
      const { root, list, action, actionCleanup } = createOpenSelect({ count: 1, action: true });
      keydown(root, 'ArrowUp');
      expect(document.activeElement).toBe(action);
      actionCleanup();
      expect(document.activeElement).toBe(list);
    });

    // document.activeElement stops at the host of a shadow tree, such as the
    // one a doc example renders in, so the focused action has to be looked up through it.
    it('hands focus to the list when removed while focused inside a shadow tree', () => {
      const host = document.createElement('div');
      document.body.appendChild(host);
      const shadow = host.attachShadow({ mode: 'open' });
      const { root, list, action, actionCleanup } = createOpenSelect({ count: 1, action: true, parent: shadow });
      keydown(root, 'ArrowUp');
      expect(shadow.activeElement).toBe(action);
      expect(document.activeElement).toBe(host);
      actionCleanup();
      expect(shadow.activeElement).toBe(list);
    });

    it('leaves focus alone when removed while unfocused', () => {
      const { root, options, actionCleanup } = createOpenSelect({ count: 1, action: true });
      keydown(root, 'ArrowDown');
      actionCleanup();
      expect(document.activeElement).toBe(options[0]);
    });

    it('cleanup removes the listeners', () => {
      const { action, state, actionCleanup } = createOpenSelect({ count: 1, action: true });
      actionCleanup();
      action.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(state.expanded).toBe(false);
    });
  });
});
