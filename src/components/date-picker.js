import { findAncestorState } from '../common/ancestor';
import { createCalendarWidget, toDateString } from '../common/calendar';
import { readInputText, sendFormValue } from '../common/form-value';
import { findModelAttribute } from '../common/model';
import { eventInsidePicker, followPopupId, setupPopover, setupTrigger } from '../common/picker-popover';
import { disabledControlClasses, pickerCellWrapperClasses, pickerFieldWrapperClasses, pickerWrapperClasses } from '../common/shared-classes';
import { observeDocumentLanguage } from '../utils/language';
import uuidv4 from '../utils/uuid';
import { sizeObserver } from './../common/input-size';

export default function (Alpine) {
  Alpine.directive('h-date-picker', (el, { original, modifiers }, { Alpine, cleanup }) => {
    const state = Alpine.reactive({
      expanded: false,
    });
    el._h_datepicker = {
      id: undefined,
      controls: `hdpc${uuidv4()}`,
      input: undefined,
      trigger: undefined,
      state,
      inTable: modifiers.includes('table'),
      range: false,
    };
    el._h_datepicker.input = el.querySelector('input');
    if (!el._h_datepicker.input || el._h_datepicker.input.tagName !== 'INPUT') {
      throw new Error(`${original} must contain an input`);
    } else if (el._h_datepicker.input.hasAttribute('id')) {
      el._h_datepicker.id = el._h_datepicker.input.getAttribute('id');
    } else {
      const id = `hdp${uuidv4()}`;
      el._h_datepicker.input.setAttribute('id', id);
      el._h_datepicker.id = id;
    }

    el.classList.add(...pickerWrapperClasses);
    if (el._h_datepicker.inTable) {
      el.classList.add(...pickerCellWrapperClasses);
      el.setAttribute('data-slot', 'cell-input-date');
    } else {
      el.classList.add(...pickerFieldWrapperClasses);
      el.setAttribute('data-slot', 'date-picker');
    }
    // Right-to-left is not supported yet, so the picker keeps its left-to-right layout on such a page.
    el.setAttribute('dir', 'ltr');

    el._h_datepicker.input.classList.add(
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
    if (el._h_datepicker.inTable) {
      // The input-to-trigger divider shows only when the table has horizontal borders.
      el._h_datepicker.input.classList.add('min-w-0', '[table[data-borders=rows]_&]:border-r', '[table[data-borders=both]_&]:border-r');
    } else {
      el._h_datepicker.input.classList.add('border-r');
    }
    el._h_datepicker.input.setAttribute('aria-autocomplete', 'none');
    el._h_datepicker.input.setAttribute('type', 'text');

    const observer = sizeObserver(el);

    cleanup(() => {
      observer.disconnect();
    });
  });

  Alpine.directive('h-date-picker-trigger', (el, { original }, { effect, cleanup, Alpine }) => {
    const datepicker = findAncestorState(Alpine, el, '_h_datepicker');
    if (!datepicker) {
      throw new Error(`${original} must be inside an date-picker element`);
    }
    setupTrigger(el, {
      pickerState: datepicker._h_datepicker,
      Alpine,
      effect,
      cleanup,
      original,
      slot: 'date-picker-trigger',
      // In range mode a click inside the picker (e.g. picking the range start)
      // must keep the popover open until the range is complete. Single mode is
      // unchanged: any click closes it.
      stayOpenInside: (event) => datepicker._h_datepicker.range && eventInsidePicker(datepicker, event),
    });
  });

  Alpine.directive('h-date-picker-popup', (el, { original, expression }, { effect, evaluateLater, cleanup, Alpine }) => {
    const datepicker = findAncestorState(Alpine, el, '_h_datepicker');
    if (!datepicker) {
      console.warn(`${original}: must be used inside an ${Alpine.prefixed('h-date-picker')} element`);
      return;
    }

    const { input } = datepicker._h_datepicker;

    cleanup(followPopupId(el, datepicker._h_datepicker));
    el.setAttribute('tabindex', '-1');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('data-slot', 'date-picker-calendar');

    // The validation message of a value that is not a date, or not a date range in range mode.
    const invalidMessage = () => el.getAttribute('data-invalid-label') || (widget.isRange() ? 'Input value is not a valid date range.' : 'Input value is not a valid date.');

    const widget = createCalendarWidget(original, el, {
      Alpine,
      onSelectionChanged: (triggerInput) => {
        input.value = widget.formatSelectedDate() ?? '';
        input.setCustomValidity('');
        if (triggerInput) {
          input.dispatchEvent(new Event('change', { bubbles: true }));
          datepicker._h_datepicker.state.expanded = false;
        }
      },
      onEscape: () => {
        datepicker._h_datepicker.state.expanded = false;
      },
      onInvalidModel: () => input.setCustomValidity(invalidMessage()),
      onModelValid: () => {
        input.value = widget.formatSelectedDate() ?? '';
        input.setCustomValidity('');
      },
      stopNavPropagation: true,
      tableFullWidth: false,
      cycleSelectionTab: true,
    });

    // A bound message that changes later, on a language switch, replaces the shown one at once, and so does a switch to or from range mode.
    // Only while the input still shows the previous text, so a message the page set is kept.
    let invalidText = invalidMessage();
    function syncInvalidText() {
      if (input.validationMessage === invalidText) input.setCustomValidity(invalidMessage());
      invalidText = invalidMessage();
    }
    const labelObserver = new MutationObserver(syncInvalidText);
    labelObserver.observe(el, { attributes: true, attributeFilter: ['data-invalid-label'] });

    const onInputChange = (event) => {
      if (event && !event.isTrusted) return;
      if (input.value.trim() === '') {
        widget.clearSelectedAndSync();
        return;
      }
      const parsed = widget.parseDisplayValue(input.value);
      if (widget.isRange()) {
        const { start, end } = parsed;
        if (!start || isNaN(start) || (end && isNaN(end))) {
          console.error(`${original}: input value is not a valid date range - ${input.value}`);
          input.setCustomValidity(invalidMessage());
          return;
        }
        const current = widget.getSelected();
        if (!widget.isSameDay(current.start, start) || !widget.isSameDay(current.end, end)) {
          widget.setSelectedAndSync({ start, end });
          widget.render();
        }
        input.setCustomValidity('');
        return;
      }
      if (isNaN(parsed)) {
        console.error(`${original}: input value is not a valid date - ${input.value}`);
        input.setCustomValidity(invalidMessage());
        return;
      }
      if (!widget.getSelected() || !widget.isSameDay(widget.getSelected(), parsed)) {
        widget.setSelectedAndSync(parsed);
        widget.render();
      }
      input.setCustomValidity('');
    };
    input.addEventListener('change', onInputChange);

    // With `placeholder: true` the input shows the display format. Its own
    // placeholder, or null for none, is kept aside and restored once that stops.
    let ownPlaceholder = undefined;
    function applyPlaceholder(config) {
      const hint = config && config.placeholder ? widget.getPlaceholder() : undefined;
      if (hint) {
        if (ownPlaceholder === undefined) ownPlaceholder = input.getAttribute('placeholder');
        input.setAttribute('placeholder', hint);
      } else if (ownPlaceholder !== undefined) {
        if (ownPlaceholder === null) input.removeAttribute('placeholder');
        else input.setAttribute('placeholder', ownPlaceholder);
        ownPlaceholder = undefined;
      }
    }

    // The last configuration, whose `placeholder` a change of the page's language writes again.
    let lastConfig = {};

    // Writes the format again, after a configuration or a language that changed it.
    // `shown` is the text of the picked date in the format before.
    function showFormat(shown) {
      applyPlaceholder(lastConfig);
      // The text of a picked date is written again in the new format.
      // Text the user typed and the picker refused, or has not read yet, stays.
      const picked = widget.getSelected();
      if (input.value === shown && (widget.isRange() ? picked.start : picked)) input.value = widget.formatSelectedDate() ?? '';
    }

    function applyConfig(config) {
      lastConfig = config;
      const shown = widget.formatSelectedDate() ?? '';
      widget.setConfig(config);
      datepicker._h_datepicker.range = widget.isRange();
      showFormat(shown);
      syncInvalidText();
    }

    if (expression) {
      const getConfig = evaluateLater(expression);
      effect(() => {
        getConfig((config) => applyConfig(config));
      });
    } else {
      applyConfig({});
    }
    // A configuration without `locale` formats for the page's language.
    cleanup(
      observeDocumentLanguage(() => {
        const shown = widget.formatSelectedDate() ?? '';
        if (widget.refreshLocale()) showFormat(shown);
      })
    );

    const bound = Object.prototype.hasOwnProperty.call(el, '_x_model');
    if (bound) {
      const modelExpression = findModelAttribute(Alpine, el)?.value;
      const evaluateModel = evaluateLater(modelExpression);

      effect(() => {
        evaluateModel((value) => {
          if (widget.applyModel(value)) {
            input.value = '';
            input.setCustomValidity('');
          }
        });
      });
    }

    // After the configuration (which sets the format the text is read in) and the model (which comes first when it is set).
    cleanup(readInputText(input, () => onInputChange(), bound));

    setupPopover(el, {
      anchor: datepicker,
      pickerState: datepicker._h_datepicker,
      Alpine,
      effect,
      cleanup,
      onOpen: () => widget.focusDay(),
    });

    // A form gets the date as the model holds it.
    // A range has no single value, so it goes as one ISO 8601 interval, `2026-06-18/2026-06-25`, with the end left empty until it is picked.
    cleanup(
      sendFormValue(input, () => {
        const picked = widget.getSelected();
        let value;
        if (widget.isRange()) value = picked.start ? `${toDateString(picked.start)}/${picked.end ? toDateString(picked.end) : ''}` : '';
        else value = picked ? toDateString(picked) : '';
        return { shown: widget.formatSelectedDate() ?? '', value };
      })
    );

    cleanup(() => {
      labelObserver.disconnect();
      widget.cleanup();
      input.removeEventListener('change', onInputChange);
    });
  });
}
