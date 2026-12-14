import { afterEach, describe, expect, it, vi } from 'vitest';
import fieldsetPlugin from '../../src/components/fieldset.js';
import labelPlugin from '../../src/components/label.js';
import otpPlugin from '../../src/components/otp.js';
import { createMockAlpine, mountDirective } from '../test-utils.js';

// Mounts a root, then its groups and separators in DOM order, mirroring how
// Alpine walks the tree. Cells register with the root as each group initialises.
// `model` attaches _x_model before the root mounts, `lateModel` attaches it
// between the root and the groups, which is the order real Alpine produces
// (the parent handler runs before the child input's x-model).
function build({ groups = [6], attrs = {}, inputAttrs = {}, separators = true, model, lateModel, parent = document.body } = {}) {
  const el = document.createElement('div');
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  const input = document.createElement('input');
  input.type = 'text';
  for (const [k, v] of Object.entries(inputAttrs)) input.setAttribute(k, v);
  if (model) {
    Object.defineProperty(input, '_x_model', { value: model, configurable: true });
  }
  el.appendChild(input);
  parent.appendChild(el);

  const groupEls = [];
  const separatorEls = [];
  groups.forEach((length, i) => {
    if (i > 0 && separators) {
      const sep = document.createElement('div');
      sep.textContent = '-';
      el.appendChild(sep);
      separatorEls.push(sep);
    }
    const group = document.createElement('div');
    group.setAttribute('data-length', String(length));
    el.appendChild(group);
    groupEls.push(group);
  });

  const mounted = mountDirective(otpPlugin, 'h-otp', el, { original: 'x-h-otp' });
  if (lateModel) {
    Object.defineProperty(input, '_x_model', { value: lateModel, configurable: true });
  }
  for (const sep of separatorEls) mountDirective(otpPlugin, 'h-otp-separator', sep, { original: 'x-h-otp-separator' });
  const groupMounts = groupEls.map((group) => mountDirective(otpPlugin, 'h-otp-group', group, { original: 'x-h-otp-group' }));

  return { el, input, groupEls, groupMounts, separatorEls, ...mounted };
}

// A real field with its label, for the control to join.
function field({ label = true } = {}) {
  const el = document.createElement('div');
  document.body.appendChild(el);
  mountDirective(fieldsetPlugin, 'h-field', el);
  let labelEl;
  let labelMount;
  if (label) {
    labelEl = document.createElement('label');
    el.appendChild(labelEl);
    labelMount = mountDirective(labelPlugin, 'h-label', labelEl);
  }
  return { el, label: labelEl, labelMount };
}

const cells = (el) => Array.from(el.querySelectorAll('[data-slot="otp-cell"]'));
const values = (el) => cells(el).map((c) => c.value);
const key = (cell, k) => cell.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
// What the browser does for a phone's keyboard or an input method: it writes the
// cell itself and fires `input`, with no key a script can read.
const write = (cell, value) => {
  cell.value = value;
  cell.dispatchEvent(new Event('input', { bubbles: true }));
};
// The same, with the text the browser reports it wrote.
const insert = (cell, value, data, inputType = 'insertText') => {
  cell.value = value;
  cell.dispatchEvent(new InputEvent('input', { bubbles: true, inputType, data }));
};
// happy-dom's CompositionEvent drops `data`.
const compositionEnd = (cell, data) => {
  const event = new Event('compositionend');
  Object.defineProperty(event, 'data', { value: data });
  cell.dispatchEvent(event);
};

