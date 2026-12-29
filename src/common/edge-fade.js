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
//
// A host that is a tab stop and draws its focus ring along its inside edge would have that ring painted over,
// since a sticky overlay is painted above the outline of the element it is in.
// Such a host sets `--h-fade-ring` to the width of the ring while it shows it, and each overlay then keeps that far from the host's edges.
// Along the scroll direction its sticky inset grows by the ring.
// Across it, a margin covers the part of the ring that the host's padding on that side does not already keep clear.
// The host sets the variable on its two overlays (`focus-visible:[&::before]:`, `focus-visible:[&::after]:`), never on itself.
// A custom property is inherited, so on the host a fade inside it would take the ring for its own,
// and the browser would work out the styles of everything in the host again each time focus arrives or leaves.
//
// An update has four steps:
// - it reads the computed style
// - writes the classes and the properties
// - reads the scroll box
// - shows or hides each overlay
// A computed value read after a write makes the browser work out the styles again, and the scroll box needs a layout.
// So the fades that are watched share one frame, which runs each step for all of them before the next step.
// The browser then works out the styles and the layout once for all fades, and not once for each.
// Until its first update an element carries nothing of the fade, so it is laid out as without one while it waits for that frame.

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
  'before:start-[calc(var(--h-fade-inset-start,0rem)+var(--h-fade-ring,0rem))]',
  'after:end-[calc(var(--h-fade-inset-end,0rem)+var(--h-fade-ring,0rem))]',
  'before:-me-[calc(var(--fade-size,1rem)+var(--h-fade-gap,0rem))]',
  'after:-ms-[calc(var(--fade-size,1rem)+var(--h-fade-gap,0rem))]',
  'before:mt-[max(0rem,calc(var(--h-fade-ring,0rem)+var(--h-fade-cross-start,0rem)))]',
  'before:mb-[max(0rem,calc(var(--h-fade-ring,0rem)+var(--h-fade-cross-end,0rem)))]',
  'after:mt-[max(0rem,calc(var(--h-fade-ring,0rem)+var(--h-fade-cross-start,0rem)))]',
  'after:mb-[max(0rem,calc(var(--h-fade-ring,0rem)+var(--h-fade-cross-end,0rem)))]',
];

// Each mask runs from opaque at the scroller's edge to transparent toward the content.
// A gradient has no logical direction, so the horizontal one is picked from the element's direction.
const axisClasses = {
  ltr: [...horizontalClasses, 'before:mask-[linear-gradient(to_right,black,transparent)]', 'after:mask-[linear-gradient(to_left,black,transparent)]'],
  rtl: [...horizontalClasses, 'before:mask-[linear-gradient(to_left,black,transparent)]', 'after:mask-[linear-gradient(to_right,black,transparent)]'],
  vertical: [
    'before:h-(--fade-size,1rem)',
    'after:h-(--fade-size,1rem)',
    'before:top-[calc(var(--h-fade-inset-start,0rem)+var(--h-fade-ring,0rem))]',
    'after:bottom-[calc(var(--h-fade-inset-end,0rem)+var(--h-fade-ring,0rem))]',
    'before:-mb-[calc(var(--fade-size,1rem)+var(--h-fade-gap,0rem))]',
    'after:-mt-[calc(var(--fade-size,1rem)+var(--h-fade-gap,0rem))]',
    'before:ms-[max(0rem,calc(var(--h-fade-ring,0rem)+var(--h-fade-cross-start,0rem)))]',
    'before:me-[max(0rem,calc(var(--h-fade-ring,0rem)+var(--h-fade-cross-end,0rem)))]',
    'after:ms-[max(0rem,calc(var(--h-fade-ring,0rem)+var(--h-fade-cross-start,0rem)))]',
    'after:me-[max(0rem,calc(var(--h-fade-ring,0rem)+var(--h-fade-cross-end,0rem)))]',
    'before:mask-[linear-gradient(to_bottom,black,transparent)]',
    'after:mask-[linear-gradient(to_top,black,transparent)]',
  ],
};

// Opacity rather than display, so hiding an overlay never fights its display class.
const startHidden = 'before:opacity-0';
const endHidden = 'after:opacity-0';

const customProperties = ['--h-fade-gap', '--h-fade-inset-start', '--h-fade-inset-end', '--h-fade-cross-start', '--h-fade-cross-end'];

