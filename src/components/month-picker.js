import { findAncestorState } from '../common/ancestor';
import { readInputText, sendFormValue } from '../common/form-value';
import { ChevronLeft, ChevronRight, createSvg } from '../common/icons';
import { sizeObserver } from '../common/input-size';
import { createDateTimeFormatCache } from '../common/intl';
import { findModelAttribute } from '../common/model';
import { createMonthGrid, monthGridStep } from '../common/month-grid';
import { followPopupId, setupPopover, setupTrigger } from '../common/picker-popover';
import { disabledControlClasses, pickerCellWrapperClasses, pickerFieldWrapperClasses, pickerWrapperClasses } from '../common/shared-classes';
import { pad2 } from '../common/time';
import { observeDocumentLanguage, resolveLocale } from '../utils/language';
import uuidv4 from '../utils/uuid';

// Month Picker. Reads and writes a single `YYYY-MM` string (e.g. "2025-06"),
// matching the value format of a native `<input type="month">`. The text input
// shows a localized display (e.g. "June 2025"); selection is done from a popup
// of a year header plus a twelve-month grid.

const MONTH_RE = /^(\d{4})-(\d{2})$/;

// The wrapper + input frame shared with the date picker (kept in sync with it).
function applyFrameClasses(el, input, inTable) {
  el.classList.add(...pickerWrapperClasses);
  if (inTable) {
    el.classList.add(...pickerCellWrapperClasses);
    el.setAttribute('data-slot', 'cell-input-month');
  } else {
    el.classList.add(...pickerFieldWrapperClasses);
    el.setAttribute('data-slot', 'month-picker');
  }
  input.classList.add(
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
  if (inTable) {
    // The input-to-trigger divider shows only when the table has horizontal borders.
    input.classList.add('min-w-0', '[table[data-borders=rows]_&]:border-r', '[table[data-borders=both]_&]:border-r');
  } else {
    input.classList.add('border-r');
  }
  input.setAttribute('aria-autocomplete', 'none');
  input.setAttribute('type', 'text');
}

export default function (Alpine) {
  Alpine.directive('h-month-picker', (el, { original, modifiers }, { Alpine, cleanup }) => {
    const state = Alpine.reactive({ expanded: false });
    el._h_monthpicker = {
      id: undefined,
      controls: `hmpc${uuidv4()}`,
      input: undefined,
      trigger: undefined,
      state,
      inTable: modifiers.includes('table'),
    };

    el._h_monthpicker.input = el.querySelector('input');
    if (!el._h_monthpicker.input || el._h_monthpicker.input.tagName !== 'INPUT') {
      throw new Error(`${original} must contain an input`);
    } else if (el._h_monthpicker.input.hasAttribute('id')) {
      el._h_monthpicker.id = el._h_monthpicker.input.getAttribute('id');
    } else {
      const id = `hmp${uuidv4()}`;
      el._h_monthpicker.input.setAttribute('id', id);
      el._h_monthpicker.id = id;
    }

    applyFrameClasses(el, el._h_monthpicker.input, el._h_monthpicker.inTable);
    // Right-to-left is not supported yet, so the picker keeps its left-to-right layout on such a page.
    el.setAttribute('dir', 'ltr');

    const observer = sizeObserver(el);
    cleanup(() => observer.disconnect());
  });

  Alpine.directive('h-month-picker-trigger', (el, { original }, { effect, cleanup, Alpine }) => {
    const picker = findAncestorState(Alpine, el, '_h_monthpicker');
    if (!picker) {
      throw new Error(`${original} must be inside an ${Alpine.prefixed('h-month-picker')} element`);
    }
    setupTrigger(el, {
      pickerState: picker._h_monthpicker,
      Alpine,
      effect,
      cleanup,
      original,
      slot: 'month-picker-trigger',
    });
  });

  Alpine.directive('h-month-picker-popup', (el, { original, expression }, { effect, evaluateLater, cleanup, Alpine }) => {
    const picker = findAncestorState(Alpine, el, '_h_monthpicker');
    if (!picker) {
      console.warn(`${original}: must be used inside an ${Alpine.prefixed('h-month-picker')} element`);
      return;
    }

    const { input } = picker._h_monthpicker;
    const dtf = createDateTimeFormatCache();
    const invalidMessage = () => el.getAttribute('data-invalid-label') || 'Input value is not a valid month.';

    cleanup(followPopupId(el, picker._h_monthpicker));
    el.setAttribute('tabindex', '-1');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('data-slot', 'month-picker-calendar');

    let locale = resolveLocale();
    let viewYear = new Date().getFullYear();
    let selected = null; // { year, month } with month in 1..12
    let focusedMonth = null; // 0..11, the roving-tabindex target within viewYear

    // Header: previous-year / year label / next-year.
    const header = document.createElement('div');
    header.classList.add('flex', 'items-center', 'justify-between', 'gap-2');

    // The nav buttons reuse the button component (transparent icon variant);
    // the header subtree is initialized as a whole after it is appended.
    function applyNavButtonDirective(btn) {
      btn.setAttribute(Alpine.prefixed('h-button'), '');
      btn.setAttribute('data-variant', 'transparent');
      btn.setAttribute('data-size', 'icon');
    }

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    applyNavButtonDirective(prevBtn);
    prevBtn.appendChild(createSvg({ icon: ChevronLeft, classes: 'size-4', attrs: { 'aria-hidden': true, role: 'presentation' } }));

    const yearLabel = document.createElement('h2');
    yearLabel.setAttribute('id', `hmpl${uuidv4()}`);
    yearLabel.setAttribute('aria-live', 'polite');

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    applyNavButtonDirective(nextBtn);
    nextBtn.appendChild(createSvg({ icon: ChevronRight, classes: 'size-4', attrs: { 'aria-hidden': true, role: 'presentation' } }));

    header.append(prevBtn, yearLabel, nextBtn);

    let invalidText = invalidMessage();
    function applyLabels() {
      prevBtn.setAttribute('aria-label', el.hasAttribute('data-aria-prev-year') ? el.getAttribute('data-aria-prev-year') : 'previous year');
      nextBtn.setAttribute('aria-label', el.hasAttribute('data-aria-next-year') ? el.getAttribute('data-aria-next-year') : 'next year');
      // Only while the input still shows the previous text, so a message the page set is kept.
      if (input.validationMessage === invalidText) input.setCustomValidity(invalidMessage());
      invalidText = invalidMessage();
    }
    applyLabels();
    // A bound label that changes later, on a language switch, is applied immediately.
    const labelObserver = new MutationObserver(applyLabels);
    labelObserver.observe(el, { attributes: true, attributeFilter: ['data-aria-prev-year', 'data-aria-next-year', 'data-invalid-label'] });

    // Grid: twelve month cells in four rows of three, built as a table like the
    // other picker calendars.
    const grid = createMonthGrid({ onPick: selectMonth });
    const { table, cells: monthCells } = grid;
    table.setAttribute('aria-labelledby', yearLabel.getAttribute('id'));

    el.append(header, table);
    Alpine.initTree(header);

    function displayValue() {
      if (!selected) return '';
      return dtf(locale, { year: 'numeric', month: 'long' }).format(new Date(selected.year, selected.month - 1, 1));
    }

    // The month button holding the roving tabindex: the explicitly focused one,
    // else the selection when its year is shown, else the current month in the
    // current year, else January.
    function focusTargetIndex() {
      if (focusedMonth !== null) return focusedMonth;
      if (selected && selected.year === viewYear) return selected.month - 1;
      const now = new Date();
      if (viewYear === now.getFullYear()) return now.getMonth();
      return 0;
    }

    function render() {
      yearLabel.textContent = dtf(locale, { year: 'numeric' }).format(new Date(viewYear, 0, 1));
      grid.render({
        year: viewYear,
        locale,
        selectedMonth: selected && selected.year === viewYear ? selected.month - 1 : null,
        focusedMonth: focusTargetIndex(),
      });
    }

    function modelValue() {
      return selected ? `${selected.year}-${pad2(selected.month)}` : '';
    }

    function syncModel(triggerInput) {
      input.value = displayValue();
      input.setCustomValidity('');
      if (el._x_model) {
        el._x_model.set(modelValue());
      }
      if (triggerInput) {
        input.dispatchEvent(new Event('change', { bubbles: true }));
        picker._h_monthpicker.state.expanded = false;
      }
    }

    function selectMonth(m) {
      // Re-selecting the selected month deselects it and clears the value.
      selected = selected && selected.year === viewYear && selected.month === m + 1 ? null : { year: viewYear, month: m + 1 };
      focusedMonth = m;
      render();
      syncModel(true);
    }

    function parseMonthValue(value) {
      const match = typeof value === 'string' && value.match(MONTH_RE);
      if (!match) return null;
      const month = Number(match[2]);
      if (month < 1 || month > 12) return null;
      return { year: Number(match[1]), month };
    }

    // The month of a text the picker itself shows, such as `June 2025` or `юни 2025 г.`, or null for any other text.
    // The text is compared with the twelve months of its year as the picker writes them in its locale,
    // since `Date` reads month names in English only, and not in every browser.
    // A year written in digits other than 0-9 is not found, so such a text is left to the caller.
    function parseDisplayValue(text) {
      const match = text.match(/\d{4}/);
      if (!match) return null;
      const year = Number(match[0]);
      const wanted = text.toLocaleLowerCase(locale);
      const format = dtf(locale, { year: 'numeric', month: 'long' });
      for (let month = 1; month <= 12; month++) {
        if (format.format(new Date(year, month - 1, 1)).toLocaleLowerCase(locale) === wanted) return { year, month };
      }
      return null;
    }

    function applyModel(value) {
      if (!value) {
        selected = null;
      } else {
        const parsed = parseMonthValue(value);
        if (!parsed) {
          console.error(`${original}: model value is not a valid month - ${value}`);
          // Cleared as the date picker clears a date that is not valid, so the month picked before is not shown as the selected one.
          selected = null;
          render();
          input.setCustomValidity(invalidMessage());
          return;
        }
        selected = parsed;
        viewYear = selected.year;
      }
      input.setCustomValidity('');
      render();
      input.value = displayValue();
    }

    function prevYearClick(event) {
      event.stopPropagation();
      viewYear -= 1;
      render();
    }
    function nextYearClick(event) {
      event.stopPropagation();
      viewYear += 1;
      render();
    }
    prevBtn.addEventListener('click', prevYearClick);
    nextBtn.addEventListener('click', nextYearClick);

    function onKeyDown(event) {
      if (event.key === 'Escape' || event.key === 'Esc') {
        event.stopPropagation();
        event.preventDefault();
        picker._h_monthpicker.state.expanded = false;
        return;
      }
      const idx = monthCells.indexOf(event.target);
      if (idx === -1) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.stopPropagation();
        event.preventDefault();
        selectMonth(idx);
        return;
      }
      const step = monthGridStep(idx, event.key);
      if (!step) return;
      event.stopPropagation();
      event.preventDefault();
      viewYear += step.yearDelta;
      focusedMonth = step.index;
      render();
      monthCells[step.index].focus();
    }
    el.addEventListener('keydown', onKeyDown);

    const onInputChange = (event) => {
      if (event && !event.isTrusted) return;
      const raw = input.value.trim();
      if (raw === '') {
        selected = null;
        // Without `x-model` no model change follows that would draw the months again.
        render();
        syncModel(false);
        return;
      }
      let parsed = parseMonthValue(raw) || parseDisplayValue(raw);
      if (!parsed) {
        const asDate = MONTH_RE.test(raw) ? NaN : new Date(raw);
        if (isNaN(asDate)) {
          console.error(`${original}: input value is not a valid month - ${input.value}`);
          input.setCustomValidity(invalidMessage());
          return;
        }
        parsed = { year: asDate.getFullYear(), month: asDate.getMonth() + 1 };
      }
      selected = parsed;
      viewYear = selected.year;
      render();
      syncModel(false);
    };
    input.addEventListener('change', onInputChange);

    // The configured `locale`, which falls back to the page's language when it is not set.
    // A change of that language applies like a new configuration.
    let configLocale;
    function applyLocale() {
      const shown = displayValue();
      locale = resolveLocale(configLocale);
      render();
      // Only the text of a selected month that the input still shows is the picker's own to write again.
      // Otherwise the input holds:
      // - nothing
      // - text the picker refused, which keeps its message
      // - text that is still to be read below
      if (selected && input.value === shown) input.value = displayValue();
    }

    if (expression) {
      const getConfig = evaluateLater(expression);
      effect(() => {
        getConfig((config) => {
          configLocale = config && config.locale;
          applyLocale();
        });
      });
    } else {
      render();
    }
    cleanup(
      observeDocumentLanguage(() => {
        if (resolveLocale(configLocale) !== locale) applyLocale();
      })
    );

    const bound = Object.prototype.hasOwnProperty.call(el, '_x_model');
    if (bound) {
      const evaluateModel = evaluateLater(findModelAttribute(Alpine, el)?.value);
      effect(() => {
        evaluateModel((value) => applyModel(value));
      });
    }

    // After the configuration and the model, which come first when they are set.
    cleanup(readInputText(input, () => onInputChange(), bound));

    setupPopover(el, {
      anchor: picker,
      pickerState: picker._h_monthpicker,
      Alpine,
      effect,
      cleanup,
      onOpen: () => {
        // Each opening shows the year of the selected month, or the current year without one, as the date picker's calendar does.
        // A view left on another year would show no selection and put focus on January.
        viewYear = selected ? selected.year : new Date().getFullYear();
        focusedMonth = null;
        render();
        monthCells[focusTargetIndex()].focus();
      },
    });

    // A form gets the model value, not the text the input shows.
    cleanup(sendFormValue(input, () => ({ shown: displayValue(), value: modelValue() })));

    cleanup(() => {
      labelObserver.disconnect();
      el.removeEventListener('keydown', onKeyDown);
      prevBtn.removeEventListener('click', prevYearClick);
      nextBtn.removeEventListener('click', nextYearClick);
      grid.destroy();
      input.removeEventListener('change', onInputChange);
      Alpine.destroyTree(header);
    });
  });
}
