import { findAncestorState } from '../common/ancestor';
import { createCalendarWidget, forwardCalendarNavAria, parseDateValue, toDateString } from '../common/calendar';
import { readInputText, sendFormValue } from '../common/form-value';
import { findModelAttribute } from '../common/model';
import { eventInsidePicker, followPopupId, setupPopover, setupTrigger } from '../common/picker-popover';
import { disabledControlClasses, pickerCellWrapperClasses, pickerFieldWrapperClasses, pickerWrapperClasses } from '../common/shared-classes';
import { dayPeriods, formatTimeDisplay, getSelectedTime, getSystemTime, isTime, pad2, parseTimeDisplay, partsToValue24 } from '../common/time';
import { observeDocumentLanguage, resolveLocale } from '../utils/language';
import uuidv4 from '../utils/uuid';
import { sizeObserver } from './../common/input-size';

// The model format, `2025-06-25T14:30` or with seconds.
const MODEL_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

const segmentClasses = [
  'inline-flex',
  'items-center',
  'justify-center',
  'min-w-8',
  'h-full',
  'tabular-nums',
  'outline-none',
  'cursor-default',
  'select-none',
  'transition-[color,box-shadow]',
  'first:rounded-l-control',
  'last:rounded-r-control',
  'motion-reduce:transition-none',
  'hover:bg-secondary-hover',
  'hover:text-secondary-foreground',
  'focus:bg-secondary-hover',
  'focus:text-secondary-foreground',
  'focus-visible:inset-ring-ring/50',
  'focus-visible:inset-ring-[calc(var(--spacing)*0.75)]',
];

// Numeric segments are real inputs (with inputmode="numeric") so that typing
// digits works and mobile shows the number keyboard. The caret is hidden so they
// still read as segments rather than free text fields.
const numberSegmentClasses = [
  'w-8',
  'h-full',
  'text-center',
  'tabular-nums',
  'bg-transparent',
  'caret-transparent',
  'outline-none',
  'select-none',
  'transition-[color,box-shadow]',
  'first:rounded-l-control',
  'last:rounded-r-control',
  'motion-reduce:transition-none',
  'hover:bg-secondary-hover',
  'hover:text-secondary-foreground',
  'focus:bg-secondary-hover',
  'focus:text-secondary-foreground',
  'focus-visible:inset-ring-ring/50',
  'focus-visible:inset-ring-[calc(var(--spacing)*0.75)]',
];

