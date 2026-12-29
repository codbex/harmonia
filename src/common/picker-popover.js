import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom';
import { addDismiss, removeDismiss } from '../utils/dismiss';
import uuidv4 from '../utils/uuid';
import { activeElement, focusTrap } from './focus-trap';
import { followId } from './follow-id';
import { Calendar, createSvg } from './icons';
import { transitionClose } from './transition-close';

// Shared trigger + popover mechanics for the date / date-time pickers. Each
// picker keeps its own `_h_*` state object; these helpers are passed that object
// (`pickerState`, with `state.expanded`, `controls`, `inTable`, `trigger`) and
// the wrapper element (`anchor`) so they stay name-agnostic.

const triggerBaseClasses = [
  'cursor-pointer',
  'inline-flex',
  'items-center',
  'justify-center',
  'h-full',
  'aspect-square',
  'bg-transparent',
  'hover:bg-secondary',
  'hover:text-secondary-foreground',
  'active:bg-secondary-active',
  'active:text-secondary-foreground',
  '[input[readonly]~&]:pointer-events-none',
  'outline-none',
  'focus-visible:inset-ring-ring/50',
  'focus-visible:inset-ring-[calc(var(--spacing)*0.75)]',
  '[input[aria-invalid=true]~&]:inset-ring-negative/20',
  'dark:[input[aria-invalid=true]~&]:inset-ring-negative/40',
  '[input:user-invalid~&]:inset-ring-negative/20!',
  'dark:[input:user-invalid~&]:inset-ring-negative/40!',
  '[[data-validate=immediate]_input:invalid~&]:inset-ring-negative/20!',
  'dark:[[data-validate=immediate]_input:invalid~&]:inset-ring-negative/40!',
];

const triggerStandaloneClasses = ['focus-visible:border-ring', '[input[aria-invalid=true]~&]:border-negative', '[input:user-invalid~&]:border-negative', '[[data-validate=immediate]_input:invalid~&]:border-negative'];

const popoverClasses = [
  'border',
  'rounded-control',
  'gap-2',
  'p-2',
  'absolute',
  'bg-popover',
  'text-popover-foreground',
  'flex',
  'flex-col',
  'hidden',
  'z-50',
  'shadow-md',
  'transition-[opacity,scale]',
  'motion-reduce:transition-none',
  'duration-100',
  'ease-out',
  'opacity-0',
  'scale-95',
];

// True when the click originated inside the picker. Uses composedPath() rather
// than contains(): inside a shadow tree (e.g. the docs' component-container)
// event.target is retargeted to the shadow host, which the picker does not
// contain, so contains() would wrongly report the click as outside.
export function eventInsidePicker(anchor, event) {
  return event.composedPath ? event.composedPath().includes(anchor) : anchor.contains(event.target);
}

/**
 * Wire up a picker trigger button: validation, classes, ARIA, the icon, the
 * open/close toggle and the outside-click listener.
 *
 * @param {HTMLElement} el - the trigger button
 * @param {{ pickerState, Alpine, effect, cleanup, original, slot, icon?, stayOpenInside? }} opts
 *   stayOpenInside(event) - return true to keep the popover open for this click.
 */
export function setupTrigger(el, { pickerState, Alpine, effect, cleanup, original, slot, icon, stayOpenInside }) {
  if (el.tagName !== 'BUTTON') {
    throw new Error(`${original} must be a button`);
  }
  if (!el.hasAttribute('aria-labelledby') && !el.hasAttribute('aria-label')) {
    throw new Error(`${original}: must have an "aria-label" or "aria-labelledby" attribute`);
  }

  el.classList.add(...triggerBaseClasses);
  if (pickerState.inTable) {
    // In a table cell the trigger may shrink below its square when the column is
    // narrow (down to a still-tappable 1.5rem) instead of overflowing the value.
    el.classList.add(...triggerStandaloneClasses, 'min-w-6');
  } else {
    el.classList.add('rounded-r-control');
  }

  el.setAttribute('aria-controls', pickerState.controls);
  el.setAttribute('aria-expanded', 'false');
  el.setAttribute('aria-haspopup', 'dialog');
  el.setAttribute('type', 'button');
  el.setAttribute('data-slot', slot);

  // The popup names itself after the trigger, which it reaches through this registration and refers to by id.
  const stopFollowingId = followId(el, `hpt${uuidv4()}`, () => {});
  pickerState.trigger = el;

  el.appendChild(
    createSvg({
      icon: icon || Calendar,
      classes: 'opacity-70 text-inherit size-4 shrink-0',
      attrs: { 'aria-hidden': true, role: 'presentation' },
    })
  );

  // Persistent listener (not once), removed when it actually closes.
  const close = (event) => {
    if (event && stayOpenInside && stayOpenInside(event)) return;
    pickerState.state.expanded = false;
    removeDismiss(el, 'click', close);
  };

  effect(() => {
    el.setAttribute('data-state', pickerState.state.expanded ? 'open' : 'closed');
    el.setAttribute('aria-expanded', pickerState.state.expanded);
    // A close that does not come from a click (Escape, keyboard selection)
    // must still disarm the outside-click dismiss, or the stale listener
    // immediately re-closes the popover on the next trigger click.
    if (!pickerState.state.expanded) removeDismiss(el, 'click', close);
  });

  // aria-readonly is not valid on a button, so a readonly (or disabled) picker
  // exposes its locked trigger as aria-disabled; the observer keeps it in sync
  // when either attribute is toggled at runtime.
  const inputLocked = () => pickerState.input && (pickerState.input.readOnly || pickerState.input.disabled);
  const syncLocked = () => {
    if (inputLocked()) {
      el.setAttribute('aria-disabled', 'true');
    } else {
      el.removeAttribute('aria-disabled');
    }
  };
  let lockedObserver;
  if (pickerState.input) {
    syncLocked();
    lockedObserver = new MutationObserver(syncLocked);
    lockedObserver.observe(pickerState.input, { attributeFilter: ['readonly', 'disabled'] });
  }

  // A tick cannot be cancelled, so the one that is waiting reads this.
  let removed = false;

  const handler = () => {
    if (inputLocked()) return;
    pickerState.state.expanded = !pickerState.state.expanded;
    Alpine.nextTick(() => {
      if (removed) return;
      if (pickerState.state.expanded) {
        addDismiss(el, 'click', close);
      } else {
        removeDismiss(el, 'click', close);
      }
    });
  };

  el.addEventListener('click', handler);

  cleanup(() => {
    removed = true;
    stopFollowingId();
    if (lockedObserver) lockedObserver.disconnect();
    el.removeEventListener('click', handler);
    removeDismiss(el, 'click', close);
    if (pickerState.trigger === el) pickerState.trigger = undefined;
  });
}

