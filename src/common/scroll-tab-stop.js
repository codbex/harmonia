import { activeElement } from './focus-trap';

/**
 * Keeps a scroll area in the tab order while it can scroll.
 *
 * A scroll area with nothing focusable inside is reachable from the keyboard
 * only where the browser makes scroll containers focusable on its own. Chromium
 * and Firefox do, WebKit does not, and an accessibility audit reports the area
 * either way. An explicit stop fixes both, but only while there is something
 * to scroll. A stop on an area that fits its box is a dead stop between the
 * controls around it. An area that fits while it holds focus keeps it, out of
 * the tab order, since without a tabindex the browser would drop it to the page.
 *
 * @param {HTMLElement} area the scroll container.
 */
export function syncScrollTabStop(area) {
  if (area.scrollHeight > area.clientHeight || area.scrollWidth > area.clientWidth) area.setAttribute('tabindex', '0');
  else if (activeElement() === area) area.setAttribute('tabindex', '-1');
  else area.removeAttribute('tabindex');
}