export function edgeFade(el) {
  // The axis whose classes are on the element. Before the first update there is none, and the element carries nothing of the fade.
  let axis;
  // What `measure` found for `apply`, and what `read` found for `show`.
  let next;
  let more;

  const fade = {
    // Reads every computed value the overlays need.
    measure(vertical) {
      const style = getComputedStyle(el);
      const inlineRtl = style.direction === 'rtl';
      const rtl = !vertical && inlineRtl;
      const base = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      // A gap of "normal" (a block container) parses to NaN and counts as none.
      const toRem = (px) => `${(parseFloat(px) || 0) / base}rem`;
      const toNegativeRem = (px) => `${-(parseFloat(px) || 0) / base}rem`;
      next = {
        axis: vertical ? 'vertical' : rtl ? 'rtl' : 'ltr',
        // In the order of `customProperties`.
        values: [
          toRem(vertical ? style.rowGap : style.columnGap),
          toNegativeRem(vertical ? style.paddingTop : rtl ? style.paddingRight : style.paddingLeft),
          toNegativeRem(vertical ? style.paddingBottom : rtl ? style.paddingLeft : style.paddingRight),
          // The padding across the scroll direction, which the margin that keeps an overlay off the host's focus ring is reduced by.
          toNegativeRem(!vertical ? style.paddingTop : inlineRtl ? style.paddingRight : style.paddingLeft),
          toNegativeRem(!vertical ? style.paddingBottom : inlineRtl ? style.paddingLeft : style.paddingRight),
        ],
      };
    },
    // Writes the classes of the axis and the properties. The first time it also adds the classes both axes share.
    apply() {
      if (axis !== next.axis) {
        if (axis) el.classList.remove(...axisClasses[axis]);
        else el.classList.add(...sharedClasses, startHidden, endHidden);
        el.classList.add(...axisClasses[next.axis]);
        axis = next.axis;
      }
      customProperties.forEach((property, index) => el.style.setProperty(property, next.values[index]));
    },
    // Reads the scroll box. It comes after the writes, since the overlays cancel the gap only once the properties are set.
    read() {
      const vertical = axis === 'vertical';
      // Right-to-left, scrollLeft runs from 0 at the start down to negative values.
      const position = vertical ? el.scrollTop : Math.abs(el.scrollLeft);
      const overflow = vertical ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
      more = { start: position > 1, end: position < overflow - 1 };
    },
    // Shows the overlay of each edge that hides more content.
    show() {
      el.classList.toggle(startHidden, !more.start);
      el.classList.toggle(endHidden, !more.end);
    },
    // The four steps for this fade alone.
    update(vertical) {
      fade.measure(vertical);
      fade.apply();
      fade.read();
      fade.show();
    },
    destroy() {
      if (!axis) return;
      el.classList.remove(...sharedClasses, startHidden, endHidden, ...axisClasses[axis]);
      axis = undefined;
      for (const property of customProperties) el.style.removeProperty(property);
    },
  };
  return fade;
}

// The fades that wait for their next check, each with the function that tells its axis.
const waiting = new Map();
let frame = 0;

// Runs each step for every waiting fade before the next step.
function flush() {
  const batch = [...waiting];
  waiting.clear();
  for (const [fade, isVertical] of batch) fade.measure(isVertical());
  for (const [fade] of batch) fade.apply();
  for (const [fade] of batch) fade.read();
  for (const [fade] of batch) fade.show();
}

// An edge fade that keeps itself current, on scroll, when the element or one of its children resizes, when children come and go, and when the window resizes.
// The children are watched too, so content growing inside a scroller of fixed size is noticed even though the scroller's own box does not move.
// The window is watched for a gap that changes at a breakpoint. It moves the children of a scroller of fixed size without resizing them or the scroller,
// and until the next update the overlays would cancel the old gap and shift the content by the difference.
// `update` schedules a re-check for a change none of these see, and `stop` releases everything and removes the fade.
// Every check but the one of a scroll waits for the next frame, which it shares with all other fades.
// The first check does too, so the fade is on the element from the first frame after it was mounted.
export function watchEdgeFade(el, isVertical) {
  const fade = edgeFade(el);
  const update = () => fade.update(isVertical());

  // Joins the frame that checks every waiting fade. A burst of triggers (an `x-for` mounting its rows) asks for one check.
  function scheduleUpdate() {
    if (!waiting.size) frame = requestAnimationFrame(flush);
    waiting.set(fade, isVertical);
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

  // A scroll changes this fade alone, so it is checked at once.
  el.addEventListener('scroll', update);
  window.addEventListener('resize', scheduleUpdate);
  scheduleUpdate();

  return {
    update: scheduleUpdate,
    stop() {
      waiting.delete(fade);
      if (!waiting.size) cancelAnimationFrame(frame);
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', scheduleUpdate);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      fade.destroy();
    },
  };
}
