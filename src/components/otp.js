import { findAncestorState } from '../common/ancestor';
import { activeElement } from '../common/focus-trap';
import { disabledControlClasses, disabledInputClasses, invalidInputClasses, userInvalidInputClasses } from '../common/shared-classes';
import { followName, handFocus, nameByLabel } from '../common/stand-in';
import { isPrintableCharacter } from '../common/typeahead';

const CHARSETS = {
  numeric: /^[0-9]$/,
  alphanumeric: /^[0-9a-zA-Z]$/,
};

export default function (Alpine) {
  Alpine.directive('h-otp', (el, { original }, { Alpine, effect, cleanup }) => {
    // The consumer-authored native input carries the value into forms and,
    // like the other form components, holds the disabled and aria-invalid
    // state plus any constraints or custom validity.
    const input = Array.from(el.children).find((child) => child.tagName === 'INPUT');
    if (!input) {
      throw new Error(`${original} must contain a native input element as a direct child`);
    }
    if (input.type === 'hidden') console.warn(`${original}: use a text input, type="hidden" is excluded from form validation`);

    const type = el.getAttribute('data-type') === 'alphanumeric' ? 'alphanumeric' : 'numeric';
    const charset = CHARSETS[type];
    const masked = el.hasAttribute('data-mask');

    // The model lives on the native input, so x-model is bound there. Without
    // one, the input's own value is the source of truth.
    const fallbackModel = {
      get: () => input.value,
      set: (value) => {
        input.value = value;
      },
    };
    // x-model initialises on the child input after this handler has run
    // (Alpine walks the parent first), so the model is resolved on every
    // access rather than captured here.
    const model = () => (Object.prototype.hasOwnProperty.call(input, '_x_model') ? input._x_model : fallbackModel);

    const isDisabled = () => input.disabled;
    const isReadonly = () => input.readOnly;

    function normalizeChar(raw) {
      if (!raw) return '';
      return charset.test(raw) ? raw : '';
    }

    // Cells register themselves as their groups initialise, so the length is
    // only known once that has settled.
    const cells = Alpine.reactive([]);
    const state = Alpine.reactive({ size: el.getAttribute('data-size') === 'sm' ? 'sm' : 'default' });

    function readChars() {
      return cells.map((cell) => normalizeChar(cell.value));
    }

    // One tab stop for the whole code. While focus is inside, the stop is the
    // focused cell, so Tab and Shift+Tab leave the control. Otherwise it is the
    // cell where typing continues, the first empty one, or the last when the
    // code is complete.
    let inside = false;
    // The cell that took focus when focus last came into the code from outside.
    // Moving between cells does not change it.
    let entered;
    // Set when a character has just been removed from a cell.
    // It holds the index of that cell and the value the removal left.
    // The characters after the removed one have moved up, so the next character typed in that cell is
    // inserted before them, and removing a wrong character and typing the right one keeps the rest of the code.
    // Left to overwrite, it would replace the character that moved up, and the code would end one character short.
    // It ends when focus moves to another cell, and stops applying once the value has changed in any other way (a paste, a model write, a form reset).
    let gap;
    function entryIndex() {
      const next = readChars().indexOf('');
      return next === -1 ? cells.length - 1 : next;
    }
    function moveStop(target) {
      for (const cell of cells) cell.setAttribute('tabindex', cell === target ? '0' : '-1');
    }

    function writeChars(chars) {
      // The cells show the value the input carries and nothing else, so the
      // characters after a removed one move up and no gap is left.
      const shown = chars.filter(Boolean);
      cells.forEach((cell, index) => {
        const char = shown[index] || '';
        cell.value = char;
        cell.setAttribute('data-filled', char ? 'true' : 'false');
      });
      // Focus stays within reach when the code shrinks under it, and on a
      // selected character, since one may just have moved into its cell.
      const focused = inside ? cells.indexOf(activeElement()) : -1;
      if (focused === -1) moveStop(cells[entryIndex()]);
      else focusCell(focused);
    }

    function charsFromString(raw) {
      const chars = new Array(cells.length).fill('');
      let index = 0;
      for (const char of raw == null ? '' : String(raw)) {
        if (index >= cells.length) break;
        // Skip characters outside the charset instead of stopping, so a pasted
        // "123-456" or a model value with spaces still lands correctly.
        const normalized = normalizeChar(char);
        if (normalized) chars[index++] = normalized;
      }
      return chars;
    }

    el.classList.add('relative', 'flex', 'items-center', 'gap-2', ...disabledInputClasses);
    el.setAttribute('data-slot', 'otp');
    el.setAttribute('role', 'group');
    // A name the user set stays. Otherwise a label whose `for` points at the input
    // names the group, then the label of the field around the control, then the default.
    const authorNamed = el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby');
    function applyName(labelIds) {
      if (!authorNamed) nameByLabel(el, labelIds, 'One-time password');
    }
    applyName();

    // The input stays validatable but invisible. "display:none" would stop the
    // browser from focusing it on a failed submit.
    input.setAttribute('data-slot', 'otp-input');
    input.classList.add('absolute', 'inset-0', 'opacity-0', 'pointer-events-none');
    input.setAttribute('tabindex', '-1');
    input.setAttribute('aria-hidden', 'true');

    function dispatch(type_) {
      // Dispatched on the native input so Alpine's x-model listener, which is
      // bound there, picks the new value up.
      input.dispatchEvent(new Event(type_, { bubbles: true }));
    }

    // aria-invalid mirroring. The hidden input is not announced, so the
    // focusable cells carry it. An explicit aria-invalid on the input is owned
    // by the consumer and wins over tracked native validity.
    let nativeInvalid = false;
    // What the cells last showed, which decides how many of them a field describes.
    let shownInvalid = false;
    function renderInvalid() {
      const explicit = input.getAttribute('aria-invalid');
      const invalid = explicit != null ? explicit : nativeInvalid ? 'true' : null;
      shownInvalid = invalid === 'true';
      for (const cell of cells) {
        if (invalid == null) cell.removeAttribute('aria-invalid');
        else cell.setAttribute('aria-invalid', invalid);
      }
    }
    // :user-invalid is not observable from JS, so only clear on valid or set
    // when an ancestor opted into immediate validation. The invalid event
    // below covers the submit-attempt case.
    function syncValidity() {
      if (input.validity.valid) nativeInvalid = false;
      else if (el.closest('[data-validate=immediate]')) nativeInvalid = true;
      renderInvalid();
    }
    const onInvalid = () => {
      nativeInvalid = true;
      renderInvalid();
    };
    input.addEventListener('invalid', onInvalid);

    // Focus never passes the first empty cell, so a code is filled in order.
    function focusCell(index) {
      if (!cells.length) return;
      const clamped = Math.min(entryIndex(), Math.max(0, index));
      const cell = cells[clamped];
      cell.focus({ preventScroll: true });
      // Select so the next character overwrites rather than appends.
      cell.select();
    }

    let completed = false;
    function maybeComplete(chars) {
      const full = cells.length > 0 && chars.every((char) => char !== '');
      if (full && !completed) {
        completed = true;
        el.dispatchEvent(new CustomEvent('complete', { detail: { value: chars.join('') }, bubbles: true }));
      } else if (!full) {
        completed = false;
      }
    }

    function commit(chars) {
      const value = chars.join('');
      if (value === model().get() && value === input.value) {
        writeChars(chars);
        return false;
      }
      writeChars(chars);
      model().set(value);
      // Keep the input's own value in step when the model is external.
      if (input.value !== value) input.value = value;
      dispatch('input');
      // After dispatch, so a consumer input handler calling setCustomValidity
      // on the native input has already run.
      syncValidity();
      return true;
    }

    // Fills forward from `start`, skipping characters outside the charset (so
    // "123-456" and "Your code is 482913" both work), then dispatches a single
    // input/change pair for the whole batch. Returns whether it took a character.
    function distribute(text, start) {
      const chars = readChars();
      let index = start;
      for (const raw of String(text)) {
        if (index >= cells.length) break;
        const char = normalizeChar(raw);
        if (!char) continue;
        chars[index++] = char;
      }
      if (index === start) return false;
      if (commit(chars)) dispatch('change');
      // Land on the first still-empty cell, or the last cell when full.
      focusCell(entryIndex());
      maybeComplete(chars);
      return true;
    }

    function setCharAt(index, char) {
      const insert = char && gap?.index === index && gap.value === input.value;
      // The browser may already have written over the character that moved up,
      // so an insert starts from the value the native input holds, not from the cells.
      const chars = insert ? charsFromString(input.value) : readChars();
      if (insert) {
        chars.splice(index, 0, char);
        chars.length = cells.length;
      } else {
        chars[index] = char;
      }
      gap = char ? undefined : { index, value: chars.join('') };
      if (commit(chars)) dispatch('change');
      maybeComplete(chars);
      return chars;
    }

    function applyState() {
      const disabled = isDisabled();
      const readonly = isReadonly();
      for (const cell of cells) {
        cell.disabled = disabled;
        cell.readOnly = readonly;
        if (input.required) cell.setAttribute('aria-required', 'true');
        else cell.removeAttribute('aria-required');
      }
      syncValidity();
    }

    // Cells are labelled with their position in the whole code, which is only
    // known once every group has registered.
    let labelsQueued = false;
    function labelCells() {
      labelsQueued = false;
      const cellLabelTemplate = el.getAttribute('data-cell-label') || (type === 'numeric' ? 'Digit {index} of {length}' : 'Character {index} of {length}');
      cells.forEach((cell, index) => {
        cell.setAttribute('data-index', String(index));
        // Only the first cell advertises the SMS code, so the platform offers
        // the suggestion once instead of on every cell.
        cell.setAttribute('autocomplete', index === 0 ? 'one-time-code' : 'off');
        cell.setAttribute('aria-label', cellLabelTemplate.replace('{index}', String(index + 1)).replace('{length}', String(cells.length)));
      });
      if (!inside) moveStop(cells[entryIndex()]);
    }
    function queueLabels() {
      if (labelsQueued) return;
      labelsQueued = true;
      queueMicrotask(labelCells);
    }

    el._h_otp = {
      state,
      type,
      masked,
      cells,
      queueLabels,
      isDisabled,
      isReadonly,
      normalizeChar,
      readChars,
      // What the native input holds, which the cells show once a change is committed.
      committedChars: () => charsFromString(input.value),
      focusCell,
      distribute,
      setCharAt,
      maybeComplete,
      register(cell) {
        cells.push(cell);
      },
      unregister(cell) {
        const index = cells.indexOf(cell);
        if (index !== -1) cells.splice(index, 1);
        // The cells that remain are counted again, since their position in the
        // code, its length and the cell that offers the autofill may have changed.
        queueLabels();
        // The tab stop left with its cell, and so did focus if it was there.
        if (cell.getAttribute('tabindex') === '0') {
          inside = false;
          moveStop(cells[entryIndex()]);
        }
      },
      // Focus arrived on a cell. One past the first empty cell hands it back,
      // whatever brought it there (a click, a tap, a script, assistive technology).
      enter(cell) {
        if (cells.indexOf(cell) > entryIndex()) {
          focusCell(entryIndex());
          return false;
        }
        if (cells.indexOf(cell) !== gap?.index) gap = undefined;
        if (!inside) entered = cell;
        inside = true;
        moveStop(cell);
        return true;
      },
      applyState,
    };

    const onFocusOut = (event) => {
      if (el.contains(event.relatedTarget)) return;
      gap = undefined;
      inside = false;
      moveStop(cells[entryIndex()]);
    };
    el.addEventListener('focusout', onFocusOut);

    // Tells a field which cells to link its description and error to.
    //
    // A screen reader reads a linked description when focus lands on the cell.
    // Linked to every cell, it would be read again after each typed character,
    // so only one cell is linked, the first one focus lands on:
    // - Focus is inside the code (the `entered` cell).
    // - Focus is outside, or the `entered` cell was removed (the cell where
    //   typing continues, which is where Tab lands). A click on another cell
    //   makes that cell `entered`, and the field links it as focus arrives.
    //
    // While the code is invalid, every cell is linked, so the error is read on whichever cell has focus.
    const unfollowName = followName(Alpine, el, input, {
      targets: () => {
        if (shownInvalid) return [...cells];
        const cell = inside && cells.indexOf(entered) !== -1 ? entered : cells[entryIndex()];
        return cell ? [cell] : [];
      },
      named: applyName,
    });
    const releaseFocus = handFocus(input, () => cells[entryIndex()]);

    // Groups have not initialised yet, so the initial value can only be spread
    // across the cells once they have registered.
    let seeded = false;
    const seed = () => {
      if (seeded || !cells.length) return;
      seeded = true;
      const attr = el.getAttribute('data-value');
      const chars = charsFromString(attr != null ? attr : model().get() || input.value);
      writeChars(chars);
      const value = chars.join('');
      input.value = value;
      input.defaultValue = value;
      if (attr != null) model().set(value);
      applyState();
      maybeComplete(chars);
    };
    let destroyed = false;
    queueMicrotask(() => {
      if (destroyed) return;
      seed();
      // Sync from an external model value. Registered after the directive walk
      // so the read below tracks the real x-model, not the fallback.
      effect(() => {
        const raw = model().get();
        if (!cells.length) return;
        const next = charsFromString(raw);
        if (next.join('') === readChars().join('')) return;
        writeChars(next);
        if (input.value !== next.join('')) input.value = next.join('');
        maybeComplete(next);
      });
    });

    // A bound cell label that changes later, on a language switch, is applied immediately.
    const rootObserver = new MutationObserver((mutations) => {
      for (const { attributeName } of mutations) {
        if (attributeName === 'data-size') state.size = el.getAttribute('data-size') === 'sm' ? 'sm' : 'default';
        else queueLabels();
      }
    });
    rootObserver.observe(el, { attributes: true, attributeFilter: ['data-size', 'data-cell-label'] });

    const stateObserver = new MutationObserver(applyState);
    stateObserver.observe(input, { attributeFilter: ['disabled', 'readonly', 'required', 'aria-invalid'] });

    // Form reset restores the input's default, then the cells follow it back to
    // their initial characters on the next tick.
    const formEl = input.form;
    let resetTimer;
    const onFormReset = () => {
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        const chars = charsFromString(input.defaultValue);
        if (chars.join('') === readChars().join('')) {
          // The browser empties the cells itself, since they are fields of the
          // form too. Their state, the tab stop and focus still have to follow.
          writeChars(chars);
        } else {
          commit(chars);
          dispatch('change');
        }
        maybeComplete(chars);
        // A reset takes back what a submit attempt marked, as it does for a native control.
        nativeInvalid = false;
        syncValidity();
      });
    };
    if (formEl) formEl.addEventListener('reset', onFormReset);

    cleanup(() => {
      destroyed = true;
      rootObserver.disconnect();
      stateObserver.disconnect();
      clearTimeout(resetTimer);
      if (formEl) formEl.removeEventListener('reset', onFormReset);
      input.removeEventListener('invalid', onInvalid);
      el.removeEventListener('focusout', onFocusOut);
      unfollowName();
      releaseFocus();
    });
  });

  Alpine.directive('h-otp-group', (el, { original }, { Alpine, effect, cleanup }) => {
    const root = findAncestorState(Alpine, el, '_h_otp');
    if (!root) {
      throw new Error(`${original} must be inside a ${Alpine.prefixed('h-otp')} element`);
    }
    const otp = root._h_otp;

    let length = parseInt(el.getAttribute('data-length'), 10);
    if (!Number.isInteger(length) || length < 1) {
      console.warn(`${original}: data-length must be a positive integer, falling back to 1`);
      length = 1;
    }

    el.classList.add(
      'flex',
      'items-center',
      'rounded-control',
      'border',
      'border-input',
      'bg-input-inner',
      'shadow-input',
      'overflow-hidden',
      'transition-[color,box-shadow]',
      'motion-reduce:transition-none',
      ...invalidInputClasses,
      ...userInvalidInputClasses
    );
    el.setAttribute('data-slot', 'otp-group');

    const owned = [];
    for (let i = 0; i < length; i++) {
      const cell = document.createElement('input');
      cell.setAttribute('type', otp.masked ? 'password' : 'text');
      cell.setAttribute('data-slot', 'otp-cell');
      cell.setAttribute('inputmode', otp.type === 'numeric' ? 'numeric' : 'text');
      cell.setAttribute('autocorrect', 'off');
      cell.setAttribute('autocapitalize', 'off');
      cell.setAttribute('spellcheck', 'false');
      cell.setAttribute('data-filled', 'false');
      // The root moves the one tab stop of the code between the cells.
      cell.setAttribute('tabindex', '-1');
      cell.classList.add(
        'h-full',
        'rounded-none',
        'border-0',
        'border-l',
        'first:border-l-0',
        'border-input',
        'bg-transparent',
        'shadow-none',
        'text-center',
        'font-mono',
        'tabular-nums',
        'text-foreground',
        'outline-none',
        'transition-[color,box-shadow]',
        'motion-reduce:transition-none',
        'focus-visible:inset-ring-ring/50',
        'focus-visible:inset-ring-[calc(var(--spacing)*0.75)]',
        ...disabledControlClasses,
        'disabled:cursor-not-allowed',
        '[&[readonly]]:bg-muted'
      );
      el.appendChild(cell);
      owned.push(cell);
      otp.register(cell);
    }

    // Index within the whole code, not within this group, so labels and the
    // autofill hint stay correct however the cells are split up.
    const indexOf = (cell) => otp.cells.indexOf(cell);

    // The total is only known once every group has registered, so labelling
    // waits for that rather than counting the cells registered so far.
    otp.queueLabels();

    effect(() => {
      const small = otp.state.size === 'sm';
      el.classList.toggle('h-9', !small);
      el.classList.toggle('h-6.5', small);
      for (const cell of owned) {
        cell.classList.toggle('w-9', !small);
        cell.classList.toggle('w-8', small);
        cell.classList.toggle('text-base', !small);
        cell.classList.toggle('text-sm', small);
      }
    });

    let composing = false;

    // The browser has already written into the cell, so the character it held
    // before is read from the native input. `inserted` is the text the browser
    // reports it wrote, when it reports one.
    function handleInput(cell, inserted) {
      const index = indexOf(cell);
      const committed = otp.committedChars()[index];
      if (otp.isDisabled() || otp.isReadonly()) {
        cell.value = committed;
        return;
      }
      let raw = cell.value;
      // A filled cell with a caret rather than a selection takes new text beside its own character. The new text replaces it.
      if (committed && inserted && (raw === committed + inserted || raw === inserted + committed)) raw = inserted;
      // Only where the browser does not report the text. A reported text of two characters
      // that replaced a selected one may hold that character too, and both of them count.
      else if (!inserted && raw.length === 2 && committed && raw.includes(committed)) raw = raw.replace(committed, '');
      if (raw.length > 1) {
        // Autofill or a soft keyboard wrote a whole code into one cell.
        // With no allowed character in it, it is refused like a typed character.
        if (!otp.distribute(raw, index)) cell.value = committed;
        return;
      }
      const char = otp.normalizeChar(raw);
      // Refused like a typed character, so the cell keeps its own.
      if (raw && !char) {
        cell.value = committed;
        return;
      }
      otp.setCharAt(index, char);
      if (char && index < otp.cells.length - 1) otp.focusCell(index + 1);
    }

    const listeners = [];
    owned.forEach((cell) => {
      const onKeyDown = (event) => {
        if (otp.isDisabled()) return;
        // A read-only code is still walked with the keyboard, since its cells share one tab stop.
        // Only the keys that edit it are refused.
        const readonly = otp.isReadonly();
        const index = indexOf(cell);
        const rtl = getComputedStyle(el).direction === 'rtl';

        switch (event.key) {
          case 'Backspace':
            if (readonly) return;
            event.preventDefault();
            if (otp.readChars()[index]) {
              otp.setCharAt(index, '');
            } else if (index > 0) {
              otp.setCharAt(index - 1, '');
              otp.focusCell(index - 1);
            }
            return;
          case 'Delete':
            if (readonly) return;
            event.preventDefault();
            if (otp.readChars()[index]) otp.setCharAt(index, '');
            return;
          case 'ArrowLeft':
            event.preventDefault();
            otp.focusCell(rtl ? index + 1 : index - 1);
            return;
          case 'ArrowRight':
            event.preventDefault();
            otp.focusCell(rtl ? index - 1 : index + 1);
            return;
          case 'Home':
            event.preventDefault();
            otp.focusCell(0);
            return;
          case 'End':
            event.preventDefault();
            otp.focusCell(otp.cells.length - 1);
            return;
          case 'ArrowUp':
          case 'ArrowDown':
            // A single-character field has no vertical navigation, so swallow
            // these to stop the page scrolling while the group has focus.
            event.preventDefault();
            return;
          default:
            break;
        }

        if (readonly) return;
        // Let shortcuts (paste, select all), Tab, Enter and IME keys through.
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        if (event.isComposing || composing) return;
        if (!isPrintableCharacter(event.key)) return;

        // The value is written here rather than by the browser, so a rejected
        // character never flashes into the cell.
        event.preventDefault();
        const char = otp.normalizeChar(event.key);
        if (!char) return;
        otp.setCharAt(index, char);
        if (index < otp.cells.length - 1) otp.focusCell(index + 1);
        else cell.select();
      };

      const onInput = (event) => {
        // A composition is taken once, at compositionend. Firefox fires its last input event after that.
        if (event.isComposing || composing || event.inputType?.includes('Composition')) return;
        handleInput(cell, event.data);
      };

      const onPaste = (event) => {
        if (otp.isDisabled() || otp.isReadonly()) return;
        event.preventDefault();
        const text = event.clipboardData ? event.clipboardData.getData('text') : '';
        otp.distribute(text, indexOf(cell));
      };

      const onFocus = () => {
        if (otp.enter(cell)) cell.select();
      };

      const onCompositionStart = () => {
        composing = true;
      };

      const onCompositionEnd = (event) => {
        composing = false;
        handleInput(cell, event.data);
      };

      cell.addEventListener('keydown', onKeyDown);
      cell.addEventListener('input', onInput);
      cell.addEventListener('paste', onPaste);
      cell.addEventListener('focus', onFocus);
      cell.addEventListener('compositionstart', onCompositionStart);
      cell.addEventListener('compositionend', onCompositionEnd);
      listeners.push({ onKeyDown, onInput, onPaste, onFocus, onCompositionStart, onCompositionEnd });
    });

    otp.applyState();

    cleanup(() => {
      owned.forEach((cell, index) => {
        cell.removeEventListener('keydown', listeners[index].onKeyDown);
        cell.removeEventListener('input', listeners[index].onInput);
        cell.removeEventListener('paste', listeners[index].onPaste);
        cell.removeEventListener('focus', listeners[index].onFocus);
        cell.removeEventListener('compositionstart', listeners[index].onCompositionStart);
        cell.removeEventListener('compositionend', listeners[index].onCompositionEnd);
        otp.unregister(cell);
      });
    });
  });

  Alpine.directive('h-otp-separator', (el, { original }, { Alpine }) => {
    if (!findAncestorState(Alpine, el, '_h_otp')) {
      throw new Error(`${original} must be inside a ${Alpine.prefixed('h-otp')} element`);
    }
    el.classList.add('text-muted-foreground', 'select-none', 'px-1');
    el.setAttribute('data-slot', 'otp-separator');
    el.setAttribute('aria-hidden', 'true');
  });
}
