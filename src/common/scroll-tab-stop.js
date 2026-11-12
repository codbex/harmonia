/**
 * Keeps a scroll area in the tab order while it can scroll.
 *
 * A scroll area with nothing focusable inside is reachable from the keyboard
 * only where the browser makes scroll containers focusable on its own. Chromium
 * and Firefox do, WebKit does not, and an accessibility audit reports the area
 * either way. An explicit stop fixes both, but only while there is something
 * to scroll. A stop on an area that fits its box is a dead stop between the
 * controls around it.
 *
 * @param {HTMLElement} area the scroll container.
 */
export function syncScrollTabStop(area) {
  if (area.scrollHeight > area.clientHeight || area.scrollWidth > area.clientWidth) area.setAttribute('tabindex', '0');
  else area.removeAttribute('tabindex');
}
