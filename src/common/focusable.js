// Elements the browser puts in the sequential tab order. `tabindex="-1"` is
// excluded on purpose: it makes an element programmatically focusable without
// making it a tab stop, which is exactly what it is used for inside composite
// widgets such as the listbox.
const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex^="-"])',
].join(',');

/**
 * The focusable descendants of an element, in tab order.
 *
 * A negative tabindex takes an element out of the tab order whatever its tag,
 * so a select's or an OTP's hidden field and an inactive tab are left out. It
 * is read from the attribute - the tabIndex property is -1 for a contenteditable
 * element without one, which is in the tab order.
 *
 * `inert` takes a whole subtree out of the tab order, so an element inside an
 * inert one is left out too, such as the field of an off-screen carousel slide
 * or the option of a select list that is closing.
 *
 * checkVisibility covers `display:none`, `visibility:hidden` and `content-visibility`
 * in one call. Environments without it (such as the test DOM) fall back to
 * treating every match as visible, which is the safe direction: a trap that
 * considers one element too many still contains focus.
 *
 * @param {Element} root element to search within.
 * @returns {Element[]} the focusable descendants.
 */
export function getFocusable(root) {
  return [...root.querySelectorAll(FOCUSABLE_SELECTOR)].filter((el) => !el.closest('[inert]') && !(el.getAttribute('tabindex') || '').startsWith('-') && (el.checkVisibility?.() ?? true));
}

// The scroll areas that are tab stops only so they can be scrolled from the keyboard (see `syncScrollTabStop`).
// Kept here and not beside that function, since this file imports nothing and the two would otherwise import each other.
export const scrollAreas = new WeakSet();

/**
 * The controls a surface may send focus to when it opens, its tab order minus
 * the controls hidden from assistive technology, where focus landing would
 * strand the user on a control they cannot perceive.
 *
 * A scroll area that is a tab stop only so it can be scrolled is left out too.
 * A surface starts on a control, and such an area is a stop on some openings and not on others, since it gets its stop only once it has been laid out.
 *
 * @param {Element} root element to search within.
 * @returns {Element[]} the controls, in tab order.
 */
export function getFocusTargets(root) {
  return getFocusable(root).filter((el) => el.getAttribute('aria-hidden') !== 'true' && !scrollAreas.has(el));
}
