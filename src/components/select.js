import { autoUpdate, flip, offset, shift, size } from '@floating-ui/dom';
import { findAncestorState } from '../common/ancestor';
import { rejectContentDirectives } from '../common/content';
import { isDisabled } from '../common/disabled';
import { activeElement } from '../common/focus-trap';
import { followId } from '../common/follow-id';
import { findModelAttribute } from '../common/model';
import { computePanelPosition } from '../common/panel-position';
import { invalidInputClasses, userInvalidInputClasses } from '../common/shared-classes';
import { followName, handFocus } from '../common/stand-in';
import { transitionClose } from '../common/transition-close';
import { addDismiss, removeDismiss } from '../utils/dismiss';
import uuidv4 from '../utils/uuid';
import { Check, ChevronDown, Search, createSvg } from './../common/icons';
import { sizeObserver } from './../common/input-size';
import { getFirstChar, isPrintableCharacter } from './../common/typeahead';
const FilterType = Object.freeze({
  'starts-with': 0,
  contains: 1,
  'contains-each': 2,
  none: 3,
});

// refreshLabel walks every option of the select. Calling it from each
// option's label effect made mounting n options cost n * n listener calls,
// and, because the walk reads the model inside that effect, subscribed every
// option to the value, so each value change re-ran all n effects and walked
// the n listeners again from each. One refresh per select per microtask,
// outside any effect, keeps both linear. The pending set is deliberately not
// reactive: an effect reading a reactive flag it also writes re-runs forever.
const refreshPending = new WeakSet();
function scheduleLabelRefresh(select) {
  if (refreshPending.has(select)) return;
  refreshPending.add(select);
  queueMicrotask(() => {
    refreshPending.delete(select);
    select._h_select.refreshLabel();
  });
}

