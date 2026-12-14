// One hold shared by every overlay on the page, counted so that nested overlays (a dialog opening a confirm dialog) release it only once the last of them has closed.
let holders = 0;
let saved = '';

/**
 * Holds the document's scroll while a surface covers the page.
 *
 * A fixed overlay leaves the document scrollable underneath.
 * A wheel over the scrim, a keyboard scroll, or a gesture that runs past the end of the overlay's own scrolling content moves the page behind it.
 * Hiding the root element's overflow stops all three and keeps the current offset. hold() is called when the overlay opens and release() once it is hidden again.
 *
 * @returns {{hold: () => void, release: () => void}} a handle that holds at most once, so release() can be called from every place the overlay hides itself.
 */
export function scrollLock() {
  let held = false;
  return {
    hold() {
      if (held) return;
      held = true;
      if (holders++ === 0) {
        saved = document.documentElement.style.overflow;
        document.documentElement.style.overflow = 'hidden';
      }
    },
    release() {
      if (!held) return;
      held = false;
      if (--holders === 0) {
        document.documentElement.style.overflow = saved;
      }
    },
  };
}