/**
 * Gives a picker popup its id through `followId` and points the trigger's `aria-controls` at it.
 * `pickerState.controls` holds the generated id, used when the user gave the popup none, and then the id in use, so a trigger that starts later reads it.
 * Returns the function that stops following.
 */
export function followPopupId(el, pickerState) {
  return followId(el, pickerState.controls, (id) => {
    pickerState.controls = id;
    pickerState.trigger?.setAttribute('aria-controls', id);
  });
}

/**
 * Releases a picker popover's focus trap on close. Focus still inside the
 * closing popover (Escape, a pick) goes back to whatever opened it, while a
 * click elsewhere keeps the focus it moved.
 */
export function releasePickerTrap(el, trap) {
  if (el.contains(activeElement())) trap.release();
  else trap.dispose();
}

/**
 * Wire up the popover container: shared classes, the show/hide + floating-ui
 * positioning effect (driven by `pickerState.state.expanded`), the focus trap
 * of the modal dialog it is, and the transition-end hide. While it is open the
 * dialog is named after `pickerState.trigger`, unless the user named the
 * popup. `onOpen` runs once the popover is shown and placed (e.g. to move focus).
 * The caller still sets 'role' / 'aria' / 'data-slot' and the content.
 */
export function setupPopover(el, { anchor, pickerState, effect, cleanup, onOpen }) {
  el.classList.add(...popoverClasses);

  let autoUpdateCleanup;
  const trap = focusTrap(el);

  // True while the popup carries a name written here.
  // The name is taken back on close, so a closed popup holds only what the user
  // wrote and every open can tell the two apart by a plain look at the attributes.
  let named = false;

  // True from an open until the popup is placed for the first time, which is when `onOpen` runs.
  let opening = false;

  function updatePosition() {
    computePosition(anchor, el, {
      placement: el.getAttribute('data-align') || 'bottom-start',
      middleware: [offset(4), flip(), shift({ padding: 4 })],
    }).then(({ x, y }) => {
      Object.assign(el.style, { left: `${x}px`, top: `${y}px` });
      el.classList.remove('scale-95', 'opacity-0');
      if (opening) {
        opening = false;
        // Still in the step that opened the popup, so a key pressed right after reaches it, and once it is placed, so focus does not scroll toward where it was.
        if (onOpen) onOpen();
      }
    });
  }

  // Guarded on the live state, not a class snapshot, so a late transitionend
  // from an abandoned close cannot hide a popover reopened mid-fade.
  const closer = transitionClose(el, () => {
    if (!pickerState.state.expanded) {
      el.classList.add('hidden');
      Object.assign(el.style, { left: '0px', top: '0px' });
    }
  });

  effect(() => {
    if (pickerState.state.expanded) {
      closer.cancel();
      el.classList.remove('hidden', 'pointer-events-none');
      opening = true;
      if (autoUpdateCleanup) autoUpdateCleanup();
      autoUpdateCleanup = autoUpdate(anchor, el, updatePosition);
      // Read on every open, so an id or a label bound on the trigger or on the
      // popup is followed. A reference is not followed through a second one,
      // so a trigger named with aria-labelledby hands over its own reference.
      const { trigger } = pickerState;
      const ref = trigger && (trigger.getAttribute('aria-labelledby') || trigger.id);
      if (ref && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')) {
        el.setAttribute('aria-labelledby', ref);
        named = true;
      }
      // Before onOpen moves focus in, so the trap remembers the opener.
      trap.trap();
    } else {
      opening = false;
      releasePickerTrap(el, trap);
      if (named) {
        el.removeAttribute('aria-labelledby');
        named = false;
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        el.classList.add('hidden', 'scale-95', 'opacity-0');
        Object.assign(el.style, { left: '0px', top: '0px' });
      } else {
        // pointer-events-none from the first frame of the fade, so the
        // invisible popover stops swallowing clicks aimed at the page.
        el.classList.add('scale-95', 'opacity-0', 'pointer-events-none');
        closer.schedule();
      }
      if (autoUpdateCleanup) autoUpdateCleanup();
    }
  });

  cleanup(() => {
    closer.dispose();
    trap.dispose();
    if (autoUpdateCleanup) autoUpdateCleanup();
  });
}
