import { autoUpdate, computePosition, flip, offset, shift, size } from '@floating-ui/dom';
import { classListStartsWith } from '../common/class-list';
import { activeElement } from '../common/focus-trap';
import { followId } from '../common/follow-id';
import { followScrollTabStop } from '../common/scroll-tab-stop';
import { transitionClose } from '../common/transition-close';
import { addDismiss, removeDismiss } from '../utils/dismiss';
import uuidv4 from '../utils/uuid';
export default function (Alpine) {
  Alpine.directive('h-popover-trigger', (el, { expression, modifiers }, { effect, evaluate, evaluateLater, Alpine, cleanup }) => {
    // The trigger is fully MANUAL only when the user both binds a variable AND
    // wires their own click handler. They then drive open/close entirely through
    // that variable. In every other case the directive handles opening and
    // closing AUTOMATICALLY (toggle on trigger click, dismiss on outside click);
    // and when a variable is bound it is kept in sync two-way, so setting it
    // shows/hides the popover and an automatic open/close writes back to it.
    const onClick = Alpine.prefixed('on:click');
    const hasClickHandler = [...el.attributes].some((a) => a.name === '@click' || a.name.startsWith('@click.') || a.name === onClick || a.name.startsWith(`${onClick}.`));

    el._h_popover = Alpine.reactive({
      id: undefined,
      controls: `hpc${uuidv4()}`,
      auto: !(expression && hasClickHandler),
      expanded: expression ? evaluate(expression) : false,
      // Closes an automatic popover. Set below, and left undefined for a manual one.
      close: undefined,
      // Set by a popover with `data-innerclicks`. Tells whether a click came from inside it.
      keeps: undefined,
    });
    el.setAttribute('type', 'button');
    if (modifiers.includes('chevron')) {
      el.classList.add('[&>svg]:transition-transform', 'motion-reduce:[&>svg]:transition-none', '[&[aria-expanded=true]>svg:not(:first-child):last-child]:rotate-180');
    }

    if (!el.hasAttribute('data-slot')) el.setAttribute('data-slot', 'popover-trigger');

    // The popover names itself after the trigger, which it refers to by this id.
    cleanup(followId(el, `hp${uuidv4()}`, (id) => (el._h_popover.id = id)));
    effect(() => el.setAttribute('aria-controls', el._h_popover.controls));
    el.setAttribute('aria-haspopup', 'dialog');

    const setAttributes = () => {
      el.setAttribute('aria-expanded', el._h_popover.expanded);
    };

    // Reflect external changes to the bound variable into the popover state and
    // aria. Runs in both manual and automatic modes.
    if (expression) {
      const getExpanded = evaluateLater(expression);
      effect(() => {
        getExpanded((expanded) => {
          el._h_popover.expanded = expanded;
          setAttributes();
        });
      });
    }

    setAttributes();

    if (el._h_popover.auto) {
      // Update the state (and aria), and mirror it back to the bound variable
      // when there is one, so automatic open/close stays two-way.
      const setExpanded = (value) => {
        el._h_popover.expanded = value;
        setAttributes();
        if (expression) evaluate(`${expression} = ${value}`);
      };

      const open = () => setExpanded(true);
      const close = () => setExpanded(false);

      // The popover closes itself through this, on Escape.
      el._h_popover.close = close;

      // Any click closes the popover, except one made inside a popover that keeps its inner clicks.
      // The popover decides that from the path of the click.
      // It does not stop the click, which a calendar or a list opened inside the popover needs in order to close.
      const dismiss = (event) => {
        if (!el._h_popover.keeps?.(event)) close();
      };

      // Stopped, so the key does not also close a dialog or a sheet around the popover.
      const onKeyDown = (event) => {
        if (event.key !== 'Escape' || !el._h_popover.expanded) return;
        event.stopPropagation();
        event.preventDefault();
        close();
      };

      el.addEventListener('keydown', onKeyDown);

      // Swap the trigger-toggle and outside-dismiss listeners off the CURRENT
      // expanded state rather than off the click handlers, so the listeners
      // re-sync even when the popover is opened or closed through the bound
      // variable (for example a button elsewhere setting it to false).
      // A tick cannot be cancelled, so the one that is waiting reads this.
      let removed = false;

      effect(() => {
        const expanded = el._h_popover.expanded;
        Alpine.nextTick(() => {
          if (removed) return;
          if (expanded) {
            el.removeEventListener('click', open);
            addDismiss(el, 'click', dismiss);
          } else {
            removeDismiss(el, 'click', dismiss);
            el.addEventListener('click', open);
          }
        });
      });

      cleanup(() => {
        removed = true;
        el.removeEventListener('click', open);
        el.removeEventListener('keydown', onKeyDown);
        removeDismiss(el, 'click', dismiss);
      });
    }
  });

  Alpine.directive('h-popover', (el, { original, modifiers }, { effect, cleanup }) => {
    const popover = (() => {
      let sibling = el.previousElementSibling;
      while (sibling && !Object.prototype.hasOwnProperty.call(sibling, '_h_popover')) {
        sibling = sibling.previousElementSibling;
      }
      return sibling;
    })();

    if (!popover) {
      throw new Error(`${original} must be placed after a popover trigger element`);
    }
    el.classList.add(
      'absolute',
      'bg-popover',
      '[--badge-ring:var(--popover)]',
      '[--fade-color:var(--popover)]',
      '[--table-surface:var(--popover)]',
      'text-popover-foreground',
      'hidden',
      'top-0',
      'left-0',
      'z-50',
      'min-w-[1rem]',
      'rounded-md',
      '[&>[data-slot=toolbar]]:first-rendered:rounded-t-md',
      '[&>[data-slot=toolbar]]:last-rendered:rounded-b-md',
      'border',
      'shadow-md',
      'outline-ring/50',
      '-outline-offset-[--spacing(0.75)]',
      'focus-visible:outline-[--spacing(0.75)]',
      'transition-[opacity,scale]',
      'motion-reduce:transition-none',
      'duration-100',
      'ease-out',
      'opacity-0',
      'scale-95'
    );
    el.setAttribute('data-slot', 'popover');
    el.setAttribute('role', 'dialog');
    el.setAttribute('tabindex', '-1');
    cleanup(followId(el, popover._h_popover.controls, (id) => (popover._h_popover.controls = id)));

    // The popover is named after its trigger, unless the user named it.
    // In an effect, so a bound id on the trigger that changes is followed.
    if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) {
      effect(() => el.setAttribute('aria-labelledby', popover._h_popover.id));
    }

    const noScroll = modifiers.includes('no-scroll');
    if (!classListStartsWith(el.classList, 'overflow-')) {
      el.classList.add(noScroll ? 'overflow-hidden' : 'overflow-auto');
    }

    // Focus stays on the trigger when the popover opens, so a popover that scrolls is a tab stop of its own, right after the trigger.
    // While it is none, it keeps taking focus from a click on it.
    // A `no-scroll` popover and one with an `overflow-` class of the page's own can hold more than their box without scrolling,
    // so the computed value says whether this one scrolls.
    cleanup(
      followScrollTabStop(el, {
        focusable: true,
        when: () => {
          const style = getComputedStyle(el);
          return [style.overflowX, style.overflowY].some((value) => value === 'auto' || value === 'scroll');
        },
      })
    );

    // Tells the trigger that a click came from inside this popover, so its dismiss leaves the popover open.
    // The path is used instead of contains(), since it still holds an element the click's own handler removed.
    const keeps = (event) => event.composedPath().includes(el);

    // A click inside closes an automatic popover.
    // Focus goes back to the trigger before the click's own handlers run.
    // When a button inside the popover opens a dialog, the dialog then remembers the trigger and returns focus to it when it closes.
    const handBack = () => {
      if (popover._h_popover.auto && popover._h_popover.expanded) popover.focus();
    };

    if (el.getAttribute('data-innerclicks') === 'true') {
      popover._h_popover.keeps = keeps;
    } else {
      el.addEventListener('click', handBack, true);
    }

    // Escape closes an automatic popover, and the effect below hands focus back to the trigger.
    // A manual popover is opened and closed by the page alone.
    // A control inside that takes Escape itself, such as an open calendar or list, stops the key before it gets here.
    // Stopped here too, so the key does not also close a dialog or a sheet around the popover.
    const onKeyDown = (event) => {
      if (event.key !== 'Escape' || !popover._h_popover.auto || !popover._h_popover.expanded) return;
      event.stopPropagation();
      event.preventDefault();
      popover._h_popover.close();
    };

    el.addEventListener('keydown', onKeyDown);

    let autoUpdateCleanup;

    function updatePosition() {
      computePosition(popover, el, {
        placement: el.getAttribute('data-align') || 'bottom-start',
        middleware: [
          offset(4),
          flip(),
          shift({ padding: 4 }),
          size({
            apply({ availableWidth, availableHeight, elements }) {
              const maxW = el.getAttribute('data-max-w');
              const available = `${Math.max(0, availableWidth - 4)}px`;
              elements.floating.style.maxWidth = maxW ? `min(${available}, calc(var(--container-${maxW}) - 4px))` : available;
              // `no-scroll` lifts the height limit only, the width limit holds for every popover.
              if (!noScroll) elements.floating.style.maxHeight = `${Math.max(0, availableHeight - 4)}px`;
            },
          }),
        ],
      }).then(({ x, y }) => {
        Object.assign(el.style, {
          left: `${x}px`,
          top: `${y}px`,
        });
        el.classList.remove('scale-95', 'opacity-0');
      });
    }

    // Guarded on the live state, not a class snapshot, so a late transitionend
    // from an abandoned close cannot hide a popover reopened mid-fade.
    const closer = transitionClose(el, () => {
      if (!popover._h_popover.expanded) {
        el.classList.add('hidden');
        Object.assign(el.style, {
          left: '0px',
          top: '0px',
        });
      }
    });

    effect(() => {
      if (popover._h_popover.expanded) {
        closer.cancel();
        el.classList.remove('hidden', 'pointer-events-none');
        autoUpdateCleanup = autoUpdate(popover, el, updatePosition);
      } else {
        // Focus left inside would be lost once the popover hides.
        if (el.contains(activeElement())) popover.focus();
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          el.classList.add('hidden', 'scale-95', 'opacity-0');
          Object.assign(el.style, {
            left: '0px',
            top: '0px',
          });
        } else {
          // pointer-events-none from the first frame of the fade, so the
          // invisible popover stops swallowing clicks aimed at the page.
          el.classList.add('scale-95', 'opacity-0', 'pointer-events-none');
          closer.schedule();
        }
        if (autoUpdateCleanup) autoUpdateCleanup();
      }
    });

    cleanup(() => {
      el.removeEventListener('click', handBack, true);
      el.removeEventListener('keydown', onKeyDown);
      // Only while it is still this popover's, since an `x-if` swap can mount the new popover first.
      if (popover._h_popover.keeps === keeps) popover._h_popover.keeps = undefined;
      closer.dispose();
    });
  });
}
