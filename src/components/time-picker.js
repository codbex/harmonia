import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom';
import { findAncestorState } from '../common/ancestor';
import { activeElement, focusTrap } from '../common/focus-trap';
import { followId } from '../common/follow-id';
import { sendFormValue } from '../common/form-value';
import { releasePickerTrap } from '../common/picker-popover';
import { disabledInputClasses, invalidInputClasses, pickerCellWrapperClasses, userInvalidInputClasses } from '../common/shared-classes';
import { dayPeriods, formatTimeDisplay, getSelectedTime, isTime, localeUses12Hour, parseTimeDisplay, partsToValue24 } from '../common/time';
import { transitionClose } from '../common/transition-close';
import { addDismiss, removeDismiss } from '../utils/dismiss';
import { observeDocumentLanguage, resolveLocale } from '../utils/language';
import uuidv4 from '../utils/uuid';
import { Clock, createSvg } from './../common/icons';
import { sizeObserver } from './../common/input-size';

function scrollIntoCenter(container, element, behavior = 'instant') {
  const containerRect = container.getBoundingClientRect();
  const elementRect = element.getBoundingClientRect();

  const offset = elementRect.top - containerRect.top - container.clientHeight / 2 + element.clientHeight / 2;

  container.scrollBy({
    top: offset,
    behavior,
  });
}