export default function (Alpine) {
  Alpine.directive('h-select', (el, { modifiers }, { Alpine, cleanup }) => {
    el._h_select = Alpine.reactive({
      labelId: undefined,
      ariaLabelledby: undefined,
      ariaLabel: undefined,
      trigger: undefined,
      controls: `hsc${uuidv4()}`,
      list: undefined,
      actions: [],
      sealContent: undefined,
      expanded: false,
      multiple: false,
      label: [],
      refreshLabel: undefined,
      listeners: [],
      search: '',
      focusSearch: undefined,
      filterType: FilterType['starts-with'],
      includeDesc: false,
    });
    el._h_model = {
      set: undefined,
      get: undefined,
    };
    el.classList.add('cursor-pointer', 'outline-none', 'transition-[color,box-shadow]', 'motion-reduce:transition-none', 'duration-200', 'w-full', 'has-[input:disabled]:pointer-events-none', 'has-[input:disabled]:opacity-disabled');
    if (modifiers.includes('table')) {
      el.classList.add(
        'h-10',
        'flex',
        'focus-visible:inset-ring-ring/50',
        'focus-visible:inset-ring-[calc(var(--spacing)*0.75)]',
        '[&>[data-slot="select-input"]]:hover:bg-table-hover',
        '[&>[data-slot="select-input"]]:hover:text-table-hover-foreground',
        '[&>[data-slot="select-input"]]:active:bg-table-active!',
        '[&>[data-slot="select-input"]]:active:text-table-active-foreground!'
      );
      el.setAttribute('data-slot', 'cell-input-select');
    } else {
      el.classList.add(
        'border-input',
        'has-focus-visible:border-ring',
        'has-focus-visible:ring-[calc(var(--spacing)*0.75)]',
        'has-focus-visible:ring-ring/50',
        ...invalidInputClasses,
        ...userInvalidInputClasses,
        'has-[>[data-slot=select-input][aria-invalid=true]]:border-negative',
        'has-[>[data-slot=select-input][aria-invalid=true]]:ring-negative/20',
        'dark:has-[>[data-slot=select-input][aria-invalid=true]]:ring-negative/40',
        '[&>[data-slot="select-input"]]:hover:bg-secondary-hover',
        '[&>[data-slot="select-input"]]:hover:text-secondary-foreground',
        '[&>[data-slot="select-input"]]:active:bg-secondary-active',
        '[&>[data-slot="select-input"]]:active:text-secondary-foreground',
        '[&>[data-slot="select-input"]]:rounded-control',
        'rounded-control',
        'border',
        'bg-input-inner',
        'text-sm',
        'whitespace-nowrap',
        'shadow-input'
      );
      el.setAttribute('data-slot', 'select');

      const observer = sizeObserver(el);

      cleanup(() => {
        observer.disconnect();
      });
    }
  });

  Alpine.directive('h-select-input', (el, { original }, { effect, cleanup, Alpine }) => {
    if (el.tagName !== 'INPUT') {
      throw new Error(`${original} must be an input of type "text"`);
    }

    const select = findAncestorState(Alpine, el, '_h_select');

    if (!select) {
      throw new Error(`${original} must be inside a select element`);
    } else if (Object.prototype.hasOwnProperty.call(el, '_x_model')) {
      // Alpine applies x-model.number to the events it listens for, never to a
      // value written through _x_model.set, so the select applies it itself,
      // with Alpine's own conversion - a value that reads as a number becomes
      // that number, an empty one null, anything else stays a string.
      const number = findModelAttribute(Alpine, el)?.name.split('.').includes('number');
      const parse = (value) => {
        if (!number) return value;
        const parsed = value ? parseFloat(value) : null;
        return Number.isNaN(parsed) ? value : parsed;
      };
      // data-value is always a string, so a model holding a number is matched by its string form, just like a native select.
      select._h_model.set = (value) => {
        if (select._h_select.multiple) {
          const vIndex = el._x_model.get().findIndex((item) => String(item) === value);
          if (vIndex > -1) {
            const newArr = el._x_model.get();
            newArr.splice(vIndex, 1);
            el._x_model.set(newArr);
          } else {
            const arr = el._x_model.get();
            arr.push(parse(value));
            el._x_model.set(arr);
          }
        } else if (String(el._x_model.get()) !== value) {
          el._x_model.set(parse(value));
        } else {
          el._x_model.set(parse(''));
        }
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };
      select._h_model.get = el._x_model.get;
    } else {
      select._h_model.set = (value) => {
        el.value = value;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };
      select._h_model.get = () => el.value;
    }

    // The input stays validatable but invisible. "display:none" would stop the
    // browser from focusing it on a failed submit. It is out of the tab order
    // and the accessibility tree because the trigger stands in for it.
    // It also stays in normal flow: an absolutely positioned box inside the
    // unpositioned select is placed against the page, where it escapes a
    // scrolling ancestor and stretches the document, and positioning the select
    // itself would re-anchor the popover into that scrolling ancestor. One pixel
    // rather than zero so the browser still anchors its validation bubble to it,
    // and the negative bottom and end margins cancel that pixel in both the
    // block wrapper and the flex table wrapper.
    el.classList.add('block', 'p-0', 'border-0', 'opacity-0', 'pointer-events-none');
    Object.assign(el.style, { width: '1px', height: '1px', marginBottom: '-1px', marginInlineEnd: '-1px' });
    el.setAttribute('data-slot', 'select-native-input');
    el.setAttribute('type', 'text');
    el.setAttribute('tabindex', '-1');
    el.setAttribute('aria-hidden', 'true');

    const fakeTrigger = document.createElement('button');
    const displayValue = document.createElement('span');
    displayValue.classList.add('text-left', 'truncate', 'w-full');
    fakeTrigger.appendChild(displayValue);
    fakeTrigger.setAttribute('type', 'button');
    fakeTrigger.classList.add('flex', 'items-center', 'justify-between', 'gap-2', 'outline-none', 'pl-3', 'pr-2', 'size-full', 'text-base', 'md:text-sm', '[&[aria-expanded=true]>svg]:rotate-180');
    select._h_select.trigger = fakeTrigger;

    // The trigger stands in for the input in the accessibility tree, so what the
    // user writes on the hidden input has to be applied to the trigger instead.
    // A label whose `for` points at the input, or the label of the field, is only the
    // fallback, since an explicit aria-labelledby or aria-label says more about what the user meant.
    function applyLabel() {
      const ariaLabel = el.getAttribute('aria-label');
      const labelledby = el.getAttribute('aria-labelledby') || (ariaLabel ? undefined : select._h_select.labelId);
      select._h_select.ariaLabelledby = labelledby;
      select._h_select.ariaLabel = ariaLabel;
      if (labelledby) fakeTrigger.setAttribute('aria-labelledby', labelledby);
      else fakeTrigger.removeAttribute('aria-labelledby');
      if (ariaLabel) fakeTrigger.setAttribute('aria-label', ariaLabel);
      else fakeTrigger.removeAttribute('aria-label');
    }

    // The input keeps its own id for the user to use, so the trigger gets a
    // separate one. It is what a "<label for>" or a programmatic click can target.
    function applyId() {
      const id = el.getAttribute('data-id');
      if (id) fakeTrigger.setAttribute('id', id);
      else fakeTrigger.removeAttribute('id');
    }

    // aria-invalid mirroring. The input is not announced, so the trigger carries
    // it. An explicit aria-invalid on the input is owned by the consumer and wins
    // over tracked native validity.
    let nativeInvalid = false;
    function renderInvalid() {
      const explicit = el.getAttribute('aria-invalid');
      const invalid = explicit != null ? explicit : nativeInvalid ? 'true' : null;
      if (invalid == null) fakeTrigger.removeAttribute('aria-invalid');
      else fakeTrigger.setAttribute('aria-invalid', invalid);
    }

    // :user-invalid never follows a value set by script, which is how the select
    // writes its input, so the select keeps its own interaction state. It is set
    // once the list has been opened and closed or a submit was attempted, and
    // cleared by a form reset, like the browser's own.
    let interacted = false;
    function syncValidity() {
      if (el.validity.valid) nativeInvalid = false;
      else if (interacted || el.closest('[data-validate=immediate]')) nativeInvalid = true;
      renderInvalid();
    }

    // The invalid event also fires for checkValidity() and reportValidity(),
    // which must not show an error. Only a submit attempt leaves the input
    // :user-invalid, so that is checked once the event has been handled. The
    // validity is read again then, since a model update can land in between.
    const onInvalid = () => {
      setTimeout(() => {
        if (el.matches(':user-invalid')) interacted = true;
        syncValidity();
      });
    };

    el.addEventListener('invalid', onInvalid);

    const form = el.form;
    const onReset = () => {
      interacted = false;
      nativeInvalid = false;
      renderInvalid();
    };

    form?.addEventListener('reset', onReset);

    // A natively disabled button is unreachable and announced as disabled, which
    // is what disabling the input asks for. It also refuses clicks, so nothing
    // else has to guard against activating a disabled select.
    function applyState() {
      fakeTrigger.disabled = el.disabled;
      if (el.required) fakeTrigger.setAttribute('aria-required', 'true');
      else fakeTrigger.removeAttribute('aria-required');
      renderInvalid();
    }

    applyLabel();
    applyId();
    applyState();

    // A label whose `for` points at the input names the trigger, and without one the label of the
    // field around it does. The description and the error of that field are linked to the trigger.
    const unfollowName = followName(Alpine, el, el, {
      targets: () => [fakeTrigger],
      named(ids) {
        select._h_select.labelId = ids;
        applyLabel();
      },
    });
    const releaseFocus = handFocus(el, () => fakeTrigger);

    function getPlaceholder() {
      if (!select._h_select.label.length) {
        const value = el.getAttribute('placeholder');
        if (value) {
          displayValue.innerText = value;
          displayValue.classList.add('text-muted-foreground');
        } else {
          displayValue.innerText = '';
          displayValue.classList.remove('text-muted-foreground');
        }
      }
    }

    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === 'placeholder') getPlaceholder();
        else if (mutation.attributeName === 'data-id') applyId();
        else if (mutation.attributeName === 'aria-label' || mutation.attributeName === 'aria-labelledby') applyLabel();
        else applyState();
      });
    });

    observer.observe(el, { attributes: true, attributeFilter: ['placeholder', 'aria-label', 'aria-labelledby', 'data-id', 'disabled', 'aria-invalid', 'required'] });

    effect(() => {
      if (select._h_select.label.length === 1) {
        displayValue.innerText = select._h_select.label[0];
        displayValue.classList.remove('text-muted-foreground');
      } else if (select._h_select.label.length > 1) {
        displayValue.innerText = select._h_select.label.join(', ');
        displayValue.classList.remove('text-muted-foreground');
      } else {
        getPlaceholder();
      }
    });

    fakeTrigger.setAttribute('data-slot', 'select-input');
    effect(() => fakeTrigger.setAttribute('aria-controls', select._h_select.controls));
    fakeTrigger.setAttribute('aria-haspopup', 'listbox');
    fakeTrigger.setAttribute('role', 'combobox');

    // Every way of closing the list ends here, so closing it is the select's
    // "edited and left", the point from which a failed constraint shows.
    let wasExpanded = false;
    effect(() => {
      const expanded = select._h_select.expanded;
      fakeTrigger.setAttribute('aria-expanded', expanded);
      if (wasExpanded && !expanded) {
        interacted = true;
        syncValidity();
      }
      wasExpanded = expanded;
    });

    const close = (focusSelect = false) => {
      select._h_select.expanded = false;
      removeDismiss(el, 'click', onDismiss);
      if (focusSelect) fakeTrigger.focus();
    };

    // A click inside the select, such as a pick, hands focus back to the trigger.
    // A click anywhere else has already moved focus to what the user clicked, and it has to stay there.
    // We read the path rather than the target, which is the host element for a select inside a shadow tree.
    const onDismiss = (event) => close(event.composedPath().includes(select));

    // An option the search has filtered out is not on screen, so the keyboard
    // passes over it. A disabled one is on screen and stays reachable, since
    // aria-disabled announces it as unavailable rather than hiding it, and
    // onActivate is what refuses to act on it. Read per keypress, so options
    // added or filtered while the list is open are picked up, and so is a list
    // that replaced the one the select started with.
    function getFocusableOptions() {
      const list = select._h_select.list;
      if (!list) return [];
      return Array.from(list.querySelectorAll('[role=option]')).filter((option) => !option.classList.contains('hidden'));
    }

    // A custom action is the last stop of the arrow order, after the options.
    // A natively disabled button cannot take focus and a hidden one is off screen, so neither may swallow a keypress.
    function getActions() {
      return select._h_select.actions.filter((action) => !action.disabled && (action.checkVisibility?.() ?? true));
    }

    // Options find "the current one" through the roving tabindex, so the stop
    // has to be moved explicitly rather than just followed by focus.
    // It can sit on the custom action too, which lives outside the list.
    // An option the search hides gives its stop up itself, and an action can
    // hold it while it is disabled, so every action is asked.
    function clearTabStop() {
      const current = [...getFocusableOptions(), ...select._h_select.actions].find((stop) => stop.getAttribute('tabindex') === '0');
      if (current) current.setAttribute('tabindex', '-1');
    }

    function moveFocus(target) {
      if (!target) return;
      clearTabStop();
      target.setAttribute('tabindex', '0');
      target.focus();
    }

    function findMatching(str, candidates) {
      for (const option of candidates) {
        if (getFirstChar(option.textContent).startsWith(str.toLowerCase())) {
          moveFocus(option);
          return true;
        }
      }
      return false;
    }

    const onKeyDown = (event) => {
      // Enter and Space on the trigger are the trigger's own toggle (onPress).
      // The Enter that opens the list must not go on to close it again here, and a Space that closed it here would be undone by that toggle, which runs a task later.
      if (!select._h_select.expanded || (event.target === fakeTrigger && (event.key === 'Enter' || event.key === ' '))) return;
      switch (event.key) {
        case 'Down':
        case 'ArrowDown': {
          event.preventDefault();
          const stops = [...getFocusableOptions(), ...getActions()];
          if (!stops.length) break;
          const current = stops.findIndex((stop) => stop.getAttribute('tabindex') === '0');
          moveFocus(current === -1 ? stops[0] : stops[(current + 1) % stops.length]);
          break;
        }
        case 'Up':
        case 'ArrowUp': {
          event.preventDefault();
          const stops = [...getFocusableOptions(), ...getActions()];
          if (!stops.length) break;
          const current = stops.findIndex((stop) => stop.getAttribute('tabindex') === '0');
          moveFocus(current === -1 ? stops[stops.length - 1] : stops[(current - 1 + stops.length) % stops.length]);
          break;
        }
        case 'Home':
        case 'PageUp':
          event.preventDefault();
          moveFocus(getFocusableOptions()[0]);
          break;
        case 'End':
        case 'PageDown': {
          event.preventDefault();
          const options = getFocusableOptions();
          moveFocus(options[options.length - 1]);
          break;
        }
        case ' ':
        case 'Enter':
          event.preventDefault();
          // Activating a disabled option is a complete no-op, so the list does
          // not even close. onActivate has already refused to select it.
          if (isDisabled(event.target.closest('[role=option]'))) break;
          if (!select._h_select.multiple) {
            close(true);
          }
          break;
        case 'Escape':
          event.stopPropagation();
          event.preventDefault();
          close(true);
          break;
        case 'Tab':
          // The trigger comes after the popup in the DOM, and the popup stays rendered while it fades out.
          // Left alone, Tab from an option would land on the trigger, and Shift+Tab from the trigger on the search field or the current option of a popup that is about to disappear.
          // The popup stops taking focus and the trigger takes it, both before the browser moves focus, and its own Tab goes from the trigger to the control after or before the select.
          select._h_select.sealContent?.();
          close(true);
          break;
        case 'Control':
        case 'Shift':
        case 'Alt':
        case 'Meta':
          break;
        default:
          if (select._h_select.focusSearch) {
            clearTabStop();
            select._h_select.focusSearch();
          } else if (isPrintableCharacter(event.key)) {
            // Search from after the current option first, so repeating a letter
            // cycles through the matches instead of sticking on the first.
            const options = getFocusableOptions();
            const current = options.findIndex((option) => option.getAttribute('tabindex') === '0');
            if (!findMatching(event.key, options.slice(current + 1))) {
              findMatching(event.key, options);
            }
          }
      }
    };

    const onClick = () => {
      select._h_select.expanded = !select._h_select.expanded;
      Alpine.nextTick(() => {
        if (select._h_select.expanded) {
          addDismiss(el, 'click', onDismiss);
        } else {
          removeDismiss(el, 'click', onDismiss);
        }
      });
    };

    const onPress = (event) => {
      if (event.key === 'Escape' && select._h_select.expanded) {
        event.stopPropagation();
        event.preventDefault();
        close(true);
      } else if (event.key === 'Enter') {
        event.preventDefault();
        onClick();
      } else if (event.key === ' ') {
        event.preventDefault();
        setTimeout(() => onClick(), 0);
      }
    };

    fakeTrigger.addEventListener('keydown', onPress);
    fakeTrigger.addEventListener('click', onClick);
    // Listens for the select's whole lifecycle and acts only while the list is open.
    // A listener added on open would be attached in Alpine.nextTick, a setTimeout that runs a task after the list opened, when focus may already be in its search field.
    // A key pressed in between would be lost.
    el.parentElement.addEventListener('keydown', onKeyDown);

    const chevronDown = createSvg({
      icon: ChevronDown,
      classes: 'opacity-70 text-inherit size-4 shrink-0 pointer-events-none transition-transform motion-reduce:transition-none duration-200',
      attrs: {
        'aria-hidden': true,
        role: 'presentation',
      },
    });

    el.parentElement.appendChild(fakeTrigger);
    fakeTrigger.appendChild(chevronDown);

    const onInputChange = () => {
      select._h_select.label.length = 0;
      for (let i = 0; i < select._h_select.listeners.length; i++) {
        const label = select._h_select.listeners[i](select._h_model.get());
        if (label) {
          select._h_select.label.push(label);
        }
      }
      // After the labels, so a consumer change handler calling setCustomValidity
      // on the input has already run.
      syncValidity();
    };

    select._h_select.refreshLabel = onInputChange;

    el.addEventListener('change', onInputChange);

    // Programmatic writes to the bound property (a dialog swapping its record)
    // never dispatch a change event, so the model itself is what has to be
    // watched. The mode follows the model's type, so a property that only
    // becomes an array after init still gets a multiple select.
    if (Object.prototype.hasOwnProperty.call(el, '_x_model')) {
      effect(() => {
        select._h_select.multiple = Array.isArray(el._x_model.get());
        onInputChange();
      });
    }

    cleanup(() => {
      fakeTrigger.removeEventListener('click', onClick);
      fakeTrigger.removeEventListener('keydown', onPress);
      el.parentElement.removeEventListener('keydown', onKeyDown);
      removeDismiss(el, 'click', onDismiss);
      el.removeEventListener('change', onInputChange);
      el.removeEventListener('invalid', onInvalid);
      form?.removeEventListener('reset', onReset);
      observer.disconnect();
      unfollowName();
      releaseFocus();
    });
  });

  Alpine.directive('h-select-content', (el, { original }, { effect, cleanup, Alpine }) => {
    const select = findAncestorState(Alpine, el, '_h_select');
    if (!select) {
      throw new Error(`${original} must be inside a select element`);
    }
    el.classList.add(
      'absolute',
      'bg-popover',
      'text-popover-foreground',
      'hidden',
      'top-0',
      'left-0',
      'z-50',
      'min-w-[1rem]',
      'flex',
      'flex-col',
      'overflow-hidden',
      'rounded-md',
      'border',
      'shadow-md',
      'transition-[opacity,scale]',
      'motion-reduce:transition-none',
      'duration-100',
      'ease-out',
      'opacity-0',
      'scale-95'
    );
    el.setAttribute('data-slot', 'select-content');

    if (!select._h_select.trigger) {
      throw new Error(`${original}: trigger not found`);
    }

    // The popup stays rendered while it fades out, with its search field and its current option still tab stops.
    // Tab closes the list, so the select calls this before the browser moves focus, and the popup cannot catch it on its way out.
    const seal = () => el.setAttribute('inert', '');
    select._h_select.sealContent = seal;

    let autoUpdateCleanup;

    function updatePosition() {
      computePanelPosition(select._h_select.trigger, el, {
        placement: el.getAttribute('data-align') || 'bottom-start',
        middleware: [
          offset(4),
          flip(),
          shift({ padding: 4 }),
          size({
            apply({ availableWidth, availableHeight, rects, elements }) {
              const maxWidth = Math.max(0, availableWidth - 4);
              Object.assign(elements.floating.style, {
                // At least as wide as the field, where that much is in view.
                minWidth: `${Math.min(rects.reference.width, maxWidth)}px`,
                maxWidth: `${maxWidth}px`,
                maxHeight: `${Math.max(0, availableHeight - 4)}px`,
              });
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
    // from an abandoned close cannot hide a popup reopened mid-fade.
    const closer = transitionClose(el, () => {
      if (!select._h_select.expanded) {
        el.classList.add('hidden');
        Object.assign(el.style, {
          left: '0px',
          top: '0px',
        });
      }
    });

    effect(() => {
      if (select._h_select.expanded) {
        closer.cancel();
        el.classList.remove('hidden', 'pointer-events-none');
        el.removeAttribute('inert');
        autoUpdateCleanup = autoUpdate(select._h_select.trigger, el, updatePosition);
      } else {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          el.classList.add('hidden', 'scale-95', 'opacity-0');
          Object.assign(el.style, {
            left: '0px',
            top: '0px',
          });
        } else {
          // pointer-events-none from the first frame of the fade, so the
          // invisible popup stops swallowing clicks aimed at the page.
          el.classList.add('scale-95', 'opacity-0', 'pointer-events-none');
          closer.schedule();
        }
        if (autoUpdateCleanup) autoUpdateCleanup();
      }
    });

    cleanup(() => {
      closer.dispose();
      if (select._h_select.sealContent === seal) select._h_select.sealContent = undefined;
    });
  });

  Alpine.directive('h-select-list', (el, { original }, { effect, cleanup, Alpine }) => {
    const select = findAncestorState(Alpine, el, '_h_select');
    if (!select) {
      throw new Error(`${original} must be inside a select element`);
    }

    // A hairline above a custom action, full-bleed like the search row's.
    // It is keyed on the action following the list, so it goes with the action.
    el.classList.add('p-1', 'min-h-0', 'overflow-x-hidden', 'overflow-y-auto', '[&:has(~[data-slot=select-action])]:border-b');
    el.setAttribute('data-slot', 'select-list');
    el.setAttribute('role', 'listbox');
    cleanup(followId(el, select._h_select.controls, (id) => (select._h_select.controls = id)));
    el.setAttribute('tabindex', '-1');

    // The select reaches its list through this registration, whatever its id.
    select._h_select.list = el;
    cleanup(() => {
      if (select._h_select.list === el) select._h_select.list = undefined;
    });

    // The listbox carries the same name as the trigger, so it has to be left
    // nameless when there is none. Writing the missing value would point
    // aria-labelledby at an id that does not exist.
    effect(() => {
      const { ariaLabelledby, ariaLabel } = select._h_select;
      if (ariaLabelledby) el.setAttribute('aria-labelledby', ariaLabelledby);
      else el.removeAttribute('aria-labelledby');
      if (!ariaLabelledby && ariaLabel) el.setAttribute('aria-label', ariaLabel);
      else el.removeAttribute('aria-label');
    });

    effect(() => {
      if (select._h_select.multiple) el.setAttribute('aria-multiselectable', 'true');
      else el.removeAttribute('aria-multiselectable');
    });
  });

  Alpine.directive('h-select-search', (el, { original }, { effect, cleanup, Alpine }) => {
    const select = findAncestorState(Alpine, el, '_h_select');
    if (!select) {
      throw new Error(`${original} must be inside an h-select element`);
    } else {
      select._h_select.filterType = FilterType[el.getAttribute('data-filter')] ?? FilterType['starts-with'];
      select._h_select.includeDesc = el.getAttribute('data-include-desc') === 'true';
    }
    // The row supplies its own inset now that the popup has no padding, so the
    // icon lines up with the option labels one level down.
    el.classList.add('flex', 'items-center', 'gap-2', 'border-b', 'py-1.5', 'px-3');
    el.setAttribute('data-slot', 'select-search');
    const searchIcon = createSvg({ icon: Search, classes: 'size-4 shrink-0 opacity-50', attrs: { 'aria-hidden': true, role: 'presentation' } });
    // The combobox semantics belong on the focusable input, not on the row.
    const searchInput = document.createElement('input');
    searchInput.setAttribute('type', 'text');
    searchInput.setAttribute('data-slot', 'select-search-input');
    const applySearchLabel = () => searchInput.setAttribute('aria-label', el.getAttribute('aria-label') || 'Search');
    applySearchLabel();
    searchInput.setAttribute('aria-autocomplete', select._h_select.filterType === FilterType.none ? 'both' : 'list');
    effect(() => searchInput.setAttribute('aria-controls', select._h_select.controls));
    searchInput.setAttribute('aria-haspopup', 'listbox');
    searchInput.setAttribute('role', 'combobox');
    searchInput.setAttribute('autocomplete', 'off');
    searchInput.setAttribute('autocorrect', 'off');
    searchInput.setAttribute('spellcheck', 'false');
    searchInput.classList.add('placeholder:text-muted-foreground', 'size-full', 'bg-transparent', 'text-base', 'md:text-sm', 'outline-hidden', 'disabled:cursor-not-allowed', 'disabled:opacity-disabled');
    el.appendChild(searchIcon);
    el.appendChild(searchInput);

    select._h_select.focusSearch = () => {
      searchInput.focus();
    };

    // The keys that act on the list, rather than on the text, go on to the select.
    function onActivate(event) {
      if (event.type === 'keydown' && (event.key === 'Escape' || event.key === 'Tab' || event.key === 'ArrowDown' || event.key === 'Down')) return;
      event.stopPropagation();
    }

    el.addEventListener('click', onActivate);
    el.addEventListener('keydown', onActivate);

    function onInput() {
      select._h_select.search = searchInput.value.toLowerCase();
    }

    searchInput.addEventListener('input', onInput);

    effect(() => {
      if (select._h_select.expanded) searchInput.focus({ preventScroll: true });
      searchInput.setAttribute('aria-expanded', select._h_select.expanded);
    });

    const observer = new MutationObserver(() => {
      // A bound name that changes later, on a language switch, is applied immediately.
      applySearchLabel();
      select._h_select.filterType = FilterType[el.getAttribute('data-filter')] ?? FilterType['starts-with'];
      select._h_select.includeDesc = el.getAttribute('data-include-desc') === 'true';
      searchInput.setAttribute('aria-autocomplete', select._h_select.filterType === FilterType.none ? 'both' : 'list');
    });

    observer.observe(el, { attributes: true, attributeFilter: ['data-filter', 'data-include-desc', 'aria-label'] });

    cleanup(() => {
      el.removeEventListener('click', onActivate);
      el.removeEventListener('keydown', onActivate);
      searchInput.removeEventListener('input', onInput);
      observer.disconnect();
    });
  });

  Alpine.directive('h-select-action', (el, { original }, { cleanup, Alpine }) => {
    if (el.tagName !== 'BUTTON') {
      throw new Error(`${original} must be a button`);
    }
    const select = findAncestorState(Alpine, el, '_h_select');
    if (!select) {
      throw new Error(`${original} must be inside an h-select element`);
    }
    el.classList.add(
      'focus:bg-primary',
      'focus:text-primary-foreground',
      'hover:bg-secondary-hover',
      'hover:text-secondary-foreground',
      'aria-busy:not-focus-visible:bg-transparent',
      'aria-busy:not-focus-visible:text-foreground',
      'flex',
      'm-1',
      'cursor-default',
      'items-center',
      'gap-2',
      'rounded-sm',
      'py-1.5',
      'px-2',
      'text-sm',
      'outline-hidden',
      'select-none',
      'disabled:pointer-events-none',
      'disabled:opacity-disabled',
      'svg-defaults',
      '[&>svg]:text-inherit'
    );
    el.setAttribute('data-slot', 'select-action');
    el.setAttribute('type', 'button');
    // Reached with the arrow keys like an option, never a stray tab stop.
    el.setAttribute('tabindex', '-1');

    // The select puts its actions in the arrow order through this registration.
    select._h_select.actions.push(el);

    // A click must not reach the document dismiss, and Enter or Space must
    // activate the button itself rather than close the list, so neither
    // bubbles to the root. Every other key still does.
    function onActivate(event) {
      if (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ') return;
      event.stopPropagation();
    }

    el.addEventListener('click', onActivate);
    el.addEventListener('keydown', onActivate);

    cleanup(() => {
      el.removeEventListener('click', onActivate);
      el.removeEventListener('keydown', onActivate);
      const index = select._h_select.actions.indexOf(el);
      if (index > -1) select._h_select.actions.splice(index, 1);
      // Alpine destroys a tree before removing it, so an action removed while
      // it holds focus (the last page has loaded) is still the active element
      // here. Left alone, focus would drop to the body and strand the keyboard
      // with the list open. The listbox keeps the arrow keys and Escape working.
      // Looked up through shadow roots, since document.activeElement stops at the host of a select inside one.
      if (activeElement() === el) {
        select._h_select.list?.focus();
      }
    });
  });

  Alpine.directive('h-select-group', (el, _, { effect }) => {
    el.setAttribute('data-slot', 'select-group');
    el.setAttribute('role', 'group');
    el._h_selectGroup = Alpine.reactive({
      labelledby: undefined,
    });

    // A name the user gave the group is kept.
    if (!el.hasAttribute('aria-labelledby') && !el.hasAttribute('aria-label')) {
      effect(() => {
        if (el._h_selectGroup.labelledby) {
          el.setAttribute('aria-labelledby', el._h_selectGroup.labelledby);
        }
      });
    }
  });

  Alpine.directive('h-select-label', (el, _, { cleanup }) => {
    el.classList.add('text-muted-foreground', 'px-2', 'py-1.5', 'text-xs');
    el.setAttribute('data-slot', 'select-label');

    const selectGroup = findAncestorState(Alpine, el, '_h_selectGroup');
    if (selectGroup) {
      cleanup(followId(el, `hsl${uuidv4()}`, (id) => (selectGroup._h_selectGroup.labelledby = id)));
    }
  });

  Alpine.directive('h-select-option', (el, { original, expression }, { effect, evaluateLater, cleanup }) => {
    const select = findAncestorState(Alpine, el, '_h_select');
    if (!select) {
      throw new Error(`${original} must be inside an h-select element`);
    }

    // A text bound on the option would replace its label and check mark. The label written inside is read once, so a bound label is the expression.
    rejectContentDirectives(Alpine, el, original, 'give the label as its expression');

    el.classList.add(
      'focus:bg-primary',
      'focus:text-primary-foreground',
      'hover:bg-secondary-hover',
      'hover:text-secondary-foreground',
      'flex',
      'w-full',
      'cursor-default',
      'items-center',
      'gap-2',
      'rounded-sm',
      'py-1.5',
      'px-2',
      'text-sm',
      'outline-hidden',
      'select-none',
      'aria-disabled:pointer-events-none',
      'aria-disabled:opacity-disabled',
      'aria-disabled:cursor-not-allowed',
      'svg-defaults',
      '[&>svg]:order-first',
      '[&>svg]:text-inherit',
      '[&>img]:order-first',
      '[&>img:not([class*="size-"])]:size-4',
      '[&>img]:shrink-0',
      '[&>img]:pointer-events-none'
    );
    el.setAttribute('data-slot', 'select-option');
    el.setAttribute('tabindex', '-1');

    const id = `hso${uuidv4()}`;
    el.setAttribute('role', 'option');
    el.setAttribute('aria-labelledby', id);

    // The text written inside the option, its leading icon or image left out, is the label when the expression is missing or gives null or undefined.
    const written = [...el.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE || (node.nodeType === Node.ELEMENT_NODE && node.localName !== 'svg' && node.localName !== 'img'));
    const fallback = written
      .map((node) => node.textContent)
      .join('')
      .replace(/\s+/g, ' ')
      .trim();
    written.forEach((node) => node.remove());

    const indicatorEl = document.createElement('span');
    const textCol = document.createElement('span');
    const labelEl = document.createElement('span');
    labelEl.setAttribute('id', id);
    textCol.classList.add('flex', 'flex-col');
    textCol.appendChild(labelEl);
    indicatorEl.classList.add('order-last', 'ml-auto', 'flex', 'size-3.5', 'items-center', 'justify-center', 'invisible');
    indicatorEl.setAttribute('aria-hidden', 'true');
    const check = createSvg({ icon: Check, attrs: { 'aria-hidden': true, role: 'presentation' } });
    indicatorEl.appendChild(check);

    el.appendChild(indicatorEl);
    el.appendChild(textCol);

    let descriptionEl;
    const descriptionId = `hsod${uuidv4()}`;

    function renderDescription() {
      const text = el.getAttribute('data-description');
      if (text) {
        if (!descriptionEl) {
          descriptionEl = document.createElement('span');
          descriptionEl.setAttribute('id', descriptionId);
          descriptionEl.classList.add('text-muted-foreground', 'text-xs', '[[data-slot=select-option]:focus_&]:text-primary-foreground/80');
          textCol.appendChild(descriptionEl);
          if (!el.hasAttribute('aria-describedby')) el.setAttribute('aria-describedby', descriptionId);
        }
        descriptionEl.textContent = text;
      } else if (descriptionEl) {
        if (el.getAttribute('aria-describedby') === descriptionId) el.removeAttribute('aria-describedby');
        descriptionEl.remove();
        descriptionEl = undefined;
      }
    }

    renderDescription();

    const descriptionObserver = new MutationObserver(renderDescription);
    descriptionObserver.observe(el, { attributes: true, attributeFilter: ['data-description'] });

    function getValue() {
      return el.getAttribute('data-value');
    }

    const getLabel = expression ? evaluateLater(expression) : (receive) => receive();

    // data-value is always a string, so a model holding a number is matched by its string form, like a native select.
    const matches = (item) => String(item) === getValue();

    // The value's own type decides the comparison, since an option can run
    // against a model the mode flag has not caught up with yet.
    const onModelChange = (value) => {
      return setSelectedState(Array.isArray(value) ? value.some(matches) : matches(value));
    };

    // Registered before the label effect below, so the label refresh it
    // schedules resolves this option's own selected state too.
    select._h_select.listeners.push(onModelChange);

    effect(() => {
      getLabel((label) => {
        labelEl.innerText = label ?? fallback;
        scheduleLabelRefresh(select);
      });
    });

    // A hidden option is out of the arrow order, so it cannot keep the stop.
    // Left behind it would come back when the search clears, on an option
    // nobody focused.
    function setHidden(hidden) {
      el.classList.toggle('hidden', hidden);
      if (hidden) el.setAttribute('tabindex', '-1');
    }

    effect(() => {
      if (select._h_select.search) {
        // `textContent`, since `innerText` needs a fresh layout, which the option before has just undone by hiding itself.
        const haystack = (select._h_select.includeDesc && descriptionEl ? `${labelEl.textContent} ${descriptionEl.textContent}` : labelEl.textContent).toLowerCase();
        if (select._h_select.filterType === FilterType['starts-with']) {
          // starts-with always keys off the label, since a prefix match inside the description would be surprising.
          setHidden(!labelEl.textContent.toLowerCase().startsWith(select._h_select.search));
        } else if (select._h_select.filterType === FilterType.contains) {
          setHidden(!haystack.includes(select._h_select.search));
        } else if (select._h_select.filterType === FilterType['contains-each']) {
          const terms = select._h_select.search.split(' ');
          setHidden(!terms.every((term) => haystack.includes(term)));
        } else {
          setHidden(false);
        }
      } else setHidden(false);
    });

    function setSelectedState(selected) {
      if (selected) {
        indicatorEl.classList.remove('invisible');
        el.setAttribute('aria-selected', 'true');
        return labelEl.innerText;
      }
      indicatorEl.classList.add('invisible');
      el.setAttribute('aria-selected', 'false');
      return '';
    }

    const onActivate = (event) => {
      // Read at event time so a bound aria-disabled that toggles is honoured.
      // pointer-events-none blocks the mouse but never a key press.
      if (isDisabled(el)) return;
      if ((event.type === 'keydown' && (event.key === 'Enter' || event.key === ' ')) || event.type === 'click') {
        if (select._h_select.multiple) {
          event.stopPropagation();
          // The model setter is itself the toggle for the multiple case.
          select._h_model.set(getValue());
        } else if (!matches(select._h_model.get())) {
          select._h_model.set(getValue());
        } else if (select.getAttribute('data-clearable') === 'true') {
          select._h_model.set('');
        }
      }
    };

    el.addEventListener('click', onActivate);
    el.addEventListener('keydown', onActivate);

    cleanup(() => {
      el.removeEventListener('click', onActivate);
      el.removeEventListener('keydown', onActivate);
      descriptionObserver.disconnect();
      const lIndex = select._h_select.listeners.indexOf(onModelChange);
      select._h_select.listeners.splice(lIndex, 1);
      scheduleLabelRefresh(select);
    });
  });

  Alpine.directive('h-select-separator', (el) => {
    el.classList.add('bg-border', 'pointer-events-none', '-mx-1', 'my-1', 'h-px');
    el.setAttribute('data-slot', 'select-separator');
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('role', 'none');
  });
}
