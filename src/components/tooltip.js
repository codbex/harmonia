import { arrow, computePosition, flip, offset, shift, size } from '@floating-ui/dom';
import { classListStartsWith } from '../common/class-list';
import { followId } from '../common/follow-id';
import { transitionClose } from '../common/transition-close';
import uuidv4 from '../utils/uuid';
export default function (Alpine) {
  Alpine.directive('h-tooltip-trigger', (el, { modifiers }, { Alpine, effect, cleanup }) => {
    const truncated = modifiers.includes('truncated');
    el._h_tooltip = Alpine.reactive({
      id: undefined,
      controls: `htp${uuidv4()}`,
      shown: false,
    });

    if (el.hasAttribute('id')) {
      el._h_tooltip.id = el.getAttribute('id');
    } else {
      el._h_tooltip.id = `htt${uuidv4()}`;
      el.setAttribute('id', el._h_tooltip.id);
    }
    // A truncated trigger's tooltip repeats the trigger's text, which screen readers already read in full, so linking it would read it twice.
    if (!truncated && !el.hasAttribute('aria-describedby')) effect(() => el.setAttribute('aria-describedby', el._h_tooltip.controls));

    function isTruncated() {
      const range = document.createRange();
      range.selectNodeContents(el);
      const style = getComputedStyle(el);
      const contentWidth = el.getBoundingClientRect().width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - parseFloat(style.borderLeftWidth) - parseFloat(style.borderRightWidth);
      return range.getBoundingClientRect().width > contentWidth;
    }

    function setVisibility(shown = false) {
      el._h_tooltip.shown = shown;
      if (shown) {
        el.addEventListener('keydown', onKeyDown);
        el.addEventListener('pointerleave', handler);
        el.addEventListener('blur', handler);
      } else {
        el.removeEventListener('keydown', onKeyDown);
        el.removeEventListener('pointerleave', handler);
        el.removeEventListener('blur', handler);
      }
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setVisibility(false);
    };

    const handler = (event) => {
      const show = event.type === 'pointerenter' || event.type === 'focus';
      setVisibility(show && (!truncated || isTruncated()));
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
    // Without 'whitespace-normal', a tooltip inside a nowrap table cell would stay on one line.
    if (!classListStartsWith(el.classList, 'whitespace-')) {
      el.classList.add('whitespace-normal');
    }
    el.classList.add(
      'absolute',
      'bg-foreground',
      'text-background',
      'z-50',
      'w-max',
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
        middleware: [
          offset(10),
          flip(),
          shift({ padding: 4 }),
          // At most 20rem and the width in view, 4px from each edge, so a long tooltip wraps instead of running past the screen.
          size({
            padding: 4,
            apply({ availableWidth, elements }) {
              elements.floating.style.maxWidth = `min(20rem, ${Math.max(0, availableWidth)}px)`;
            },
          }),
          arrow({ element: arrowEl, padding: arrowPadding }),
        ],
      }).then(({ x, y, middlewareData, placement }) => {
        Object.assign(el.style, {
          left: `${x}px`,
          top: `${y}px`,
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
        Object.assign(el.style, {
          left: '0px',
          top: '0px',
        });
        Object.assign(arrowEl.style, {
          left: '0px',
          top: '0px',
        });
      }
    });

    effect(() => {
      if (tooltip._h_tooltip.shown) {
        closer.cancel();
        el.classList.remove('hidden', 'pointer-events-none');
        updatePosition();
      } else {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          el.classList.add('hidden', 'scale-95', 'opacity-0');
          Object.assign(el.style, {
            left: '0px',
            top: '0px',
          });
          Object.assign(arrowEl.style, {
            left: '0px',
            top: '0px',
          });
        } else {
          // pointer-events-none from the first frame of the fade, so the
          // invisible tooltip stops swallowing clicks aimed at the page.
          el.classList.add('scale-95', 'opacity-0', 'pointer-events-none');
          closer.schedule();
        }
      }
    });

    cleanup(() => {
      closer.dispose();
    });
  });
}
