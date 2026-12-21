import { arrow, autoUpdate, computePosition, flip, hide, offset, shift, size } from '@floating-ui/dom';
import { classListStartsWith } from '../common/class-list';
import { rejectContentDirectives } from '../common/content';
import { activeElement } from '../common/focus-trap';
import { followId } from '../common/follow-id';
import { transitionClose } from '../common/transition-close';
import uuidv4 from '../utils/uuid';

// Every measurement reuses the same two ranges.
// `range` covers the content of the measured element and `before` covers the text that comes before each visually hidden descendant.
// The browser updates every range it has created whenever nodes are removed, until garbage collection frees the range,
// so a new range per measurement slowed down pages that remove many triggers.
let range;
let before;

// The rects of what `node` shows - its text, with a rect for each line, and the elements in it.
// The content of a visually hidden descendant (`sr-only`) is left out. Such a descendant clips its text in a
// one pixel box of its own, but a `Range` over `node` would report that text at its full size, as if `node` cut it.
function contentRects(node) {
  range ??= document.createRange();
  before ??= document.createRange();
  range.selectNodeContents(node);
  const rects = [];
  let last;
  for (const hidden of node.querySelectorAll('*')) {
    // An SVG is not such a descendant, although it clips by default and has no offset width.
    // A descendant of one that is already left out is skipped, since it is left out with it.
    if (!(hidden instanceof HTMLElement) || hidden.offsetWidth > 1 || getComputedStyle(hidden).overflowX === 'visible' || last?.contains(hidden)) continue;
    before.setStart(range.startContainer, range.startOffset);
    before.setEndBefore(hidden);
    rects.push(...before.getClientRects());
    range.setStartAfter(hidden);
    last = hidden;
  }
  // A rect without a width, as a line break has, shows no text.
  return [...rects, ...range.getClientRects()].filter((rect) => rect.width);
}

// Whether `node` clips content that does not fit its content box, as an element with the `truncate` or a `line-clamp-` class does to a long text.
function cutsText(node) {
  // SVG shapes are not text. An inline box cannot clip and has no client width, and the one pixel box of `sr-only` shows no text to cut.
  if (!(node instanceof HTMLElement) || node.clientWidth <= 1) return false;
  const style = getComputedStyle(node);
  if (style.overflowX === 'visible') return false;
  const rects = contentRects(node);
  const box = node.getBoundingClientRect();
  const insets = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
  // The width of the content. Without any content it is negative infinity, so nothing counts as cut.
  const width = Math.max(...rects.map((rect) => rect.right)) - Math.min(...rects.map((rect) => rect.left));
  // The widths come from rects, since `scrollWidth` and `clientWidth` are whole pixels and miss text cut by less than one.
  // Without padding and borders the two widths can be compared directly.
  // The hundredth of a pixel covers their rounding on a zoomed page, where a text that fits exactly can measure 0.00002px wider than its box.
  // With padding or borders, browsers round those for layout and report them unrounded, so the content box is known
  // only to the pixel and a text that fits can measure a fraction too wide. The cut must then exceed a pixel.
  if (width - (box.width - insets) > (insets ? 1 : 0.01)) return true;
  // A line clamp cuts whole lines and lays the hidden ones out below its box, so a line whose middle is below the box is hidden.
  // Heights are not compared. With a tight line height, the glyphs of a last line that fits reach below the box as well.
  if (!(parseInt(style.getPropertyValue('-webkit-line-clamp')) > 0)) return false;
  const bottom = box.bottom - parseFloat(style.borderBottomWidth) - parseFloat(style.paddingBottom);
  return rects.some((rect) => (rect.top + rect.bottom) / 2 > bottom);
}

