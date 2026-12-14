import { findAncestorState } from '../common/ancestor';
import { followId } from '../common/follow-id';
import { rejectModelEventModifiers } from '../common/model';
import { handFocus, joinField } from '../common/stand-in';
import { observeDocumentLanguage, resolveLocale } from '../utils/language';
import uuidv4 from '../utils/uuid';

// Decimal units, as `data-max-size` reads them and `x-h-file-size` writes them: 1 MB is 1,000,000 bytes.
const SIZE_UNITS = { b: 1, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12 };
const SIZE_NAMES = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'];

// Reads a size such as `5MB`, `1.5 gb` or `20000` in bytes, or NaN.
function parseSize(text) {
  const match = /^\s*(\d+(?:\.\d+)?)\s*([kmgt]?b)?\s*$/i.exec(text);
  return match ? Number(match[1]) * SIZE_UNITS[(match[2] || 'b').toLowerCase()] : NaN;
}

function formatSize(bytes, locale) {
  let index = 0;
  while (index < SIZE_NAMES.length - 1 && bytes >= 1000 ** (index + 1)) index++;
  // 999,960 bytes rounds to 1000 kB, which reads better as 1 MB.
  if (index < SIZE_NAMES.length - 1 && Math.round((bytes / 1000 ** index) * 10) >= 10000) index++;
  // The short name of a byte is "byte" in English, so bytes take the long name, as in "999 bytes".
  return new Intl.NumberFormat(locale, { style: 'unit', unit: SIZE_NAMES[index], unitDisplay: index ? 'short' : 'long', maximumFractionDigits: 1 }).format(bytes / 1000 ** index);
}

// A control inside an upload that is not its trigger, such as a file's remove button, does its own job.
// The parts of a component, such as the options of a select, carry a tabindex.
const CONTROLS = 'a[href], button, input, select, textarea, label, summary, [role=button], [tabindex], [contenteditable]';

const same = (a, b) => a.length === b.length && a.every((file, index) => file === b[index]);
const fileKey = (file) => `${file.name}|${file.size}|${file.lastModified}`;

