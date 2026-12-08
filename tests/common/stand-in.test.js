import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { followLabels, followName, handFocus, joinField, nameByLabel } from '../../src/common/stand-in.js';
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

describe('followLabels', () => {
  let input;

  beforeEach(() => {
    input = document.createElement('input');
    input.id = 'volume';
    document.body.append(input);
  });

  // A label after the input, pointing at `target`.
  const labelFor = (target, id) => {
    const el = document.createElement('label');
    if (target) el.setAttribute('for', target);
    if (id) el.id = id;
    document.body.append(el);
    return el;
  };

  it('reports the id of a label that points at the input', () => {
    labelFor('volume', 'volume-label');
    const named = vi.fn();
    followLabels(input, named);
    expect(named).toHaveBeenCalledTimes(1);
    expect(named).toHaveBeenLastCalledWith('volume-label');
  });

  it('gives such a label an id when it has none', () => {
    const label = labelFor('volume');
    const named = vi.fn();
    followLabels(input, named);
    expect(label.id).toMatch(/^hfl/);
    expect(named).toHaveBeenLastCalledWith(label.id);
  });

  it('reports every label, in the order of the document, in one call', () => {
    labelFor('volume', 'one');
    labelFor('volume', 'two');
    const named = vi.fn();
    followLabels(input, named);
    expect(named).toHaveBeenCalledTimes(1);
    expect(named).toHaveBeenLastCalledWith('one two');
  });

  it('leaves out a label around the input, whose text holds the text of the control', () => {
    const around = document.createElement('label');
    around.id = 'around';
    document.body.append(around);
    around.append(input);
    expect(around.control).toBe(input);
    const named = vi.fn();
    const stop = followLabels(input, named);
    expect(named).not.toHaveBeenCalled();
    stop();

    // With a `for` that points at the input it holds, it still is a label around it.
    around.setAttribute('for', 'volume');
    expect(around.control).toBe(input);
    followLabels(input, named);
    expect(named).not.toHaveBeenCalled();
  });

  it('reports nothing for an input without a label, or for one that can have none', () => {
    const named = vi.fn();
    followLabels(input, named);
    // The browser gives a hidden input no label, also when a `for` names its id.
    const hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.id = 'secret';
    document.body.append(hidden);
    labelFor('secret', 'for-secret');
    expect(() => followLabels(hidden, named)).not.toThrow();
    expect(named).not.toHaveBeenCalled();
  });

  it('follows a label added later, also inside another element, and one removed later', async () => {
    const named = vi.fn();
    followLabels(input, named);
    const first = labelFor('volume', 'first');
    await flush();
    expect(named).toHaveBeenLastCalledWith('first');

    const wrapper = document.createElement('div');
    const second = document.createElement('label');
    second.setAttribute('for', 'volume');
    second.id = 'second';
    wrapper.append(second);
    document.body.append(wrapper);
    await flush();
    expect(named).toHaveBeenLastCalledWith('first second');

    wrapper.remove();
    await flush();
    expect(named).toHaveBeenLastCalledWith('first');
    first.remove();
    await flush();
    expect(named).toHaveBeenLastCalledWith(undefined);
  });

  it('follows a for that is pointed at the input later, and away from it', async () => {
    const label = labelFor('other', 'late');
    const named = vi.fn();
    followLabels(input, named);
    expect(named).not.toHaveBeenCalled();
    label.setAttribute('for', 'volume');
    await flush();
    expect(named).toHaveBeenLastCalledWith('late');
    label.setAttribute('for', 'other');
    await flush();
    expect(named).toHaveBeenLastCalledWith(undefined);
  });

  it('follows the id of the input, which can be bound and arrive later', async () => {
    labelFor('level', 'level-label');
    const named = vi.fn();
    followLabels(input, named);
    expect(named).not.toHaveBeenCalled();
    input.id = 'level';
    await flush();
    expect(named).toHaveBeenLastCalledWith('level-label');
  });

  it('follows the id of a label', async () => {
    const label = labelFor('volume', 'one');
    const named = vi.fn();
    followLabels(input, named);
    label.id = 'two';
    await flush();
    expect(named).toHaveBeenLastCalledWith('two');
  });

  it('does not report again when nothing about the labels changed', async () => {
    labelFor('volume', 'one');
    const named = vi.fn();
    followLabels(input, named);
    labelFor('other', 'elsewhere');
    document.body.append(document.createElement('div'));
    await flush();
    expect(named).toHaveBeenCalledTimes(1);
  });

  it('keeps following for one control after another in the same document stopped', async () => {
    const other = document.createElement('input');
    other.id = 'other';
    document.body.append(other);
    const named = vi.fn();
    const otherNamed = vi.fn();
    const stop = followLabels(input, named);
    followLabels(other, otherNamed);
    stop();
    labelFor('volume', 'for-volume');
    labelFor('other', 'for-other');
    await flush();
    expect(named).not.toHaveBeenCalled();
    expect(otherNamed).toHaveBeenLastCalledWith('for-other');
  });

  it('stops following the labels, their ids and the id of the input once stopped', async () => {
    const label = labelFor('volume', 'one');
    const named = vi.fn();
    const stop = followLabels(input, named);
    stop();
    named.mockClear();
    label.id = 'two';
    labelFor('volume', 'three');
    input.id = 'level';
    await flush();
    expect(named).not.toHaveBeenCalled();
  });

  // `input.labels` makes the browser walk the whole tree for each input that asks.
  // Firefox keeps answering with an old list after a `for` or an `id` changed, and WebKit does after an `id` changed.
  it('looks at a label only for the control it points at, and never reads the labels of an input', async () => {
    const other = document.createElement('input');
    other.id = 'other';
    document.body.append(other);
    labelFor('volume', 'for-volume');
    labelFor('other', 'for-other');
    const stops = [followLabels(input, vi.fn()), followLabels(other, vi.fn())];
    const lists = vi.spyOn(HTMLInputElement.prototype, 'labels', 'get');
    const controls = vi.spyOn(HTMLLabelElement.prototype, 'control', 'get');

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = 'agree';
    document.body.append(checkbox);
    labelFor('agree');
    await flush();
    expect(lists).not.toHaveBeenCalled();
    expect(controls).not.toHaveBeenCalled();

    labelFor('other', 'second-for-other');
    await flush();
    expect(lists).not.toHaveBeenCalled();
    expect(controls).toHaveBeenCalled();
    expect([...new Set(controls.mock.contexts.map((label) => label.getAttribute('for')))]).toEqual(['other']);

    lists.mockRestore();
    controls.mockRestore();
    for (const stop of stops) stop();
  });

  // A listed label is held by the list, and with it the whole removed part of the page it sits in.
  it('forgets a label that left the tree', async () => {
    const gone = labelFor('volume', 'gone');
    const stop = followLabels(input, vi.fn());
    gone.remove();
    await flush();
    const controls = vi.spyOn(HTMLLabelElement.prototype, 'control', 'get');
    const next = labelFor('volume', 'next');
    await flush();
    expect(controls.mock.contexts).toContain(next);
    expect(controls.mock.contexts).not.toContain(gone);
    controls.mockRestore();
    stop();
  });

  it('reports a label added in the same task, before the observer told of it', () => {
    const other = document.createElement('input');
    other.id = 'other';
    document.body.append(other);
    // The document is followed from here on, so the label below is only a pending change.
    const stop = followLabels(other, vi.fn());
    labelFor('volume', 'same-task');
    const named = vi.fn();
    const stopVolume = followLabels(input, named);
    expect(named).toHaveBeenCalledTimes(1);
    expect(named).toHaveBeenLastCalledWith('same-task');
    stop();
    stopVolume();
  });

  it('follows a label moved after another, which changes the order of the name', async () => {
    const one = labelFor('volume', 'one');
    const two = labelFor('volume', 'two');
    const named = vi.fn();
    const stop = followLabels(input, named);
    expect(named).toHaveBeenLastCalledWith('one two');
    two.after(one);
    await flush();
    expect(named).toHaveBeenLastCalledWith('two one');
    stop();
  });

  it('follows the labels of its own shadow root and none outside it', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = host.attachShadow({ mode: 'open' });
    const inner = document.createElement('input');
    inner.id = 'inner';
    root.append(inner);
    labelFor('inner', 'outside');
    const named = vi.fn();
    const stop = followLabels(inner, named);
    expect(named).not.toHaveBeenCalled();

    const inside = document.createElement('label');
    inside.setAttribute('for', 'inner');
    inside.id = 'inside';
    root.append(inside);
    await flush();
    expect(named).toHaveBeenLastCalledWith('inside');
    stop();
  });
});