// The body of every tooltip, written as `x-h-tooltip` or built by a trigger with the `auto` modifier.
// `tooltip` is the trigger. `hidden` runs once the tooltip has finished hiding.
function setupTooltip(el, tooltip, { effect, cleanup, hidden }) {
  // Without 'whitespace-normal', a tooltip inside a nowrap table cell would stay on one line.
  if (!classListStartsWith(el.classList, 'whitespace-')) {
    el.classList.add('whitespace-normal');
  }
  // The text wraps at 20rem unless the user set a limit of their own.
  if (!classListStartsWith(el.classList, 'max-w-')) {
    el.classList.add('max-w-xs');
  }
  el.classList.add(
    'fixed',
    'bg-foreground',
    'text-background',
    'z-50',
    'w-max',
    'wrap-break-word',
    'rounded-md',
    'px-3',
    'py-1.5',
    'text-xs',
    'transition-[opacity,scale]',
    'motion-reduce:transition-none',
    'duration-100',
    'ease-out',
    'opacity-0',
    'scale-95',
    'hidden'
  );
  el.setAttribute('data-slot', 'tooltip');
  el.setAttribute('role', 'tooltip');
  // `open` from the moment it shows until it is hidden, the fade included.
  // A pinned table cell stays above the sticky header for as long.
  el.setAttribute('data-state', 'closed');
  cleanup(followId(el, tooltip._h_tooltip.controls, (id) => (tooltip._h_tooltip.controls = id)));

  const arrowEl = document.createElement('span');
  arrowEl.classList.add('absolute', 'bg-foreground', 'size-2.5', 'rotate-45');
  arrowEl.setAttribute('aria-hidden', 'true');
  el.appendChild(arrowEl);

  function updatePosition() {
    // floating-ui measures the arrow, so one hidden at the last showing is shown first.
    arrowEl.hidden = false;
    // Keeps the arrow's diamond on the straight part of the edge, clear of the rounded corners.
    const arrowPadding = Math.max(0, parseFloat(getComputedStyle(el).borderBottomLeftRadius) || 0) + (arrowEl.offsetWidth * (Math.SQRT2 - 1)) / 2;
    computePosition(tooltip, el, {
      placement: 'top',
      strategy: 'fixed',
      middleware: [
        offset(10),
        flip(),
        shift({ padding: 4 }),
        // The limit of the tooltip's `max-w-` class holds while it fits the width in view, 4px from each edge.
        // Where it is wider, or is not a length (`none`, a percentage), the width in view takes its place,
        // so a long tooltip wraps instead of running past the screen.
        size({
          padding: 4,
          apply({ availableWidth, elements }) {
            const { style } = elements.floating;
            style.maxWidth = '';
            const limit = getComputedStyle(elements.floating).maxWidth;
            if (!limit.endsWith('px') || parseFloat(limit) > availableWidth) {
              style.maxWidth = `${Math.max(0, availableWidth)}px`;
            }
          },
        }),
        arrow({ element: arrowEl, padding: arrowPadding }),
        hide(),
      ],
    }).then(({ x, y, middlewareData, placement }) => {
      Object.assign(el.style, {
        left: `${x}px`,
        top: `${y}px`,
        // The tooltip follows its trigger, also out of the part of a scroll area that shows.
        // It would point at nothing there, so it is not drawn until the trigger is back.
        visibility: middlewareData.hide.referenceHidden ? 'hidden' : '',
      });
      el.classList.remove('scale-95', 'opacity-0');
      if (middlewareData.arrow) {
        // Left out when the tooltip has to move so far that the arrow would point beside the trigger.
        arrowEl.hidden = Math.abs(middlewareData.arrow.centerOffset) > tooltip.getBoundingClientRect().width / 2;
        Object.assign(arrowEl.style, {
          left: middlewareData.arrow.x != null ? `${middlewareData.arrow.x}px` : '',
          top: placement === 'top' ? `${el.offsetHeight - arrowEl.clientHeight / 2}px` : `-${arrowEl.clientHeight / 2}px`,
        });
      }
    });
  }

  // Guarded on the live state, not a class snapshot, so a late transitionend
  // from an abandoned close cannot hide a tooltip reshown mid-fade.
  const closer = transitionClose(el, () => {
    if (!tooltip._h_tooltip.shown) {
      el.classList.add('hidden');
      el.setAttribute('data-state', 'closed');
      Object.assign(el.style, {
        left: '0px',
        top: '0px',
      });
      Object.assign(arrowEl.style, {
        left: '0px',
        top: '0px',
      });
      hidden?.();
    }
  });

  let stopFollowing;

  // What the tooltip shows can change while it shows (its text, the elements in it, and their attributes, as `x-show` writes them).
  // The attributes of the tooltip and of its arrow are left out, since each placement writes them.
  const content = new MutationObserver((records) => {
    if (records.some((record) => record.type !== 'attributes' || (record.target !== el && record.target !== arrowEl))) updatePosition();
  });

  effect(() => {
    if (tooltip._h_tooltip.shown) {
      closer.cancel();
      el.classList.remove('hidden', 'pointer-events-none');
      el.setAttribute('data-state', 'open');
      // A fixed tooltip does not move with a scroll, so it is placed again while its trigger moves.
      // Its own box is not watched. Each placement writes the width limit, which raises a loop error inside a ResizeObserver.
      stopFollowing = autoUpdate(tooltip, el, updatePosition, { elementResize: false });
      // A change of its content is followed instead, and the tooltip is placed again before it is laid out.
      // A ResizeObserver reports after that, when a tooltip grown over the pointer has already taken it from the trigger.
      content.observe(el, { childList: true, characterData: true, attributes: true, subtree: true });
      // While an ancestor is still scaling in, as a popover is when it opens, its box holds this fixed tooltip, so the position taken now is off once that transition ends.
      // The position is taken again when it ends.
      // An animation that has ended moves nothing any more, and one that never ends has no end to wait for.
      // The ancestors of the trigger are the ones looked at, since a tooltip that a trigger with the `auto` modifier adds is not inside them.
      const settling = [];
      for (let node = tooltip.parentElement; node; node = node.parentElement) {
        for (const animation of node.getAnimations()) {
          if (animation.playState !== 'finished' && Number.isFinite(animation.effect?.getComputedTiming().endTime)) settling.push(animation.finished);
        }
      }
      if (settling.length) Promise.allSettled(settling).then(() => tooltip._h_tooltip.shown && updatePosition());
    } else {
      stopFollowing?.();
      content.disconnect();
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        el.classList.add('hidden', 'scale-95', 'opacity-0');
        el.setAttribute('data-state', 'closed');
        Object.assign(el.style, {
          left: '0px',
          top: '0px',
        });
        Object.assign(arrowEl.style, {
          left: '0px',
          top: '0px',
        });
        hidden?.();
      } else {
        // pointer-events-none from the first frame of the fade, so the
        // invisible tooltip stops swallowing clicks aimed at the page.
        el.classList.add('scale-95', 'opacity-0', 'pointer-events-none');
        closer.schedule();
      }
    }
  });

  cleanup(() => {
    stopFollowing?.();
    content.disconnect();
    closer.dispose();
  });
}

