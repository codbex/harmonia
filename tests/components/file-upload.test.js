import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fieldsetPlugin from '../../src/components/fieldset.js';
import fileUploadPlugin from '../../src/components/file-upload.js';
import labelPlugin from '../../src/components/label.js';
import { cleanupMounted, createMockAlpine, createMockContext, mountDirective } from '../test-utils.js';

// A change of `<html lang>` then reaches only the directives of the test that makes it.
afterEach(cleanupMounted);

afterEach(() => {
  document.body.innerHTML = '';
});

function build({ multiple = false, disabled = false, placeholder, accept, withInput = true, withTagGroup = true, inGroup = true, parent = document.body } = {}) {
  const group = document.createElement('div');
  if (inGroup) group.setAttribute('x-h-input-group', '');
  if (placeholder) group.setAttribute('data-placeholder', placeholder);

  let input;
  if (withInput) {
    input = document.createElement('input');
    input.setAttribute('type', 'file');
    if (multiple) input.setAttribute('multiple', '');
    if (accept) input.setAttribute('accept', accept);
    if (disabled) input.disabled = true;
    group.appendChild(input);
  }

  let tagGroup;
  if (withTagGroup) {
    const addon = document.createElement('div');
    tagGroup = document.createElement('div');
    tagGroup.setAttribute('x-h-tag-group', '');
    addon.appendChild(tagGroup);
    group.appendChild(addon);
  }

  const btnAddon = document.createElement('div');
  const browse = document.createElement('button');
  browse.setAttribute('type', 'button');
  browse.textContent = 'Browse';
  btnAddon.appendChild(browse);
  group.appendChild(btnAddon);

  parent.appendChild(group);
  return { group, input, tagGroup, browse };
}

// A drag event as the browser sends it. happy-dom's DragEvent drops `dataTransfer`
// and its DataTransfer lists MIME types instead of 'Files', so both are stubbed.
function drag(target, type, files = [], types = files.length ? ['Files'] : ['text/plain']) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  event.dataTransfer = { types, files, dropEffect: 'none' };
  target.dispatchEvent(event);
  return event;
}

const file = (name, type = '') => new File(['x'], name, { type, lastModified: 1 });
const sized = (name, bytes, type = '') => new File([new Uint8Array(bytes)], name, { type, lastModified: 1 });
// A file that reports a size it does not hold, for limits too large to allocate.
const weighing = (name, bytes) => Object.defineProperty(file(name), 'size', { value: bytes });
const names = (input) => Array.from(input.files).map((f) => f.name);
const tagNames = (tagGroup) => Array.from(tagGroup.querySelectorAll('[data-file]')).map((t) => t.textContent);