export default function (Alpine) {
  Alpine.directive('h-file-upload', (el, { original, modifiers }, { cleanup, effect, Alpine }) => {
    const fileInput = el.querySelector('input[type="file"]');
    if (!fileInput) {
      throw new Error(`${original} must contain an <input type="file">`);
    }
    const inGroup = el.hasAttribute(Alpine.prefixed('h-input-group'));
    const dropzone = modifiers.includes('dropzone');
    // Optional. Without one, the page reads the files from the input's change event or the model.
    // A drop zone shows no tags, so a tag group inside it, such as one in a file's row, is the page's own.
    const tagGroup = dropzone ? null : el.querySelector(`[${Alpine.prefixed('h-tag-group')}]`);
    const model = Object.prototype.hasOwnProperty.call(el, '_x_model') ? el._x_model : null;
    rejectModelEventModifiers(Alpine, el, original);

    // The native input stays the form control but is visually hidden. It remains
    // focusable so keyboard users can open the dialog with Enter/Space, until a
    // trigger registers and stands in for it.
    fileInput.classList.add('sr-only');
    if (!fileInput.hasAttribute('id')) {
      fileInput.setAttribute('id', `fin${uuidv4()}`);
    }
    if (inGroup) {
      // The group's focus / invalid styling responds via data-slot=input-group-control.
      fileInput.setAttribute('data-slot', 'input-group-control');
    } else {
      // A slot of its own, so an input group around an attach button does not take this input for its control.
      fileInput.setAttribute('data-slot', 'file-upload-input');
      // Keeps the hidden input inside the upload, where the browser anchors its validation bubble.
      el.classList.add('relative');
      el.setAttribute('data-slot', 'file-upload');
    }

    if (tagGroup) {
      // In a group the tag group is the display area: stretch it and clip overflow so it reads
      // like the text region of a regular input.
      const display = tagGroup.parentElement;
      if (inGroup && display) display.classList.add('flex-1', 'min-w-0', 'justify-start', 'overflow-hidden');
      tagGroup.classList.add('min-w-0', 'overflow-hidden');
      tagGroup.setAttribute('aria-live', 'polite');
    }

    const placeholder = document.createElement('span');
    placeholder.setAttribute('data-slot', 'file-input-placeholder');
    placeholder.classList.add('text-muted-foreground', 'truncate', 'px-1.5', 'font-normal');
    const applyPlaceholder = () => {
      placeholder.textContent = el.getAttribute('data-placeholder') || 'No file chosen';
    };
    applyPlaceholder();
    // A bound label that changes later, on a language switch, is applied immediately.
    const labelObserver = new MutationObserver(applyPlaceholder);
    labelObserver.observe(el, { attributes: true, attributeFilter: ['data-placeholder'] });

    if (inGroup) {
      el.classList.add('has-[input:disabled]:pointer-events-none', 'has-[input:disabled]:opacity-disabled');
    } else {
      // Keyed on the file input alone, so a disabled field in a file's row leaves the upload alone.
      // A disabled trigger is dimmed by the upload around it, not a second time by itself.
      el.classList.add(
        'has-[[data-slot=file-upload-input]:disabled]:pointer-events-none',
        'has-[[data-slot=file-upload-input]:disabled]:opacity-disabled',
        'has-[[data-slot=file-upload-input]:disabled]:[&_[data-slot=button]:disabled]:opacity-100'
      );
    }

    if (dropzone) {
      el.classList.add(
        'vbox',
        'items-center',
        'justify-center',
        'gap-3',
        'rounded-lg',
        'border',
        'border-dashed',
        'p-6',
        'text-center',
        'text-sm',
        'cursor-pointer',
        'transition-colors',
        'motion-reduce:transition-none',
        'data-[dragover=true]:border-primary',
        'data-[dragover=true]:bg-primary/5',
        'has-[[data-slot=file-upload-input]:focus-visible]:border-ring',
        'has-[[data-slot=file-upload-input]:focus-visible]:ring-ring/50',
        'has-[[data-slot=file-upload-input]:focus-visible]:ring-[calc(var(--spacing)*0.75)]',
        'has-[[data-slot=file-upload-input][aria-invalid=true]]:ring-negative/20',
        'has-[[data-slot=file-upload-input][aria-invalid=true]]:border-negative',
        'dark:has-[[data-slot=file-upload-input][aria-invalid=true]]:ring-negative/40',
        'has-[[data-slot=file-upload-input]:user-invalid]:ring-negative/20',
        'has-[[data-slot=file-upload-input]:user-invalid]:border-negative',
        'dark:has-[[data-slot=file-upload-input]:user-invalid]:ring-negative/40',
        '[[data-validate=immediate]_&:has([data-slot=file-upload-input]:invalid)]:ring-negative/20',
        '[[data-validate=immediate]_&:has([data-slot=file-upload-input]:invalid)]:border-negative',
        'dark:[[data-validate=immediate]_&:has([data-slot=file-upload-input]:invalid)]:ring-negative/40'
      );
    }

    // Tags are Alpine-managed (the x-h-tag directive runs via initTree), so each
    // must be destroyed before it is removed to avoid leaking reactive effects.
    let renderedTags = [];
    function clearTags() {
      for (const tag of renderedTags) Alpine.destroyTree(tag);
      renderedTags = [];
      tagGroup?.replaceChildren();
    }

    function render() {
      if (!tagGroup) return;
      clearTags();
      const files = fileInput.files;
      if (!files || files.length === 0) {
        tagGroup.appendChild(placeholder);
        return;
      }
      for (const file of files) {
        const tag = document.createElement('div');
        tag.setAttribute(Alpine.prefixed('h-tag'), '');
        tag.setAttribute('data-file', file.name);
        tag.setAttribute('title', file.name);
        tag.classList.add('max-w-40', 'min-w-0');
        const name = document.createElement('span');
        name.classList.add('min-w-0', 'truncate');
        name.textContent = file.name;
        tag.appendChild(name);
        tagGroup.appendChild(tag);
        Alpine.initTree(tag);
        renderedTags.push(tag);
      }
    }

    // The files the input held after the last change, read back from it so they compare by identity.
    let current = Array.from(fileInput.files ?? []);

    function writeModel() {
      if (!model) return;
      const value = model.get();
      if (Array.isArray(value) && same(Array.from(value), current)) return;
      model.set([...current]);
    }

    // Brings the tags and the model in step with what the input holds.
    function sync() {
      current = Array.from(fileInput.files ?? []);
      render();
      writeModel();
    }

    function commit(files) {
      if (!same(Array.from(fileInput.files ?? []), files)) {
        const list = new DataTransfer();
        for (const file of files) list.items.add(file);
        fileInput.files = list.files;
      }
      sync();
    }

    let trigger;

    // Clicking the upload opens the native picker. The guard ignores the synthetic
    // click that fileInput.click() dispatches (which bubbles back here) to avoid
    // reopening it in a loop.
    const onClick = (event) => {
      if (fileInput.disabled) return;
      if (event.target === fileInput || fileInput.contains(event.target)) return;
      // In an input group the "Browse" button is a plain button that opens the picker.
      // The path is read rather than the tree, because a remove button's own click handler can take its
      // row out of the upload before the click reaches it.
      if (!inGroup) {
        for (const node of event.composedPath()) {
          if (node === el) break;
          if (node !== trigger && node instanceof Element && node.matches(CONTROLS)) return;
        }
      }
      fileInput.click();
    };
    el.addEventListener('click', onClick);

    // Mirror a form reset (which clears the input without firing `change`). The reset event
    // comes before the form empties its fields, and after a reset button's event even a
    // microtask runs before that, so the sync waits for a task.
    const form = el.closest('form');
    let resetTimer;
    const onReset = () => {
      clearTimeout(resetTimer);
      resetTimer = setTimeout(sync);
    };
    if (form) form.addEventListener('reset', onReset);

    // The other way the file list changes with no event: `input.value = ''`, which
    // is how an author lets the same file be picked twice. It is a property rather
    // than an attribute, so seeing the assignment is the only way to stay in step.
    // Only '' is a legal value for a file input, so this intercepts a clear alone.
    const valueDescriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    Object.defineProperty(fileInput, 'value', {
      configurable: true,
      enumerable: false,
      get() {
        return valueDescriptor.get.call(this);
      },
      set(value) {
        valueDescriptor.set.call(this, value);
        sync();
      },
    });

    // Whether the input's `accept` lets a dropped file in: MIME types, `type/*` and `.ext`, in any letter case.
    // A pick keeps what the dialog let through, because systems report the type of some files differently
    // from the type the dialog filtered by, such as a CSV file on Windows.
    function accepted(file) {
      const tokens = (fileInput.getAttribute('accept') || '')
        .split(',')
        .map((token) => token.trim().toLowerCase())
        .filter(Boolean);
      if (!tokens.length) return true;
      const name = file.name.toLowerCase();
      const type = file.type.toLowerCase();
      return tokens.some((token) => {
        if (token.startsWith('.')) return name.endsWith(token);
        if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1));
        return type === token;
      });
    }

    // A limit the page left out, or one that cannot be read, does not limit anything.
    function limit(name, parse, expected) {
      const text = el.getAttribute(name);
      if (text === null) return Infinity;
      const value = parse(text);
      if (value > 0) return value;
      console.error(`${original}: ${name} must be ${expected}, not "${text}"`, el);
      return Infinity;
    }

    // Sorts incoming files into the ones the input takes and the ones it refuses, and why.
    function admit(incoming, dropped) {
      const multiple = fileInput.multiple;
      const base = multiple && el.getAttribute('data-selection') === 'append' ? current : [];
      const maxSize = limit('data-max-size', parseSize, 'a size such as 5MB');
      const maxFiles = multiple ? limit('data-max-files', (text) => (/^\s*\d+\s*$/.test(text) ? Number(text) : NaN), 'a whole number above 0') : 1;
      const seen = new Set(base.map(fileKey));
      const kept = [];
      const refused = [];
      for (const file of incoming) {
        if (dropped && !accepted(file)) refused.push({ file, reason: 'type' });
        else if (file.size > maxSize) refused.push({ file, reason: 'size' });
        else if (seen.has(fileKey(file))) continue;
        else if (base.length + kept.length >= maxFiles) refused.push({ file, reason: 'count' });
        else {
          seen.add(fileKey(file));
          kept.push(file);
        }
      }
      return { base, kept, refused };
    }

    // Puts picked or dropped files into the input, keeping only what it takes. A pick has already
    // replaced the input's files and fired its own events, a drop gets them here.
    function take(incoming, dropped) {
      const { base, kept, refused } = admit(incoming, dropped);
      if (kept.length) {
        commit([...base, ...kept]);
        if (dropped) {
          fileInput.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
          fileInput.dispatchEvent(new Event('change', { bubbles: true }));
        }
      } else if (!dropped) {
        // Nothing new fits, so the files the input held before the pick come back.
        commit(current);
      }
      for (const { file, reason } of refused) {
        el.dispatchEvent(new CustomEvent('file-reject', { bubbles: true, detail: { file, reason } }));
      }
    }

    // A pick fires input then change. The first one that shows new files takes them, before the page's own listeners on the input run.
    const onSelect = () => {
      const files = Array.from(fileInput.files ?? []);
      if (!same(files, current)) take(files, false);
    };
    fileInput.addEventListener('input', onSelect);
    fileInput.addEventListener('change', onSelect);

    // x-model on the host takes every input event that bubbles up to it, the file input's own included, and writes that input's value (a path) over the files.
    // Added after Alpine's listener, this puts the files back.
    const onHostInput = (event) => {
      if (event.target !== el) writeModel();
    };
    if (model) el.addEventListener('input', onHostInput);

    // Only a drag that carries files concerns the zone, not a dragged link or text.
    const carriesFiles = (event) => Array.from(event.dataTransfer?.types ?? []).includes('Files');
    // The zone gets a dragleave for every child the pointer leaves too, after the dragenter of the next one, so counting the entered elements tells when the drag leaves the zone.
    let depth = 0;
    function setDragover(over) {
      if (over) el.setAttribute('data-dragover', 'true');
      else el.removeAttribute('data-dragover');
    }
    const onDragEnter = (event) => {
      if (fileInput.disabled || !carriesFiles(event)) return;
      event.preventDefault();
      depth++;
      setDragover(true);
    };
    const onDragOver = (event) => {
      if (fileInput.disabled || !carriesFiles(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
    };
    const onDragLeave = () => {
      if (!depth) return;
      depth--;
      if (!depth) setDragover(false);
    };
    const onDrop = (event) => {
      if (fileInput.disabled || !carriesFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setDragover(false);
      take(Array.from(event.dataTransfer.files), true);
    };
    if (dropzone) {
      el.addEventListener('dragenter', onDragEnter);
      el.addEventListener('dragover', onDragOver);
      el.addEventListener('dragleave', onDragLeave);
      el.addEventListener('drop', onDrop);
    }

    // A trigger stands in for the input.
    // It takes focus, the field's label and description, and the disabled state, while the input leaves the tab order and the accessibility tree.
    function hold(trigger) {
      const authorNamed = trigger.hasAttribute('aria-label') || trigger.hasAttribute('aria-labelledby');
      let wroteName = false;
      fileInput.setAttribute('tabindex', '-1');
      fileInput.setAttribute('aria-hidden', 'true');

      // The input's disabled can be bound, and change after the trigger registered.
      const syncDisabled = () => {
        trigger.disabled = fileInput.disabled;
      };
      syncDisabled();
      const observer = new MutationObserver(syncDisabled);
      observer.observe(fileInput, { attributes: true, attributeFilter: ['disabled'] });

      const releaseFocus = handFocus(fileInput, () => trigger);
      // In a field, the field's label is read before the trigger's own text.
      // The trigger's id can be bound and change later, so the name follows it.
      let labelId;
      let triggerId;
      let stopFollowing = () => {};
      const writeName = () => {
        if (labelId && triggerId) {
          trigger.setAttribute('aria-labelledby', `${labelId} ${triggerId}`);
          wroteName = true;
        } else if (wroteName) {
          trigger.removeAttribute('aria-labelledby');
          wroteName = false;
        }
      };
      const leaveField = joinField(Alpine, el, {
        targets: () => [trigger],
        named(id) {
          if (authorNamed) return;
          labelId = id;
          if (id && !triggerId) {
            stopFollowing = followId(trigger, `hfu${uuidv4()}`, (next) => {
              triggerId = next;
              writeName();
            });
          } else {
            writeName();
          }
        },
      });

      return () => {
        observer.disconnect();
        releaseFocus();
        stopFollowing();
        leaveField();
        if (wroteName) trigger.removeAttribute('aria-labelledby');
        fileInput.removeAttribute('tabindex');
        fileInput.removeAttribute('aria-hidden');
      };
    }

    let release = () => {};
    el._h_file_upload = {
      register(part) {
        release();
        trigger = part;
        release = hold(part);
      },
      // A trigger that an x-if swaps in can register before the one it replaces unregisters.
      unregister(part) {
        if (part !== trigger) return;
        release();
        release = () => {};
        trigger = undefined;
      },
    };

    render();

    // A page's write to the model sets the input's files as given, without the checks a pick
    // or a drop goes through and without a change event.
    if (model) {
      effect(() => {
        const value = model.get();
        // Alpine writes a bubbled input's own value (a path) before onHostInput puts the files back.
        if (!Array.isArray(value)) return;
        // Reading every item tracks a splice too.
        const files = Array.from(value).filter((item) => item instanceof File);
        if (!same(files, current)) commit(files);
      });
    }

    cleanup(() => {
      labelObserver.disconnect();
      el.removeEventListener('click', onClick);
      fileInput.removeEventListener('input', onSelect);
      fileInput.removeEventListener('change', onSelect);
      if (model) el.removeEventListener('input', onHostInput);
      if (form) form.removeEventListener('reset', onReset);
      clearTimeout(resetTimer);
      if (dropzone) {
        el.removeEventListener('dragenter', onDragEnter);
        el.removeEventListener('dragover', onDragOver);
        el.removeEventListener('dragleave', onDragLeave);
        el.removeEventListener('drop', onDrop);
      }
      el._h_file_upload.unregister(trigger);
      // Hands the property back to the prototype rather than leaving a dead
      // accessor closing over a directive that no longer exists.
      delete fileInput.value;
      clearTags();
    });
  });

  Alpine.directive('h-file-upload-trigger', (el, { original }, { cleanup }) => {
    const upload = findAncestorState(Alpine, el, '_h_file_upload');
    if (!upload) {
      throw new Error(`${original} must be inside an ${Alpine.prefixed('h-file-upload')} element`);
    }
    // A trigger only opens the picker, so inside a form it must not submit it too.
    if (el.tagName === 'BUTTON') el.setAttribute('type', 'button');
    upload._h_file_upload.register(el);
    cleanup(() => upload._h_file_upload.unregister(el));
  });

  // Shows a file as an image. The object URL that holds it is freed when the file changes or the element goes.
  Alpine.directive('h-file-preview', (el, { expression }, { effect, evaluateLater, cleanup }) => {
    const getFile = evaluateLater(expression);
    let shown;
    let url = null;
    const release = () => {
      if (url) URL.revokeObjectURL(url);
      url = null;
    };
    effect(() => {
      getFile((file) => {
        if (file === shown) return;
        shown = file;
        release();
        if (file instanceof Blob) {
          url = URL.createObjectURL(file);
          el.setAttribute('src', url);
        } else {
          el.removeAttribute('src');
        }
      });
    });
    cleanup(release);
  });

  // Writes the size of a file, or a number of bytes, in the page's language, such as "2.3 MB".
  Alpine.directive('h-file-size', (el, { expression }, { effect, evaluateLater, cleanup }) => {
    const getValue = evaluateLater(expression);
    let value;
    const show = () => {
      const bytes = value instanceof Blob ? value.size : typeof value === 'number' ? value : NaN;
      el.textContent = Number.isFinite(bytes) && bytes >= 0 ? formatSize(bytes, resolveLocale(el.getAttribute('data-locale'))) : '';
    };
    effect(() => {
      getValue((next) => {
        value = next;
        show();
      });
    });
    const observer = new MutationObserver(show);
    observer.observe(el, { attributes: true, attributeFilter: ['data-locale'] });
    cleanup(() => observer.disconnect());
    cleanup(observeDocumentLanguage(show));
  });
}
