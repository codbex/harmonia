import { computePosition } from '@floating-ui/dom';

/**
 * `computePosition` for a panel whose `size` step writes a `max-width` or a
 * `max-height` on it.
 *
 * Those limits are the room on the side the panel was last placed on. Left on
 * while the panel is measured, they make it look small enough for that side,
 * so it would stay there, clipped, however much it holds. They are taken off
 * first, and the `size` step writes them again before anything is painted.
 *
 * Without its limits a panel has nothing to scroll and the browser drops the
 * scroll positions inside it, so they are put back once it is placed.
 */
export function computePanelPosition(reference, panel, options) {
  const scrolled = [panel, ...panel.querySelectorAll('*')].filter((el) => el.scrollTop || el.scrollLeft).map((el) => ({ el, top: el.scrollTop, left: el.scrollLeft }));
  panel.style.removeProperty('max-width');
  panel.style.removeProperty('max-height');
  return computePosition(reference, panel, options).then((position) => {
    for (const { el, top, left } of scrolled) {
      if (el.scrollTop !== top || el.scrollLeft !== left) el.scrollTo({ top, left, behavior: 'instant' });
    }
    return position;
  });
}