export default function (Alpine) {
  Alpine.directive('h-time-picker', (el, { expression, modifiers }, { evaluateLater, cleanup, effect, Alpine }) => {
    const locale = resolveLocale();
    el._h_timepicker = Alpine.reactive({
      input: undefined,
      controls: `htpc${uuidv4()}`,
      expanded: false,
      is12Hour: localeUses12Hour(locale),
      locale,
      periods: dayPeriods(locale),
      seconds: undefined,
      focusInput: undefined,
      close(focus = false) {
        el._h_timepicker.expanded = false;
        removeDismiss(el, 'click', el._h_timepicker.close);
        if (focus && this.focusInput) {
          this.focusInput();
        }
      },
    });
    el._h_time = {
      changed: undefined,
      model: undefined,
      setDisplay: undefined,
      refresh: undefined,
      lastModelValue: '',
      parts: {
        hour: null,
        minute: null,
        second: null,
        period: null,
      },
    };

    el.classList.add(
      'cursor-pointer',
      'border-input',
      'flex',
      'items-center',
      'justify-between',
      'gap-2',
      'pl-3',
      'pr-2',
      'data-[size=sm]:pr-1',
      'text-sm',
      'whitespace-nowrap',
      'transition-[color,box-shadow]',
      'motion-reduce:transition-none',
      'duration-200',
      'outline-none',
      ...disabledInputClasses,
      'has-[input[readonly]]:bg-muted',
      'has-[input[readonly]]:cursor-default',
      'has-[input[readonly]]:text-foreground'
    );
    if (modifiers.includes('table')) {
      el.classList.add(
        ...pickerCellWrapperClasses,
        'hover:bg-table-hover',
        'hover:text-table-hover-foreground',
        'active:bg-table-active!',
        'active:text-table-active-foreground!',
        'has-[[aria-expanded=true]]:bg-transparent',
        'has-[[aria-expanded=true]]:text-foreground'
      );
      el.setAttribute('data-slot', 'cell-input-time');
    } else {
      el.classList.add(
        'w-full',
        'hover:bg-secondary-hover',
        'hover:text-secondary-foreground',
        '[&>[data-slot="time-picker-input"]]:hover:text-secondary-foreground',
        'active:bg-secondary-active',
        'active:text-secondary-foreground',
        '[&>[data-slot="time-picker-input"]]:active:text-secondary-foreground',
        'rounded-control',
        'border',
        'bg-input-inner',
        'shadow-input',
        'has-[[aria-expanded=true]]:bg-input-inner',
        'has-[[aria-expanded=true]]:text-foreground',
        'has-[input:focus-visible]:border-ring',
        'has-[input:focus-visible]:ring-[calc(var(--spacing)*0.75)]',
        'has-[input:focus-visible]:ring-ring/50',
        ...invalidInputClasses,
        ...userInvalidInputClasses
      );
      el.setAttribute('data-slot', 'time-picker');
    }
    // Right-to-left is not supported yet, so the picker keeps its left-to-right layout on such a page.
    el.setAttribute('dir', 'ltr');
    el.setAttribute('tabindex', '-1');
    el.appendChild(
      createSvg({
        icon: Clock,
        classes: 'opacity-70 text-inherit size-4 shrink-0 pointer-events-none',
        attrs: {
          'aria-hidden': true,
          role: 'presentation',
        },
      })
    );

    // The configuration's locale and clock, applied again when the page's language changes, since a configuration without `locale` takes the page's.
    let localeConfig = null;
    function applyLocale() {
      const locale = resolveLocale(localeConfig ? localeConfig['locale'] : undefined);
      // Taken again only for a new locale, since a new object re-runs every effect that reads it.
      if (locale !== el._h_timepicker.locale) {
        el._h_timepicker.locale = locale;
        el._h_timepicker.periods = dayPeriods(locale);
      }
      // An explicit `is12Hour` decides, otherwise the locale's own clock does.
      el._h_timepicker.is12Hour = localeConfig && typeof localeConfig['is12Hour'] === 'boolean' ? localeConfig['is12Hour'] : localeUses12Hour(locale);
    }

    if (expression) {
      const getConfig = evaluateLater(expression);

      effect(() => {
        getConfig((config) => {
          if (config) {
            localeConfig = config;
            // Written only when the configuration sets it.
            // Left out, the input takes it from its value, and a configuration read again must not take that back, or the value loses its seconds.
            if (config['seconds'] !== undefined) el._h_timepicker.seconds = config['seconds'];
            applyLocale();
          }
        });
      });
    }

    // A tick cannot be cancelled, so the one that is waiting reads this.
    let removed = false;

    const handler = (event) => {
      if (event.type === 'keydown' && event.key !== 'Enter') return;
      const input = el._h_timepicker.input;
      if (input && (input.readOnly || input.disabled)) return;
      // Enter on a text field also submits the form around it, and here it opens the popup.
      if (event.type === 'keydown') event.preventDefault();
      el._h_timepicker.expanded = !el._h_timepicker.expanded;
      Alpine.nextTick(() => {
        if (removed) return;
        if (el._h_timepicker.expanded) {
          addDismiss(el, 'click', el._h_timepicker.close);
        } else {
          removeDismiss(el, 'click', el._h_timepicker.close);
        }
      });
    };

    el.addEventListener('click', handler);
    el.addEventListener('keydown', handler);

    const observer = sizeObserver(el);
    const stopLanguage = observeDocumentLanguage(applyLocale);

    cleanup(() => {
      removed = true;
      observer.disconnect();
      stopLanguage();
      el.removeEventListener('click', handler);
      el.removeEventListener('keydown', handler);
      removeDismiss(el, 'click', el._h_timepicker.close);
    });
  });

  Alpine.directive('h-time-picker-input', (el, { original }, { effect, cleanup, Alpine }) => {
    if (el.tagName !== 'INPUT') {
      throw new Error(`${original} must be an input of type "text"`);
    }
    const timepicker = findAncestorState(Alpine, el, '_h_timepicker');
    if (!timepicker) {
      throw new Error(`${original} must be inside a time-picker element`);
    }
    timepicker._h_timepicker.input = el;
    timepicker._h_timepicker.focusInput = () => {
      el.focus();
    };
    timepicker._h_time.changed = () => {
      Alpine.nextTick(() => {
        el.dispatchEvent(new Event('change', { bubbles: true }));
      });
    };
    // The text the picker last wrote to the input.
    // When the input holds anything else, somebody else wrote it.
    let shown;
    const nativeValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    const updateDisplay = (value24h) => {
      // Through the native setter, past the `value` the input gets below, which is there for what somebody else writes.
      nativeValue.set.call(el, formatTimeDisplay(value24h, { is12Hour: timepicker._h_timepicker.is12Hour, seconds: timepicker._h_timepicker.seconds, periods: timepicker._h_timepicker.periods }));
      shown = el.value;
    };
    timepicker._h_time.setDisplay = updateDisplay;

    const seedParts = (rawTime) => {
      const { hour, minute, second, period } = getSelectedTime(rawTime, timepicker._h_timepicker.is12Hour, timepicker._h_timepicker.periods.h11);

      if (timepicker._h_timepicker.seconds === undefined) {
        timepicker._h_timepicker.seconds = !!second;
      }

      timepicker._h_time.parts.hour = hour;
      timepicker._h_time.parts.minute = minute;
      if (timepicker._h_timepicker.seconds) {
        timepicker._h_time.parts.second = second ?? '00';
      }
      timepicker._h_time.parts.period = period;
    };

    // The hours the clock counts and whether it has seconds, which a bound locale, `is12Hour` or `seconds` can change while the value stays.
    const clock = () => (timepicker._h_timepicker.is12Hour ? (timepicker._h_timepicker.periods.h11 ? 'h11' : 'h12') : 'h23') + (timepicker._h_timepicker.seconds ? ':s' : '');
    let lastClock = clock();

    const bound = Object.prototype.hasOwnProperty.call(el, '_x_model');
    if (bound) {
      timepicker._h_time.model = el._x_model;
    } else {
      // Without `x-model` the input is the only place the time is kept, and its value is the text shown.
      // The 24-hour value is kept here, so that text can be written again for a new clock.
      let value24h;
      timepicker._h_time.model = {
        get() {
          // A value somebody else wrote to the input, as a form reset does, is the new 24-hour value.
          // A browser that restores the fields of a page after a reload, as Firefox does, writes back
          // the text the picker showed, such as `09:33 PM`. That text is read back into its time.
          if (el.value !== shown) value24h = parseTimeDisplay(el.value, timepicker._h_timepicker.periods) ?? el.value;
          return value24h;
        },
        // The text is written by `setDisplay`, which follows every write.
        set(newValue) {
          value24h = newValue;
        },
      };
    }

    // The value last reported as not a time, so it is reported once and not on every pass.
    let reported;
    // The picker's time. A value that is not a time counts as none and is reported, an empty one is not.
    const readValue = () => {
      const value = timepicker._h_time.model.get() || '';
      if (!value || isTime(value)) {
        reported = undefined;
        return value;
      }
      if (value !== reported) console.error(`${original}: value is not a valid time - ${value}`);
      reported = value;
      return '';
    };

    const sync = () => {
      const value = readValue();
      // A model write must also re-seed the selected parts, or the popup
      // keeps the old selection and the next pick recombines with it. The
      // guard stops a pick committed through updateModel from re-entering.
      // A new clock re-seeds them too, so the popup selects the same time,
      // and so do `seconds` switched on, or it selects no second and writes no pick.
      if (value !== timepicker._h_time.lastModelValue || clock() !== lastClock) {
        timepicker._h_time.lastModelValue = value;
        if (!value) {
          timepicker._h_time.parts.hour = null;
          timepicker._h_time.parts.minute = null;
          timepicker._h_time.parts.second = null;
          timepicker._h_time.parts.period = null;
        } else {
          seedParts(value);
        }
        // After the parts, since seeding them is what takes `seconds` from a value that has them.
        lastClock = clock();
        timepicker._h_time.refresh?.();
      }
      // After the parts, for the same reason. Written first, a value with seconds
      // that arrives after load would be shown without them on a 12-hour clock.
      updateDisplay(value);
    };
    // For a picker without `x-model` too, so its input and its popup follow a bound locale, `is12Hour` or `seconds`.
    effect(sync);

    // A reset writes the input's default value over the text shown. With `x-model` there is no listener,
    // since Alpine takes the reset value into the model itself, and the text written first would become that value.
    const form = bound ? null : el.form;
    let resetTimer;
    const onReset = () => {
      clearTimeout(resetTimer);
      // The browser resets the input after the event, so the value is read a task later.
      resetTimer = setTimeout(sync);
    };
    form?.addEventListener('reset', onReset);

    // A bound `:value` that changes and a script that sets the value fire no event either.
    // The value is a property, so seeing the assignment is the only way to follow it,
    // and the input gets a `value` of its own for that, as the file upload's input does.
    // Not with `x-model`, where the model is the value and the effect above follows it.
    let queued = false;
    let removed = false;
    if (!bound) {
      Object.defineProperty(el, 'value', {
        configurable: true,
        enumerable: false,
        get() {
          return nativeValue.get.call(this);
        },
        set(value) {
          nativeValue.set.call(this, value);
          if (queued) return;
          queued = true;
          // A microtask later. Alpine writes a bound value inside its own effect,
          // which would then take the picker's clock for its own data, run again
          // on a new clock and write its old value over a time picked since.
          queueMicrotask(() => {
            queued = false;
            if (!removed) sync();
          });
        },
      });
    }

    // A form gets the time as the model holds it, not the text the input shows.
    cleanup(sendFormValue(el, () => ({ shown, value: readValue() })));
    el.classList.add(
      'appearance-none',
      'cursor-pointer',
      '[&[readonly]]:cursor-default',
      'bg-transparent',
      'text-transparent',
      'text-shadow-[0_0_0_var(--foreground)]',
      'placeholder:text-muted-foreground',
      'outline-none',
      'size-full',
      'border-0',
      'md:text-sm',
      'text-base',
      'truncate'
    );
    el.setAttribute('aria-autocomplete', 'none');
    effect(() => el.setAttribute('aria-controls', timepicker._h_timepicker.controls));
    el.setAttribute('aria-expanded', 'false');
    el.setAttribute('aria-haspopup', 'dialog');
    el.setAttribute('type', 'text');
    el.setAttribute('data-slot', 'time-picker-input');

    // In an effect, so a bound locale, `is12Hour` or `seconds` that changes is followed, as the value shown is.
    effect(() => {
      let placeholder = timepicker._h_timepicker.seconds ? '--:--:--' : '--:--';
      if (timepicker._h_timepicker.is12Hour) {
        // The day period goes on the side the locale writes it.
        placeholder = timepicker._h_timepicker.periods.first ? `-- ${placeholder}` : `${placeholder} --`;
      }
      el.setAttribute('placeholder', placeholder);
    });

    const preventInput = (event) => {
      event.preventDefault();
    };

    el.addEventListener('beforeinput', preventInput);
    el.addEventListener('paste', preventInput);

    effect(() => {
      el.setAttribute('aria-expanded', timepicker._h_timepicker.expanded);
    });

    cleanup(() => {
      el.removeEventListener('beforeinput', preventInput);
      el.removeEventListener('paste', preventInput);
      form?.removeEventListener('reset', onReset);
      clearTimeout(resetTimer);
      removed = true;
      if (!bound) delete el.value;
      if (timepicker._h_timepicker.input === el) timepicker._h_timepicker.input = undefined;
    });
  });

  Alpine.directive('h-time-picker-popup', (el, { original }, { effect, cleanup, Alpine }) => {
    const timepicker = findAncestorState(Alpine, el, '_h_timepicker');
    if (!timepicker) {
      throw new Error(`${original} must be inside a time-picker element`);
    }
    el.classList.add(
      'overflow-hidden',
      'outline-none',
      'border',
      'rounded-control',
      'absolute',
      'bg-popover',
      'text-popover-foreground',
      'flex',
      'flex-col',
      'hidden',
      'z-50',
      'shadow-md',
      'transition-[opacity,scale]',
      'motion-reduce:transition-none',
      'duration-100',
      'ease-out',
      'opacity-0',
      'scale-95'
    );
    cleanup(followId(el, timepicker._h_timepicker.controls, (id) => (timepicker._h_timepicker.controls = id)));
    el.setAttribute('tabindex', '-1');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('data-slot', 'time-picker-popup');

    const optionClasses = [
      'px-3.5',
      'py-2',
      'hover:bg-secondary-hover',
      'hover:text-secondary-foreground',
      'aria-selected:bg-primary-active',
      'aria-selected:text-primary-foreground',
      'focus:bg-secondary-hover',
      'focus:text-secondary-foreground',
      'focus:aria-selected:bg-primary-hover',
      'focus:aria-selected:text-primary-foreground',
      'text-sm',
      'text-center',
      'outline-hidden',
      'select-none',
      'aria-disabled:pointer-events-none',
      'aria-disabled:opacity-disabled',
    ];

    const updateModel = () => {
      if (timepicker._h_time.parts.hour === null || timepicker._h_time.parts.minute === null) return;
      if (timepicker._h_timepicker.is12Hour && timepicker._h_time.parts.period === null) return;
      if (timepicker._h_timepicker.seconds && timepicker._h_time.parts.second === null) return;

      const newValue = partsToValue24(timepicker._h_time.parts, { is12Hour: timepicker._h_timepicker.is12Hour, seconds: timepicker._h_timepicker.seconds });

      timepicker._h_time.lastModelValue = newValue;
      timepicker._h_time.model.set(newValue);
      timepicker._h_time.setDisplay?.(newValue);
      timepicker._h_time.changed();
    };

    const getCurrentTime = () => {
      let date = new Date();
      let hour = date.getHours();
      timepicker._h_time.parts.period = hour >= 12 ? 'pm' : 'am';
      if (timepicker._h_timepicker.is12Hour) {
        hour = timepicker._h_timepicker.periods.h11 ? date.getHours() % 12 : date.getHours() % 12 || 12;
      }
      let minute = date.getMinutes();
      timepicker._h_time.parts.hour = hour < 10 ? `0${hour}` : hour.toString();
      timepicker._h_time.parts.minute = minute < 10 ? `0${minute}` : minute.toString();
      if (timepicker._h_timepicker.seconds) {
        let second = date.getSeconds();
        timepicker._h_time.parts.second = second < 10 ? `0${second}` : second.toString();
      }
      updateModel();
      timepicker._h_timepicker.close();
    };

    // The first and last hour option shown. 1-12, 0-11 where the locale's 12-hour clock counts from 0 (ja-JP), or 0-23.
    function hourRange() {
      if (!timepicker._h_timepicker.is12Hour) return [0, 23];
      return timepicker._h_timepicker.periods.h11 ? [0, 11] : [1, 12];
    }

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        event.preventDefault();
        timepicker._h_timepicker.close(true);
      } else if (event.target.tagName === 'LI') {
        let list;
        let inHoursList = event.target.parentElement.getAttribute('data-type') === 'hours';
        if (inHoursList) {
          list = hoursList;
        } else if (event.target.parentElement.getAttribute('data-type') === 'minutes') {
          list = minutesList;
        } else if (event.target.parentElement.getAttribute('data-type') === 'seconds') {
          list = secondsList;
        } else if (event.target.parentElement.getAttribute('data-type') === 'period') {
          list = periodList;
        }
        switch (event.key) {
          case 'Up':
          case 'ArrowUp': {
            event.target.setAttribute('tabindex', '-1');
            let prevElem = event.target.previousElementSibling;
            if (prevElem === null || prevElem.classList.contains('hidden')) {
              prevElem = inHoursList ? list.children[hourRange()[1]] : list.lastChild;
            }
            prevElem.setAttribute('tabindex', '0');
            prevElem.focus();
            break;
          }
          case 'Down':
          case 'ArrowDown': {
            event.target.setAttribute('tabindex', '-1');
            let nextElem = event.target.nextElementSibling;
            if (nextElem === null || nextElem.classList.contains('hidden')) {
              nextElem = inHoursList ? list.children[hourRange()[0]] : list.firstChild;
            }
            nextElem.setAttribute('tabindex', '0');
            nextElem.focus();
            break;
          }
          case 'Home':
          case 'PageUp': {
            const firstChild = inHoursList ? list.children[hourRange()[0]] : list.firstChild;
            if (firstChild === event.target) break;
            event.target.setAttribute('tabindex', '-1');
            firstChild.setAttribute('tabindex', '0');
            firstChild.focus();
            break;
          }
          case 'End':
          case 'PageDown': {
            const lastElem = inHoursList ? list.children[hourRange()[1]] : list.lastChild;
            if (lastElem === event.target) break;
            event.target.setAttribute('tabindex', '-1');
            lastElem.setAttribute('tabindex', '0');
            lastElem.focus();
            break;
          }
          case 'Right':
          case 'ArrowRight': {
            // The next column shown, past a hidden seconds or day period column.
            let nextColumn = event.target.parentElement.nextElementSibling;
            while (nextColumn?.hidden) nextColumn = nextColumn.nextElementSibling;
            if (nextColumn) {
              const child = nextColumn.querySelector('li[tabindex="0"]');
              child.focus();
            }
            break;
          }
          case 'Left':
          case 'ArrowLeft': {
            let prevColumn = event.target.parentElement.previousElementSibling;
            while (prevColumn?.hidden) prevColumn = prevColumn.previousElementSibling;
            if (prevColumn) {
              const child = prevColumn.querySelector('li[tabindex="0"]');
              child.focus();
            }
            break;
          }
          case 'Enter':
          case ' ':
            event.target.click();
            break;
          default:
            return;
        }
        event.stopPropagation();
        event.preventDefault();
      } else if (event.key === 'Enter') {
        // The picker toggles its popup on an `Enter` that reaches it, which is meant for the input.
        // One pressed on a button in the popup presses that button, so it stops here, as a click in the popup does.
        event.stopPropagation();
      }
    }

    el.addEventListener('keydown', onKeyDown);

    function setTime(event) {
      if (event.target.tagName === 'LI') {
        if (event.target.parentElement.getAttribute('data-type') === 'hours') {
          timepicker._h_time.parts.hour = event.target.innerText;
        } else if (event.target.parentElement.getAttribute('data-type') === 'minutes') {
          timepicker._h_time.parts.minute = event.target.innerText;
        } else if (event.target.parentElement.getAttribute('data-type') === 'seconds') {
          timepicker._h_time.parts.second = event.target.innerText;
        } else if (event.target.parentElement.getAttribute('data-type') === 'period') {
          timepicker._h_time.parts.period = event.target === am ? 'am' : 'pm';
        }
        render();
        updateModel();
      }
    }

    const timeContainer = document.createElement('div');
    timeContainer.classList.add('hbox', 'max-h-[14rem]', '[&>ul]:border-r', '[&>ul]:last-rendered:border-r-0');
    if (el.firstChild) el.classList.add('border-b');
    timeContainer.setAttribute('role', 'group');
    timeContainer.addEventListener('click', setTime);
    el.appendChild(timeContainer);

    const hoursList = document.createElement('ul');
    hoursList.classList.add('flex-1', 'overflow-y-auto', '[scrollbar-width:thin]');
    hoursList.setAttribute('role', 'listbox');
    hoursList.setAttribute('tabindex', '-1');
    hoursList.setAttribute('data-type', 'hours');
    timeContainer.appendChild(hoursList);

    for (let h = 0; h < 24; h++) {
      const hour = document.createElement('li');
      hour.classList.add(...optionClasses);
      hour.setAttribute('role', 'option');
      hour.setAttribute('tabindex', '-1');
      hour.setAttribute('aria-label', h);
      hour.setAttribute('aria-selected', false);
      hour.innerText = h < 10 ? `0${h}` : h;
      hoursList.appendChild(hour);
    }

    const minutesList = document.createElement('ul');
    minutesList.classList.add('flex-1', 'overflow-y-auto', '[scrollbar-width:thin]');
    minutesList.setAttribute('role', 'listbox');
    minutesList.setAttribute('tabindex', '-1');
    minutesList.setAttribute('data-type', 'minutes');
    timeContainer.appendChild(minutesList);

    for (let m = 0; m < 60; m++) {
      const minute = document.createElement('li');
      minute.classList.add(...optionClasses);
      minute.setAttribute('role', 'option');
      minute.setAttribute('tabindex', '-1');
      minute.setAttribute('aria-label', m);
      minute.setAttribute('aria-selected', false);
      minute.innerText = m < 10 ? `0${m}` : m;
      minutesList.appendChild(minute);
    }

    const secondsList = document.createElement('ul');
    secondsList.classList.add('flex-1', 'overflow-y-auto', '[scrollbar-width:thin]');
    // Hidden with the attribute, which the last-rendered border rule skips.
    secondsList.hidden = !timepicker._h_timepicker.seconds;
    secondsList.setAttribute('role', 'listbox');
    secondsList.setAttribute('tabindex', '-1');
    secondsList.setAttribute('data-type', 'seconds');
    timeContainer.appendChild(secondsList);

    for (let s = 0; s < 60; s++) {
      const second = document.createElement('li');
      second.classList.add(...optionClasses);
      second.setAttribute('role', 'option');
      second.setAttribute('tabindex', '-1');
      second.setAttribute('aria-label', s);
      second.setAttribute('aria-selected', false);
      second.innerText = s < 10 ? `0${s}` : s;
      secondsList.appendChild(second);
    }

    const periodList = document.createElement('ul');
    // The day periods are the locale's words and can be wider than an hour, so their column is never narrower than they are.
    periodList.classList.add('flex-1', 'min-w-max', 'overflow-y-auto', '[scrollbar-width:thin]');
    periodList.hidden = !timepicker._h_timepicker.is12Hour;
    periodList.setAttribute('role', 'listbox');
    periodList.setAttribute('tabindex', '-1');
    periodList.setAttribute('data-type', 'period');
    timeContainer.appendChild(periodList);

    const am = document.createElement('li');
    am.classList.add(...optionClasses);
    am.setAttribute('role', 'option');
    am.setAttribute('tabindex', '-1');
    am.setAttribute('aria-selected', false);
    periodList.appendChild(am);

    const pm = document.createElement('li');
    pm.classList.add(...optionClasses);
    pm.setAttribute('role', 'option');
    pm.setAttribute('tabindex', '-1');
    pm.setAttribute('aria-selected', false);
    periodList.appendChild(pm);

    const footer = document.createElement('div');
    footer.classList.add('hbox', 'justify-between', 'gap-1', 'border-t', 'p-2');
    footer.setAttribute('tabindex', '-1');

    const nowButton = document.createElement('button');
    nowButton.setAttribute('type', 'button');
    nowButton.setAttribute(Alpine.prefixed('h-button'), '');
    nowButton.setAttribute('data-size', 'sm');
    nowButton.setAttribute('data-action', 'time');
    nowButton.addEventListener('click', getCurrentTime);
    footer.appendChild(nowButton);

    const okButton = document.createElement('button');
    okButton.setAttribute('type', 'button');
    okButton.setAttribute(Alpine.prefixed('h-button'), '');
    okButton.setAttribute('data-variant', 'primary');
    okButton.setAttribute('data-size', 'sm');
    okButton.setAttribute('data-action', 'close');
    okButton.disabled = true;
    okButton.addEventListener('click', timepicker._h_timepicker.close);
    footer.appendChild(okButton);

    function applyLabels() {
      hoursList.setAttribute('aria-label', el.getAttribute('data-label-hours') ?? 'Select hour');
      minutesList.setAttribute('aria-label', el.getAttribute('data-label-minutes') ?? 'Select minute');
      secondsList.setAttribute('aria-label', el.getAttribute('data-label-seconds') ?? 'Select second');
      periodList.setAttribute('aria-label', el.getAttribute('data-label-meridiem') ?? 'Select meridiem');
      nowButton.innerText = el.getAttribute('data-label-now') ?? 'Now';
      okButton.innerText = el.getAttribute('data-label-ok') ?? 'OK';
    }
    applyLabels();
    // A bound label that changes later, on a language switch, is applied immediately.
    const labelObserver = new MutationObserver(applyLabels);
    labelObserver.observe(el, { attributes: true, attributeFilter: ['data-label-hours', 'data-label-minutes', 'data-label-seconds', 'data-label-meridiem', 'data-label-now', 'data-label-ok'] });

    el.appendChild(footer);
    Alpine.initTree(footer);

    let selectedHour;
    let selectedMinute;
    let selectedSecond;
    let selectedPeriod;

    // Moves focus into the first column shown. The day periods where the locale writes them first, otherwise the hours.
    function focusFirstColumn() {
      if (timepicker._h_timepicker.is12Hour && timepicker._h_timepicker.periods.first) {
        (selectedPeriod ?? periodList.firstChild).focus();
      } else {
        (selectedHour ?? hoursList.children[hourRange()[0]]).focus();
      }
    }

    function render() {
      // Taken before anything is hidden. Chromium takes focus from a hidden option as soon as the layout is read below.
      const focused = activeElement();
      // Recomputed from scratch so a cleared part cannot leave a stale
      // reference that the open effect would still focus and scroll to.
      selectedHour = undefined;
      selectedMinute = undefined;
      selectedSecond = undefined;
      selectedPeriod = undefined;
      const [firstHour, lastHour] = hourRange();
      for (let h = 0; h < hoursList.children.length; h++) {
        const option = hoursList.children[h];
        const shown = h >= firstHour && h <= lastHour;
        option.classList.toggle('hidden', !shown);
        if (shown && option.innerText === timepicker._h_time.parts.hour) {
          option.setAttribute('tabindex', '0');
          option.setAttribute('aria-selected', true);
          selectedHour = option;
        } else {
          option.setAttribute('tabindex', '-1');
          option.setAttribute('aria-selected', false);
        }
      }
      if (!selectedHour) {
        hoursList.children[firstHour].setAttribute('tabindex', '0');
      }

      for (let m = 0; m < minutesList.children.length; m++) {
        if (minutesList.children[m].innerText === timepicker._h_time.parts.minute) {
          minutesList.children[m].setAttribute('tabindex', '0');
          minutesList.children[m].setAttribute('aria-selected', true);
          selectedMinute = minutesList.children[m];
        } else {
          minutesList.children[m].setAttribute('tabindex', '-1');
          minutesList.children[m].setAttribute('aria-selected', false);
        }
      }
      if (!selectedMinute) {
        minutesList.firstChild.setAttribute('tabindex', '0');
      }

      if (timepicker._h_timepicker.seconds) {
        secondsList.hidden = false;
        for (let s = 0; s < secondsList.children.length; s++) {
          if (secondsList.children[s].innerText === timepicker._h_time.parts.second) {
            secondsList.children[s].setAttribute('tabindex', '0');
            secondsList.children[s].setAttribute('aria-selected', true);
            selectedSecond = secondsList.children[s];
          } else {
            secondsList.children[s].setAttribute('tabindex', '-1');
            secondsList.children[s].setAttribute('aria-selected', false);
          }
        }
        if (!selectedSecond) {
          secondsList.firstChild.setAttribute('tabindex', '0');
        }
        if (timepicker._h_timepicker.is12Hour) {
          okButton.disabled = timepicker._h_time.parts.hour && timepicker._h_time.parts.minute && timepicker._h_time.parts.second && timepicker._h_time.parts.period ? false : true;
        } else {
          okButton.disabled = timepicker._h_time.parts.hour && timepicker._h_time.parts.minute && timepicker._h_time.parts.second ? false : true;
        }
      } else {
        secondsList.hidden = true;
        if (timepicker._h_timepicker.is12Hour) {
          okButton.disabled = timepicker._h_time.parts.hour && timepicker._h_time.parts.minute && timepicker._h_time.parts.period ? false : true;
        } else {
          okButton.disabled = timepicker._h_time.parts.hour && timepicker._h_time.parts.minute ? false : true;
        }
      }

      if (timepicker._h_timepicker.is12Hour) {
        periodList.hidden = false;
        // The day period column goes on the side the locale writes it.
        // It is moved only when it is not there yet, so a focused option keeps its focus.
        const first = timepicker._h_timepicker.periods.first;
        if (first && timeContainer.firstElementChild !== periodList) timeContainer.prepend(periodList);
        else if (!first && timeContainer.lastElementChild !== periodList) timeContainer.append(periodList);
        // Written on every render, so a change of locale is followed.
        am.textContent = timepicker._h_timepicker.periods.am;
        pm.textContent = timepicker._h_timepicker.periods.pm;
        for (const [option, period] of [
          [am, 'am'],
          [pm, 'pm'],
        ]) {
          if (period === timepicker._h_time.parts.period) {
            option.setAttribute('tabindex', '0');
            option.setAttribute('aria-selected', true);
            selectedPeriod = option;
          } else {
            option.setAttribute('tabindex', '-1');
            option.setAttribute('aria-selected', false);
          }
        }
        if (!selectedPeriod) {
          periodList.firstChild.setAttribute('tabindex', '0');
        }
      } else {
        periodList.hidden = true;
      }

      // A new clock or `seconds` switched off while the popup is open can hide the focused option or its column.
      // Focus would fall to the page, where `Esc` no longer reaches the popup, so it moves to the first column.
      if (el.contains(focused) && (focused.classList.contains('hidden') || focused.closest('ul[hidden]'))) focusFirstColumn();
    }

    timepicker._h_time.refresh = render;

    const onClick = (event) => {
      event.stopPropagation();
    };

    el.addEventListener('click', onClick);

    let autoUpdateCleanup;

    let focusFirstItem = true;

    function updatePosition() {
      computePosition(timepicker, el, {
        placement: el.getAttribute('data-align') || 'bottom-start',
        middleware: [offset(4), flip(), shift({ padding: 4 })],
      }).then(({ x, y }) => {
        Object.assign(el.style, {
          left: `${x}px`,
          top: `${y}px`,
        });
        el.classList.remove('scale-95', 'opacity-0');
        // Still in the step that opened the popup, so a key pressed right after reaches it.
        // A popup that closed before it was placed takes no focus, and its next opening still does.
        if (focusFirstItem && timepicker._h_timepicker.expanded) {
          focusFirstItem = false;
          focusFirstColumn();
        }
      });
    }

    // Guarded on the live state, not a class snapshot, so a late transitionend
    // from an abandoned close cannot hide a popup reopened mid-fade.
    const closer = transitionClose(el, () => {
      if (!timepicker._h_timepicker.expanded) {
        el.classList.add('hidden');
        Object.assign(el.style, {
          left: '0px',
          top: '0px',
        });
      }
    });

    // The popup is a modal dialog, so Tab and Shift+Tab cycle inside it.
    const trap = focusTrap(el);

    // The attribute written here while the popup is open. It is taken back on
    // close, so a closed popup holds only what the user wrote and every open
    // can tell the two apart by a plain look at the attributes.
    let named;

    // The dialog is named like the input that opens it, in the order the input takes its own name.
    // Read on every open, so a label, an id or a `for` that is bound and arrives later is followed.
    // Each label is asked for its control.
    // `input.labels` is not read, since Firefox and WebKit do not update that list when a `for` or an `id` changed.
    function nameDialog() {
      if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return;
      const input = timepicker._h_timepicker.input;
      let labelledby = input?.getAttribute('aria-labelledby');
      const label = input?.getAttribute('aria-label');
      if (!labelledby && !label && input) {
        const ids = [];
        for (const part of input.getRootNode().querySelectorAll('label')) {
          if (part.control !== input) continue;
          if (!part.id) part.id = `htpl${uuidv4()}`;
          ids.push(part.id);
        }
        labelledby = ids.join(' ');
      }
      named = labelledby ? 'aria-labelledby' : 'aria-label';
      el.setAttribute(named, labelledby || label || 'Select time');
    }

    // Whether the popup is already open, so a configuration read again while it is open only redraws the lists instead of opening it a second time.
    let shown = false;

    effect(() => {
      if (timepicker._h_timepicker.expanded) {
        if (shown) {
          render();
          return;
        }
        shown = true;
        nameDialog();
        // Before focus moves in, so the trap remembers the opener.
        trap.trap();
        render();
        closer.cancel();
        el.classList.remove('hidden', 'pointer-events-none');
        autoUpdateCleanup = autoUpdate(timepicker, el, updatePosition);
        if (selectedHour) scrollIntoCenter(selectedHour.parentElement, selectedHour);
        if (selectedMinute) scrollIntoCenter(selectedMinute.parentElement, selectedMinute);
        if (selectedSecond && timepicker._h_timepicker.seconds) scrollIntoCenter(selectedSecond.parentElement, selectedSecond);
      } else {
        shown = false;
        releasePickerTrap(el, trap);
        if (named) {
          el.removeAttribute(named);
          named = undefined;
        }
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
        focusFirstItem = true;
      }
    });

    cleanup(() => {
      labelObserver.disconnect();
      if (autoUpdateCleanup) autoUpdateCleanup();
      timepicker._h_time.refresh = undefined;
      el.removeEventListener('keydown', onKeyDown);
      el.removeEventListener('click', onClick);
      closer.dispose();
      trap.dispose();
      okButton.removeEventListener('click', timepicker._h_timepicker.close);
      nowButton.removeEventListener('click', getCurrentTime);
      timeContainer.removeEventListener('click', setTime);
      Alpine.destroyTree(footer);
    });
  });
}
