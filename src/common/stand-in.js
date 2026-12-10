import uuidv4 from '../utils/uuid';
import { findAncestorState } from './ancestor';
import { activeElement } from './focus-trap';
import { followId } from './follow-id';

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
  let stopFollowing = () => {};
  const control = {
    targets,
    label(part) {
      if (part === label) return;
      stopFollowing();
      stopFollowing = () => {};
      label = part;
      // The id of a label can be bound, and then arrives, changes or is removed later.
      if (label) stopFollowing = followId(label, `hfl${uuidv4()}`, named);
      else named(undefined);
    },
  };
  field._h_field.register('control', control);

  return () => {
    stopFollowing();
    field._h_field.unregister('control', control);
  };
}

// The labels of an input change with no event on the input or anywhere near it.
// A label is added or removed somewhere in its tree, or the `for` of one gets pointed at another control.
// Nothing smaller than the tree sees that, so one observer per document or shadow root, shared by the controls in it, follows them.
// It keeps the labels listed by their `for`, so a control looks its labels up and only the control a change concerns is told.
// `input.labels` is never read. The browser walks the whole tree for each input that asks,
// Firefox keeps answering with the list it had before a `for` or an `id` changed, and WebKit does after an `id` changed.
// `label.control` is always current.
// The observer leaves with the last control.
const labelWatchers = new Map();

function labelWatcher(root) {
  let watcher = labelWatchers.get(root);
  if (watcher) return watcher;
  // What to call for each input when its labels changed.
  const inputs = new Map();
  // The labels by their `for`, and the `for` each label is listed under.
  const byFor = new Map();
  const listed = new Map();

  // Lists a label under the `for` it has now, and drops one that left the tree or lost its `for`, so the list does not keep it alive.
  // Each `for` it was or is listed under goes to `touched`, also when the label only moved, since the order of the labels is the order of the name.
  const place = (label, touched) => {
    const before = listed.get(label) ?? null;
    const after = label.getRootNode() === root ? label.getAttribute('for') : null;
    if (before !== null) touched.add(before);
    if (after !== null) touched.add(after);
    if (before === after) return;
    if (before !== null) {
      const labels = byFor.get(before);
      labels.delete(label);
      if (!labels.size) byFor.delete(before);
      listed.delete(label);
    }
    if (after !== null) {
      if (!byFor.has(after)) byFor.set(after, new Set());
      byFor.get(after).add(label);
      listed.set(label, after);
    }
  };

  const take = (records) => {
    const touched = new Set();
    for (const record of records) {
      if (record.type === 'attributes') {
        if (record.target.localName === 'label') place(record.target, touched);
        continue;
      }
      for (const node of [...record.addedNodes, ...record.removedNodes]) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.localName === 'label') place(node, touched);
        for (const label of node.querySelectorAll('label[for]')) place(label, touched);
      }
    }
    // Most changes to a page touch no label, and those end here.
    if (!touched.size) return;
    for (const [input, changed] of inputs) {
      if (touched.has(input.id)) changed();
    }
  };

  const observer = new MutationObserver(take);
  observer.observe(root, { subtree: true, childList: true, attributeFilter: ['for'] });
  for (const label of root.querySelectorAll('label[for]')) place(label, new Set());

  watcher = {
    // The labels that point at `input` from outside it, in the order of the document.
    labels(input) {
      // What changed since the observer last reported is not listed yet, such as the label of a row added in this task.
      take(observer.takeRecords());
      return [...(byFor.get(input.id) ?? [])].filter((label) => label.control === input && !label.contains(input)).sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    },
    add(input, changed) {
      inputs.set(input, changed);
    },
    remove(input) {
      inputs.delete(input);
      if (inputs.size) return;
      observer.disconnect();
      labelWatchers.delete(root);
    },
  };
  labelWatchers.set(root, watcher);
  return watcher;
}

/**
 * Follows the labels whose `for` points at the hidden input, and reports their ids.
 *
 * The labels are the ones the browser takes as the input's own (`label.control`), so they name
 * the control as they would name a native one, with or without a field around it.
 * A label around the control is not supported.
 * Its text holds the text of the control itself (a value in a tooltip, the characters of a code),
 * which would become part of the name.
 *
 * A label can be added, removed or pointed elsewhere later, and its id and the id of
 * the input can be bound and change, so all of them are followed.
 *
 * @param {HTMLInputElement} input the hidden native input.
 * @param {(ids: string|undefined) => void} named receives the ids of the labels, separated by spaces, or nothing without a label. Called only when they change.
 * @returns {() => void} stops following.
 */
export function followLabels(input, named) {
  const watcher = labelWatcher(input.getRootNode());
  let labels = [];
  let stops = [];
  let reported;
  let reading = false;

  const report = () => {
    if (reading) return;
    const ids = labels.map((label) => label.id).join(' ') || undefined;
    if (ids === reported) return;
    reported = ids;
    named(ids);
  };

  const read = () => {
    const next = watcher.labels(input);
    if (next.length !== labels.length || next.some((label, index) => label !== labels[index])) {
      for (const stop of stops) stop();
      labels = next;
      // followId reports at once, before the labels after this one have their ids.
      reading = true;
      stops = labels.map((label) => followId(label, `hfl${uuidv4()}`, report));
      reading = false;
    }
    report();
  };

  watcher.add(input, read);
  read();
  const idObserver = new MutationObserver(read);
  idObserver.observe(input, { attributeFilter: ['id'] });

  return () => {
    for (const stop of stops) stop();
    idObserver.disconnect();
    watcher.remove(input);
  };
}

/**
 * Tells a control which label names it, and registers it with the field around it.
 *
 * A label whose `for` points at the hidden input comes first, since it names this
 * control and no other. Without one, the label of the field does, which needs no `for`.
 *
 * @param {object} Alpine the Alpine instance.
 * @param {Element} el an element of the control.
 * @param {HTMLInputElement} input the hidden native input.
 * @param {object} control
 * @param {() => Element[]} control.targets the elements that take the field's description and error.
 * @param {(ids: string|undefined) => void} control.named receives the ids of the labels that name the control, or nothing without one. Called only when they change.
 * @returns {() => void} leaves the field and stops following the labels.
 */
export function followName(Alpine, el, input, { targets, named }) {
  let own;
  let field;
  let told;
  const tell = () => {
    const ids = own || field;
    if (ids === told) return;
    told = ids;
    named(ids);
  };
  const leaveField = joinField(Alpine, el, {
    targets,
    named(id) {
      field = id;
      tell();
    },
  });
  const unfollow = followLabels(input, (ids) => {
    own = ids;
    tell();
  });

  return () => {
    leaveField();
    unfollow();
  };
}
