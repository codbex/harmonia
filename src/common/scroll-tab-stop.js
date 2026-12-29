import { activeElement } from './focus-trap';
import { scrollAreas } from './focusable';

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
 * An area scrolls only with more than one pixel to scroll to.
 * WebKit reports one pixel of scroll room for content that fits while the page is zoomed.
 * Room in a direction whose overflow is hidden does not count, since neither the keys nor the browser's own tab order scroll it.
 *
 * @param {HTMLElement} area the scroll container.
 * @param {boolean} [focusable] keeps the area focusable while it is no tab stop, for one that takes focus from a click on it.
 */
export function syncScrollTabStop(area, focusable = false) {
  scrollAreas.add(area);
  // The style is read only for a direction with room, so an area that fits costs no more than its sizes.
  let style;
  const scrolls = (room, axis) => room > 1 && !['hidden', 'clip'].includes((style ??= getComputedStyle(area))[axis]);
  if (scrolls(area.scrollHeight - area.clientHeight, 'overflowY') || scrolls(area.scrollWidth - area.clientWidth, 'overflowX')) area.setAttribute('tabindex', '0');
  else if (focusable || activeElement() === area) area.setAttribute('tabindex', '-1');
  else area.removeAttribute('tabindex');
}

// The checks of the areas that are followed.
const followed = new Set();

// Whether an area scrolls can change with nothing to observe, as when its content grows inside an element of a fixed size.
// So every area is looked at again when `Tab` is pressed, before the browser picks the next stop.
// The listener is on the document in the capture phase, so it also runs before a focus trap reads the tab order.
const onKeyDown = (event) => {
  if (event.key === 'Tab') for (const check of followed) check();
};

/**
 * Follows a scroll area that the user fills, and keeps it in the tab order while it can scroll.
 *
 * Whether the area scrolls depends on its own box and on what it holds.
 * Its box follows the layout around it, and the box of an element directly inside it grows with whatever grows in that element, so those boxes are watched.
 * Elements come and go, and text written straight into the area has no box, so the area's own child list is watched too.
 * The first check comes with the observer's first report, so nothing reads the layout while the page is still being initialized.
 * What none of these report is caught by the check that every followed area gets when `Tab` is pressed.
 *
 * A focus trap only cycles through the stops it can find, so an area the browser made focusable on its own would send `Tab` back to the first control.
 * The explicit stop is what lets `Tab` pass through the area inside a dialog or a sheet.
 *
 * @param {HTMLElement} area the scroll container.
 * @param {object} [options]
 * @param {boolean} [options.text] follows the text anywhere inside the area, for an area that holds text and inline elements, which have no box to watch.
 * @param {() => boolean} [options.when] whether the area may be a tab stop at all. While it returns false the area is none, however much it holds.
 * @param {boolean} [options.focusable] keeps the area focusable while it is no tab stop (see `syncScrollTabStop`).
 * @returns {() => void} stops following.
 */
export function followScrollTabStop(area, { text = false, when = () => true, focusable = false } = {}) {
  // The `document.fonts.ready` that is waited for, so each load of fonts is followed once.
  let fonts;
  let stopped = false;
  let frame = 0;

  const sync = () => {
    if (text) {
      // A font that arrives changes how wide the text is, not the box around it, so no observer reports it.
      // The area is checked again once the fonts that are loading now have arrived.
      const ready = document.fonts?.status === 'loading' && document.fonts.ready;
      if (ready && ready !== fonts) {
        fonts = ready;
        ready.then(() => {
          if (!stopped) sync();
        });
      }
    }
    if (when()) syncScrollTabStop(area, focusable);
    else if (focusable) area.setAttribute('tabindex', '-1');
    else area.removeAttribute('tabindex');
  };

  // Combines a burst of changes, such as an `x-for` adding its rows one by one, into one layout read.
  // A read right after each change would make the browser lay the page out every time.
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(sync);
  };

  // Its report comes once the layout is done, so the check reads it for free.
  const resizeObserver = new ResizeObserver(sync);
  resizeObserver.observe(area);
  for (const child of area.children) resizeObserver.observe(child);

  const mutationObserver = new MutationObserver((records) => {
    for (const record of records) {
      // With `text` the records of the whole subtree arrive, and only the elements directly inside the area are watched.
      if (record.target !== area) continue;
      for (const node of record.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) resizeObserver.observe(node);
      }
      for (const node of record.removedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) resizeObserver.unobserve(node);
      }
    }
    // An element that left and text that changed bring no report from the boxes.
    schedule();
  });
  mutationObserver.observe(area, { childList: true, characterData: text, subtree: text });

  if (!followed.size) document.addEventListener('keydown', onKeyDown, true);
  followed.add(sync);

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    followed.delete(sync);
    if (!followed.size) document.removeEventListener('keydown', onKeyDown, true);
    resizeObserver.disconnect();
    mutationObserver.disconnect();
  };
}