describe('followName', () => {
  let Alpine;
  let field;
  let control;
  let input;
  let registered;

  beforeEach(() => {
    Alpine = createMockAlpine();
    field = document.createElement('div');
    control = document.createElement('div');
    input = document.createElement('input');
    input.id = 'volume';
    control.append(input);
    field.append(control);
    document.body.append(field);
    registered = [];
    field._h_field = {
      register: vi.fn((name, part) => registered.push(part)),
      unregister: vi.fn((name, part) => registered.splice(registered.indexOf(part), 1)),
    };
  });

  const label = (id, target) => {
    const el = document.createElement('label');
    el.id = id;
    if (target) el.setAttribute('for', target);
    field.prepend(el);
    return el;
  };

  it('reports the label of the field when no label points at the input', () => {
    const named = vi.fn();
    const targets = () => [control];
    followName(Alpine, control, input, { targets, named });
    expect(field._h_field.register).toHaveBeenCalledWith('control', expect.objectContaining({ targets }));
    registered[0].label(label('field-label'));
    expect(named).toHaveBeenLastCalledWith('field-label');
  });

  it('reports a label that points at the input with no field around the control', () => {
    delete field._h_field;
    label('pointing', 'volume');
    const named = vi.fn();
    followName(Alpine, control, input, { targets: () => [], named });
    expect(named).toHaveBeenLastCalledWith('pointing');
  });

  it('prefers a label that points at the input, and falls back as each one leaves', async () => {
    const pointing = label('pointing', 'volume');
    const named = vi.fn();
    followName(Alpine, control, input, { targets: () => [], named });
    registered[0].label(label('field-label'));
    expect(named).toHaveBeenLastCalledWith('pointing');

    pointing.remove();
    await flush();
    expect(named).toHaveBeenLastCalledWith('field-label');
    registered[0].label(undefined);
    expect(named).toHaveBeenLastCalledWith(undefined);
  });

  it('reports once when the label of the field is also the one that points at the input', () => {
    const both = label('both', 'volume');
    const named = vi.fn();
    followName(Alpine, control, input, { targets: () => [], named });
    registered[0].label(both);
    expect(named).toHaveBeenCalledTimes(1);
    expect(named).toHaveBeenLastCalledWith('both');
  });

  it('leaves the field and stops following the labels when released', async () => {
    const named = vi.fn();
    const release = followName(Alpine, control, input, { targets: () => [], named });
    const joined = registered[0];
    release();
    expect(field._h_field.unregister).toHaveBeenCalledWith('control', joined);
    label('pointing', 'volume');
    await flush();
    expect(named).not.toHaveBeenCalled();
  });
});
