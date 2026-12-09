import { afterEach, describe, expect, it, vi } from 'vitest';
import { readInputText, sendFormValue } from '../../src/common/form-value.js';
import { collectForm } from '../test-utils.js';

// A form with one field per `[name, value]` pair, in that order.
function createForm(fields) {
  const form = document.body.appendChild(document.createElement('form'));
  const inputs = fields.map(([name, value]) => {
    const input = form.appendChild(document.createElement('input'));
    if (name) input.name = name;
    input.value = value;
    return input;
  });
  return { form, inputs };
}

describe('sendFormValue', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('sends the value in place of the text the input shows', () => {
    const { form, inputs } = createForm([['date', '6/18/2026']]);
    sendFormValue(inputs[0], () => ({ shown: '6/18/2026', value: '2026-06-18' }));
    expect(collectForm(form)).toEqual([['date', '2026-06-18']]);
    // The input still holds the text.
    expect(inputs[0].value).toBe('6/18/2026');
  });

  it('reads the value when the form is collected, not before', () => {
    const { form, inputs } = createForm([['date', '6/18/2026']]);
    let value = '2026-06-18';
    sendFormValue(inputs[0], () => ({ shown: inputs[0].value, value }));
    inputs[0].value = '6/19/2026';
    value = '2026-06-19';
    expect(collectForm(form)).toEqual([['date', '2026-06-19']]);
  });

  it('keeps the field in its place among the others', () => {
    const { form, inputs } = createForm([
      ['first', 'a'],
      ['date', '6/18/2026'],
      ['last', 'z'],
    ]);
    sendFormValue(inputs[1], () => ({ shown: '6/18/2026', value: '2026-06-18' }));
    expect(collectForm(form)).toEqual([
      ['first', 'a'],
      ['date', '2026-06-18'],
      ['last', 'z'],
    ]);
  });

  // The rows of a list share one name, and every one of them must arrive.
  it('replaces its own entry among fields of the same name', () => {
    const { form, inputs } = createForm([
      ['slot', '08:00 AM'],
      ['slot', 'typed by hand'],
      ['slot', '08:15 PM'],
    ]);
    sendFormValue(inputs[0], () => ({ shown: '08:00 AM', value: '08:00' }));
    sendFormValue(inputs[2], () => ({ shown: '08:15 PM', value: '20:15' }));
    expect(collectForm(form)).toEqual([
      ['slot', '08:00'],
      ['slot', 'typed by hand'],
      ['slot', '20:15'],
    ]);
  });

  it('leaves the data alone for an input without a name', () => {
    const { form, inputs } = createForm([
      ['', '6/18/2026'],
      ['other', '6/18/2026'],
    ]);
    sendFormValue(inputs[0], () => ({ shown: '6/18/2026', value: '2026-06-18' }));
    expect(collectForm(form)).toEqual([['other', '6/18/2026']]);
  });

  // A browser leaves a disabled field out, so the picker has no entry. The one
  // of its name and text is another field's, and stays as it is.
  it('leaves the entry of another field when its own input is disabled', () => {
    const { form, inputs } = createForm([
      ['date', '6/18/2026'],
      ['date', '6/18/2026'],
    ]);
    inputs[0].disabled = true;
    sendFormValue(inputs[0], () => ({ shown: '6/18/2026', value: '2026-06-18' }));
    expect(collectForm(form)).toEqual([['date', '6/18/2026']]);
  });

  // Text the picker could not read is not its value, so it is sent as typed.
  // Another field of its name that holds the text of the value is not the picker's either.
  it('leaves text that is not the text of the value', () => {
    const { form, inputs } = createForm([
      ['date', 'someday'],
      ['date', '6/18/2026'],
    ]);
    sendFormValue(inputs[0], () => ({ shown: '6/18/2026', value: '2026-06-18' }));
    expect(collectForm(form)).toEqual([
      ['date', 'someday'],
      ['date', '6/18/2026'],
    ]);
  });

  it('sends an empty value for text that stands for none', () => {
    const { form, inputs } = createForm([['when', '6/18/2026']]);
    sendFormValue(inputs[0], () => ({ shown: '6/18/2026', value: '' }));
    expect(collectForm(form)).toEqual([['when', '']]);
  });

  it('stops when its cleanup runs', () => {
    const { form, inputs } = createForm([['date', '6/18/2026']]);
    const stop = sendFormValue(inputs[0], () => ({ shown: '6/18/2026', value: '2026-06-18' }));
    stop();
    expect(collectForm(form)).toEqual([['date', '6/18/2026']]);
  });

  it('does nothing for an input outside a form', () => {
    const input = document.body.appendChild(document.createElement('input'));
    expect(() => sendFormValue(input, () => ({ shown: '', value: '' }))()).not.toThrow();
  });
});

describe('readInputText', () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  // Without `x-model` the input is the only place the value is kept.
  it('reads text the input holds at the start, when the picker has no model', () => {
    const { inputs } = createForm([['week', '2026-W25']]);
    const read = vi.fn();
    readInputText(inputs[0], read, false);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('reads nothing at the start from an empty input', () => {
    const { inputs } = createForm([['week', '']]);
    const read = vi.fn();
    readInputText(inputs[0], read, false);
    expect(read).not.toHaveBeenCalled();
  });

  // The model is the value, and the picker writes its text over the input's.
  it('leaves the text at the start to a picker with a model', () => {
    const { inputs } = createForm([['week', 'Week 25, 2026']]);
    const read = vi.fn();
    readInputText(inputs[0], read, true);
    expect(read).not.toHaveBeenCalled();
  });

  // The browser resets the input after the event, so the text is read a task later.
  it('reads the text a task after a reset, with a model too', () => {
    vi.useFakeTimers();
    for (const bound of [false, true]) {
      const { form, inputs } = createForm([['week', '']]);
      const read = vi.fn();
      readInputText(inputs[0], read, bound);
      form.dispatchEvent(new Event('reset'));
      expect(read).not.toHaveBeenCalled();
      vi.runAllTimers();
      expect(read).toHaveBeenCalledTimes(1);
    }
  });

  it('reads once for resets that follow each other in one task', () => {
    vi.useFakeTimers();
    const { form, inputs } = createForm([['week', '']]);
    const read = vi.fn();
    readInputText(inputs[0], read, false);
    form.dispatchEvent(new Event('reset'));
    form.dispatchEvent(new Event('reset'));
    vi.runAllTimers();
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('stops when its cleanup runs, also for a reset already under way', () => {
    vi.useFakeTimers();
    const { form, inputs } = createForm([['week', '']]);
    const read = vi.fn();
    const stop = readInputText(inputs[0], read, false);
    form.dispatchEvent(new Event('reset'));
    stop();
    vi.runAllTimers();
    form.dispatchEvent(new Event('reset'));
    vi.runAllTimers();
    expect(read).not.toHaveBeenCalled();
  });

  it('reads the text at the start for an input outside a form', () => {
    const input = document.body.appendChild(document.createElement('input'));
    input.value = '2026-W25';
    const read = vi.fn();
    expect(() => readInputText(input, read, false)()).not.toThrow();
    expect(read).toHaveBeenCalledTimes(1);
  });
});
