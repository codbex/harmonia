import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handFocus, joinField, nameByLabel } from '../../src/common/stand-in.js';
import { createMockAlpine } from '../test-utils.js';

const microtask = () => new Promise((resolve) => queueMicrotask(resolve));
// A MutationObserver reports in a microtask of its own.
const flush = () => new Promise((resolve) => setTimeout(resolve));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('handFocus', () => {
  let input;
  let trigger;
  let other;

  beforeEach(() => {
    input = document.createElement('input');
    trigger = document.createElement('button');
    other = document.createElement('button');
    document.body.append(input, trigger, other);
  });

  it('moves focus from the hidden input to the element standing in for it, a microtask later', async () => {
    handFocus(input, () => trigger);
    input.focus();
    // Still on the input, which is what Firefox needs to see before focus leaves.
    expect(document.activeElement).toBe(input);
    await microtask();
    expect(document.activeElement).toBe(trigger);
  });

  it('leaves focus alone when it has moved on by then', async () => {
    handFocus(input, () => trigger);
    input.focus();
    other.focus();
    await microtask();
    expect(document.activeElement).toBe(other);
  });

  it('resolves the element when focus arrives, not when it starts listening', async () => {
    let target = trigger;
    handFocus(input, () => target);
    target = other;
    input.focus();
    await microtask();
    expect(document.activeElement).toBe(other);
  });

  it('does nothing when there is no element to take focus', async () => {
    handFocus(input, () => undefined);
    input.focus();
    await microtask();
    expect(document.activeElement).toBe(input);
  });

  it('returns a function that removes the listener', async () => {
    const release = handFocus(input, () => trigger);
    release();
    input.focus();
    await microtask();
    expect(document.activeElement).toBe(input);
  });

  // A label would focus the input first. Firefox takes an input whose value a script
  // wrote as edited by the user once it loses focus, and shows it as invalid.
  describe('a click on a label of the input', () => {
    let label;
    let focused;

    const click = (target) => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event;
    };

    beforeEach(() => {
      input.id = 'code';
      label = document.createElement('label');
      label.htmlFor = 'code';
      label.textContent = 'Code';
      document.body.prepend(label);
      focused = vi.fn();
      input.addEventListener('focus', focused);
    });

    it('moves focus to the element standing in, and the input never takes it', () => {
      handFocus(input, () => trigger);
      expect(click(label).defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(trigger);
      expect(focused).not.toHaveBeenCalled();
    });

    it('reads the label when it is clicked, so a for that arrives later counts', () => {
      label.removeAttribute('for');
      handFocus(input, () => trigger);
      expect(click(label).defaultPrevented).toBe(false);

      label.htmlFor = 'code';
      expect(click(label).defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(trigger);
    });

    it('answers a click on text inside the label', () => {
      const text = document.createElement('span');
      label.append(text);
      handFocus(input, () => trigger);
      expect(click(text).defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(trigger);
    });

    // The browser does not take these as a click on the label either.
    it('leaves a click on a link, a button or a field inside the label alone', () => {
      const link = document.createElement('a');
      link.href = '#terms';
      const button = document.createElement('button');
      const field = document.createElement('input');
      const handle = document.createElement('div');
      handle.setAttribute('tabindex', '-1');
      label.append(link, button, field, handle);
      handFocus(input, () => trigger);
      for (const inner of [link, button, field, handle]) {
        expect(click(inner).defaultPrevented).toBe(false);
      }
      expect(document.activeElement).not.toBe(trigger);
    });

    it('leaves the label of another control alone', () => {
      const elsewhere = document.createElement('input');
      elsewhere.id = 'elsewhere';
      document.body.append(elsewhere);
      label.htmlFor = 'elsewhere';
      handFocus(input, () => trigger);
      expect(click(label).defaultPrevented).toBe(false);
      expect(document.activeElement).not.toBe(trigger);
    });

    it('leaves the label of a disabled input alone', () => {
      input.disabled = true;
      handFocus(input, () => trigger);
      expect(click(label).defaultPrevented).toBe(false);
      expect(document.activeElement).not.toBe(trigger);
    });

    it('leaves a click the page has already answered alone', () => {
      label.addEventListener('click', (event) => event.preventDefault());
      handFocus(input, () => trigger);
      click(label);
      expect(document.activeElement).not.toBe(trigger);
    });

    it('leaves the click to the label when there is no element to take focus', () => {
      handFocus(input, () => undefined);
      expect(click(label).defaultPrevented).toBe(false);
    });

    it('stops answering once released', () => {
      const release = handFocus(input, () => trigger);
      release();
      expect(click(label).defaultPrevented).toBe(false);
      expect(document.activeElement).not.toBe(trigger);
    });
  });
});

describe('nameByLabel', () => {
  it('names the element with the label and drops the default', () => {
    const el = document.createElement('div');
    el.setAttribute('aria-label', 'Value');
    nameByLabel(el, 'volume-label', 'Value');
    expect(el.getAttribute('aria-labelledby')).toBe('volume-label');
    expect(el.hasAttribute('aria-label')).toBe(false);
  });

  it('goes back to the default once the label is gone', () => {
    const el = document.createElement('div');
    nameByLabel(el, 'volume-label', 'Value');
    nameByLabel(el, undefined, 'Value');
    expect(el.hasAttribute('aria-labelledby')).toBe(false);
    expect(el.getAttribute('aria-label')).toBe('Value');
  });
});

describe('joinField', () => {
  let Alpine;
  let field;
  let control;
  let registered;

  // A field as the field directive exposes it, recording what registers.
  beforeEach(() => {
    Alpine = createMockAlpine();
    field = document.createElement('div');
    control = document.createElement('div');
    field.append(control);
    document.body.append(field);
    registered = [];
    field._h_field = {
      register: vi.fn((name, part) => registered.push(part)),
      unregister: vi.fn((name, part) => registered.splice(registered.indexOf(part), 1)),
    };
  });

  const label = (id) => {
    const el = document.createElement('label');
    if (id) el.id = id;
    field.prepend(el);
    return el;
  };

  it('registers nothing and calls nothing outside a field', () => {
    delete field._h_field;
    const named = vi.fn();
    const leave = joinField(Alpine, control, { targets: () => [], named });
    expect(named).not.toHaveBeenCalled();
    expect(() => leave()).not.toThrow();
  });

  it('registers as a control with the closest field, with the elements it names', () => {
    const outer = document.createElement('div');
    outer._h_field = { register: vi.fn(), unregister: vi.fn() };
    document.body.append(outer);
    outer.append(field);
    const targets = () => [control];
    joinField(Alpine, control, { targets, named: vi.fn() });
    expect(field._h_field.register).toHaveBeenCalledWith('control', expect.objectContaining({ targets }));
    expect(outer._h_field.register).not.toHaveBeenCalled();
  });

  it('reports the id of the label the field tells it about', () => {
    const named = vi.fn();
    joinField(Alpine, control, { targets: () => [], named });
    registered[0].label(label('fruit-label'));
    expect(named).toHaveBeenLastCalledWith('fruit-label');
  });

  it('gives a label without an id one', () => {
    const named = vi.fn();
    joinField(Alpine, control, { targets: () => [], named });
    const el = label();
    registered[0].label(el);
    expect(el.id).toMatch(/^hfl/);
    expect(named).toHaveBeenLastCalledWith(el.id);
  });

  it('follows a label id that changes, and gives the label one again when it is removed', async () => {
    const named = vi.fn();
    joinField(Alpine, control, { targets: () => [], named });
    const el = label('one');
    registered[0].label(el);
    el.id = 'two';
    await flush();
    expect(named).toHaveBeenLastCalledWith('two');
    el.removeAttribute('id');
    await flush();
    expect(el.id).toMatch(/^hfl/);
    expect(named).toHaveBeenLastCalledWith(el.id);
  });

  it('reports nothing once the label leaves, and stops following it', async () => {
    const named = vi.fn();
    joinField(Alpine, control, { targets: () => [], named });
    const el = label('one');
    registered[0].label(el);
    registered[0].label(undefined);
    expect(named).toHaveBeenLastCalledWith(undefined);
    named.mockClear();
    el.id = 'two';
    await flush();
    expect(named).not.toHaveBeenCalled();
  });

  it('does nothing when told the label it already holds', () => {
    const named = vi.fn();
    joinField(Alpine, control, { targets: () => [], named });
    const el = label('one');
    registered[0].label(el);
    registered[0].label(el);
    expect(named).toHaveBeenCalledTimes(1);
  });

  it('unregisters and stops following the label when it leaves the field', async () => {
    const named = vi.fn();
    const leave = joinField(Alpine, control, { targets: () => [], named });
    const el = label('one');
    const joined = registered[0];
    joined.label(el);
    leave();
    expect(field._h_field.unregister).toHaveBeenCalledWith('control', joined);
    named.mockClear();
    el.id = 'two';
    await flush();
    expect(named).not.toHaveBeenCalled();
  });
});
