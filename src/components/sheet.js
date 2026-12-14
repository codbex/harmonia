import { findAncestorState } from '../common/ancestor';
import { classListStartsWith } from '../common/class-list';
import { focusTrap } from '../common/focus-trap';
import { getFocusTargets } from '../common/focusable';
import { scrollLock } from '../common/scroll-lock';
import { transitionClose } from '../common/transition-close';
export default function (Alpine) {
  Alpine.directive('h-sheet-overlay', (el, { expression }, { effect, evaluate, evaluateLater, cleanup }) => {
    // The panel and a sidebar inside it register themselves here.
    // Only one sidebar is supported.
    // With several in a sheet, focus starts in the one that registered last.
    const parts = { sheet: undefined, sidebar: undefined };
    el._h_sheet_overlay = {
      state: Alpine.reactive({
        // Kept as a boolean, so an expression that stays truthy while its value
        // changes, such as `items.length`, is not taken for a new opening.
        open: !!evaluate(expression || 'false'),
      }),
      register(name, part) {
        parts[name] = part;
      },
      unregister(name, part) {
        // A part that an x-if swaps in can register before the one it replaces unregisters.
        if (parts[name] === part) parts[name] = undefined;
      },
    };
    el.classList.add('hidden', 'fixed', 'inset-0', 'z-50', 'bg-black/50', 'transition-opacity', 'motion-reduce:transition-none', 'duration-200', 'ease-out', 'opacity-0');
    el.setAttribute('tabindex', '-1');
    el.setAttribute('data-slot', 'sheet-overlay');

    // Tab and Shift+Tab cycle within the sheet rather than walking out into the
    // page behind it, which is inert to the eye but not to the keyboard. The
    // panel takes focus when nothing in it is focusable.
    const trap = focusTrap(el, () => parts.sheet ?? el);

    const getIsOpen = evaluateLater(expression);

    effect(() => {
      getIsOpen((isOpen) => {
        el._h_sheet_overlay.state.open = !!isOpen;
      });
    });

    // The page behind it must not scroll.
    const scroll = scrollLock();

    // Guarded on the live state, not a class snapshot, so a late transitionend
    // from an abandoned close cannot hide an overlay reopened mid-fade.
    const closer = transitionClose(el, () => {
      if (!el._h_sheet_overlay.state.open) {
        el.classList.add('hidden');
        // Released once the fade is over rather than when the close starts,
        // so a scrollbar that takes room does not come back and reflow the
        // page under a sheet still sliding out.
        scroll.release();
      }
    });

    effect(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        if (el._h_sheet_overlay.state.open) {
          closer.cancel();
          trap.trap();
          scroll.hold();
          el.classList.remove('hidden', 'opacity-0', 'pointer-events-none');
        } else {
          trap.release();
          el.classList.add('hidden', 'opacity-0');
          scroll.release();
        }
      } else if (el._h_sheet_overlay.state.open) {
        closer.cancel();
        trap.trap();
        scroll.hold();
        el.classList.remove('hidden', 'pointer-events-none');
        el.offsetHeight;
        el.classList.remove('opacity-0');
      } else {
        trap.release();
        // pointer-events-none from the first frame of the fade, so the
        // invisible overlay stops swallowing clicks aimed at the page.
        el.classList.add('opacity-0', 'pointer-events-none');
        closer.schedule();
      }
      if (el._h_sheet_overlay.state.open) {
        // The panel shows itself from an effect of its own that runs after this
        // one in the same flush, and a hidden control is not focusable, so focus
        // moves in once the flush is over. Guarded on the live state, since a
        // close can land in between.
        queueMicrotask(() => {
          if (!el._h_sheet_overlay.state.open) return;
          // A sheet often holds a sidebar and nothing else, as a navigation
          // drawer. Its items are what the user came for, so unless a control
          // is marked with autofocus, focus goes to the item marked current,
          // or else to the first control of the sidebar in document order, link
          // or button alike, rather than to a button ranked above the links.
          trap.enter(() => {
            const items = parts.sidebar ? getFocusTargets(parts.sidebar) : [];
            return items.find((control) => control.matches('[aria-current]:not([aria-current="false"])')) ?? items[0];
          });
        });
      }
    });

    // A press that starts inside the sheet and is released over the overlay, as
    // when a text selection is dragged past the sheet's edge, is a click on the
    // overlay to Chromium and derivates, so the sheet closes only when the press started on
    // the overlay too.
    let pressed;
    const onPointerDown = (event) => {
      pressed = event.target;
    };

    const onClick = (event) => {
      const startedInside = pressed && pressed !== el;
      pressed = undefined;
      if (!startedInside && event.target.getAttribute('data-slot') === 'sheet-overlay') {
        evaluate(`${expression} = false`);
      }
    };

    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('click', onClick);
    cleanup(() => {
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('click', onClick);
      trap.dispose();
      closer.dispose();
      scroll.release();
    });
  });

  Alpine.directive('h-sheet', (el, { original }, { effect, cleanup }) => {
    const overlay = findAncestorState(Alpine, el, '_h_sheet_overlay');
    if (!overlay) {
      throw new Error(`${original} must be placed inside a sheet overlay`);
    }
    el.classList.add('hidden', 'bg-background', '[--fade-color:var(--background)]', 'fixed', 'shadow-lg', 'outline-none', 'transform', 'transition-all', 'motion-reduce:transition-none', 'duration-200', 'ease-out');
    if (!el.hasAttribute('role')) el.setAttribute('role', 'dialog');
    // Always modal. The overlay scrims the page, holds focus and holds the scroll, so assistive technology must treat the page behind as inert too.
    el.setAttribute('aria-modal', 'true');
    // So the sheet can take focus itself when it has nothing focusable inside.
    el.setAttribute('tabindex', '-1');
    el.setAttribute('data-slot', 'sheet');

    const customWidth = classListStartsWith(el.classList, 'max-w-');

    let lastSide;

    const getTranslateClass = (side) => {
      switch (side) {
        case 'top':
          return '-translate-y-full';
        case 'right':
          return 'translate-x-full';
        case 'left':
          return '-translate-x-full';
        default:
          return 'translate-y-full';
      }
    };

    const getSideClasses = (side) => {
      switch (side) {
        case 'top':
          return ['inset-x-0', 'top-0', 'h-auto'];
        case 'right':
          return ['inset-y-0', 'right-0', 'h-full', 'w-auto', ...(customWidth ? [] : ['sm:max-w-sm'])];
        case 'left':
          return ['inset-y-0', 'left-0', 'h-full', 'w-auto', ...(customWidth ? [] : ['sm:max-w-sm'])];
        default:
          return ['inset-x-0', 'bottom-0', 'h-auto'];
      }
    };

    const setSide = (side) => {
      el.classList.remove(...getSideClasses(lastSide));
      el.classList.add(...getSideClasses(side));
      el.classList.replace(getTranslateClass(lastSide), getTranslateClass(side));
      lastSide = side;
    };

    const observer = new MutationObserver(() => {
      setSide(el.getAttribute('data-align'));
    });

    setSide(el.getAttribute('data-align'));
    el.classList.add(getTranslateClass(lastSide));

    // Guarded on the live state, not a class snapshot, so a late transitionend
    // from an abandoned close cannot hide a sheet reopened mid-slide.
    const closer = transitionClose(el, () => {
      if (!overlay._h_sheet_overlay.state.open) {
        el.classList.add('hidden');
      }
    });

    effect(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        if (overlay._h_sheet_overlay.state.open) {
          closer.cancel();
          el.classList.remove('hidden', getTranslateClass(lastSide), 'pointer-events-none');
        } else {
          el.classList.add('hidden', getTranslateClass(lastSide));
        }
      } else if (overlay._h_sheet_overlay.state.open) {
        closer.cancel();
        el.classList.remove('hidden', 'pointer-events-none');
        el.offsetHeight;
        el.classList.remove(getTranslateClass(lastSide));
      } else {
        // pointer-events-none from the first frame of the slide, so the
        // departing sheet stops swallowing clicks aimed at the page.
        el.classList.add(getTranslateClass(lastSide), 'pointer-events-none');
        closer.schedule();
      }
    });

    observer.observe(el, { attributes: true, attributeFilter: ['data-align'] });

    overlay._h_sheet_overlay.register('sheet', el);

    cleanup(() => {
      observer.disconnect();
      closer.dispose();
      overlay._h_sheet_overlay.unregister('sheet', el);
    });
  });
}
