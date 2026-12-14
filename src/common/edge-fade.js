// Fades the edges of a scrolling element with its `::before` and `::after` pseudo-elements,
// drawn as sticky overlays in the color of the surface underneath.
//
// An overlay is a solid block of that color, faded out toward the content by a
// mask on the overlay itself. A mask on a pseudo-element hides nothing but that
// pseudo-element, so a popover opened from inside the scroller stays visible.
// Because the mask fades the whole overlay, a host can paint more of its surface
// onto it and have that fade too, as the tab list does with the line of its bar.
//
// Each overlay takes no room in the layout: its negative margin cancels its own
// size plus the gap after (or before) it. Sticky positioning keeps an overlay
// inside the scroller's padding, so its inset is minus that padding to reach
// the edge. Both are read from the computed style on every update, since the
// gap and padding can change with the host's classes.
//
// The overlays are items of the host's own layout, which limits what the host can be.
// A block, a flex column (vertical) and a flex row (horizontal) work.
// A grid gains a gap row before and after its content, because a track cannot go below zero to cancel the gap.
// A reversed flex direction puts each overlay at the wrong end and counts the scroll position from the other side, so no fade shows.
// `justify-between`, `justify-around` and `justify-evenly` share the free space out to the overlays too, which moves the items while they fit.

const sharedClasses = [
  'before:sticky',
  'after:sticky',
  'before:block',
  'after:block',
  'before:shrink-0',
  'after:shrink-0',
  'before:self-stretch',
  'after:self-stretch',
  'before:pointer-events-none',
  'after:pointer-events-none',
  'before:z-1',
  'after:z-1',
  'before:bg-(--fade-color,var(--background))',
  'after:bg-(--fade-color,var(--background))',
];

// Logical insets and margins put the horizontal overlays at the start and the end in either direction.
const horizontalClasses = [
  'before:w-(--fade-size,1rem)',
  'after:w-(--fade-size,1rem)',
  'before:start-(--h-fade-inset-start,0)',
  'after:end-(--h-fade-inset-end,0)',
  'before:-me-[calc(var(--fade-size,1rem)+var(--h-fade-gap,0rem))]',
  'after:-ms-[calc(var(--fade-size,1rem)+var(--h-fade-gap,0rem))]',
];

// Each mask runs from opaque at the scroller's edge to transparent toward the content.
// A gradient has no logical direction, so the horizontal one is picked from the element's direction.
const axisClasses = {
  ltr: [...horizontalClasses, 'before:mask-[linear-gradient(to_right,black,transparent)]', 'after:mask-[linear-gradient(to_left,black,transparent)]'],
  rtl: [...horizontalClasses, 'before:mask-[linear-gradient(to_left,black,transparent)]', 'after:mask-[linear-gradient(to_right,black,transparent)]'],
  vertical: [
    'before:h-(--fade-size,1rem)',
    'after:h-(--fade-size,1rem)',
    'before:top-(--h-fade-inset-start,0)',
    'after:bottom-(--h-fade-inset-end,0)',
    'before:-mb-[calc(var(--fade-size,1rem)+var(--h-fade-gap,0rem))]',
    'after:-mt-[calc(var(--fade-size,1rem)+var(--h-fade-gap,0rem))]',
    'before:mask-[linear-gradient(to_bottom,black,transparent)]',
    'after:mask-[linear-gradient(to_top,black,transparent)]',
  ],
};

// Opacity rather than display, so hiding an overlay never fights its display class.
const startHidden = 'before:opacity-0';
const endHidden = 'after:opacity-0';

const customProperties = ['--h-fade-gap', '--h-fade-inset-start', '--h-fade-inset-end'];

export function edgeFade(el) {
  el.classList.add(...sharedClasses, startHidden, endHidden);
  let axis;

  return {
    // Shows the overlay of each edge that hides more content.
    update(vertical) {
      const style = getComputedStyle(el);
      const rtl = !vertical && style.direction === 'rtl';
      const next = vertical ? 'vertical' : rtl ? 'rtl' : 'ltr';
      if (axis !== next) {
        if (axis) el.classList.remove(...axisClasses[axis]);
        el.classList.add(...axisClasses[next]);
        axis = next;
      }

      const base = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      // A gap of "normal" (a block container) parses to NaN and counts as none.
      const toRem = (px) => `${(parseFloat(px) || 0) / base}rem`;
      const toNegativeRem = (px) => `${-(parseFloat(px) || 0) / base}rem`;
      el.style.setProperty('--h-fade-gap', toRem(vertical ? style.rowGap : style.columnGap));
      el.style.setProperty('--h-fade-inset-start', toNegativeRem(vertical ? style.paddingTop : rtl ? style.paddingRight : style.paddingLeft));
      el.style.setProperty('--h-fade-inset-end', toNegativeRem(vertical ? style.paddingBottom : rtl ? style.paddingLeft : style.paddingRight));

      // Right-to-left, scrollLeft runs from 0 at the start down to negative values.
      const position = vertical ? el.scrollTop : Math.abs(el.scrollLeft);
      const overflow = vertical ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
      el.classList.toggle(startHidden, !(position > 1));
      el.classList.toggle(endHidden, !(position < overflow - 1));
    },
    destroy() {
      el.classList.remove(...sharedClasses, startHidden, endHidden);
      if (axis) el.classList.remove(...axisClasses[axis]);
      axis = undefined;
      for (const property of customProperties) el.style.removeProperty(property);
    },
  };
}

// An edge fade that keeps itself current, on scroll, when the element or one of its children resizes, when children come and go, and when the window resizes.
// The children are watched too, so content growing inside a scroller of fixed size is noticed even though the scroller's own box does not move.
// The window is watched for a gap that changes at a breakpoint. It moves the children of a scroller of fixed size without resizing them or the scroller,
// and until the next update the overlays would cancel the old gap and shift the content by the difference.
// `update` schedules a re-check for a change none of these see, and `stop` releases everything and removes the fade.
export function watchEdgeFade(el, isVertical) {
  const fade = edgeFade(el);
  const update = () => fade.update(isVertical());

  let frame = 0;

  // Combines a burst of triggers (an `x-for` mounting its rows) into one layout read.
  function scheduleUpdate() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(update);
  }

  const resizeObserver = new ResizeObserver(scheduleUpdate);
  resizeObserver.observe(el);
  for (const child of el.children) resizeObserver.observe(child);

  const mutationObserver = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) if (node.nodeType === Node.ELEMENT_NODE) resizeObserver.observe(node);
      for (const node of record.removedNodes) if (node.nodeType === Node.ELEMENT_NODE) resizeObserver.unobserve(node);
    }
    scheduleUpdate();
  });
  mutationObserver.observe(el, { childList: true });

  el.addEventListener('scroll', update);
  window.addEventListener('resize', scheduleUpdate);
  update();

  return {
    update: scheduleUpdate,
    stop() {
      cancelAnimationFrame(frame);
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', scheduleUpdate);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      fade.destroy();
    },
  };
}
