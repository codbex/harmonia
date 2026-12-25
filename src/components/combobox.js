import { autoUpdate, flip, offset, shift, size } from '@floating-ui/dom';
import { isDisabled } from '../common/disabled';
import { computePanelPosition } from '../common/panel-position';
import { listboxSurfaceClasses, optionPanelClasses } from '../common/shared-classes';
import uuidv4 from '../utils/uuid';

export default function (Alpine) {
  Alpine.directive('h-combobox', (el, { expression, original }, { cleanup, evaluate }) => {
    if (!expression) {
      throw new Error(`${original} must be given the text field that drives it, for example ${original}="$refs.query"`);
    }

    el.classList.add(...optionPanelClasses);
    // The popup of a combobox is a listbox in ARIA terms, so its items are the
    // same options a listbox holds. `x-h-list` and `x-h-list-item` recognise the
    // slot (see OPTION_CONTAINERS in src/components/list.js).
    el.setAttribute('data-slot', 'combobox');
    el.setAttribute('role', 'listbox');

    // The surface of the panel. "listbox" is the look shared with `x-h-listbox`,
    // "popover" is the surface of a popover panel, "dropdown" is that surface
    // placed against the text field, and "inline" leaves the panel frameless
    // and transparent for nesting inside another component.
    const popoverSurface = ['bg-popover', '[--badge-ring:var(--popover)]', '[--fade-color:var(--popover)]', 'text-popover-foreground', 'border', 'rounded-md', 'shadow-md'];
    const variants = {
      listbox: listboxSurfaceClasses,
      popover: popoverSurface,
      dropdown: popoverSurface,
      inline: [],
    };

    // Kept out of `variants`, whose classes are all removed on every change,
    // so that a popover panel the author places with their own `absolute` and
    // `z-50` keeps them.
    const dropdownClasses = ['absolute', 'top-0', 'left-0', 'z-50', 'overflow-y-auto'];
    let dropdown = false;

    function setVariant(variant) {
      for (const [_, value] of Object.entries(variants)) {
        el.classList.remove(...value);
      }
      if (Object.prototype.hasOwnProperty.call(variants, variant)) el.classList.add(...variants[variant]);

      if ((variant === 'dropdown') !== dropdown) {
        dropdown = !dropdown;
        if (dropdown) {
          el.classList.add(...dropdownClasses);
          // Out of sight until it is first placed, see track().
          el.style.visibility = 'hidden';
        } else {
          el.classList.remove(...dropdownClasses);
          for (const property of ['left', 'top', 'width', 'max-width', 'max-height', 'visibility']) el.style.removeProperty(property);
        }
      }
      track();
    }

    // What the dropdown panel is placed against (text field, the input group framing it, etc.). Set once the field resolves.
    let anchor = null;
    let stopPlacing = null;

    function place() {
      computePanelPosition(anchor, el, {
        placement: 'bottom-start',
        middleware: [
          offset(4),
          flip(),
          shift({ padding: 4 }),
          size({
            apply({ availableWidth, availableHeight, rects, elements }) {
              if (!dropdown) return;
              // As wide as the field. Set inline, because a width class from
              // an ancestor, such as the `w-full` a field gives its children,
              // would size it against the dialog or the page instead.
              Object.assign(elements.floating.style, {
                width: `${rects.reference.width}px`,
                maxWidth: `${Math.max(0, availableWidth - 4)}px`,
                maxHeight: `${Math.max(0, availableHeight - 4)}px`,
              });
            },
          }),
        ],
      }).then(({ x, y }) => {
        // The variant may have changed while the position was computed, which
        // the size step above checks too.
        if (!dropdown) return;
        Object.assign(el.style, {
          left: `${x}px`,
          top: `${y}px`,
        });
        el.style.removeProperty('visibility');
      });
    }

    // Showing and hiding the panel stay with the author, through x-show or a
    // dialog that closes around it, so the panel is placed for as long as it
    // is shown rather than while some state of its own is open.
    function track() {
      const shown = dropdown && anchor && (el.checkVisibility?.() ?? true);
      if (shown && !stopPlacing) {
        stopPlacing = autoUpdate(anchor, el, place);
      } else if (!shown && stopPlacing) {
        stopPlacing();
        stopPlacing = null;
        // Placing starts a frame after the panel shows again, and that frame
        // would paint it where it was last placed, even if the field has moved
        // since. Hidden this way it still has its box, so it can be measured.
        // A panel that is no longer a dropdown is left as setVariant() left it.
        if (dropdown) el.style.visibility = 'hidden';
      }
    }

    // The panel's box goes to zero when it is hidden and comes back when it is
    // shown, whatever hid it. Placing the panel changes its box and watches it
    // with another observer, which inside this observer's callback the browser
    // reports as a ResizeObserver loop error, so tracking follows in the next
    // frame instead.
    let trackFrame = 0;
    let seenSize;
    const visibilityObserver = new ResizeObserver(([{ contentRect }]) => {
      const size = `${contentRect.width}x${contentRect.height}`;
      // Observing again reports the size there is, which calls for nothing.
      if (size === seenSize) return;
      seenSize = size;
      // The placement resizes the panel once more when its options changed, in
      // the same round of callbacks, which the browser reports as a loop error
      // too. So the panel is not observed again until the next frame.
      visibilityObserver.unobserve(el);
      cancelAnimationFrame(trackFrame);
      trackFrame = requestAnimationFrame(() => {
        visibilityObserver.observe(el);
        track();
      });
    });

    setVariant(el.getAttribute('data-variant') ?? 'listbox');

    const variantObserver = new MutationObserver(() => {
      setVariant(el.getAttribute('data-variant') ?? 'listbox');
    });

    variantObserver.observe(el, { attributes: true, attributeFilter: ['data-variant'] });

    // The text field. Resolved late so it can sit anywhere in the document
    // rather than having to mount before the popup.
    let control = null;

    function getOptions() {
      return [...el.querySelectorAll('[role=option]')];
    }

    function getActive() {
      return el.querySelector('[role=option][data-active="true"]');
    }

    // Marks the option the user is on instead of focusing it. Focus belongs to
    // the text field, so the option is named to assistive technology through
    // aria-activedescendant rather than reached with the keyboard.
    function setActive(target) {
      const current = getActive();
      if (current && current !== target) current.removeAttribute('data-active');
      if (!target) {
        control?.removeAttribute('aria-activedescendant');
        return;
      }
      if (!target.hasAttribute('id')) target.setAttribute('id', `cbo${uuidv4()}`);
      target.setAttribute('data-active', 'true');
      target.scrollIntoView({ block: 'nearest' });
      control?.setAttribute('aria-activedescendant', target.getAttribute('id'));
    }

    // Only the keys a text field does not need are taken, and only when there is
    // something to use them on. Typing, Home and End keep working on the text
    // the user is entering. Handled keys are stopped as well as prevented, so an
    // author's own handler on the field does not fire for them too.
    function onKeyDown(event) {
      const options = getOptions();
      if (!options.length) return;
      const index = options.indexOf(getActive());
      switch (event.key) {
        case 'Up':
        case 'ArrowUp':
          // Nothing is marked until the user asks for it, so the first press
          // enters the list from the near end. The ends wrap from there.
          setActive(index === -1 ? options[options.length - 1] : options[(index - 1 + options.length) % options.length]);
          break;
        case 'Down':
        case 'ArrowDown':
          setActive(index === -1 ? options[0] : options[(index + 1) % options.length]);
          break;
        case 'Enter': {
          const active = getActive();
          // With nothing marked the field's own Enter handler decides what to
          // do, so the event is left completely alone.
          if (!active || isDisabled(active)) return;
          // Activating through a click is what an option's own handler listens
          // for, so one handler per option serves the mouse and the keyboard.
          active.click();
          break;
        }
        default:
          return;
      }
      event.preventDefault();
      event.stopPropagation();
    }

    // The marked option only means anything while the field has focus, so it is
    // dropped once focus leaves the pair. Coming back therefore starts in the
    // same unmarked state a first visit gets, which keeps Enter answering to the
    // author's handler until the user has picked something out with the arrows.
    function onFocusOut(event) {
      // Moving between the field and its own popup stays inside the widget, such as to a button the author placed in the popup.
      const next = event.relatedTarget;
      if (next === control || el.contains(next)) return;
      setActive(null);
    }

    // Focus belongs to the text field for a pick with the mouse or by touch
    // too, as it does for one with the keyboard. Options are focusable, so a
    // click would otherwise move focus onto one, and an author's click handler
    // that hides the popup would then drop focus to the page.
    // Options only, so the popup's scrollbar and any other content keep their default.
    function onMouseDown(event) {
      if (event.target.closest('[role=option]')) event.preventDefault();
    }
    el.addEventListener('mousedown', onMouseDown);

    // Re-rendering the results drops the marked option. Leaving the mark behind
    // would point Enter and aria-activedescendant at a row that is gone. No new
    // option takes its place, since the mark is the user's to set.
    const observer = new MutationObserver(() => {
      if (!getActive()) setActive(null);
    });
    observer.observe(el, { childList: true, subtree: true });

    queueMicrotask(() => {
      control = evaluate(expression);
      if (!control) {
        throw new Error(`${original}="${expression}" did not resolve to an element`);
      }
      if (!el.hasAttribute('id')) el.setAttribute('id', `cb${uuidv4()}`);
      if (!control.hasAttribute('role')) control.setAttribute('role', 'combobox');
      if (!control.hasAttribute('aria-controls')) control.setAttribute('aria-controls', el.getAttribute('id'));
      if (!control.hasAttribute('aria-autocomplete')) control.setAttribute('aria-autocomplete', 'list');
      // Capturing, so the keys this component owns are seen before any handler
      // the author bound on the field itself.
      control.addEventListener('keydown', onKeyDown, true);
      // Both ends of the pair, since focus can leave from either one, and
      // focusout rather than blur because it bubbles up from a focused option.
      control.addEventListener('focusout', onFocusOut);
      el.addEventListener('focusout', onFocusOut);
      anchor = control.closest('[data-slot=input-group]') ?? control;
      visibilityObserver.observe(el);
      track();
    });

    cleanup(() => {
      observer.disconnect();
      variantObserver.disconnect();
      visibilityObserver.disconnect();
      cancelAnimationFrame(trackFrame);
      stopPlacing?.();
      stopPlacing = null;
      el.removeEventListener('focusout', onFocusOut);
      el.removeEventListener('mousedown', onMouseDown);
      control?.removeEventListener('keydown', onKeyDown, true);
      control?.removeEventListener('focusout', onFocusOut);
      // The field outlives this popup, so the one attribute written on it that
      // names an option has to go too. Left behind it would point at an id that
      // no longer exists, which the observer above cannot catch: it watches this
      // element's children, not this element being removed.
      setActive(null);
    });
  });
}