export default function (Alpine) {
  Alpine.directive('h-tooltip-trigger', (el, { original, modifiers }, { Alpine, effect, cleanup }) => {
    const truncated = modifiers.includes('truncated');
    // A trigger with the `auto` modifier shows its own text in a tooltip it builds.
    // That repeats what the trigger shows unless the text is cut off, so `auto` needs `truncated`.
    const auto = modifiers.includes('auto');
    if (auto && !truncated) {
      throw new Error(`${original} cannot use the auto modifier without truncated`);
    }
    // The value of a form control is not text the modifier can measure, so its tooltip would never show.
    if (truncated && el.matches('input, textarea, select')) {
      throw new Error(`${original} cannot be used on an input, textarea or select element`);
    }
    el._h_tooltip = Alpine.reactive({
      controls: `htp${uuidv4()}`,
      shown: false,
      auto,
    });

    // A truncated trigger's tooltip repeats the trigger's text, which screen readers already read in full, so linking it would read it twice.
    if (!truncated && !el.hasAttribute('aria-describedby')) effect(() => el.setAttribute('aria-describedby', el._h_tooltip.controls));

    // The text is cut off when the trigger, or an element inside it, clips it.
    // Each element is measured on its own, because the trigger's box says too little.
    // A label cut inside a button still ends before the icon that follows it.
    function isTruncated() {
      return [el, ...el.querySelectorAll('*')].some(cutsText);
    }

    // The tooltip of an `auto` trigger, built the first time it shows, so a list of many triggers pays only for those that are hovered or focused.
    // It is in the page only while it shows.
    let built;
    // The text is written only when it changed, since each write places the shown tooltip again.
    function writeText() {
      const value = el.innerText;
      if (built.text.data !== value) built.text.data = value;
    }
    function showOwnText() {
      if (!built) {
        const tip = document.createElement('span');
        const text = tip.appendChild(document.createTextNode(''));
        // A text that changes while the tooltip shows is written to it too, also one that `x-show` or a class swaps.
        const source = new MutationObserver(writeText);
        setupTooltip(tip, el, { effect, cleanup, hidden: () => tip.remove() });
        cleanup(() => {
          source.disconnect();
          tip.remove();
        });
        built = { tip, text, source };
      }
      writeText();
      // A tooltip that is still fading out is in the page already, and moving it would cancel its transition.
      if (built.tip.isConnected) return;
      // When placed at the end of the page, or of the shadow root, the tooltip does not change styles that depend on the trigger's siblings, as `:last-child` does.
      // A `<dialog>`, a popover or the fullscreen element can be drawn above the page, so a trigger inside one gets its tooltip at the end of it.
      const root = el.getRootNode();
      const full = root.fullscreenElement;
      const host = el.closest('dialog, [popover]') ?? (full?.contains(el) ? full : root === document ? document.body : root);
      // Away from its trigger, the tooltip would take the color scheme of the page, so it takes the one of the light or dark area its trigger is in.
      const dark = el.closest('.dark, .light')?.classList.contains('dark');
      built.tip.classList.toggle('dark', dark === true);
      built.tip.classList.toggle('light', dark === false);
      host.append(built.tip);
    }

    function setVisibility(shown = false) {
      el._h_tooltip.shown = shown;
      if (shown) {
        el.addEventListener('keydown', onKeyDown);
        el.addEventListener('pointerleave', handler);
        el.addEventListener('blur', handler);
        built?.source.observe(el, { childList: true, characterData: true, attributes: true, subtree: true });
      } else {
        el.removeEventListener('keydown', onKeyDown);
        el.removeEventListener('pointerleave', handler);
        el.removeEventListener('blur', handler);
        built?.source.disconnect();
      }
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setVisibility(false);
    };

    const handler = (event) => {
      const show = event.type === 'pointerenter' || event.type === 'focus';
      const visible = show && (!truncated || isTruncated());
      if (visible && auto) showOwnText();
      setVisibility(visible);
    };

    el.addEventListener('pointerenter', handler);
    el.addEventListener('focus', handler);

    cleanup(() => {
      el.removeEventListener('pointerenter', handler);
      el.removeEventListener('focus', handler);
      el.removeEventListener('pointerleave', handler);
      el.removeEventListener('blur', handler);
      el.removeEventListener('keydown', onKeyDown);
    });

    // A truncated trigger that is not a control is a tab stop only while its text is cut off.
    // The keyboard then reaches its tooltip, and a value that fits adds no stop.
    // A control is a tab stop already and needs none of this.
    // A trigger that starts with a `tabindex` is followed too, since that one can be bound and go later.
    if (truncated && (el.hasAttribute('tabindex') || el.tabIndex < 0)) {
      // Whether the `tabindex` on the trigger is the one written here. One the user wrote is kept as it is.
      let own = false;
      let removed = false;
      // The `document.fonts.ready` that is waited for, so each load of fonts is followed once.
      let fonts;
      // Whether the content of the trigger is followed yet.
      let following = false;

      function syncTabStop(event) {
        // The content matters only once the text has been measured, which the first rendering does for every trigger.
        // So the text that `x-text` writes right after the setup costs nothing.
        if (!following) {
          following = true;
          content.observe(el, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['tabindex'] });
        }
        // A font that arrives changes how wide the text is, not the box around it, so no observer reports it.
        // The text is measured again once the fonts that are loading now have arrived.
        const ready = document.fonts?.status === 'loading' && document.fonts.ready;
        if (ready && ready !== fonts) {
          fonts = ready;
          ready.then(() => {
            if (!removed) watch();
          });
        }
        if (!own && (el.hasAttribute('tabindex') || el.tabIndex >= 0)) return;
        const cut = isTruncated();
        // The stop is not taken away while the trigger has focus.
        // Without a `tabindex` it could not hold focus, and the browser would drop it to the page.
        // A blur event says that focus has left, whatever the active element reads during it.
        if (cut === own || (!cut && event?.type !== 'blur' && activeElement() === el)) return;
        if (cut) el.setAttribute('tabindex', '0');
        else el.removeAttribute('tabindex');
        own = cut;
        // That write is not one of the user's.
        content.takeRecords();
      }

      // The trigger or any element inside it can be the one that cuts the text, so the boxes of all of them are watched.
      const boxes = new ResizeObserver(() => syncTabStop());
      // Observing again makes the observer report at the next rendering.
      // Every change other than a resize goes through here, so the text is measured once, when the layout is current.
      function watch() {
        boxes.disconnect();
        for (const node of [el, ...el.querySelectorAll('*')]) boxes.observe(node);
      }
      // What no box shows is a text that changes in a box that keeps its size, and a `tabindex` the user binds, which can come, change and go.
      const content = new MutationObserver((records) => {
        if (records.some((record) => record.type === 'attributes' && record.target === el)) own = false;
        watch();
      });
      watch();
      el.addEventListener('blur', syncTabStop);

      cleanup(() => {
        removed = true;
        boxes.disconnect();
        content.disconnect();
        el.removeEventListener('blur', syncTabStop);
        // Alpine can initialize the trigger again, and would then take a stop left here for the user's.
        if (own) el.removeAttribute('tabindex');
      });
    }
  });

  Alpine.directive('h-tooltip', (el, { original }, { effect, cleanup }) => {
    const tooltip = (() => {
      let sibling = el.previousElementSibling;
      while (sibling && !Object.prototype.hasOwnProperty.call(sibling, '_h_tooltip')) {
        sibling = sibling.previousElementSibling;
      }
      return sibling;
    })();

    if (!tooltip) {
      throw new Error(`${original} must be placed after a tooltip trigger element`);
    }
    // That trigger shows a tooltip of its own, so this one would show on top of it.
    if (tooltip._h_tooltip.auto) {
      throw new Error(`${original} cannot follow a trigger with the auto modifier, which builds its own tooltip`);
    }
    // A text bound on the tooltip itself would replace the arrow.
    rejectContentDirectives(Alpine, el, original);
    setupTooltip(el, tooltip, { effect, cleanup });
  });
}