// What the browser does when the user picks in the dialog: the input takes the files, then fires input and change.
function pick(input, files) {
  const list = new DataTransfer();
  for (const f of files) list.items.add(f);
  input.files = list.files;
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function rejections(group) {
  const seen = [];
  group.addEventListener('file-reject', (event) => seen.push([event.detail.file.name, event.detail.reason]));
  return seen;
}

function mountTrigger(alpine, button) {
  const ctx = createMockContext(alpine);
  alpine._directives['h-file-upload-trigger'](button, { original: 'h-file-upload-trigger', modifiers: [], expression: '' }, ctx);
  return ctx;
}

const runCleanup = (ctx) => ctx.cleanup.mock.calls.forEach(([fn]) => fn());

function mount(group, modifiers = []) {
  return mountDirective(fileUploadPlugin, 'h-file-upload', group, { original: 'h-file-upload', modifiers });
}

describe('h-file-upload', () => {
  it('registers the directive', () => {
    const { group } = build();
    const { alpine } = mount(group);
    expect(alpine._directives['h-file-upload']).toBeDefined();
  });

  it('registers the trigger directive', () => {
    const { group } = build();
    const { alpine } = mount(group);
    expect(alpine._directives['h-file-upload-trigger']).toBeDefined();
  });

  it('throws when there is no file input', () => {
    const { group } = build({ withInput: false });
    expect(() => mount(group)).toThrow();
  });

  it('works without a tag group', () => {
    const { group, input } = build({ withTagGroup: false });
    mount(group);
    input.dispatchEvent(new Event('change'));
    expect(group.querySelector('[data-slot="file-input-placeholder"]')).toBeNull();
  });

  it('hides the native input and marks it as the group control', () => {
    const { group, input } = build();
    mount(group);
    expect(input.classList.contains('sr-only')).toBe(true);
    expect(input.getAttribute('data-slot')).toBe('input-group-control');
    expect(input.hasAttribute('id')).toBe(true);
    // The input group owns the host and its slot.
    expect(group.hasAttribute('data-slot')).toBe(false);
  });

  it('owns a host outside an input group', () => {
    const { group, input } = build({ inGroup: false });
    mount(group);
    expect(group.getAttribute('data-slot')).toBe('file-upload');
    expect(group.classList.contains('relative')).toBe(true);
    expect(input.getAttribute('data-slot')).toBe('file-upload-input');
  });

  it('shows the placeholder when nothing is selected', () => {
    const { group, tagGroup } = build({ placeholder: 'Pick a file' });
    mount(group);
    const placeholder = tagGroup.querySelector('[data-slot="file-input-placeholder"]');
    expect(placeholder).toBeTruthy();
    expect(placeholder.textContent).toBe('Pick a file');
  });

  it('follows a later change of data-placeholder', async () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    const { group, tagGroup } = build();
    mount(group);
    const placeholder = tagGroup.querySelector('[data-slot="file-input-placeholder"]');
    group.setAttribute('data-placeholder', 'Няма избран файл');
    await flush();
    expect(placeholder.textContent).toBe('Няма избран файл');
    group.removeAttribute('data-placeholder');
    await flush();
    expect(placeholder.textContent).toBe('No file chosen');
  });

  it('opens the native picker when the group (e.g. Browse) is clicked', () => {
    const { group, input, browse } = build();
    mount(group);
    const clickSpy = vi.spyOn(input, 'click');
    browse.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('does not recurse when the click originates from the file input', () => {
    const { group, input } = build();
    mount(group);
    const clickSpy = vi.spyOn(input, 'click');
    input.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(clickSpy).not.toHaveBeenCalled();
  });

  it('does not open when the input is disabled', () => {
    const { group, input, browse } = build({ disabled: true });
    mount(group);
    expect(group.classList.contains('has-[input:disabled]:pointer-events-none')).toBe(true);
    expect(group.classList.contains('has-[input:disabled]:opacity-disabled')).toBe(true);
    const clickSpy = vi.spyOn(input, 'click');
    browse.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(clickSpy).not.toHaveBeenCalled();
  });

  it('reacts to the disabled attribute being toggled after init', () => {
    const { group, input, browse } = build();
    mount(group);
    const clickSpy = vi.spyOn(input, 'click');

    input.disabled = true;
    browse.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(clickSpy).not.toHaveBeenCalled();

    input.disabled = false;
    browse.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('renders a tag per picked file and hides the placeholder', () => {
    const { group, input, tagGroup } = build({ multiple: true });
    mount(group);
    pick(input, [file('a.png'), file('b.pdf')]);

    expect(tagNames(tagGroup)).toEqual(['a.png', 'b.pdf']);
    expect(tagGroup.querySelector('[data-slot="file-input-placeholder"]')).toBeNull();
  });

  // A pick that brings no files is not a choice of nothing.
  it('keeps the chosen files when a pick brings none', () => {
    const { group, input, tagGroup } = build();
    mount(group);
    pick(input, [file('a.png')]);
    pick(input, []);
    expect(names(input)).toEqual(['a.png']);
    expect(tagNames(tagGroup)).toEqual(['a.png']);
  });

  // A form reset was already covered, but the other way the file list changes
  // with no event is `input.value = ''`, which is how the same file is picked
  // twice. The tags used to go on naming files the input no longer held.
  it('re-renders when the input is cleared programmatically', () => {
    const { group, input, tagGroup } = build();
    mount(group);
    pick(input, [file('a.png')]);
    expect(tagNames(tagGroup)).toEqual(['a.png']);

    // A real file input empties `files` on this assignment. happy-dom may not,
    // so it is emptied by hand and the assignment alone is under test.
    input.files = new DataTransfer().files;
    input.value = '';
    expect(tagNames(tagGroup)).toEqual([]);
    expect(tagGroup.querySelector('[data-slot="file-input-placeholder"]')).toBeTruthy();
  });

  it('still reads through to the native value', () => {
    const { group, input } = build();
    mount(group);
    expect(input.value).toBe('');
    input.value = '';
    expect(input.value).toBe('');
  });

  it('hands the value property back to the prototype on cleanup', () => {
    const { group, input } = build();
    const { ctx } = mount(group);
    expect(Object.getOwnPropertyDescriptor(input, 'value')).toBeDefined();
    for (const fn of ctx.cleanup.mock.calls.map(([fn]) => fn)) fn();
    expect(Object.getOwnPropertyDescriptor(input, 'value')).toBeUndefined();
  });

  it('destroys rendered tags before re-rendering and on cleanup', () => {
    const { group, input } = build({ multiple: true });
    const { ctx, alpine } = mount(group);
    pick(input, [file('a.png'), file('b.pdf')]);
    // re-render replaces the two tags
    pick(input, [file('c.txt')]);
    expect(alpine.destroyTree).toHaveBeenCalled();
    expect(ctx.cleanup).toHaveBeenCalled();
  });
});

describe('h-file-upload.dropzone', () => {
  function zone(options) {
    const built = build({ inGroup: false, withTagGroup: false, ...options });
    const mounted = mount(built.group, ['dropzone']);
    return { ...built, ...mounted };
  }

  it('draws the host as a drop area', () => {
    const { group } = zone();
    expect(group.getAttribute('data-slot')).toBe('file-upload');
    for (const cls of ['vbox', 'border', 'border-dashed', 'data-[dragover=true]:border-primary', 'data-[dragover=true]:bg-primary/5']) {
      expect(group.classList.contains(cls)).toBe(true);
    }
  });

  // The ring an invalid zone shows while its input has keyboard focus is the negative one, as on an input group.
  it('tints its focus ring when the input is invalid', () => {
    const { group } = zone();
    for (const cls of [
      'has-[[data-slot=file-upload-input][aria-invalid=true]]:ring-negative/20',
      'dark:has-[[data-slot=file-upload-input][aria-invalid=true]]:ring-negative/40',
      'has-[[data-slot=file-upload-input]:user-invalid]:ring-negative/20',
      'dark:has-[[data-slot=file-upload-input]:user-invalid]:ring-negative/40',
      '[[data-validate=immediate]_&:has([data-slot=file-upload-input]:invalid)]:ring-negative/20',
      'dark:[[data-validate=immediate]_&:has([data-slot=file-upload-input]:invalid)]:ring-negative/40',
    ]) {
      expect(group.classList.contains(cls)).toBe(true);
    }
  });

  it('marks the drag of files over the zone', () => {
    const { group } = zone();
    const enter = drag(group, 'dragenter', [file('a.png')]);
    expect(enter.defaultPrevented).toBe(true);
    expect(group.getAttribute('data-dragover')).toBe('true');
    const over = drag(group, 'dragover', [file('a.png')]);
    expect(over.defaultPrevented).toBe(true);
    expect(over.dataTransfer.dropEffect).toBe('copy');
    drag(group, 'dragleave', [file('a.png')]);
    expect(group.hasAttribute('data-dragover')).toBe(false);
  });

  // Moving onto a child enters the child before the zone is left.
  it('keeps the mark while the drag crosses the children', () => {
    const { group, browse } = zone();
    drag(group, 'dragenter', [file('a.png')]);
    drag(browse, 'dragenter', [file('a.png')]);
    drag(group, 'dragleave', [file('a.png')]);
    expect(group.getAttribute('data-dragover')).toBe('true');
    drag(browse, 'dragleave', [file('a.png')]);
    expect(group.hasAttribute('data-dragover')).toBe(false);
  });

  it('ignores a drag that carries no files', () => {
    const { group } = zone();
    expect(drag(group, 'dragenter').defaultPrevented).toBe(false);
    expect(drag(group, 'dragover').defaultPrevented).toBe(false);
    expect(group.hasAttribute('data-dragover')).toBe(false);
  });

  it('ignores a drag while the input is disabled', () => {
    const { group, input } = zone({ disabled: true });
    expect(drag(group, 'dragenter', [file('a.png')]).defaultPrevented).toBe(false);
    expect(drag(group, 'drop', [file('a.png')]).defaultPrevented).toBe(false);
    expect(group.hasAttribute('data-dragover')).toBe(false);
    expect(input.files.length).toBe(0);
  });

  it('puts dropped files into the input and reports them like a pick', () => {
    const { group, input } = zone({ multiple: true });
    const onInput = vi.fn();
    const onChange = vi.fn();
    group.addEventListener('input', onInput);
    group.addEventListener('change', onChange);
    drag(group, 'dragenter', [file('a.png')]);
    const drop = drag(group, 'drop', [file('a.png'), file('b.pdf')]);
    expect(drop.defaultPrevented).toBe(true);
    expect(group.hasAttribute('data-dragover')).toBe(false);
    expect(names(input)).toEqual(['a.png', 'b.pdf']);
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  // The files of a drop zone are listed from its model, so a tag group in a file's row is the page's.
  it('shows no tags and leaves a tag group inside it to the page', () => {
    const { group, input, tagGroup } = zone({ multiple: true, withTagGroup: true });
    pick(input, [file('a.png')]);
    drag(group, 'drop', [file('b.png')]);
    expect(names(input)).toEqual(['b.png']);
    expect(tagGroup.childElementCount).toBe(0);
    expect(tagGroup.hasAttribute('aria-live')).toBe(false);
    expect(tagGroup.classList.length).toBe(0);
    expect(tagGroup.parentElement.classList.length).toBe(0);
  });

  it('leaves out files outside accept', () => {
    const { group, input } = zone({ multiple: true, accept: 'image/*, .PDF,text/csv' });
    drag(group, 'drop', [file('a.png', 'image/png'), file('b.pdf', 'application/pdf'), file('c.txt', 'text/plain'), file('d.csv', 'TEXT/CSV')]);
    expect(names(input)).toEqual(['a.png', 'b.pdf', 'd.csv']);
  });

  it('keeps the first file that fits on an input without multiple', () => {
    const { group, input } = zone({ accept: '.pdf' });
    const refused = rejections(group);
    drag(group, 'drop', [file('a.png'), file('b.pdf'), file('c.pdf')]);
    expect(names(input)).toEqual(['b.pdf']);
    expect(refused).toEqual([
      ['a.png', 'type'],
      ['c.pdf', 'count'],
    ]);
  });

  it('changes nothing when no dropped file fits', () => {
    const { group, input } = zone({ accept: '.pdf' });
    drag(group, 'drop', [file('a.pdf')]);
    const onChange = vi.fn();
    group.addEventListener('change', onChange);
    drag(group, 'drop', [file('b.png')]);
    expect(names(input)).toEqual(['a.pdf']);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('replaces the chosen files by default', () => {
    const { group, input } = zone({ multiple: true });
    drag(group, 'drop', [file('a.png')]);
    drag(group, 'drop', [file('b.png')]);
    expect(names(input)).toEqual(['b.png']);
  });

  it('adds to the chosen files with data-selection="append"', () => {
    const { group, input } = zone({ multiple: true });
    group.setAttribute('data-selection', 'append');
    drag(group, 'drop', [file('a.png')]);
    drag(group, 'drop', [file('b.png'), file('c.png')]);
    expect(names(input)).toEqual(['a.png', 'b.png', 'c.png']);
  });

  it('replaces the one file of an input without multiple even when appending', () => {
    const { group, input } = zone();
    group.setAttribute('data-selection', 'append');
    drag(group, 'drop', [file('a.png')]);
    drag(group, 'drop', [file('b.png')]);
    expect(names(input)).toEqual(['b.png']);
  });

  it('takes no drops without the modifier', () => {
    const { group, input } = build({ inGroup: false });
    mount(group);
    expect(drag(group, 'dragenter', [file('a.png')]).defaultPrevented).toBe(false);
    expect(drag(group, 'drop', [file('a.png')]).defaultPrevented).toBe(false);
    expect(input.files.length).toBe(0);
  });

  it('removes its drag listeners on cleanup', () => {
    const { group, input, ctx } = zone();
    runCleanup(ctx);
    expect(drag(group, 'dragenter', [file('a.png')]).defaultPrevented).toBe(false);
    drag(group, 'drop', [file('a.png')]);
    expect(input.files.length).toBe(0);
  });
});

describe('h-file-upload-trigger', () => {
  function attach(options) {
    const built = build({ inGroup: false, withTagGroup: false, ...options });
    const mounted = mount(built.group);
    const triggerCtx = mountTrigger(mounted.alpine, built.browse);
    return { ...built, ...mounted, trigger: built.browse, triggerCtx };
  }

  it('throws outside a file upload', () => {
    const { alpine } = mountDirective(fileUploadPlugin, 'h-file-upload', build().group, { original: 'h-file-upload' });
    const button = document.createElement('button');
    document.body.appendChild(button);
    expect(() => mountTrigger(alpine, button)).toThrow(/must be inside an x-h-file-upload element/);
  });

  it('takes the input out of the tab order and the accessibility tree', () => {
    const { input, trigger } = attach();
    expect(input.getAttribute('tabindex')).toBe('-1');
    expect(input.getAttribute('aria-hidden')).toBe('true');
    expect(trigger.hasAttribute('data-slot')).toBe(false);
  });

  // A trigger inside a form opens the picker and must not submit the form as well.
  it.each([null, 'submit'])('makes a button with type %s a plain button', (type) => {
    const built = build({ inGroup: false, withTagGroup: false });
    if (type) built.browse.setAttribute('type', type);
    else built.browse.removeAttribute('type');
    const { alpine } = mount(built.group);
    mountTrigger(alpine, built.browse);
    expect(built.browse.getAttribute('type')).toBe('button');
  });

  it('opens the picker on a click', () => {
    const { input, trigger } = attach();
    const clickSpy = vi.spyOn(input, 'click');
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  // The browser focuses the input on a failed submit.
  it('takes the focus that lands on the input', async () => {
    const { input, trigger } = attach();
    input.focus();
    await Promise.resolve();
    expect(document.activeElement).toBe(trigger);
  });

  it('follows the disabled state of the input', async () => {
    const { input, trigger } = attach({ disabled: true });
    expect(trigger.disabled).toBe(true);
    input.disabled = false;
    await new Promise((resolve) => setTimeout(resolve));
    expect(trigger.disabled).toBe(false);
  });

  it('is dimmed by the upload only once', () => {
    const { group } = attach();
    expect(group.classList.contains('has-[[data-slot=file-upload-input]:disabled]:[&_[data-slot=button]:disabled]:opacity-100')).toBe(true);
  });

  it('gives the input back when it leaves', () => {
    const { input, triggerCtx } = attach();
    runCleanup(triggerCtx);
    expect(input.hasAttribute('tabindex')).toBe(false);
    expect(input.hasAttribute('aria-hidden')).toBe(false);
  });

  // A trigger that an x-if swaps in can register before the one it replaces unregisters.
  it('keeps the input hidden when a new trigger registers before the old one leaves', () => {
    const { group, input, alpine, triggerCtx } = attach();
    const next = document.createElement('button');
    group.appendChild(next);
    mountTrigger(alpine, next);
    runCleanup(triggerCtx);
    expect(input.getAttribute('aria-hidden')).toBe('true');
  });

  describe('in a field', () => {
    function inField({ ariaLabel, id } = {}) {
      const fieldEl = document.createElement('div');
      document.body.appendChild(fieldEl);
      mountDirective(fieldsetPlugin, 'h-field', fieldEl);
      const register = vi.spyOn(fieldEl._h_field, 'register');
      const label = document.createElement('label');
      label.textContent = 'Resume';
      fieldEl.appendChild(label);
      mountDirective(labelPlugin, 'h-label', label);
      const built = build({ inGroup: false, withTagGroup: false, parent: fieldEl });
      if (ariaLabel) built.browse.setAttribute('aria-label', ariaLabel);
      if (id) built.browse.id = id;
      const mounted = mount(built.group);
      const triggerCtx = mountTrigger(mounted.alpine, built.browse);
      const [, control] = register.mock.calls.find(([name]) => name === 'control');
      return { ...built, ...mounted, label, trigger: built.browse, triggerCtx, control, fieldEl };
    }

    it('is named by the field label, then its own text', () => {
      const { label, trigger } = inField();
      expect(label.id).toBeTruthy();
      expect(trigger.id).toBeTruthy();
      expect(trigger.getAttribute('aria-labelledby')).toBe(`${label.id} ${trigger.id}`);
    });

    // The trigger's id can be bound, and change after the trigger was named.
    it('follows a change of its own id', async () => {
      const { label, trigger } = inField();
      trigger.id = 'resume-trigger';
      await new Promise((resolve) => setTimeout(resolve));
      expect(trigger.getAttribute('aria-labelledby')).toBe(`${label.id} resume-trigger`);
    });

    it('keeps an id the user gave it', () => {
      const { label, trigger } = inField({ id: 'own-trigger' });
      expect(trigger.id).toBe('own-trigger');
      expect(trigger.getAttribute('aria-labelledby')).toBe(`${label.id} own-trigger`);
    });

    it('keeps a name the author gave it', () => {
      const { trigger } = inField({ ariaLabel: 'Attach your resume' });
      expect(trigger.hasAttribute('aria-labelledby')).toBe(false);
      expect(trigger.getAttribute('aria-label')).toBe('Attach your resume');
    });

    it('takes the description and the error of the field', () => {
      const { control, trigger } = inField();
      expect(control.targets()).toEqual([trigger]);
    });

    it('leaves the field and drops the name it wrote when it leaves', () => {
      const { trigger, triggerCtx, fieldEl } = inField();
      const unregister = vi.spyOn(fieldEl._h_field, 'unregister');
      runCleanup(triggerCtx);
      expect(unregister.mock.calls.map(([name]) => name)).toEqual(['control']);
      expect(trigger.hasAttribute('aria-labelledby')).toBe(false);
    });
  });
});

describe('h-file-upload picks and limits', () => {
  // Systems report the type of some files differently from the type the dialog filtered by,
  // such as a CSV file on Windows, so a pick is not checked against accept a second time.
  it('keeps picked files the dialog let through, outside accept too', () => {
    const { group, input, tagGroup } = build({ multiple: true, accept: 'text/csv' });
    mount(group);
    const refused = rejections(group);
    pick(input, [file('a.csv', 'application/vnd.ms-excel'), file('b.png', 'image/png')]);
    expect(names(input)).toEqual(['a.csv', 'b.png']);
    expect(tagNames(tagGroup)).toEqual(['a.csv', 'b.png']);
    expect(refused).toEqual([]);
  });

  it('brings back the chosen files when nothing picked fits', () => {
    const { group, input } = build();
    group.setAttribute('data-max-size', '1kb');
    mount(group);
    pick(input, [sized('a.bin', 1000)]);
    const refused = rejections(group);
    pick(input, [sized('b.bin', 1001)]);
    expect(names(input)).toEqual(['a.bin']);
    expect(refused).toEqual([['b.bin', 'size']]);
  });

  it('settles the files before the page hears the change', () => {
    const { group, input } = build({ multiple: true });
    group.setAttribute('data-max-size', '1kb');
    mount(group);
    let seen;
    input.addEventListener('change', () => (seen = names(input)));
    pick(input, [sized('big.bin', 1001), sized('fits.bin', 1000)]);
    expect(seen).toEqual(['fits.bin']);
  });

  it('adds picked files with data-selection="append" and skips one already chosen', () => {
    const { group, input, tagGroup } = build({ multiple: true });
    group.setAttribute('data-selection', 'append');
    mount(group);
    const refused = rejections(group);
    pick(input, [file('a.png')]);
    pick(input, [file('a.png'), file('b.png')]);
    expect(names(input)).toEqual(['a.png', 'b.png']);
    expect(tagNames(tagGroup)).toEqual(['a.png', 'b.png']);
    expect(refused).toEqual([]);
  });

  it('replaces the picked files by default', () => {
    const { group, input } = build({ multiple: true });
    mount(group);
    pick(input, [file('a.png')]);
    pick(input, [file('b.png')]);
    expect(names(input)).toEqual(['b.png']);
  });

  it('refuses files over data-max-size', () => {
    const { group, input } = build({ multiple: true });
    group.setAttribute('data-max-size', '2kb');
    mount(group);
    const refused = rejections(group);
    pick(input, [sized('fits.bin', 2000), sized('big.bin', 2001)]);
    expect(names(input)).toEqual(['fits.bin']);
    expect(refused).toEqual([['big.bin', 'size']]);
  });

  it.each([
    ['1.5 KB', 1500],
    ['3MB', 3_000_000],
    ['1gb', 1_000_000_000],
    ['250', 250],
    ['250b', 250],
  ])('reads data-max-size="%s" as %i bytes', (text, bytes) => {
    const { group, input } = build({ multiple: true });
    group.setAttribute('data-max-size', text);
    mount(group);
    const refused = rejections(group);
    pick(input, [weighing('fits', bytes), weighing('over', bytes + 1)]);
    expect(names(input)).toEqual(['fits']);
    expect(refused).toEqual([['over', 'size']]);
  });

  it('logs an unreadable data-max-size and sets no limit', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { group, input } = build({ multiple: true });
    group.setAttribute('data-max-size', 'five megabytes');
    mount(group);
    pick(input, [sized('a.bin', 5000)]);
    expect(names(input)).toEqual(['a.bin']);
    expect(error).toHaveBeenCalledWith(expect.stringContaining('data-max-size'), group);
    error.mockRestore();
  });

  it('keeps the first files up to data-max-files', () => {
    const { group, input } = build({ multiple: true });
    group.setAttribute('data-max-files', '2');
    mount(group);
    const refused = rejections(group);
    pick(input, [file('a.png'), file('b.png'), file('c.png')]);
    expect(names(input)).toEqual(['a.png', 'b.png']);
    expect(refused).toEqual([['c.png', 'count']]);
  });

  it('counts the files already chosen when appending', () => {
    const { group, input } = build({ multiple: true });
    group.setAttribute('data-selection', 'append');
    group.setAttribute('data-max-files', '2');
    mount(group);
    pick(input, [file('a.png')]);
    const refused = rejections(group);
    pick(input, [file('b.png'), file('c.png')]);
    expect(names(input)).toEqual(['a.png', 'b.png']);
    expect(refused).toEqual([['c.png', 'count']]);
  });

  it('logs an unreadable data-max-files and sets no limit', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { group, input } = build({ multiple: true });
    group.setAttribute('data-max-files', '0');
    mount(group);
    pick(input, [file('a.png'), file('b.png')]);
    expect(names(input)).toEqual(['a.png', 'b.png']);
    expect(error).toHaveBeenCalledWith(expect.stringContaining('data-max-files'), group);
    error.mockRestore();
  });

  it('reports each refused file in a bubbling event', () => {
    const { group, input } = build({ multiple: true });
    group.setAttribute('data-max-size', '1kb');
    mount(group);
    const onReject = vi.fn();
    document.body.addEventListener('file-reject', onReject);
    pick(input, [sized('a.bin', 1001), sized('b.bin', 1001)]);
    expect(onReject).toHaveBeenCalledTimes(2);
    expect(onReject.mock.calls[0][0].target).toBe(group);
    document.body.removeEventListener('file-reject', onReject);
  });
});

describe('h-file-upload clicks', () => {
  function zoneWithRow() {
    const built = build({ inGroup: false, multiple: true, withTagGroup: false });
    const row = document.createElement('div');
    const name = document.createElement('span');
    name.textContent = 'a.png';
    const remove = document.createElement('button');
    const icon = document.createElement('span');
    remove.appendChild(icon);
    const link = document.createElement('a');
    link.setAttribute('href', '#a');
    const caption = document.createElement('input');
    row.append(name, remove, link, caption);
    built.group.appendChild(row);
    const mounted = mount(built.group, ['dropzone']);
    const triggerCtx = mountTrigger(mounted.alpine, built.browse);
    const clickSpy = vi.spyOn(built.input, 'click');
    const click = (target) => target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    return { ...built, ...mounted, triggerCtx, row, name, remove, icon, link, caption, clickSpy, click };
  }

  it('lets a button, link or field inside the zone do its own job', () => {
    const { remove, icon, link, caption, clickSpy, click } = zoneWithRow();
    click(remove);
    click(icon);
    click(link);
    click(caption);
    expect(clickSpy).not.toHaveBeenCalled();
  });

  // The parts of a select, a menu or a popover are elements with a tabindex, not native controls.
  it('lets a part of a component inside the zone, such as a select option, do its own job', () => {
    const { row, clickSpy, click } = zoneWithRow();
    const option = document.createElement('div');
    option.setAttribute('role', 'option');
    option.setAttribute('tabindex', '-1');
    const text = document.createElement('span');
    option.appendChild(text);
    const editor = document.createElement('div');
    editor.setAttribute('contenteditable', 'true');
    row.append(option, editor);
    click(text);
    click(editor);
    expect(clickSpy).not.toHaveBeenCalled();
  });

  // A remove button's own handler can take its row out before the click bubbles up.
  it('lets a control that left the zone during its click do its own job', () => {
    const { row, remove, clickSpy, click } = zoneWithRow();
    remove.addEventListener('click', () => row.remove());
    click(remove);
    expect(clickSpy).not.toHaveBeenCalled();
  });

  it('opens the picker from the trigger and from text in the zone', () => {
    const { browse, name, group, clickSpy, click } = zoneWithRow();
    click(browse);
    click(name);
    click(group);
    expect(clickSpy).toHaveBeenCalledTimes(3);
  });

  it('dims and blocks the zone for its own file input only', () => {
    const { group } = zoneWithRow();
    expect(group.classList.contains('has-[[data-slot=file-upload-input]:disabled]:pointer-events-none')).toBe(true);
    expect(group.classList.contains('has-[[data-slot=file-upload-input]:disabled]:opacity-disabled')).toBe(true);
    expect(group.classList.contains('has-[input:disabled]:pointer-events-none')).toBe(false);
    expect(group.classList.contains('has-[input:disabled]:opacity-disabled')).toBe(false);
  });
});

describe('h-file-upload x-model', () => {
  // Stands in for x-model, which Alpine wires on the host before the upload initializes. A drop
  // zone by default, or an input group with tags.
  function withModel(value, { alpineListener = false, tags = false, ...options } = {}) {
    const built = build({ inGroup: tags, multiple: true, withTagGroup: tags, ...options });
    const state = createMockAlpine().reactive({ value });
    const set = vi.fn((next) => {
      state.value = next;
    });
    built.group._x_model = { get: () => state.value, set };
    // Alpine's x-model on a non-input host writes the value of every input event that bubbles up to it.
    if (alpineListener) built.group.addEventListener('input', (event) => (state.value = 'C:\\fakepath\\' + event.target.files?.[0]?.name));
    const mounted = mount(built.group, tags ? [] : ['dropzone']);
    return { ...built, ...mounted, state, set };
  }

  const modelNames = (state) => state.value.map((f) => f.name);

  it('writes picked files to the model', () => {
    const { input, state } = withModel([]);
    pick(input, [file('a.png'), file('b.png')]);
    expect(modelNames(state)).toEqual(['a.png', 'b.png']);
    expect(state.value).toEqual(Array.from(input.files));
  });

  it('writes dropped files to the model', () => {
    const { group, state } = withModel([]);
    drag(group, 'drop', [file('a.png')]);
    expect(modelNames(state)).toEqual(['a.png']);
  });

  it('puts the files back over the path x-model writes from a bubbled input', () => {
    const { group, input, state } = withModel([], { alpineListener: true });
    pick(input, [file('a.png')]);
    expect(modelNames(state)).toEqual(['a.png']);
    drag(group, 'drop', [file('b.png')]);
    expect(modelNames(state)).toEqual(['b.png']);
  });

  it('empties the model when the input is cleared', () => {
    const { input, state } = withModel([]);
    pick(input, [file('a.png')]);
    input.files = new DataTransfer().files;
    input.value = '';
    expect(state.value).toEqual([]);
  });

  // happy-dom leaves a file input's files in place on a form reset, so the reset is done by hand.
  it('empties the model on a form reset', async () => {
    const form = document.createElement('form');
    document.body.appendChild(form);
    const { input, state } = withModel([], { parent: form });
    pick(input, [file('a.png')]);
    input.files = new DataTransfer().files;
    form.dispatchEvent(new Event('reset'));
    await new Promise((resolve) => setTimeout(resolve));
    expect(state.value).toEqual([]);
  });

  it('sets the input from a write to the model, without a change event', () => {
    const { group, input, tagGroup, state } = withModel([], { tags: true });
    pick(input, [file('a.png'), file('b.png')]);
    const onChange = vi.fn();
    group.addEventListener('change', onChange);
    state.value = state.value.filter((f) => f.name !== 'a.png');
    expect(names(input)).toEqual(['b.png']);
    expect(tagNames(tagGroup)).toEqual(['b.png']);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('takes the files the model holds at the start', () => {
    const { input, tagGroup } = withModel([file('a.png')], { tags: true });
    expect(names(input)).toEqual(['a.png']);
    expect(tagNames(tagGroup)).toEqual(['a.png']);
  });

  it('takes a write to the model as it is, past the limits', () => {
    const { group, input, state } = withModel([]);
    group.setAttribute('data-max-files', '1');
    state.value = [file('a.png'), file('b.png')];
    expect(names(input)).toEqual(['a.png', 'b.png']);
  });

  it('ignores a model value that is not a list of files', () => {
    const { input, state } = withModel([]);
    pick(input, [file('a.png')]);
    state.value = 'C:\\fakepath\\a.png';
    expect(names(input)).toEqual(['a.png']);
    state.value = [file('b.png'), 'c.png'];
    expect(names(input)).toEqual(['b.png']);
  });

  it('stops listening for bubbled input on cleanup', () => {
    const { input, ctx, set } = withModel([]);
    runCleanup(ctx);
    set.mockClear();
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(set).not.toHaveBeenCalled();
  });
});

describe('h-file-preview', () => {
  let created;
  beforeEach(() => {
    created = 0;
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:preview-${++created}`);
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  function preview(value) {
    const img = document.createElement('img');
    document.body.appendChild(img);
    const state = createMockAlpine().reactive({ value });
    const mounted = mountDirective(fileUploadPlugin, 'h-file-preview', img, { expression: 'file' }, { evaluateLater: () => (cb) => cb(state.value) });
    return { img, state, ...mounted };
  }

  it('shows a file through an object URL', () => {
    const a = file('a.png', 'image/png');
    const { img } = preview(a);
    expect(URL.createObjectURL).toHaveBeenCalledWith(a);
    expect(img.getAttribute('src')).toBe('blob:preview-1');
    expect(img.hasAttribute('data-slot')).toBe(false);
  });

  it('frees the URL of a file it no longer shows', () => {
    const { img, state } = preview(file('a.png', 'image/png'));
    state.value = file('b.png', 'image/png');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-1');
    expect(img.getAttribute('src')).toBe('blob:preview-2');
    state.value = null;
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-2');
    expect(img.hasAttribute('src')).toBe(false);
  });

  it('frees the URL when the element goes', () => {
    const { ctx } = preview(file('a.png', 'image/png'));
    runCleanup(ctx);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-1');
  });
});

describe('h-file-size', () => {
  function size(value, locale = 'en') {
    const span = document.createElement('span');
    if (locale) span.setAttribute('data-locale', locale);
    document.body.appendChild(span);
    const state = createMockAlpine().reactive({ value });
    const mounted = mountDirective(fileUploadPlugin, 'h-file-size', span, { expression: 'file' }, { evaluateLater: () => (cb) => cb(state.value) });
    return { span, state, ...mounted };
  }

  it.each([
    [0, '0 bytes'],
    [1, '1 byte'],
    [999, '999 bytes'],
    [1000, '1 kB'],
    [1500, '1.5 kB'],
    [999_960, '1 MB'],
    [2_300_000, '2.3 MB'],
    [12_000_000, '12 MB'],
    [1_500_000_000, '1.5 GB'],
  ])('writes %i bytes as "%s"', (bytes, text) => {
    expect(size(bytes).span.textContent).toBe(text);
  });

  it('reads the size of a file', () => {
    expect(size(sized('a.bin', 1500)).span.textContent).toBe('1.5 kB');
    expect(size(sized('a.bin', 1500)).span.hasAttribute('data-slot')).toBe(false);
  });

  it('follows the value', () => {
    const { span, state } = size(1000);
    state.value = 2_300_000;
    expect(span.textContent).toBe('2.3 MB');
  });

  it('writes nothing for a value that is not a size', () => {
    expect(size(null).span.textContent).toBe('');
    expect(size('12').span.textContent).toBe('');
    expect(size(-1).span.textContent).toBe('');
  });

  it('formats for data-locale, also when it changes', async () => {
    const { span } = size(2_300_000, 'de');
    expect(span.textContent).toBe('2,3 MB');
    span.setAttribute('data-locale', 'en');
    await new Promise((resolve) => setTimeout(resolve));
    expect(span.textContent).toBe('2.3 MB');
  });

  it('stops following data-locale on cleanup', async () => {
    const { span, ctx } = size(2_300_000, 'de');
    runCleanup(ctx);
    span.setAttribute('data-locale', 'en');
    await new Promise((resolve) => setTimeout(resolve));
    expect(span.textContent).toBe('2,3 MB');
  });

  it('follows a later change of <html lang> without data-locale, until cleanup', async () => {
    document.documentElement.setAttribute('lang', 'en');
    try {
      const { span, ctx } = size(2_300_000, null);
      const pinned = size(2_300_000, 'en').span;
      expect(span.textContent).toBe('2.3 MB');
      document.documentElement.setAttribute('lang', 'de');
      await new Promise((resolve) => setTimeout(resolve));
      expect(span.textContent).toBe('2,3 MB');
      expect(pinned.textContent).toBe('2.3 MB');
      runCleanup(ctx);
      document.documentElement.setAttribute('lang', 'en');
      await new Promise((resolve) => setTimeout(resolve));
      expect(span.textContent).toBe('2,3 MB');
    } finally {
      document.documentElement.removeAttribute('lang');
    }
  });
});
