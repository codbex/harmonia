import { getFocusable, getFocusTargets } from './focusable';

/**
 * The element that really has focus, looked up through shadow roots.
 *
 * document.activeElement stops at the shadow host, so a component rendered
 * inside a shadow tree would otherwise always look unfocused, and every Tab
 * would be treated as focus arriving from outside.
 *
 * @returns {Element|null} the innermost focused element.
 */
export function activeElement() {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active;
}

// The traps that are open, newest last.
// Only the newest handles Tab, so a dialog opened over a backdrop is not pulled back and forth between the two.
const openTraps = [];

/**
 * Keeps keyboard focus inside an element while it is open.
 *
 * The page behind an open overlay is inert to the eye but not to the keyboard,
 * so Tab and Shift+Tab have to be cycled within the overlay instead. trap() is
 * called when it opens, enter() once its content is visible, release() when it
 * closes and dispose() when the directive is torn down.
 *
 * @param {Element} el element to contain focus within.
 * @param {() => Element} [fallback] resolves the element that takes focus when nothing inside is focusable, which is the element itself by default.
 * @returns {{trap: () => void, enter: (preferred?: () => Element|undefined) => void, release: () => void, dispose: () => void}} the trap controls.
 */
export function focusTrap(el, fallback = () => el) {
  // Whatever had focus when the element opened, so it can be handed back on
  // close instead of dropping the user at the top of the document.
  let opener = null;

  function leave() {
    const index = openTraps.indexOf(controls);
    if (index !== -1) openTraps.splice(index, 1);
  }

  function onKeyDown(event) {
    if (event.key !== 'Tab' || openTraps[openTraps.length - 1] !== controls) return;
    const focusable = getFocusable(el);
    if (!focusable.length) {
      // Nothing inside to hold focus, so the fallback is the element itself.
      // It carries tabindex="-1", so it takes focus without becoming a tab stop.
      event.preventDefault();
      fallback().focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const focused = activeElement();
    // Focus on something the tab order skips, such as the panel itself after a
    // click on its blank area, counts as coming from outside, so Shift+Tab goes
    // to the last stop and Tab to the first rather than to the browser's own
    // neighbour behind the scrim.
    const active = focusable.includes(focused) ? focused : null;
    if (event.shiftKey && (active === first || active === null)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || active === null)) {
      event.preventDefault();
      first.focus();
    }
  }

  const controls = {
    trap() {
      opener = activeElement();
      leave();
      openTraps.push(controls);
      // On the document rather than the element, so Tab is caught even when
      // focus never entered it in the first place.
      document.addEventListener('keydown', onKeyDown);
    },
    // Moves focus into the element. Called once its content is visible.
    // A hidden control is not focusable, so an earlier call would land on the fallback.
    // `preferred` resolves a control the surface wants to start on, such as the current item of a sidebar in a sheet.
    // A control the user marked with autofocus still comes first.
    enter(preferred = () => undefined) {
      const focusable = getFocusTargets(el);
      // Buttons and links are a surface's actions, so its fields and widgets come first.
      // A form starts on its first field, not on the close button in its header.
      // A button with a widget role, such as a select's combobox trigger,
      // counts as a field, and an element playing a button counts as a button.
      const isAction = (control) => control.matches('button:not([role]), [role="button"], a[href], area[href]');
      const target =
        focusable.find((control) => control.hasAttribute('autofocus')) ??
        preferred() ??
        focusable.find((control) => !isAction(control)) ??
        focusable.find((control) => control.matches('button, [role="button"]')) ??
        focusable[0] ??
        // Nothing inside to land on, so the fallback takes focus. A screen reader
        // announces its name, and focus left on the page would let Enter and Space
        // reach the control that opened it behind the scrim.
        fallback();
      target.focus();
    },
    release() {
      leave();
      document.removeEventListener('keydown', onKeyDown);
      // A surface opened from inside this one, such as a confirm dialog opened
      // from a sheet, hands focus back to a control in here when it closes.
      // When the two close together, that control is on its way out and focus
      // would be lost with it. So the other surface takes over this one's
      // opener, and whichever of the two closes last returns focus to the
      // control that opened the first.
      for (const other of openTraps) other.inherit(el, opener);
      // Restored now rather than after the fade, so the user is not left
      // waiting on a transition to get their place back.
      if (opener && opener.isConnected) opener.focus();
      opener = null;
    },
    // Takes over the opener of a closing surface when its own opener is inside that surface.
    inherit(surface, replacement) {
      if (opener && surface.contains(opener)) opener = replacement;
    },
    dispose() {
      // Teardown does not steal focus, so the opener is deliberately left alone.
      leave();
      document.removeEventListener('keydown', onKeyDown);
    },
  };
  return controls;
}