export default function (Alpine) {
  Alpine.directive('h-datetime-picker', (el, { original, modifiers }, { Alpine, cleanup }) => {
    const state = Alpine.reactive({ expanded: false });
    el._h_datetimepicker = {
      id: undefined,
      controls: `hdtpc${uuidv4()}`,
      input: undefined,
      trigger: undefined,
      state,
      inTable: modifiers.includes('table'),
    };
    el._h_datetimepicker.input = el.querySelector('input');
    if (!el._h_datetimepicker.input || el._h_datetimepicker.input.tagName !== 'INPUT') {
      throw new Error(`${original} must contain an input`);
    } else if (el._h_datetimepicker.input.hasAttribute('id')) {
      el._h_datetimepicker.id = el._h_datetimepicker.input.getAttribute('id');
    } else {
      const id = `hdtp${uuidv4()}`;
      el._h_datetimepicker.input.setAttribute('id', id);
      el._h_datetimepicker.id = id;
    }

    el.classList.add(...pickerWrapperClasses);
    if (el._h_datetimepicker.inTable) {
      el.classList.add(...pickerCellWrapperClasses);
      el.setAttribute('data-slot', 'cell-input-datetime');
    } else {
      el.classList.add(...pickerFieldWrapperClasses);
      el.setAttribute('data-slot', 'datetime-picker');
    }
    // Right-to-left is not supported yet, so the picker keeps its left-to-right layout on such a page.
    el.setAttribute('dir', 'ltr');

    el._h_datetimepicker.input.classList.add(
      'bg-transparent',
      'outline-none',
      'size-full',
      'pr-1',
      'border-input',
      'aria-invalid:border-negative',
      'user-invalid:border-negative',
      '[[data-validate=immediate]_&:invalid]:border-negative',
      'focus-visible:ring-0',
      ...disabledControlClasses,
      'disabled:cursor-not-allowed',
      'md:text-sm',
      'text-base',
      'truncate'
    );
    if (el._h_datetimepicker.inTable) {
      // The input-to-trigger divider shows only when the table has horizontal borders.
      el._h_datetimepicker.input.classList.add('min-w-0', '[table[data-borders=rows]_&]:border-r', '[table[data-borders=both]_&]:border-r');
    } else {
      el._h_datetimepicker.input.classList.add('border-r');
    }
    el._h_datetimepicker.input.setAttribute('aria-autocomplete', 'none');
    el._h_datetimepicker.input.setAttribute('type', 'text');

    // The main field is display-only; the date is chosen in the calendar and the
    // time in the in-popup segmented editor.
    const preventInput = (event) => event.preventDefault();
    el._h_datetimepicker.input.addEventListener('beforeinput', preventInput);
    el._h_datetimepicker.input.addEventListener('paste', preventInput);

    const observer = sizeObserver(el);

    cleanup(() => {
      observer.disconnect();
      el._h_datetimepicker.input.removeEventListener('beforeinput', preventInput);
      el._h_datetimepicker.input.removeEventListener('paste', preventInput);
    });
  });

  Alpine.directive('h-datetime-picker-trigger', (el, { original }, { effect, cleanup, Alpine }) => {
    const picker = findAncestorState(Alpine, el, '_h_datetimepicker');
    if (!picker) {
      throw new Error(`${original} must be inside an datetime-picker element`);
    }
    setupTrigger(el, {
      pickerState: picker._h_datetimepicker,
      Alpine,
      effect,
      cleanup,
      original,
      slot: 'datetime-picker-trigger',
      // Any click inside the picker (a day, a time segment, the Now button) keeps
      // the popover open; only an outside click closes it.
      stayOpenInside: (event) => eventInsidePicker(picker, event),
    });
  });

  Alpine.directive('h-datetime-picker-popup', (el, { original, expression }, { effect, evaluateLater, cleanup, Alpine }) => {
    const picker = findAncestorState(Alpine, el, '_h_datetimepicker');
    if (!picker) {
      console.warn(`${original}: must be used inside an ${Alpine.prefixed('h-datetime-picker')} element`);
      return;
    }

    const { input } = picker._h_datetimepicker;
    const model = Object.prototype.hasOwnProperty.call(el, '_x_model') ? el._x_model : null;

    cleanup(followPopupId(el, picker._h_datetimepicker));
    el.setAttribute('tabindex', '-1');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('data-slot', 'datetime-picker-calendar');

    // Time state.
    let is12Hour = false;
    let seconds = false;
    let secondsExplicit = false;
    // The locale's words for the day periods, set with the config.
    let periods;
    const parts = { hour: null, minute: null, second: null, period: null };
    // Per-segment digit buffer for native-style typed entry; reset when a segment
    // gains focus so each visit starts fresh.
    const typeBuffers = { hour: '', minute: '', second: '' };
    let lastModelValue = '';

    // The calendar lives on its own child element so the widget never reads or
    // writes el._x_model (which holds the ISO datetime, not a bare date).
    const calendarEl = document.createElement('div');
    calendarEl.classList.add('vbox');
    el.appendChild(calendarEl);
    // Forward the popup's calendar nav labels onto the calendar element so the widget's
    // prev/next month/year buttons can be localized. Without this they fall back to English.
    cleanup(forwardCalendarNavAria(el, calendarEl));

    const widget = createCalendarWidget(original, calendarEl, {
      Alpine,
      onSelectionChanged: () => combineAndWrite(),
      onEscape: () => {
        picker._h_datetimepicker.state.expanded = false;
      },
      onInvalidModel: () => {},
      onModelValid: () => {},
      stopNavPropagation: true,
      tableFullWidth: false,
      cycleSelectionTab: true,
    });

    // --- Segmented time editor ---

    const timeRow = document.createElement('div');
    timeRow.classList.add('flex', 'items-center', 'justify-between', 'gap-2', 'border-t', 'border-border', 'pt-2');
    const segGroup = document.createElement('div');
    segGroup.setAttribute('role', 'group');
    segGroup.classList.add('h-8', 'overflow-hidden', 'inline-flex', 'items-center', 'text-sm', 'border', 'border-input', 'bg-input-inner', 'rounded-control', 'outline-none');
    const nowButton = document.createElement('button');
    nowButton.setAttribute('type', 'button');
    nowButton.setAttribute(Alpine.prefixed('h-button'), '');
    nowButton.setAttribute('data-size', 'md');
    Alpine.initTree(nowButton);
    timeRow.append(segGroup, nowButton);
    el.appendChild(timeRow);

    const segmentEls = {};
    let orderedSegments = [];

    const segmentLabels = {
      period: () => el.getAttribute('data-label-meridiem') || 'AM/PM',
      hour: () => el.getAttribute('data-label-hours') || 'Hour',
      minute: () => el.getAttribute('data-label-minutes') || 'Minute',
      second: () => el.getAttribute('data-label-seconds') || 'Second',
    };
    function applyLabels() {
      segGroup.setAttribute('aria-label', el.getAttribute('data-label-time') || 'Time');
      nowButton.textContent = el.getAttribute('data-label-now') || 'Now';
      for (const [type, seg] of Object.entries(segmentEls)) seg.setAttribute('aria-label', segmentLabels[type]());
    }
    applyLabels();
    // A bound label that changes later, on a language switch, is applied immediately.
    const labelObserver = new MutationObserver(() => {
      applyLabels();
      renderSegments();
    });
    labelObserver.observe(el, {
      attributes: true,
      attributeFilter: ['data-label-time', 'data-label-now', 'data-label-meridiem', 'data-label-hours', 'data-label-minutes', 'data-label-seconds', 'data-label-empty'],
    });

    function hourRange() {
      if (!is12Hour) return [0, 23];
      // A locale whose 12-hour clock counts from 0, such as ja-JP, runs 0-11.
      return periods.h11 ? [0, 11] : [1, 12];
    }

    function makeNumberSegment(type, label) {
      const seg = document.createElement('input');
      seg.setAttribute('type', 'text');
      seg.setAttribute('inputmode', 'numeric');
      seg.setAttribute('autocomplete', 'off');
      seg.setAttribute('autocorrect', 'off');
      seg.setAttribute('spellcheck', 'false');
      seg.setAttribute('role', 'spinbutton');
      seg.setAttribute('tabindex', '0');
      seg.setAttribute('data-part', type);
      seg.setAttribute('aria-label', label);
      seg.classList.add(...numberSegmentClasses);
      return seg;
    }

    function makePeriodSegment(label) {
      const seg = document.createElement('span');
      seg.setAttribute('role', 'spinbutton');
      seg.setAttribute('tabindex', '0');
      seg.setAttribute('data-part', 'period');
      seg.setAttribute('aria-label', label);
      seg.classList.add(...segmentClasses);
      return seg;
    }

    // Inputs hold their value in `.value`; the period span uses textContent.
    function writeSeg(seg, text) {
      if (seg.tagName === 'INPUT') seg.value = text;
      else seg.textContent = text;
    }

    function makeSeparator(ch) {
      const sep = document.createElement('span');
      sep.setAttribute('aria-hidden', 'true');
      sep.classList.add('select-none', 'text-muted-foreground');
      sep.textContent = ch;
      return sep;
    }

    function buildSegments() {
      segGroup.replaceChildren();
      orderedSegments = [];
      for (const key of Object.keys(segmentEls)) delete segmentEls[key];

      if (is12Hour) {
        segmentEls.period = makePeriodSegment(segmentLabels.period());
        // The day period goes on the side the locale writes it, as in the input.
        if (periods.first) segGroup.append(segmentEls.period, makeSeparator(' '));
      }
      segmentEls.hour = makeNumberSegment('hour', segmentLabels.hour());
      segGroup.appendChild(segmentEls.hour);
      segGroup.appendChild(makeSeparator(':'));
      segmentEls.minute = makeNumberSegment('minute', segmentLabels.minute());
      segGroup.appendChild(segmentEls.minute);
      if (seconds) {
        segGroup.appendChild(makeSeparator(':'));
        segmentEls.second = makeNumberSegment('second', segmentLabels.second());
        segGroup.appendChild(segmentEls.second);
      }
      if (is12Hour && !periods.first) segGroup.append(makeSeparator(' '), segmentEls.period);
      // In the order shown, so Left and Right follow the screen.
      orderedSegments = [...segGroup.children].filter((child) => child.hasAttribute('data-part'));
      renderSegments();
    }

    function setSeg(seg, type) {
      if (!seg) return;
      const emptyLabel = el.getAttribute('data-label-empty') || 'empty';
      if (type === 'period') {
        writeSeg(seg, parts.period ? periods[parts.period] : '--');
        seg.setAttribute('aria-valuemin', '0');
        seg.setAttribute('aria-valuemax', '1');
        seg.setAttribute('aria-valuenow', parts.period === 'pm' ? '1' : '0');
        seg.setAttribute('aria-valuetext', parts.period ? periods[parts.period] : emptyLabel);
        return;
      }
      const [min, max] = type === 'hour' ? hourRange() : [0, 59];
      const value = parts[type];
      writeSeg(seg, value ?? '--');
      seg.setAttribute('aria-valuemin', String(min));
      seg.setAttribute('aria-valuemax', String(max));
      if (value != null) {
        seg.setAttribute('aria-valuenow', String(parseInt(value, 10)));
        seg.setAttribute('aria-valuetext', value);
      } else {
        seg.removeAttribute('aria-valuenow');
        seg.setAttribute('aria-valuetext', emptyLabel);
      }
    }

    function renderSegments() {
      setSeg(segmentEls.hour, 'hour');
      setSeg(segmentEls.minute, 'minute');
      setSeg(segmentEls.second, 'second');
      setSeg(segmentEls.period, 'period');
    }

    function stepValue(type, delta) {
      if (type === 'period') {
        parts.period = parts.period === 'am' ? 'pm' : 'am';
        return;
      }
      const [min, max] = type === 'hour' ? hourRange() : [0, 59];
      const current = parts[type] == null ? null : parseInt(parts[type], 10);
      let next;
      if (current == null) {
        next = delta > 0 ? min : max;
      } else {
        next = current + delta;
        if (next > max) next = min;
        if (next < min) next = max;
      }
      parts[type] = pad2(next);
    }

    function setExtreme(type, edge) {
      if (type === 'period') {
        parts.period = edge === 'min' ? 'am' : 'pm';
        return;
      }
      const [min, max] = type === 'hour' ? hourRange() : [0, 59];
      parts[type] = pad2(edge === 'min' ? min : max);
    }

    function focusSibling(seg, delta) {
      const index = orderedSegments.indexOf(seg);
      const target = orderedSegments[index + delta];
      if (target) target.focus();
    }

    // Apply a typed digit to a numeric segment, native-style: accumulate up to two
    // digits, restart when the running value would exceed the max, and report when
    // the segment is "full" so focus can auto-advance to the next one.
    function typeDigit(type, digitChar) {
      const [min, max] = type === 'hour' ? hourRange() : [0, 59];
      let candidate = (typeBuffers[type] || '') + digitChar;
      let value = parseInt(candidate, 10);
      if (isNaN(value) || value > max) {
        candidate = digitChar;
        value = parseInt(candidate, 10);
      }
      const advance = candidate.length >= 2 || value * 10 > max;
      if (advance && value < min) value = min;
      parts[type] = pad2(value);
      typeBuffers[type] = advance ? '' : candidate;
      return advance;
    }

    function clearSegment(type) {
      if (type === 'period') {
        parts.period = null;
        return;
      }
      parts[type] = null;
      typeBuffers[type] = '';
    }

    // Fills the segments from a 24-hour time, in the clock now shown.
    function seedTime(time24) {
      const seeded = getSelectedTime(time24, is12Hour, periods.h11);
      parts.hour = seeded.hour;
      parts.minute = seeded.minute;
      parts.second = seconds ? (seeded.second ?? '00') : null;
      parts.period = is12Hour ? seeded.period : null;
    }

    function currentTime24() {
      if (parts.hour == null || parts.minute == null) return null;
      if (is12Hour && parts.period == null) return null;
      if (seconds && parts.second == null) return null;
      return partsToValue24(parts, { is12Hour, seconds });
    }

    function mainDisplay(date, time24) {
      const dateStr = date ? widget.formatSelectedDate() : '';
      const timeStr = time24 ? formatTimeDisplay(time24, { is12Hour, seconds, periods }) : '';
      if (dateStr && timeStr) return `${dateStr} ${timeStr}`;
      return dateStr || timeStr || '';
    }

    // `announce` is false for a value the picker read from its input, where no `change` is due.
    function combineAndWrite(announce = true) {
      const date = widget.getSelected();
      const time24 = currentTime24();
      const value = date && time24 ? `${toDateString(date)}T${time24}` : '';
      input.value = mainDisplay(date, time24);
      const changed = value !== lastModelValue;
      lastModelValue = value;
      if (model) model.set(value);
      if (announce && changed) input.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function onTimeKeydown(event) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        event.preventDefault();
        picker._h_datetimepicker.state.expanded = false;
        return;
      }
      const type = event.target.getAttribute('data-part');
      if (!type) return;
      switch (event.key) {
        case 'Up':
        case 'ArrowUp':
          event.preventDefault();
          stepValue(type, 1);
          renderSegments();
          combineAndWrite();
          break;
        case 'Down':
        case 'ArrowDown':
          event.preventDefault();
          stepValue(type, -1);
          renderSegments();
          combineAndWrite();
          break;
        case 'Home':
          event.preventDefault();
          setExtreme(type, 'min');
          renderSegments();
          combineAndWrite();
          break;
        case 'End':
          event.preventDefault();
          setExtreme(type, 'max');
          renderSegments();
          combineAndWrite();
          break;
        case 'Left':
        case 'ArrowLeft':
          event.preventDefault();
          focusSibling(event.target, -1);
          break;
        case 'Right':
        case 'ArrowRight':
          event.preventDefault();
          focusSibling(event.target, 1);
          break;
        default: {
          // The AM/PM segment is not an editable input, so handle its typing
          // (a/p) and clearing here. Numeric segments receive digits through the
          // beforeinput handler so the mobile number keyboard works.
          if (type !== 'period') return;
          const k = event.key.toLowerCase();
          if (k === 'a' || k === 'p') {
            event.preventDefault();
            parts.period = k === 'a' ? 'am' : 'pm';
          } else if (event.key === 'Backspace' || event.key === 'Delete') {
            event.preventDefault();
            clearSegment('period');
          } else {
            return;
          }
          renderSegments();
          combineAndWrite();
          break;
        }
      }
      event.stopPropagation();
    }
    segGroup.addEventListener('keydown', onTimeKeydown);

    // Typed digit entry on the numeric segments. Using beforeinput (rather than
    // keydown) means it works with mobile virtual keyboards, where keydown is
    // unreliable. The native insertion is prevented; we apply our own logic.
    function onSegInput(event) {
      const type = event.target.getAttribute('data-part');
      if (!type || type === 'period') return;
      event.preventDefault();
      if (event.inputType && event.inputType.indexOf('delete') === 0) {
        clearSegment(type);
        renderSegments();
        combineAndWrite();
        return;
      }
      let advance = false;
      for (const ch of event.data || '') {
        if (/[0-9]/.test(ch)) advance = typeDigit(type, ch);
      }
      renderSegments();
      combineAndWrite();
      if (advance) focusSibling(event.target, 1);
    }
    segGroup.addEventListener('beforeinput', onSegInput);

    // Start each segment visit with a clean digit buffer.
    function onSegFocusIn(event) {
      const type = event.target.getAttribute('data-part');
      if (type && typeBuffers[type] !== undefined) typeBuffers[type] = '';
    }
    segGroup.addEventListener('focusin', onSegFocusIn);

    // Tapping the AM/PM segment toggles it (no keyboard needed on touch).
    function onSegClick(event) {
      const type = event.target.getAttribute('data-part');
      if (type !== 'period') return;
      stepValue('period', 1);
      renderSegments();
      combineAndWrite();
    }
    segGroup.addEventListener('click', onSegClick);

    function onNow() {
      const today = new Date();
      seedTime(getSystemTime({ seconds }));
      renderSegments();
      widget.setSelectedAndSync(new Date(today.getFullYear(), today.getMonth(), today.getDate()));
      widget.render();
      combineAndWrite();
    }
    nowButton.addEventListener('click', onNow);

    // --- Config + model ---

    // The last configuration and the locale it resolved to, applied again when the page's language changes it, since a configuration without `locale` formats for that language.
    let lastConfig = {};
    let locale;
    function applyConfig(config) {
      lastConfig = config;
      const cfg = config || {};
      widget.setConfig(cfg);
      is12Hour = !!cfg.is12Hour;
      locale = resolveLocale(cfg.locale);
      periods = dayPeriods(locale);
      if (cfg.seconds !== undefined) {
        secondsExplicit = true;
        seconds = !!cfg.seconds;
      }
      // A bound locale or clock that changes shows the value in the new one, as the date and time pickers do.
      const tIndex = lastModelValue.indexOf('T');
      if (tIndex >= 0) {
        seedTime(lastModelValue.slice(tIndex + 1));
        input.value = mainDisplay(widget.getSelected(), currentTime24());
      }
      buildSegments();
    }

    if (expression) {
      const getConfig = evaluateLater(expression);
      effect(() => {
        getConfig((config) => applyConfig(config));
      });
    } else {
      applyConfig({});
    }
    cleanup(
      observeDocumentLanguage(() => {
        if (resolveLocale(lastConfig?.locale) !== locale) applyConfig(lastConfig);
      })
    );

    // `force` applies a value the picker already holds, which clears a date or a time picked without the other.
    function applyModel(value, force = false) {
      const incoming = value || '';
      if (!force && incoming === lastModelValue) return;
      lastModelValue = incoming;

      if (!incoming) {
        widget.clearSelected();
        parts.hour = parts.minute = parts.second = parts.period = null;
        renderSegments();
        input.value = '';
        return;
      }

      const tIndex = String(incoming).indexOf('T');
      const datePart = tIndex >= 0 ? incoming.slice(0, tIndex) : incoming;
      const timePart = tIndex >= 0 ? incoming.slice(tIndex + 1) : '';

      if (!secondsExplicit && !seconds && timePart && timePart.split(':').length === 3) {
        seconds = true;
        buildSegments();
      }

      if (timePart) seedTime(timePart);
      renderSegments();

      if (datePart) {
        const date = parseDateValue(datePart);
        if (!isNaN(date)) {
          widget.setSelectedAndSync(date);
          widget.render();
        } else {
          // Refused like the date picker refuses it, so the day picked before is not shown with the new time.
          console.error(`${original}: input value is not a valid date - ${incoming}`);
          widget.clearSelected();
        }
      }

      input.value = mainDisplay(widget.getSelected(), currentTime24());
    }

    if (model) {
      const evaluateModel = evaluateLater(findModelAttribute(Alpine, el)?.value);
      effect(() => {
        evaluateModel((value) => applyModel(value));
      });
    }

    // The value of a text this picker wrote in its input, or `undefined` for any other text.
    // A space joins the date and the time, and each may hold one of its own, as in `18.06.2026 г.` or `01:33 PM`.
    // So every space is tried as the place where the two meet.
    function parseMainDisplay(text) {
      for (let at = text.indexOf(' '); at !== -1; at = text.indexOf(' ', at + 1)) {
        const date = widget.parseDisplayValue(text.slice(0, at));
        const shownTime = text.slice(at + 1);
        const time24 = is12Hour ? parseTimeDisplay(shownTime, periods) : isTime(shownTime) ? shownTime : undefined;
        if (!isNaN(date) && time24) return `${toDateString(date)}T${time24}`;
      }
    }

    // Reads the input's text into the picker when the picker did not write it.
    // A `value` attribute, and a reset to it, hold the model format.
    // A browser that restores the fields of a page after a reload, as Firefox does, writes back the text the picker showed.
    // Any other text counts as no value, since the input cannot be typed into to correct it.
    function readInput() {
      const text = input.value.trim();
      if (text === mainDisplay(widget.getSelected(), currentTime24())) return;
      applyModel(MODEL_RE.test(text) ? text : (parseMainDisplay(text) ?? ''), true);
      // Writes the input and the model from what the picker holds now, without a `change`, which a reset does not fire either.
      combineAndWrite(false);
    }

    // After the configuration (which sets the format and the clock the text is read in) and the model (which comes first when it is set).
    cleanup(readInputText(input, readInput, !!model));

    setupPopover(el, {
      anchor: picker,
      pickerState: picker._h_datetimepicker,
      Alpine,
      effect,
      cleanup,
      onOpen: () => widget.focusDay(),
    });

    // A form gets the date and time as the model holds them, which is 'undefined' until a date and a complete time are chosen.
    cleanup(sendFormValue(input, () => ({ shown: mainDisplay(widget.getSelected(), currentTime24()), value: lastModelValue })));

    cleanup(() => {
      labelObserver.disconnect();
      widget.cleanup();
      Alpine.destroyTree(nowButton);
      segGroup.removeEventListener('keydown', onTimeKeydown);
      segGroup.removeEventListener('beforeinput', onSegInput);
      segGroup.removeEventListener('focusin', onSegFocusIn);
      segGroup.removeEventListener('click', onSegClick);
      nowButton.removeEventListener('click', onNow);
    });
  });
}