function paste(target, text) {
  const event = new Event('paste', { bubbles: true, cancelable: true });
  event.clipboardData = { getData: () => text };
  target.dispatchEvent(event);
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('otp', () => {
  it('registers the directives', () => {
    const { alpine } = build();
    expect(alpine._directives['h-otp']).toBeDefined();
    expect(alpine._directives['h-otp-group']).toBeDefined();
    expect(alpine._directives['h-otp-separator']).toBeDefined();
  });

  it('throws without a native input child', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    expect(() => mountDirective(otpPlugin, 'h-otp', el, { original: 'x-h-otp' })).toThrow();
  });

  it('throws when a group or separator is outside a root', () => {
    const orphanGroup = document.createElement('div');
    document.body.appendChild(orphanGroup);
    expect(() => mountDirective(otpPlugin, 'h-otp-group', orphanGroup, { original: 'x-h-otp-group' })).toThrow();

    const orphanSeparator = document.createElement('div');
    document.body.appendChild(orphanSeparator);
    expect(() => mountDirective(otpPlugin, 'h-otp-separator', orphanSeparator, { original: 'x-h-otp-separator' })).toThrow();
  });

  it('generates one box per group and hides the native input', () => {
    const { el, input } = build({ groups: [3, 3] });
    expect(el.querySelectorAll('[data-slot="otp-group"]').length).toBe(2);
    expect(cells(el).length).toBe(6);
    expect(el.querySelectorAll('[data-slot="otp-separator"]').length).toBe(1);
    expect(el.getAttribute('role')).toBe('group');
    expect(input.getAttribute('aria-hidden')).toBe('true');
    expect(input.getAttribute('tabindex')).toBe('-1');
    // Not display:none, so a failed submit can still focus it.
    expect(input.classList.contains('hidden')).toBe(false);
  });

  it('sets data-slot on the root and the native input', () => {
    const { el, input } = build();
    expect(el.getAttribute('data-slot')).toBe('otp');
    expect(input.getAttribute('data-slot')).toBe('otp-input');
  });

  it('uses a default accessible name unless one is provided', () => {
    const { el } = build();
    expect(el.getAttribute('role')).toBe('group');
    expect(el.getAttribute('aria-label')).toBe('One-time password');

    const { el: labelled } = build({ attrs: { 'aria-label': 'PIN' } });
    expect(labelled.getAttribute('aria-label')).toBe('PIN');

    const { el: referenced } = build({ attrs: { 'aria-labelledby': 'heading-id' } });
    expect(referenced.hasAttribute('aria-label')).toBe(false);
  });

  it('puts the border on the group, not the cells', () => {
    const { el, groupEls } = build({ groups: [3] });
    expect(groupEls[0].classList.contains('border')).toBe(true);
    expect(groupEls[0].classList.contains('rounded-control')).toBe(true);
    expect(groupEls[0].classList.contains('shadow-input')).toBe(true);
    for (const cell of cells(el)) {
      expect(cell.classList.contains('border-0')).toBe(true);
      expect(cell.classList.contains('rounded-none')).toBe(true);
      expect(cell.classList.contains('bg-transparent')).toBe(true);
      expect(cell.classList.contains('shadow-none')).toBe(true);
      // The overflow bug: cells must never carry a fixed square size.
      expect(cell.classList.contains('size-10')).toBe(false);
      expect(cell.classList.contains('h-full')).toBe(true);
    }
    // First cell has no left divider, the rest do.
    expect(cells(el)[0].classList.contains('first:border-l-0')).toBe(true);
  });

  it('sizes the groups from the root and reacts to a runtime change', async () => {
    const { el, groupEls } = build({ groups: [3, 3] });
    expect(groupEls.every((g) => g.classList.contains('h-9'))).toBe(true);
    expect(cells(el).every((c) => c.classList.contains('w-9'))).toBe(true);

    el.setAttribute('data-size', 'sm');
    await flush();
    expect(groupEls.every((g) => g.classList.contains('h-6.5'))).toBe(true);
    expect(groupEls.every((g) => g.classList.contains('h-9'))).toBe(false);
    expect(cells(el).every((c) => c.classList.contains('w-8'))).toBe(true);
  });

  it('applies a size and a cell label that change together', async () => {
    const { el, groupEls } = build({ groups: [3] });
    await flush();
    el.setAttribute('data-size', 'sm');
    el.setAttribute('data-cell-label', 'Box {index}');
    await flush();
    expect(groupEls[0].classList.contains('h-6.5')).toBe(true);
    expect(cells(el)[0].getAttribute('aria-label')).toBe('Box 1');
  });

  it('starts small when the root is created with data-size', () => {
    const { el, groupEls } = build({ groups: [3], attrs: { 'data-size': 'sm' } });
    expect(groupEls[0].classList.contains('h-6.5')).toBe(true);
    expect(cells(el)[0].classList.contains('w-8')).toBe(true);
  });

  it('numbers cells continuously across groups', async () => {
    const { el } = build({ groups: [2, 2] });
    await flush();
    expect(cells(el).map((c) => c.getAttribute('data-index'))).toEqual(['0', '1', '2', '3']);
    expect(cells(el).map((c) => c.getAttribute('aria-label'))).toEqual(['Digit 1 of 4', 'Digit 2 of 4', 'Digit 3 of 4', 'Digit 4 of 4']);
    expect(cells(el)[0].getAttribute('autocomplete')).toBe('one-time-code');
    expect(
      cells(el)
        .slice(1)
        .every((c) => c.getAttribute('autocomplete') === 'off')
    ).toBe(true);
  });

  it('numbers the cells that remain again when a group is removed', async () => {
    const { el, groupMounts } = build({ groups: [2, 3] });
    await flush();
    // What Alpine does to a group an x-if takes out.
    groupMounts[0].ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    await flush();
    const left = el._h_otp.cells;
    expect(left.map((c) => c.getAttribute('data-index'))).toEqual(['0', '1', '2']);
    expect(left.map((c) => c.getAttribute('aria-label'))).toEqual(['Digit 1 of 3', 'Digit 2 of 3', 'Digit 3 of 3']);
    // The first cell that remains offers the code from a text message.
    expect(left.map((c) => c.getAttribute('autocomplete'))).toEqual(['one-time-code', 'off', 'off']);
  });

  it('types a character, advances, and writes the native input', () => {
    const { el, input } = build();
    key(cells(el)[0], '4');
    expect(values(el)[0]).toBe('4');
    expect(input.value).toBe('4');
    expect(document.activeElement).toBe(cells(el)[1]);
  });

  it('advances across a group boundary while typing', () => {
    const { el } = build({ groups: [2, 2] });
    key(cells(el)[0], '1');
    key(cells(el)[1], '2');
    expect(document.activeElement).toBe(cells(el)[2]);
    key(cells(el)[2], '3');
    expect(values(el)).toEqual(['1', '2', '3', '']);
  });

  it('rejects characters outside a numeric charset', () => {
    const { el } = build();
    key(cells(el)[0], 'a');
    expect(values(el)[0]).toBe('');
  });

  it('accepts letters when alphanumeric', () => {
    const { el } = build({ attrs: { 'data-type': 'alphanumeric' } });
    key(cells(el)[0], 'a');
    expect(values(el)[0]).toBe('a');
  });

  it('clears in place on Backspace, then moves back when already empty', () => {
    const { el } = build();
    key(cells(el)[0], '1');
    key(cells(el)[1], '2');
    key(cells(el)[1], 'Backspace');
    expect(values(el)).toEqual(['1', '', '', '', '', '']);
    key(cells(el)[1], 'Backspace');
    expect(values(el)).toEqual(['', '', '', '', '', '']);
    expect(document.activeElement).toBe(cells(el)[0]);
  });

  it('moves focus with arrows, Home and End across groups', async () => {
    const { el } = build({ groups: [3, 3], attrs: { 'data-value': '123456' } });
    await flush();
    const list = cells(el);
    key(list[2], 'ArrowRight');
    expect(document.activeElement).toBe(list[3]);
    key(list[3], 'ArrowLeft');
    expect(document.activeElement).toBe(list[2]);
    key(list[0], 'End');
    expect(document.activeElement).toBe(list[5]);
    key(list[5], 'Home');
    expect(document.activeElement).toBe(list[0]);
  });

  it('distributes a pasted code across groups, skipping punctuation', () => {
    const { el, input } = build({ groups: [3, 3] });
    const changes = [];
    input.addEventListener('change', () => changes.push(input.value));
    paste(cells(el)[0], '482-913');
    expect(values(el)).toEqual(['4', '8', '2', '9', '1', '3']);
    expect(input.value).toBe('482913');
    expect(changes.length).toBe(1);
  });

  it('pastes from the focused cell onward', async () => {
    const { el } = build({ attrs: { 'data-value': '1234' } });
    await flush();
    paste(cells(el)[2], '789');
    expect(values(el)).toEqual(['1', '2', '7', '8', '9', '']);
  });

  it('distributes a full code autofilled into the first cell', () => {
    const { el } = build();
    const cell = cells(el)[0];
    cell.value = '482913';
    cell.dispatchEvent(new Event('input', { bubbles: true }));
    expect(values(el)).toEqual(['4', '8', '2', '9', '1', '3']);
  });

  it('commits a character the browser writes into a cell', () => {
    let stored = '';
    const model = { get: () => stored, set: vi.fn((v) => (stored = v)) };
    const { el, input } = build({ model });
    const changes = [];
    input.addEventListener('change', () => changes.push(input.value));
    write(cells(el)[0], '4');
    expect(model.set).toHaveBeenCalledWith('4');
    expect(input.value).toBe('4');
    expect(changes).toEqual(['4']);
    expect(document.activeElement).toBe(cells(el)[1]);
  });

  it('fills a code the browser writes one cell at a time and fires complete once', () => {
    const { el, input } = build();
    const completions = [];
    el.addEventListener('complete', (e) => completions.push(e.detail.value));
    cells(el).forEach((cell, index) => write(cell, String(index + 1)));
    expect(input.value).toBe('123456');
    expect(completions).toEqual(['123456']);
  });

  it('commits a character an input method composed', () => {
    const { el, input } = build();
    const cell = cells(el)[0];
    cell.dispatchEvent(new Event('compositionstart'));
    write(cell, '5');
    expect(input.value).toBe('');
    cell.dispatchEvent(new Event('compositionend'));
    expect(input.value).toBe('5');
  });

  it('removes a character the browser deletes from a cell', async () => {
    const { el, input } = build({ attrs: { 'data-value': '123' } });
    await flush();
    write(cells(el)[1], '');
    expect(values(el)).toEqual(['1', '3', '', '', '', '']);
    expect(input.value).toBe('13');
  });

  // A filled cell with a caret rather than a selection.
  it('keeps the new character when the browser writes one beside the one a cell holds', async () => {
    const { el, input } = build({ attrs: { 'data-value': '123' } });
    await flush();
    write(cells(el)[1], '27');
    expect(input.value).toBe('173');
    write(cells(el)[1], '87');
    expect(input.value).toBe('183');
  });

  it('refuses a character outside the charset that the browser writes over a filled cell', async () => {
    const { el, input } = build({ attrs: { 'data-value': '123' } });
    await flush();
    write(cells(el)[1], 'x');
    expect(values(el)).toEqual(['1', '2', '3', '', '', '']);
    expect(input.value).toBe('123');
  });

  it('refuses text with no allowed character that the browser writes into a cell', async () => {
    const empty = build();
    write(cells(empty.el)[0], 'ab');
    expect(values(empty.el)).toEqual(['', '', '', '', '', '']);
    expect(empty.input.value).toBe('');

    const filled = build({ attrs: { 'data-value': '123' } });
    await flush();
    write(cells(filled.el)[1], 'ab');
    expect(values(filled.el)).toEqual(['1', '2', '3', '', '', '']);
    expect(filled.input.value).toBe('123');
  });

  // A keyboard's clipboard suggestion picked while a filled cell has a caret.
  it('replaces the character of a filled cell with a code the browser writes beside it', async () => {
    const after = build({ attrs: { 'data-value': '1' } });
    await flush();
    insert(cells(after.el)[0], '14829', '4829');
    expect(after.input.value).toBe('4829');

    const before = build({ attrs: { 'data-value': '1' } });
    await flush();
    insert(cells(before.el)[0], '48291', '4829');
    expect(before.input.value).toBe('4829');
  });

  // The text replaced a selected character that is also in it, so the cell holds
  // exactly the text and neither of its characters is the old one beside a new one.
  it('keeps both characters of a text the browser writes over a selected one it holds', async () => {
    for (const text of ['12', '21', '11']) {
      const { el, input } = build({ attrs: { 'data-value': '1' } });
      await flush();
      insert(cells(el)[0], text, text);
      expect(input.value, text).toBe(text);
      expect(values(el).slice(0, 2), text).toEqual([...text]);
    }
  });

  // Firefox fires one more input after compositionend.
  it('takes a composed code once, whatever input follows its compositionend', () => {
    const { el, input } = build();
    const cell = cells(el)[0];
    cell.focus();
    cell.dispatchEvent(new Event('compositionstart'));
    write(cell, '482913');
    compositionEnd(cell, '482913');
    insert(cell, cell.value, '482913', 'insertCompositionText');
    expect(input.value).toBe('482913');
    expect(document.activeElement).toBe(cells(el)[5]);
  });

  it('keeps focus on a filled cell when a composed character is refused', async () => {
    const { el, input } = build({ attrs: { 'data-value': '123' } });
    await flush();
    const cell = cells(el)[1];
    cell.focus();
    cell.dispatchEvent(new Event('compositionstart'));
    write(cell, 'a');
    compositionEnd(cell, 'a');
    insert(cell, cell.value, 'a', 'insertCompositionText');
    expect(values(el)).toEqual(['1', '2', '3', '', '', '']);
    expect(input.value).toBe('123');
    expect(document.activeElement).toBe(cell);
  });

  it('puts back a read-only cell the browser wrote into', async () => {
    const { el, input } = build({ attrs: { 'data-value': '12' }, inputAttrs: { readonly: '' } });
    await flush();
    write(cells(el)[0], '9');
    expect(values(el)[0]).toBe('1');
    expect(input.value).toBe('12');
  });

  it('reads from and writes to an x-model bound on the native input', () => {
    let stored = '';
    const model = { get: () => stored, set: vi.fn((v) => (stored = v)) };
    const { el } = build({ model });
    key(cells(el)[0], '7');
    expect(stored).toBe('7');
    expect(model.set).toHaveBeenCalledWith('7');
  });

  it('seeds the cells from an x-model value', async () => {
    let stored = '123456';
    const model = { get: () => stored, set: (v) => (stored = v) };
    const { el } = build({ groups: [3, 3], model });
    await flush();
    expect(values(el)).toEqual(['1', '2', '3', '4', '5', '6']);
  });

  it('fires complete once when the last cell is filled', () => {
    const { el } = build({ groups: [3] });
    const completions = [];
    el.addEventListener('complete', (e) => completions.push(e.detail.value));
    key(cells(el)[0], '1');
    key(cells(el)[1], '2');
    expect(completions.length).toBe(0);
    key(cells(el)[2], '3');
    expect(completions).toEqual(['123']);
    key(cells(el)[2], 'Backspace');
    key(cells(el)[2], '9');
    expect(completions).toEqual(['123', '129']);
  });

  it('mirrors disabled onto the cells and rejects edits', () => {
    const { el } = build({ inputAttrs: { disabled: '' } });
    expect(cells(el).every((c) => c.disabled)).toBe(true);
    key(cells(el)[0], '1');
    expect(values(el)[0]).toBe('');
  });

  it('mirrors readonly onto the cells and rejects edits', () => {
    const { el } = build({ inputAttrs: { readonly: '' } });
    expect(cells(el).every((c) => c.readOnly)).toBe(true);
    key(cells(el)[0], '1');
    expect(values(el)[0]).toBe('');
  });

  // The cells share one tab stop, so these keys are the only way to the rest of the code.
  it('walks a read-only code with the arrows, Home and End, and still rejects edits', async () => {
    const { el, input } = build({ groups: [2, 2], attrs: { 'data-value': '1234' }, inputAttrs: { readonly: '' } });
    await flush();
    const boxes = cells(el);
    boxes[3].focus();
    key(boxes[3], 'ArrowLeft');
    expect(document.activeElement).toBe(boxes[2]);
    key(boxes[2], 'Home');
    expect(document.activeElement).toBe(boxes[0]);
    key(boxes[0], 'ArrowRight');
    expect(document.activeElement).toBe(boxes[1]);
    key(boxes[1], 'End');
    expect(document.activeElement).toBe(boxes[3]);

    key(boxes[3], 'Backspace');
    key(boxes[3], 'Delete');
    key(boxes[3], '9');
    expect(values(el)).toEqual(['1', '2', '3', '4']);
    expect(input.value).toBe('1234');
  });

  it('mirrors aria-invalid from the native input onto the cells', async () => {
    const { el, input } = build();
    expect(cells(el)[0].hasAttribute('aria-invalid')).toBe(false);
    input.setAttribute('aria-invalid', 'true');
    await flush();
    expect(cells(el).every((c) => c.getAttribute('aria-invalid') === 'true')).toBe(true);
  });

  it('masks the cells with a password type', () => {
    const { el } = build({ attrs: { 'data-mask': '' } });
    expect(cells(el).every((c) => c.getAttribute('type') === 'password')).toBe(true);
  });

  it('labels the group and each cell, allowing overrides', async () => {
    const { el } = build();
    await flush();
    expect(el.getAttribute('aria-label')).toBe('One-time password');
    expect(cells(el)[0].getAttribute('aria-label')).toBe('Digit 1 of 6');

    const custom = build({ groups: [3], attrs: { 'aria-label': 'Verification code', 'data-cell-label': 'Box {index}/{length}' } });
    await flush();
    expect(custom.el.getAttribute('aria-label')).toBe('Verification code');
    expect(cells(custom.el)[0].getAttribute('aria-label')).toBe('Box 1/3');
  });

  it('follows a later change of data-cell-label, until cleanup', async () => {
    const { el, ctx } = build({ groups: [3] });
    await flush();
    el.setAttribute('data-cell-label', 'Цифра {index} от {length}');
    await flush();
    expect(cells(el).map((c) => c.getAttribute('aria-label'))).toEqual(['Цифра 1 от 3', 'Цифра 2 от 3', 'Цифра 3 от 3']);
    el.removeAttribute('data-cell-label');
    await flush();
    expect(cells(el)[0].getAttribute('aria-label')).toBe('Digit 1 of 3');
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    el.setAttribute('data-cell-label', 'Box {index}');
    await flush();
    expect(cells(el)[0].getAttribute('aria-label')).toBe('Digit 1 of 3');
  });

  it('marks the separator decorative and keeps the author text', () => {
    const { separatorEls } = build({ groups: [3, 3] });
    expect(separatorEls[0].getAttribute('aria-hidden')).toBe('true');
    expect(separatorEls[0].getAttribute('data-slot')).toBe('otp-separator');
    expect(separatorEls[0].textContent).toBe('-');
  });

  it('seeds the cells from data-value once the groups have registered', async () => {
    const { el, input } = build({ groups: [3, 3], attrs: { 'data-value': '12' } });
    await flush();
    expect(values(el)).toEqual(['1', '2', '', '', '', '']);
    expect(input.value).toBe('12');
  });

  it('warns and falls back to one cell for a missing data-length', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = document.createElement('div');
    const input = document.createElement('input');
    el.appendChild(input);
    const group = document.createElement('div');
    el.appendChild(group);
    document.body.appendChild(el);
    mountDirective(otpPlugin, 'h-otp', el, { original: 'x-h-otp' });
    mountDirective(otpPlugin, 'h-otp-group', group, { original: 'x-h-otp-group' });
    expect(cells(el).length).toBe(1);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('restores the initial value on form reset', async () => {
    const form = document.createElement('form');
    document.body.appendChild(form);
    const el = document.createElement('div');
    el.setAttribute('data-value', '11');
    const input = document.createElement('input');
    el.appendChild(input);
    const group = document.createElement('div');
    group.setAttribute('data-length', '6');
    el.appendChild(group);
    form.appendChild(el);
    mountDirective(otpPlugin, 'h-otp', el, { original: 'x-h-otp' });
    mountDirective(otpPlugin, 'h-otp-group', group, { original: 'x-h-otp-group' });
    await flush();

    key(cells(el)[2], '5');
    expect(values(el)).toEqual(['1', '1', '5', '', '', '']);

    form.dispatchEvent(new Event('reset', { bubbles: true }));
    await flush();
    expect(values(el)).toEqual(['1', '1', '', '', '', '']);
  });

  // The cells are fields of the form too, so the browser empties them before the control looks.
  it('follows a reset the browser has already applied to the cells', async () => {
    const form = document.createElement('form');
    document.body.appendChild(form);
    const { el } = build({ groups: [2, 2], parent: form });
    await flush();
    const boxes = cells(el);
    boxes[0].focus();
    ['1', '2', '3', '4'].forEach((char, index) => key(boxes[index], char));
    expect(document.activeElement).toBe(boxes[3]);

    for (const box of boxes) box.value = '';
    form.dispatchEvent(new Event('reset', { bubbles: true }));
    await flush();
    expect(boxes.map((cell) => cell.getAttribute('data-filled'))).toEqual(['false', 'false', 'false', 'false']);
    expect(document.activeElement).toBe(boxes[0]);
    expect(boxes.map((cell) => cell.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1']);
  });

  // A paste or an autofill fills every cell at once, with no half-filled code in between.
  it('fires complete for a code that arrives in one piece after a reset', async () => {
    const form = document.createElement('form');
    document.body.appendChild(form);
    const { el, input } = build({ groups: [2, 2], parent: form });
    await flush();
    const completions = [];
    el.addEventListener('complete', (event) => completions.push(event.detail.value));
    const boxes = cells(el);
    boxes[0].focus();
    ['1', '2', '3', '4'].forEach((char, index) => key(boxes[index], char));
    expect(completions).toEqual(['1234']);

    for (const box of boxes) box.value = '';
    input.value = '';
    form.dispatchEvent(new Event('reset', { bubbles: true }));
    await flush();
    paste(boxes[0], '5678');
    expect(completions).toEqual(['1234', '5678']);
  });

  it('takes back on a reset the invalid mark a submit attempt left', async () => {
    const form = document.createElement('form');
    document.body.appendChild(form);
    const { el, input } = build({ groups: [2, 2], parent: form });
    await flush();
    input.setCustomValidity('This code has expired');
    input.dispatchEvent(new Event('invalid'));
    expect(cells(el).every((cell) => cell.getAttribute('aria-invalid') === 'true')).toBe(true);

    form.dispatchEvent(new Event('reset', { bubbles: true }));
    await flush();
    expect(cells(el).some((cell) => cell.hasAttribute('aria-invalid'))).toBe(false);
  });

  it('keeps a failing constraint marked through a reset inside data-validate=immediate', async () => {
    const form = document.createElement('form');
    form.setAttribute('data-validate', 'immediate');
    document.body.appendChild(form);
    const { el, input } = build({ groups: [2, 2], parent: form });
    await flush();
    input.setCustomValidity('This code has expired');
    input.dispatchEvent(new Event('invalid'));

    form.dispatchEvent(new Event('reset', { bubbles: true }));
    await flush();
    expect(cells(el).every((cell) => cell.getAttribute('aria-invalid') === 'true')).toBe(true);
  });

  it('unregisters its cells on cleanup', () => {
    const cleanups = [];
    const el = document.createElement('div');
    const input = document.createElement('input');
    el.appendChild(input);
    const group = document.createElement('div');
    group.setAttribute('data-length', '3');
    el.appendChild(group);
    document.body.appendChild(el);
    mountDirective(otpPlugin, 'h-otp', el, { original: 'x-h-otp' });
    mountDirective(otpPlugin, 'h-otp-group', group, { original: 'x-h-otp-group' }, { cleanup: (fn) => cleanups.push(fn) });
    expect(el._h_otp.cells.length).toBe(3);
    cleanups.forEach((fn) => fn());
    expect(el._h_otp.cells.length).toBe(0);
  });

  it('calls cleanup', () => {
    const { ctx } = build();
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  describe('in a field', () => {
    it('takes the label of its field as its name in place of the default', () => {
      const { el: parent, label } = field();
      const { el } = build({ parent });
      expect(label.id).toMatch(/^hfl/);
      expect(el.getAttribute('aria-labelledby')).toBe(label.id);
      expect(el.hasAttribute('aria-label')).toBe(false);
    });

    it('keeps a name the author set', () => {
      const { el: parent } = field();
      const { el: labelled } = build({ parent, attrs: { 'aria-label': 'PIN' } });
      expect(labelled.getAttribute('aria-label')).toBe('PIN');
      expect(labelled.hasAttribute('aria-labelledby')).toBe(false);

      const { el: referenced } = build({ parent, attrs: { 'aria-labelledby': 'heading-id' } });
      expect(referenced.getAttribute('aria-labelledby')).toBe('heading-id');
    });

    it('takes a label that mounts later, and goes back to the default when it leaves', () => {
      const { el: parent } = field({ label: false });
      const { el } = build({ parent });
      expect(el.getAttribute('aria-label')).toBe('One-time password');

      const label = document.createElement('label');
      parent.appendChild(label);
      const { ctx } = mountDirective(labelPlugin, 'h-label', label);
      expect(el.getAttribute('aria-labelledby')).toBe(label.id);

      ctx.cleanup.mock.calls[0][0]();
      expect(el.hasAttribute('aria-labelledby')).toBe(false);
      expect(el.getAttribute('aria-label')).toBe('One-time password');
    });

    it('takes a label whose for points at the input over the label of its field', () => {
      const { el: parent, label } = field();
      const pointing = document.createElement('label');
      pointing.setAttribute('for', 'code');
      document.body.appendChild(pointing);
      const { el } = build({ parent, inputAttrs: { id: 'code' } });
      expect(el.getAttribute('aria-labelledby')).toBe(pointing.id);
      expect(pointing.id).not.toBe(label.id);
    });

    // A description on every cell would be read again after each typed digit,
    // so one cell takes it: the one where the code is entered.
    describe('the cell its field describes', () => {
      // An OTP in a field, with what it registered there.
      function joined(options) {
        const { el: parent } = field();
        const register = vi.spyOn(parent._h_field, 'register');
        const built = build({ parent, ...options });
        const [, control] = register.mock.calls.find(([name]) => name === 'control');
        return { ...built, control };
      }

      it('is the cell where typing continues while focus is elsewhere', async () => {
        const empty = joined({ groups: [2, 2] });
        const partial = joined({ groups: [2, 2], attrs: { 'data-value': '12' } });
        const complete = joined({ groups: [2, 2], attrs: { 'data-value': '1234' } });
        await flush();
        expect(empty.control.targets()).toEqual([cells(empty.el)[0]]);
        expect(partial.control.targets()).toEqual([cells(partial.el)[2]]);
        expect(complete.control.targets()).toEqual([cells(complete.el)[3]]);
      });

      it('is the cell focus enters at, and stays there while focus moves inside', async () => {
        const { el, control } = joined({ groups: [2, 2], attrs: { 'data-value': '12' } });
        await flush();
        const boxes = cells(el);
        boxes[1].focus();
        expect(control.targets()).toEqual([boxes[1]]);

        key(boxes[1], 'ArrowLeft');
        expect(document.activeElement).toBe(boxes[0]);
        expect(control.targets()).toEqual([boxes[1]]);
      });

      it('is the cell a focus past the first empty one lands on', async () => {
        const { el, control } = joined({ groups: [2, 2], attrs: { 'data-value': '12' } });
        await flush();
        const boxes = cells(el);
        boxes[3].focus();
        expect(document.activeElement).toBe(boxes[2]);
        expect(control.targets()).toEqual([boxes[2]]);
      });

      it('is the cell where typing continues again once focus leaves', async () => {
        const { el, control } = joined({ groups: [2, 2], attrs: { 'data-value': '12' } });
        await flush();
        const boxes = cells(el);
        boxes[1].focus();
        boxes[1].dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
        expect(control.targets()).toEqual([boxes[2]]);
      });

      it('is a cell that remains when the one focus entered at is removed', async () => {
        const { el, control, groupMounts } = joined({ groups: [2, 2], attrs: { 'data-value': '12' } });
        await flush();
        const boxes = cells(el);
        boxes[1].focus();
        key(boxes[1], 'ArrowRight');
        expect(document.activeElement).toBe(boxes[2]);
        // What Alpine does to a group an x-if takes out.
        groupMounts[0].ctx.cleanup.mock.calls.forEach(([fn]) => fn());
        // The two cells left now show the whole code, so typing continues at the last one.
        expect(control.targets()).toEqual([boxes[3]]);
      });

      it('is none before any cell has registered', () => {
        const { control } = joined({ groups: [] });
        expect(control.targets()).toEqual([]);
      });

      // An error is read wherever focus lands.
      it('is every cell while the code is invalid', async () => {
        const { el, input, control } = joined({ groups: [2, 2] });
        input.setAttribute('aria-invalid', 'true');
        await flush();
        expect(control.targets()).toEqual(cells(el));

        input.removeAttribute('aria-invalid');
        await flush();
        expect(control.targets()).toEqual([cells(el)[0]]);
      });
    });

    it('leaves its field on cleanup', () => {
      const { el: parent } = field();
      const unregister = vi.spyOn(parent._h_field, 'unregister');
      const { ctx } = build({ parent });
      ctx.cleanup.mock.calls.forEach(([fn]) => fn());
      expect(unregister.mock.calls.map(([name]) => name)).toEqual(['control']);
    });
  });

  // The browser focuses the native input on a failed submit, and a label pointing at it does too.
  // No label can point at the group through the id of the input, so the control passes it on.
  describe('a label whose for points at the input, with no field', () => {
    function pointed(attrs = {}) {
      const label = document.createElement('label');
      label.setAttribute('for', 'code');
      document.body.appendChild(label);
      return { label, ...build({ attrs, inputAttrs: { id: 'code' } }) };
    }

    it('names the group in place of the default', () => {
      const { el, label } = pointed();
      expect(label.id).toMatch(/^hfl/);
      expect(el.getAttribute('aria-labelledby')).toBe(label.id);
      expect(el.hasAttribute('aria-label')).toBe(false);
    });

    it('gives way to a name the user set', () => {
      const { el, label } = pointed({ 'aria-label': 'PIN' });
      expect(el.getAttribute('aria-label')).toBe('PIN');
      expect(el.hasAttribute('aria-labelledby')).toBe(false);
      expect(label.id).toMatch(/^hfl/);
    });

    it('goes back to the default when the label is removed, and is no longer followed after cleanup', async () => {
      const { el, label, ctx } = pointed();
      label.remove();
      await flush();
      expect(el.hasAttribute('aria-labelledby')).toBe(false);
      expect(el.getAttribute('aria-label')).toBe('One-time password');

      for (const [cleanup] of ctx.cleanup.mock.calls) cleanup();
      document.body.appendChild(label);
      await flush();
      expect(el.hasAttribute('aria-labelledby')).toBe(false);
    });
  });

  describe('focus on the native input', () => {
    it('moves to the first empty cell', async () => {
      const { el, input } = build({ groups: [4], attrs: { 'data-value': '12' } });
      await flush();
      input.focus();
      await flush();
      expect(document.activeElement).toBe(cells(el)[2]);
    });

    it('moves to the last cell when the code is complete', async () => {
      const { el, input } = build({ groups: [4], attrs: { 'data-value': '1234' } });
      await flush();
      input.focus();
      await flush();
      expect(document.activeElement).toBe(cells(el)[3]);
    });

    it('stays put once the directive is cleaned up', async () => {
      const { input, ctx } = build({ groups: [4] });
      await flush();
      ctx.cleanup.mock.calls.forEach(([fn]) => fn());
      input.focus();
      await flush();
      expect(document.activeElement).toBe(input);
    });
  });

  describe('tab stop', () => {
    const stops = (el) => cells(el).map((cell) => cell.getAttribute('tabindex'));
    const leave = (cell, relatedTarget = null) => cell.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget }));

    it('is the first cell of an empty code', async () => {
      const { el } = build({ groups: [2, 2] });
      await flush();
      expect(stops(el)).toEqual(['0', '-1', '-1', '-1']);
    });

    it('is the cell where typing continues, or the last one of a complete code', async () => {
      const { el: partial } = build({ groups: [2, 2], attrs: { 'data-value': '12' } });
      const { el: complete } = build({ groups: [2, 2], attrs: { 'data-value': '1234' } });
      await flush();
      expect(stops(partial)).toEqual(['-1', '-1', '0', '-1']);
      expect(stops(complete)).toEqual(['-1', '-1', '-1', '0']);
    });

    // Tab and Shift+Tab then leave the control, since no other cell is a stop.
    it('follows focus while it is inside', async () => {
      const { el } = build({ groups: [2, 2], attrs: { 'data-value': '123' } });
      await flush();
      const boxes = cells(el);
      boxes[3].focus();
      expect(stops(el)).toEqual(['-1', '-1', '-1', '0']);

      boxes[0].focus();
      key(boxes[0], '9');
      // The typed character moved focus on, and the stop went with it, not to the first empty cell.
      expect(document.activeElement).toBe(boxes[1]);
      expect(stops(el)).toEqual(['-1', '0', '-1', '-1']);
    });

    it('stays where it is when focus moves from one cell to another', async () => {
      const { el } = build({ groups: [2, 2], attrs: { 'data-value': '123' } });
      await flush();
      const boxes = cells(el);
      boxes[3].focus();
      leave(boxes[3], boxes[2]);
      expect(stops(el)).toEqual(['-1', '-1', '-1', '0']);
    });

    it('returns to the cell where typing continues once focus leaves', async () => {
      const { el } = build({ groups: [2, 2] });
      await flush();
      const boxes = cells(el);
      boxes[0].focus();
      key(boxes[0], '1');
      key(boxes[1], 'ArrowLeft');
      expect(stops(el)).toEqual(['0', '-1', '-1', '-1']);

      leave(boxes[0]);
      expect(stops(el)).toEqual(['-1', '0', '-1', '-1']);
    });

    it('moves to a cell that remains when its own cell is removed', async () => {
      const { el, groupMounts } = build({ groups: [2, 2] });
      await flush();
      expect(stops(el)[0]).toBe('0');
      // What Alpine does to a group an x-if takes out.
      groupMounts[0].ctx.cleanup.mock.calls.forEach(([fn]) => fn());
      expect(el._h_otp.cells.map((cell) => cell.getAttribute('tabindex'))).toEqual(['0', '-1']);
    });

    it('covers a group that mounts later', async () => {
      const { el } = build({ groups: [2], attrs: { 'data-value': '12' } });
      await flush();
      expect(stops(el)).toEqual(['-1', '0']);

      const group = document.createElement('div');
      group.setAttribute('data-length', '2');
      el.appendChild(group);
      mountDirective(otpPlugin, 'h-otp-group', group, { original: 'x-h-otp-group' });
      await flush();
      expect(stops(el)).toEqual(['-1', '-1', '0', '-1']);
    });
  });

  // Focus never rests past the first empty cell, and the cells never hold a gap.
  describe('filled in order', () => {
    it('stops Right and End at the first empty cell', async () => {
      const { el } = build({ groups: [2, 2] });
      await flush();
      const boxes = cells(el);
      boxes[0].focus();
      key(boxes[0], 'ArrowRight');
      expect(document.activeElement).toBe(boxes[0]);
      key(boxes[0], 'End');
      expect(document.activeElement).toBe(boxes[0]);

      key(boxes[0], '1');
      key(boxes[1], '2');
      expect(document.activeElement).toBe(boxes[2]);
      key(boxes[2], 'ArrowRight');
      expect(document.activeElement).toBe(boxes[2]);
      key(boxes[0], 'End');
      expect(document.activeElement).toBe(boxes[2]);
    });

    // A click, a tap, a script and assistive technology all arrive as a focus event.
    it('hands focus that lands past the first empty cell back to it', async () => {
      const { el } = build({ groups: [2, 2], attrs: { 'data-value': '1' } });
      await flush();
      const boxes = cells(el);
      boxes[3].focus();
      expect(document.activeElement).toBe(boxes[1]);
      // The refused cell never became the tab stop.
      expect(boxes.map((cell) => cell.getAttribute('tabindex'))).toEqual(['-1', '0', '-1', '-1']);
    });

    it('lets every cell of a complete code take focus', async () => {
      const { el } = build({ groups: [2, 2], attrs: { 'data-value': '1234' } });
      await flush();
      for (const box of cells(el)) {
        box.focus();
        expect(document.activeElement).toBe(box);
      }
    });

    it('moves the characters after a removed one up, and keeps focus where it was', async () => {
      for (const removal of ['Delete', 'Backspace']) {
        const { el, input } = build({ groups: [2, 2], attrs: { 'data-value': '1234' } });
        await flush();
        const boxes = cells(el);
        boxes[1].focus();
        key(boxes[1], removal);
        expect(values(el), removal).toEqual(['1', '3', '4', '']);
        expect(
          boxes.map((cell) => cell.getAttribute('data-filled')),
          removal
        ).toEqual(['true', 'true', 'true', 'false']);
        expect(input.value, removal).toBe('134');
        expect(document.activeElement, removal).toBe(boxes[1]);
      }
    });
  });

  // The character after a removed one moves up into its cell. Typed over, it
  // would be lost, and the code would end one character short.
  describe('a character typed where one was just removed', () => {
    const removed = async (removal = 'Backspace') => {
      const mounted = build({ groups: [2, 2], attrs: { 'data-value': '1234' } });
      await flush();
      const boxes = cells(mounted.el);
      boxes[1].focus();
      if (removal) key(boxes[1], removal);
      return { ...mounted, boxes };
    };

    it('is inserted before the characters that moved up', async () => {
      for (const removal of ['Delete', 'Backspace']) {
        const { el, input, boxes } = await removed(removal);
        key(boxes[1], '9');
        expect(values(el), removal).toEqual(['1', '9', '3', '4']);
        expect(input.value, removal).toBe('1934');
        expect(document.activeElement, removal).toBe(boxes[2]);
      }
    });

    it('is inserted once, and the next one replaces the character of its cell', async () => {
      const { input, boxes } = await removed();
      key(boxes[1], '9');
      key(boxes[2], '7');
      expect(input.value).toBe('1974');
    });

    it('is inserted after several removals in a row', async () => {
      const { el, input, boxes } = await removed();
      key(boxes[1], 'Backspace');
      expect(input.value).toBe('14');
      key(boxes[1], '9');
      expect(values(el)).toEqual(['1', '9', '4', '']);
      expect(input.value).toBe('194');
    });

    // A phone's keyboard writes it over the selected character that moved up, or beside it.
    it('is inserted when the browser writes it into the cell', async () => {
      const over = await removed();
      insert(over.boxes[1], '9', '9');
      expect(over.input.value).toBe('1934');

      const beside = await removed();
      insert(beside.boxes[1], '93', '9');
      expect(beside.input.value).toBe('1934');
    });

    it('is inserted when the browser removed the character', async () => {
      const { input, boxes } = await removed(null);
      write(boxes[1], '');
      expect(input.value).toBe('134');
      key(boxes[1], '9');
      expect(input.value).toBe('1934');
    });

    it('replaces the character of its cell once focus has moved to another cell and back', async () => {
      const { el, input, boxes } = await removed();
      key(boxes[1], 'ArrowLeft');
      key(boxes[0], 'ArrowRight');
      expect(document.activeElement).toBe(boxes[1]);
      key(boxes[1], '9');
      expect(values(el)).toEqual(['1', '9', '4', '']);
      expect(input.value).toBe('194');
    });

    it('replaces the character of its cell once focus has left the code', async () => {
      const { input, boxes } = await removed();
      boxes[1].dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
      key(boxes[1], '9');
      expect(input.value).toBe('194');
    });

    it('leaves a paste to fill forward from the cell', async () => {
      const { el, input, boxes } = await removed();
      paste(boxes[1], '78');
      expect(values(el)).toEqual(['1', '7', '8', '']);
      expect(input.value).toBe('178');
    });

    it('fills the last cell of a code that is one character short', async () => {
      const { el, boxes } = await removed();
      const completed = vi.fn();
      el.addEventListener('complete', completed);
      key(boxes[1], '9');
      expect(completed).toHaveBeenCalledTimes(1);
      expect(completed.mock.calls[0][0].detail.value).toBe('1934');
    });
  });

  describe('x-model bound after the walk', () => {
    // The reactive proxy shares the module-level effect tracking in
    // test-utils, so external writes re-trigger the directive's sync effect.
    function reactiveModel(initial = '') {
      const data = createMockAlpine().reactive({ code: initial });
      return {
        data,
        model: {
          get: () => data.code,
          set: (v) => {
            data.code = v;
          },
        },
      };
    }

    it('seeds the cells from a model attached after the root handler', async () => {
      const { model } = reactiveModel('482913');
      const { el, input } = build({ lateModel: model });
      await flush();
      expect(values(el)).toEqual(['4', '8', '2', '9', '1', '3']);
      expect(input.value).toBe('482913');
      expect(input.defaultValue).toBe('482913');
    });

    it('refills the cells when the model changes externally', async () => {
      const { data, model } = reactiveModel();
      const { el, input } = build({ lateModel: model });
      await flush();
      key(cells(el)[0], '1');
      key(cells(el)[1], '2');
      expect(values(el)).toEqual(['1', '2', '', '', '', '']);

      data.code = '482913';
      expect(values(el)).toEqual(['4', '8', '2', '9', '1', '3']);
      expect(cells(el).every((c) => c.getAttribute('data-filled') === 'true')).toBe(true);
      expect(input.value).toBe('482913');
    });

    it('clears the cells when the model is emptied externally', async () => {
      const { data, model } = reactiveModel();
      const { el, input } = build({ lateModel: model });
      await flush();
      key(cells(el)[0], '1');
      key(cells(el)[1], '2');
      expect(data.code).toBe('12');

      data.code = '';
      expect(values(el)).toEqual(['', '', '', '', '', '']);
      expect(cells(el).every((c) => c.getAttribute('data-filled') === 'false')).toBe(true);
      expect(input.value).toBe('');
    });

    // A page that rejects a code empties it while focus is still on the last cell.
    it('takes focus back to the first cell when the model is emptied under it', async () => {
      const { data, model } = reactiveModel('482913');
      const { el } = build({ lateModel: model });
      await flush();
      const boxes = cells(el);
      boxes[5].focus();
      expect(document.activeElement).toBe(boxes[5]);

      data.code = '';
      expect(document.activeElement).toBe(boxes[0]);
      expect(boxes[0].getAttribute('tabindex')).toBe('0');
    });

    // Focus stays on the cell a character was removed from, so only the value
    // tells that the code it was removed from is gone.
    it('replaces a character typed where one was removed before the model changed', async () => {
      const { data, model } = reactiveModel('482913');
      const { el, input } = build({ lateModel: model });
      await flush();
      const boxes = cells(el);
      boxes[2].focus();
      key(boxes[2], 'Backspace');
      expect(data.code).toBe('48913');

      data.code = '765432';
      expect(document.activeElement).toBe(boxes[2]);
      key(boxes[2], '0');
      expect(values(el)).toEqual(['7', '6', '0', '4', '3', '2']);
      expect(input.value).toBe('760432');
    });

    it('leaves focus alone when the model changes while it is elsewhere', async () => {
      const { data, model } = reactiveModel('482913');
      build({ lateModel: model });
      await flush();
      const other = document.createElement('button');
      document.body.appendChild(other);
      other.focus();

      data.code = '';
      expect(document.activeElement).toBe(other);
    });

    it('writes typed characters through to a late-bound model', async () => {
      let stored = '';
      const model = { get: () => stored, set: vi.fn((v) => (stored = v)) };
      const { el } = build({ lateModel: model });
      await flush();
      key(cells(el)[0], '7');
      expect(stored).toBe('7');
      expect(model.set).toHaveBeenCalledWith('7');
    });

    it('skips characters outside the charset on an external write', async () => {
      const { data, model } = reactiveModel();
      const { el, input } = build({ lateModel: model });
      await flush();
      data.code = '4a2-9';
      expect(values(el)).toEqual(['4', '2', '9', '', '', '']);
      expect(input.value).toBe('429');
    });

    it('fires complete once when an external write fills every cell', async () => {
      const { data, model } = reactiveModel();
      const { el } = build({ lateModel: model });
      await flush();
      const completions = [];
      el.addEventListener('complete', (e) => completions.push(e.detail.value));
      data.code = '482913';
      expect(completions).toEqual(['482913']);
      data.code = '482913';
      expect(completions).toEqual(['482913']);
    });

    it('applies an external value to groups that register after the microtask', async () => {
      const { data, model } = reactiveModel();
      const { el } = build({ groups: [], lateModel: model });
      await flush();
      data.code = '482913';

      const group = document.createElement('div');
      group.setAttribute('data-length', '6');
      el.appendChild(group);
      mountDirective(otpPlugin, 'h-otp-group', group, { original: 'x-h-otp-group' });
      expect(values(el)).toEqual(['4', '8', '2', '9', '1', '3']);
    });

    it('registers no sync effect when cleaned up before the microtask', async () => {
      const { data, model } = reactiveModel();
      const { el, ctx } = build({ lateModel: model });
      ctx.cleanup.mock.calls.forEach(([fn]) => fn());
      await flush();
      data.code = '482913';
      expect(values(el)).toEqual(['', '', '', '', '', '']);
    });
  });
});
