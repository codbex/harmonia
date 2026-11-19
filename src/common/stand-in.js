import uuidv4 from '../utils/uuid';
import { findAncestorState } from './ancestor';
import { activeElement } from './focus-trap';

// A select, an OTP and a range keep a native input for the form and hide it,
// and the user works with the elements that stand in for it (a trigger, cells, handles).
// No label can point at those, and the browser knows only the input.

// What a label does not take as a click on itself.
const INTERACTIVE = 'a[href],button,input,select,textarea,summary,[tabindex],[contenteditable]';

/**
 * Hands focus that lands on the hidden input over to the element standing in for it.
 *
 * The browser focuses the input on a failed submit, and a script can too.
 * Left there, focus is invisible, nothing is announced and a typed key
 * changes the submitted value without changing what the control shows.
 *
 * The move waits for a microtask, since Firefox stops focusing a control on
 * later failed submits once it lost focus while it was still being focused.
 *
 * A click on a label pointing at the input is answered before the label focuses it.
 * Firefox takes an input whose value a script wrote as edited by the user once it
 * loses focus, and shows it as invalid before anything was submitted.
 *
 * @param {HTMLInputElement} input the hidden native input.
 * @param {() => (Element|undefined)} target resolves the element that takes focus.
 * @returns {() => void} removes the listeners.
 */
export function handFocus(input, target) {
  const onFocus = () => {
    queueMicrotask(() => {
      if (activeElement() === input) target()?.focus();
    });
  };
  const onClick = (event) => {
    const label = event.target.closest?.('label');
    if (!label || label.control !== input || event.defaultPrevented || input.matches(':disabled')) return;
    // A link, a button or a field inside the label keeps its own click, as the browser has it.
    const inner = event.target.closest(INTERACTIVE);
    if (inner && label.contains(inner)) return;
    const element = target();
    if (!element) return;
    event.preventDefault();
    element.focus();
  };
  // A label can be anywhere in the tree of the input, and its `for` can arrive later.
  const root = input.getRootNode();
  input.addEventListener('focus', onFocus);
  root.addEventListener('click', onClick);
  return () => {
    input.removeEventListener('focus', onFocus);
    root.removeEventListener('click', onClick);
  };
}

/**
 * Names an element with the field's label, or with a default where there is none.
 *
 * @param {Element} element the element that carries the name.
 * @param {string|undefined} labelId the id of the field's label.
 * @param {string} fallback the name without a label.
 */
export function nameByLabel(element, labelId, fallback) {
  if (labelId) {
    element.setAttribute('aria-labelledby', labelId);
    element.removeAttribute('aria-label');
  } else {
    element.removeAttribute('aria-labelledby');
    element.setAttribute('aria-label', fallback);
  }
}

/**
 * Registers a control with the field around it, when there is one.
 *
 * The field links its description and error to the elements the control names,
 * and tells the control which label it holds, so the control can take the label
 * as its name. Outside a field nothing is registered and nothing is called.
 *
 * @param {object} Alpine the Alpine instance.
 * @param {Element} el an element of the control.
 * @param {object} control
 * @param {() => Element[]} control.targets the elements that take the field's description and error.
 * @param {(id: string|undefined) => void} control.named receives the id of the field's label, or nothing without one.
 * @returns {() => void} leaves the field.
 */
export function joinField(Alpine, el, { targets, named }) {
  const field = findAncestorState(Alpine, el, '_h_field');
  if (!field) return () => {};

  let label;
  // The id of a label can be bound, and then arrives or changes later.
  const observer = new MutationObserver(() => named(label.id || undefined));
  const control = {
    targets,
    label(part) {
      if (part === label) return;
      observer.disconnect();
      label = part;
      if (label) {
        if (!label.id) label.id = `hfl${uuidv4()}`;
        observer.observe(label, { attributes: true, attributeFilter: ['id'] });
      }
      named(label?.id);
    },
  };
  field._h_field.register('control', control);

  return () => {
    observer.disconnect();
    field._h_field.unregister('control', control);
  };
}
