import { findAncestorState } from '../common/ancestor';
import { applyBadgeIndicator } from '../common/badge-indicator';
import { createCalendarWidget, forwardCalendarNavAria, isToday, parseDateValue, startOfWeek, toDateString } from '../common/calendar';
import { capturePointer, DRAG_THRESHOLD, releasePointer } from '../common/drag';
import { colorClasses, EVENT_COLORS, ringClass } from '../common/event-colors';
import { activeElement } from '../common/focus-trap';
import { createDateTimeFormatCache } from '../common/intl';
import { eventInsidePicker, setupPopover } from '../common/picker-popover';
import { syncScrollTabStop } from '../common/scroll-tab-stop';
import { minsToTime, timeToMins } from '../common/time';
import { addDismiss, removeDismiss } from '../utils/dismiss';
import { observeDocumentLanguage, resolveLocale } from '../utils/language';
import uuidv4 from '../utils/uuid';

export default function (Alpine) {
  Alpine.directive('h-slot-picker', (el, { original, expression, modifiers }, { effect, evaluateLater, cleanup, Alpine }) => {
    // The ring for a focused day grid is drawn inside the picker by an overlay, since the grid's sticky day headers paint above an outline on the grid or on the picker.
    // The overlay sits above the headers' `z-1` and below the date dialog's `z-50`.
    el.classList.add(
      'relative',
      'flex',
      'flex-col',
      'bg-background',
      'text-foreground',
      'after:pointer-events-none',
      'after:absolute',
      'after:inset-0',
      'after:z-10',
      'after:rounded-[inherit]',
      'after:outline-ring/50',
      'after:-outline-offset-[--spacing(0.75)]',
      '[&:has([data-slot=slot-picker-day-grid]:focus-visible)]:after:outline-[--spacing(0.75)]'
    );
    el.setAttribute('data-slot', 'slot-picker');
    // Expose the picker as a labeled group. Respect an author-provided aria-label.
    el.setAttribute('role', 'group');
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', 'Time slot picker');

    // `.responsive` opts into collapsing the day columns into a single stacked
    // column on narrow screens. Without it the columns never collapse.
    const responsive = modifiers.includes('responsive');

    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    // The `date` the page last set, as YYYY-MM-DD. The config effect re-runs on any
    // change, so a new configuration object that still names it keeps the visible range.
    let appliedDate = null;
    // The configuration object last applied, and the day its `date` holds as last read or written.
    // `date` is two-way. The picker writes the day it was moved to back to it (see writeDate).
    let boundConfig = null;
    let heldDate = null;
    // The day the window was last moved to, by the configured `date`, the "today" control or a day picked in the date dialog.
    // Paging moves it along with the window.
    // A week view starts on its week and any other window on the day itself, so a day count that changes keeps it in view.
    let anchorDate = currentDate;
    let dayCount = 3;
    // `days` given per breakpoint (`{ base: 1, md: 7 }`), null for a plain number.
    let daysByBreakpoint = null;
    // The media queries of the named breakpoints, narrowest first. Created with the first `days` given per breakpoint.
    let breakpointQueries = null;
    let slotStart = '08:00';
    let slotEnd = '18:00';
    let slotStep = 60;
    let explicitSlots = null;
    let fillEmptyDays = false;
    let multiple = false;
    let selected = [];
    // The configured `locale`, which falls back to the page's language when it is not set.
    let configLocale;
    let locale = resolveLocale();
    let disabledDates = [];
    let disabledDays = [];
    let minDate = null;
    let maxDate = null;
    let showNowIndicator = false;
    let draggable = false;
    // Set when a drag just completed so the click that follows it does not select.
    let suppressClick = false;
    // Ends any in-flight drag gesture (its move/up listeners live on window).
    let abortDrag = null;
    // Hands the in-flight drag gesture to the node a render built for its slot (see attachSlotDrag).
    let resumeDrag = null;
    // 'reorder' drops a dragged slot at a position in a day's list, 'slot' drops
    // it onto another slot marked `droppable`.
    let dropMode = 'reorder';
    let clickableHeaders = false;
    let dayIcons = {};
    // What the page says about a whole day, by YYYY-MM-DD:
    // * `description`: a description
    // * `color`: its color
    // * `status`: its status style
    // * `icons`: markers in the header's top corners
    // * `class`: custom class that gets added to the day column
    // * `data`: extra `data-*` attributes on the day's column
    let dayDetails = {};
    // null: the chosen day is the first visible day.
    // A weekday number: the date dialog starts its weeks on it and, with seven visible days, the window is the calendar week holding the chosen day.
    let firstDay = null;
    // Every cell, tile and tile group of the current render, by node, with the key and payload its events carry.
    const infoByNode = new WeakMap();
    const unavailableLabel = () => el.getAttribute('data-unavailable-label') || 'Not available';
    // A slot's time as its label says it. A slot without an end is named by its start alone.
    const timeRangeLabel = (start, end) => (end ? (el.getAttribute('data-time-range-label') || '{start} to {end}').replace('{start}', start).replace('{end}', end) : start);
    // The name of a tile that has no description of its own.
    const tileLabel = (index) => (el.getAttribute('data-tile-label') || 'Option {index}').replace('{index}', String(index + 1));

    // The picker renders no toolbar of its own. Consumers compose one from an
    // x-h-toolbar wrapping the x-h-slot-picker-* control directives, which reach
    // this shared API. Publish it before anything else so child directives find
    // it when Alpine initializes them after this parent.
    const calControls = `hspc${uuidv4()}`;
    let calAnchor = null;

    const state = Alpine.reactive({ title: '', canPrev: true, canNext: true });
    state.calendarControlsId = calControls;
    state.previous = () => {
      currentDate = addDays(currentDate, -dayCount);
      anchorDate = addDays(anchorDate, -dayCount);
      showMove();
    };
    state.next = () => {
      currentDate = addDays(currentDate, dayCount);
      anchorDate = addDays(anchorDate, dayCount);
      showMove();
    };
    state.today = () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      anchorDate = today;
      currentDate = alignWeek(today);
      showMove();
    };
    el._h_slot_picker = state;

    // Scrollable content. A tab stop of its own while it can scroll, so a week of
    // taken slots can still be scrolled from the keyboard. Its name is the visible
    // range, set on every render. The picker draws the focus ring, so the body has none.
    // The picker cannot clip its content, since the date dialog lives inside it, so the
    // body takes the picker's radius at the corners it reaches - the top ones when nothing
    // sits above it, the bottom ones always (the date dialog follows it in the DOM).
    const scrollBody = document.createElement('div');
    scrollBody.classList.add('flex-1', 'overflow-auto', 'min-h-0', 'outline-none', 'first-rendered:rounded-t-[inherit]', 'rounded-b-[inherit]');
    scrollBody.setAttribute('data-slot', 'slot-picker-day-grid');
    scrollBody.setAttribute('role', 'group');
    el.appendChild(scrollBody);

    const dayGrid = document.createElement('div');
    scrollBody.appendChild(dayGrid);

    // The body's box follows the host and the grid's size follows the slots and
    // the responsive collapse, so both are watched.
    const resizeObserver = new ResizeObserver(() => syncScrollTabStop(scrollBody));
    resizeObserver.observe(scrollBody);
    resizeObserver.observe(dayGrid);

    // The day headers stick to the top of the grid, so a slot that focus scrolls into view would stop under them.
    // The grid's scroll padding keeps the tallest header clear, like the calendar's time grid.
    // The headers are watched, since a description row, a wrapped day name or a breakpoint changes their height.
    // The label of a disabled day reads the same height, to stay centered below its header.
    let dayHeaders = [];
    const headerObserver = new ResizeObserver(() => {
      const base = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const headerHeight = `${Math.max(0, ...dayHeaders.map((hdr) => hdr.offsetHeight)) / base}rem`;
      scrollBody.style.scrollPaddingTop = headerHeight;
      scrollBody.style.setProperty('--h-slot-picker-header', headerHeight);
    });

    // Helpers

    function addDays(date, n) {
      const d = new Date(date);
      d.setDate(d.getDate() + n);
      return d;
    }

    // The unreadable value last reported for each key of the configuration.
    // It is reported once, not on every run of the configuration, and again only after the key held another value.
    const reported = {};

    // A day of the configuration (`name` is its key) at local midnight, or null when the value is empty or not a real day.
    // An empty value means "not set" and stays silent.
    // A value that cannot be read as a date is reported.
    function toDay(value, name) {
      const d = value ? parseDateValue(value) : null;
      d?.setHours(0, 0, 0, 0);
      const unreadable = d !== null && isNaN(d) ? String(value) : null;
      if (unreadable !== null && unreadable !== reported[name]) console.warn(`${original}: ${name} is not a valid date - ${unreadable}`);
      reported[name] = unreadable;
      return unreadable === null ? d : null;
    }

    // A day is out of range when it falls before the start day or after the end
    // day. The two bounds are independent - either, both, or neither may be set.
    function isDayOutOfRange(d) {
      if (minDate && d < minDate) return true;
      if (maxDate && d > maxDate) return true;
      return false;
    }

    // Keep the visible window inside the configured bounds so the user can never page to days before the start day or after the end day.
    // In a week view the bounds clamp to the week holding them, so the window stays a calendar week and render marks the days outside the bounds unavailable.
    function clampCurrentDate() {
      const week = dayCount === 7 && firstDay !== null;
      const minStart = minDate && (week ? startOfWeek(minDate, firstDay) : minDate);
      const maxStart = maxDate && (week ? startOfWeek(maxDate, firstDay) : addDays(maxDate, -(dayCount - 1)));
      if (minStart && currentDate < minStart) currentDate = new Date(minStart);
      if (maxStart && currentDate > maxStart) currentDate = new Date(maxStart);
      // A range narrower than the visible window can push the start below the start
      // day. Anchor at the start bound and let render disable the overflowing days.
      if (minStart && currentDate < minStart) currentDate = new Date(minStart);
      // A bound that held the window back can leave the anchor outside it.
      if (anchorDate < currentDate || anchorDate > addDays(currentDate, dayCount - 1)) anchorDate = currentDate;
      // The week holding a bound shows days beyond it, which the anchor never names.
      if (minDate && anchorDate < minDate) anchorDate = new Date(minDate);
      if (maxDate && anchorDate > maxDate) anchorDate = new Date(maxDate);
    }

    // With seven visible days and a configured first day, the window is the calendar week holding `d`. Otherwise `d` is the first visible day.
    function alignWeek(d) {
      return dayCount === 7 && firstDay !== null ? startOfWeek(d, firstDay) : d;
    }

    // Writes the day the picker was moved to into the configuration's `date`, in the type it holds.
    // The page reads the day shown from it and a day it assigns later is a new value even when `date` held it before.
    // `Reflect.set` leaves a frozen configuration alone instead of throwing.
    // True when the configuration is reactive, so it re-runs for the write and draws the move.
    function writeDate() {
      const key = toDateString(anchorDate);
      if (!boundConfig || key === heldDate) return false;
      heldDate = key;
      return Reflect.set(boundConfig, 'date', boundConfig.date instanceof Date ? new Date(anchorDate) : key) && Alpine.raw(boundConfig) !== boundConfig;
    }

    // Ends a move the picker made itself. The grid is built once, by the configuration effect when the written date re-runs it.
    function showMove() {
      clampCurrentDate();
      if (!writeDate()) render();
    }

    function updateNavState() {
      state.canPrev = !(!!minDate && currentDate <= minDate);
      state.canNext = !(!!maxDate && addDays(currentDate, dayCount - 1) >= maxDate);
    }

    function toDayCount(value) {
      const n = Math.round(Number(value));
      return Number.isFinite(n) ? Math.min(7, Math.max(1, n)) : 3;
    }

    // Each variable is written out in full so the stylesheet ships it. Narrowest first.
    const BREAKPOINTS = { sm: '--breakpoint-sm', md: '--breakpoint-md', lg: '--breakpoint-lg', xl: '--breakpoint-xl' };

    // A count applies from its breakpoint up, like an `md:` class, so the widest matching one wins.
    // Every count is read, matching or not, so the configuration effect follows one changed in place.
    function resolveDayCount() {
      let count = daysByBreakpoint.base;
      for (const { name, query } of breakpointQueries) {
        const named = daysByBreakpoint[name];
        if (query.matches && named !== undefined) count = named;
      }
      return toDayCount(count);
    }

    const onBreakpointChange = () => {
      if (!daysByBreakpoint) return;
      const count = resolveDayCount();
      if (count === dayCount) return;
      dayCount = count;
      currentDate = alignWeek(anchorDate);
      showMove();
    };

    function watchBreakpoints() {
      if (breakpointQueries) return;
      const style = getComputedStyle(el);
      breakpointQueries = Object.entries(BREAKPOINTS).map(([name, variable]) => {
        const query = window.matchMedia(`(width >= ${style.getPropertyValue(variable).trim()})`);
        query.addEventListener('change', onBreakpointChange);
        return { name, query };
      });
    }

    function slotKey(dateStr, start) {
      return `${dateStr}T${start}`;
    }

    function tileKey(dateStr, start, i) {
      return `${slotKey(dateStr, start)}#${i}`;
    }

    function generateDaySlots(dateStr) {
      const slots = [];
      const endMins = timeToMins(slotEnd);
      for (let m = timeToMins(slotStart); m < endMins; m += slotStep) {
        const start = minsToTime(m);
        slots.push({ date: dateStr, start, end: minsToTime(m + slotStep), available: true });
      }
      return slots;
    }

    function getSlotsForDay(dateStr) {
      if (explicitSlots) {
        const daySlots = explicitSlots.filter((s) => s.date === dateStr);
        // Explicit slots override a day. Days without any fall back to the
        // generated start/end/step schedule only when `fillEmptyDays` is set.
        if (daySlots.length || !fillEmptyDays) return daySlots;
      }
      return generateDaySlots(dateStr);
    }

    function isDayDisabled(dateStr, dayOfWeek) {
      if (disabledDays.includes(dayOfWeek)) return true;
      for (const entry of disabledDates) {
        if (typeof entry === 'string') {
          if (entry === dateStr) return true;
        } else if (entry.from !== undefined && entry.to !== undefined) {
          if (dateStr >= entry.from && dateStr <= entry.to) return true;
        }
      }
      return false;
    }

    function normalizeIcons(item) {
      const list = (v) => (Array.isArray(v) ? v : v ? [v] : []);
      return { left: list(item.icons?.left), right: list(item.icons?.right), top: list(item.icons?.top), bottom: list(item.icons?.bottom) };
    }

    // The icons of one `position`, laid out by `classes`.
    function makeIconGroup(icons, position, classes) {
      if (!icons.length) return null;
      const group = document.createElement('span');
      group.setAttribute('data-slot', 'slot-picker-icons');
      group.setAttribute('data-position', position);
      group.classList.add('flex', 'gap-0.5', 'pointer-events-none', ...classes);
      icons.forEach((icon) => {
        const img = document.createElement('img');
        img.src = icon.url;
        img.alt = icon.alt ?? '';
        img.classList.add('size-3.5', 'shrink-0', 'object-contain');
        group.appendChild(img);
      });
      return group;
    }

    // A day header keeps its markers in a row in a top corner.
    const HEADER_ICONS = { left: ['absolute', 'top-1', 'left-1', 'items-center'], right: ['absolute', 'top-1', 'right-1', 'items-center'] };
    // A slot or tile stacks the icons of a side in a column in its top corner.
    // The icons above and below its text are rows of their own.
    const ICON_ROW = ['flex-wrap', 'items-center', 'justify-center'];
    const CELL_ICONS = { left: ['absolute', 'top-1', 'left-1', 'flex-col'], right: ['absolute', 'top-1', 'right-1', 'flex-col'], top: ICON_ROW, bottom: ICON_ROW };

    // The `badge` of a slot or tile, or null when it has none.
    // A value that is not an object is a mistake of the page.
    // It is reported once for each such value, since every render reads it again.
    const reportedBadges = new Set();

    function toBadge(item) {
      const badge = item.badge;
      if (badge === null || badge === undefined || badge === false || badge === '') return null;
      if (typeof badge === 'object' && !Array.isArray(badge)) return badge;
      const shown = String(badge);
      if (!reportedBadges.has(shown)) {
        reportedBadges.add(shown);
        console.error(`${original}: the badge of a slot or tile should be an object - ${shown}`);
      }
      return null;
    }

    // The badge is styled as a Badge indicator, so it looks like one anywhere else and follows the same theme.
    function makeBadge(badge) {
      const node = document.createElement('span');
      const text = badgeText(badge);
      if (text) node.textContent = text;
      else node.setAttribute('data-dot', 'true');
      ['variant', 'position'].forEach((name) => {
        if (badge[name]) node.setAttribute(`data-${name}`, badge[name]);
      });
      // The label replaces the text for assistive technology, also in an unavailable slot, which is read by its content.
      if (badge.label) {
        node.setAttribute('role', 'img');
        node.setAttribute('aria-label', badge.label);
      }
      applyBadgeIndicator(node);
      return node;
    }

    function badgeText(badge) {
      return badge.text === null || badge.text === undefined ? '' : String(badge.text);
    }

    // A day column is as wide as its header, and its slot list never sizes it (see `contain-inline-size` in render).
    // So each day gets hidden rows that hold its slot times as written, and the column is wide enough for every one of them.
    // A row is padded like the slots that show its times - the padding of the slot list, of the slot and, for a tile, of its group.
    // Its border is as wide as the borders between the edge of the column and the time.
    const SIZER_INSET = {
      slot: ['px-4', 'border-x'],
      'slot-icons': ['px-7', 'border-x'],
      tile: ['px-5.5', 'border-x-2'],
      'tile-icons': ['px-8.5', 'border-x-2'],
    };
    // The times of the day being built, by the kind of slot that shows them. `null` while no day collects them.
    let dayTimes = null;

    function collectTime(kind, time) {
      if (!dayTimes) return;
      if (!dayTimes.has(kind)) dayTimes.set(kind, new Set());
      dayTimes.get(kind).add(String(time));
    }

    function makeTimeSizers() {
      return Array.from(dayTimes, ([kind, times]) => {
        const row = document.createElement('div');
        row.setAttribute('aria-hidden', 'true');
        row.classList.add('invisible', 'h-0', 'overflow-hidden', 'text-sm', 'font-medium', 'whitespace-pre', ...SIZER_INSET[kind]);
        row.textContent = Array.from(times).join('\n');
        return row;
      });
    }

    // A day's description is a pill under the header's date, in a slot's color and status.
    // Its row never sizes the column, so a long text is cut short and shown in full on hover.
    // A day without one gets an invisible pill, so its header stays level with a neighbour that has one.
    // Stacked responsive days have no neighbours to line up with.
    function makeDayDescription(tag, details) {
      const row = document.createElement(tag);
      row.classList.add('block', 'pt-1', 'contain-inline-size');
      const pill = document.createElement('span');
      pill.classList.add('inline-block', 'max-w-full', 'truncate', 'rounded-full', 'border', 'px-2', 'py-0.5', 'align-top', 'text-xs', 'font-medium');
      row.appendChild(pill);
      if (!details.description) {
        pill.classList.add('invisible');
        pill.textContent = '\u00a0';
        if (responsive) row.classList.add('max-md:hidden');
        return row;
      }
      pill.setAttribute('data-slot', 'slot-picker-day-desc');
      pill.textContent = details.description;
      pill.title = details.description;
      const color = resolveColor(details.color);
      if (color) {
        pill.classList.add(...colorClasses(color, details.status));
        // A filled pill has no border of its own, so it carries a transparent one and keeps the height of an outlined pill.
        if (isFilledStatus(details.status)) pill.classList.add('border-transparent');
      } else {
        pill.classList.add('border-transparent', 'bg-secondary', 'text-secondary-foreground');
      }
      return row;
    }

    // A slot, a tile or a day may carry its own `data` attributes and `class`.
    // A `data` entry named like an attribute the picker writes on that node itself (`own`) is skipped, so the picker's attributes always win.
    // That holds for the ones it writes only in some states too, such as `data-colored` on a colored slot and `data-dragging` during a drag.
    // The classes go after the picker's own.
    const OWN_SLOT_DATA = ['slot', 'key', 'date', 'start', 'tile-index', 'color', 'status', 'colored', 'dragging', 'drop-target'];
    const OWN_DAY_DATA = ['slot', 'date'];

    function applyConsumerData(node, item, own) {
      if (!item.data || typeof item.data !== 'object') return;
      Object.entries(item.data).forEach(([name, value]) => {
        if (value !== null && value !== undefined && !own.includes(name.toLowerCase())) node.setAttribute(`data-${name}`, String(value));
      });
    }

    function applyConsumerClass(node, item) {
      if (typeof item.class === 'string' && item.class.trim()) node.classList.add(...item.class.trim().split(/\s+/));
    }

    // A slot/tile is colored only when it names one of the known event colors.
    function resolveColor(color) {
      return color && EVENT_COLORS[color] ? color : null;
    }

    // A colored slot is "filled" (solid background) for any status other than the
    // two outline statuses - the same split colorClasses() uses. Only filled
    // colored slots get the selected border while outlined ones (unconfirmed/rejected)
    // keep the ring alone.
    function isFilledStatus(status) {
      return status !== 'unconfirmed' && status !== 'rejected';
    }

    // Selection state, applied to cells in place (no full re-render on click).

    // Selection is opt-in: a slot is selectable only when the consumer bound an
    // x-model. Without one, cells stay clickable action buttons (they still fire
    // slot-click) but never enter a selected state. Read live so it does not
    // depend on x-model's directive-init order relative to this one.
    const hasModel = () => Object.prototype.hasOwnProperty.call(el, '_x_model');

    const SELECTED_UNCOLORED = ['bg-primary', 'text-primary-foreground', 'border-transparent', 'hover:bg-primary-hover'];
    const UNSELECTED_UNCOLORED = ['hover:bg-secondary-hover', 'hover:text-secondary-foreground'];
    const cellByKey = new Map();
    // The draggable nodes of the current render by key, with their drag options, so a drag in flight carries on after a render.
    const dragByKey = new Map();

    function setCellSelected(cell, isSelected) {
      if (cell.getAttribute('data-colored') === 'true') {
        // Colored cells keep their fill/outline; selection is a color-matched
        // outset ring at 50% opacity (like the button's focus ring).
        const ring = ['ring-[calc(var(--spacing)*0.75)]', ringClass(cell.getAttribute('data-color'))];
        if (isSelected) cell.classList.add(...ring);
        else cell.classList.remove(...ring);
        // Filled colored cells also gain a contrasting border on selection
        // (like the step indicator's active marker: ring = fill, border = text).
        // The transparent border is already on the cell (buildCell) so recoloring
        // it causes no layout shift. Outlined statuses keep their own border.
        if (isFilledStatus(cell.getAttribute('data-status'))) {
          cell.classList.toggle('border-transparent', !isSelected);
          cell.classList.toggle('border-background', isSelected);
        }
      } else if (isSelected) {
        cell.classList.remove(...UNSELECTED_UNCOLORED);
        cell.classList.add(...SELECTED_UNCOLORED);
      } else {
        cell.classList.remove(...SELECTED_UNCOLORED);
        cell.classList.add(...UNSELECTED_UNCOLORED);
      }
      cell.setAttribute('aria-pressed', String(isSelected));
    }

    function sameSelection(a, b) {
      if (a.length !== b.length) return false;
      const set = new Set(a);
      return b.every((k) => set.has(k));
    }

    // Marks the cells whose selected state differs from `prev`, in place.
    // A rebuild would drop focus from a focused slot.
    function markSelection(prev) {
      const next = new Set(selected);
      const before = new Set(prev);
      [...prev.filter((k) => !next.has(k)), ...selected.filter((k) => !before.has(k))].forEach((k) => {
        const cell = cellByKey.get(k);
        if (cell) setCellSelected(cell, next.has(k));
      });
    }

    function selectSlot(key, payload) {
      // Without a bound model the slot is a plain action button, and an
      // unavailable slot kept clickable is one too: announce the click but never
      // track selection or write a model. `selected` is always false here
      // because the slot can never enter the selection set.
      if (!hasModel() || payload.available === false) {
        el.dispatchEvent(
          new CustomEvent('slot-click', {
            bubbles: true,
            detail: { slot: { ...payload, key, selected: false } },
          })
        );
        return;
      }

      const prev = selected;
      if (!multiple) {
        selected = prev.includes(key) ? [] : [key];
      } else {
        selected = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      }

      markSelection(prev);

      const modelVal = multiple ? [...selected] : (selected[0] ?? null);
      el._x_model.set(modelVal);

      el.dispatchEvent(
        new CustomEvent('slot-click', {
          bubbles: true,
          detail: { slot: { ...payload, key, selected: selected.includes(key) } },
        })
      );
    }

    // Build a selectable cell shared by top-level slots and sub-slot tiles. `item`
    // supplies the look (color, description, note, icons, badge, availability).
    // `payload` is the data dispatched on `slot-click`.
    function buildCell({ key, ariaLabel, visibleTime, item, dataSlot, isTile, payload }) {
      const available = item.available !== false;
      // An unavailable slot stays a button when the consumer marks it as `clickable`, so a booked or blocked entry can still open its details.
      const interactive = available || item.clickable === true;
      const color = resolveColor(item.color);
      const icons = normalizeIcons(item);
      const sideIcons = icons.left.length > 0 || icons.right.length > 0;
      const badge = toBadge(item);

      const cell = document.createElement(interactive ? 'button' : 'div');
      applyConsumerData(cell, item, OWN_SLOT_DATA);
      cell.setAttribute('data-slot', dataSlot);
      cell.setAttribute('data-key', key);
      cell.setAttribute('data-date', payload.date);
      if (payload.start != null) cell.setAttribute('data-start', payload.start);
      if (isTile) cell.setAttribute('data-tile-index', String(payload.tileIndex));
      infoByNode.set(cell, { key, payload });
      cell.classList.add('relative', 'flex', 'flex-col', 'items-center', 'justify-center', 'gap-0.5', 'rounded-md', 'py-1', 'text-center', 'text-sm', 'transition-colors');
      cell.classList.add(isTile ? 'min-h-9' : 'min-h-10');
      // The icons of a side are absolute and take no room, so the slot reserves their room on both sides (the text stays centered).
      cell.classList.add(sideIcons ? 'px-5' : 'px-2');
      // The slot also grows to hold its taller column: 0.875rem an icon, 0.125rem between two, 0.25rem above and below, and its two borders.
      const stacked = Math.max(icons.left.length, icons.right.length);
      if (stacked > 1) cell.style.minHeight = `${stacked + 0.5}rem`;

      // The slot's `aria-label` replaces its content, so what its icons and its badge say joins the name.
      const said = [...icons.left, ...icons.right, ...icons.top, ...icons.bottom].map((icon) => icon.alt);
      if (badge) said.push(badge.label || badgeText(badge));
      ariaLabel = [ariaLabel, ...said.filter(Boolean)].join(', ');

      if (color) {
        // status: 'unconfirmed' outlines the cell, 'rejected' outlines it with a
        // dashed border, anything else fills it.
        cell.classList.add(...colorClasses(color, item.status));
        cell.setAttribute('data-colored', 'true');
        cell.setAttribute('data-color', color);
        cell.setAttribute('data-status', item.status || '');
        // A filled colored cell has no border of its own. Carry a transparent one
        // so selection can recolor it (to border-background) without a layout
        // shift. Outlined statuses already have their own border from colorClasses.
        if (isFilledStatus(item.status)) cell.classList.add('border', 'border-transparent');
      } else {
        cell.classList.add('border');
      }

      if (interactive) {
        cell.type = 'button';
        cell.classList.add('cursor-pointer', 'focus-visible:outline-none', 'focus-visible:ring-[calc(var(--spacing)*0.75)]', 'focus-visible:ring-ring/50');
      }
      if (available) {
        cell.classList.add('bg-background');
        cell.setAttribute('aria-label', ariaLabel);
        if (hasModel()) {
          setCellSelected(cell, selected.includes(key));
        } else if (!color) {
          // No model: a plain action button. Keep the interactive hover styling
          // but add no aria-pressed and no selected fill/ring. Colored cells
          // already carry their base color from colorClasses above.
          cell.classList.add(...UNSELECTED_UNCOLORED);
        }
        cellByKey.set(key, cell);
      } else {
        // Unavailable colored cells keep their status color (e.g. a booked slot);
        // uncolored ones fall back to the muted style.
        if (!color) cell.classList.add('bg-muted/50', 'text-muted-foreground');
        if (interactive) {
          // Operable, so no aria-disabled. The name itself says it is not free.
          cell.setAttribute('aria-label', `${ariaLabel}, ${unavailableLabel()}`);
        } else {
          cell.classList.add('cursor-not-allowed');
          cell.setAttribute('aria-disabled', 'true');
        }
      }

      const iconGroup = (position) => {
        const group = makeIconGroup(icons[position], position, CELL_ICONS[position]);
        if (group) cell.appendChild(group);
      };

      iconGroup('top');

      // No text runs out of its slot.
      // The day's column is wide enough for the time, which is cut short only where a column cannot grow, in the responsive layout.
      // A description or a note is cut short wherever it is wider than its slot, also when it is a single word.
      if (visibleTime) {
        const timeSpan = document.createElement('span');
        timeSpan.setAttribute('data-slot', 'slot-picker-time');
        timeSpan.classList.add('max-w-full', 'truncate', 'text-sm', 'font-medium', 'leading-tight');
        timeSpan.textContent = visibleTime;
        cell.appendChild(timeSpan);
        collectTime(`${isTile ? 'tile' : 'slot'}${sideIcons ? '-icons' : ''}`, visibleTime);
      }

      if (item.description) {
        const desc = document.createElement('span');
        desc.setAttribute('data-slot', 'slot-picker-desc');
        desc.classList.add('max-w-full', 'text-sm', 'line-clamp-1', 'wrap-anywhere');
        desc.textContent = item.description;
        cell.appendChild(desc);
      }

      if (item.note) {
        const note = document.createElement('span');
        note.setAttribute('data-slot', 'slot-picker-note');
        note.classList.add('max-w-full', 'text-xs', 'line-clamp-1', 'wrap-anywhere');
        note.textContent = item.note;
        cell.appendChild(note);
      }

      // Keep the full text reachable for pointer users when a line-clamp truncates it.
      // A `tooltip` of the slot's own replaces it, an empty one removes it.
      const titleText = item.tooltip != null ? String(item.tooltip) : [item.description, item.note].filter(Boolean).join(' - ');
      if (titleText) cell.title = titleText;

      iconGroup('bottom');
      iconGroup('left');
      iconGroup('right');
      if (badge) cell.appendChild(makeBadge(badge));

      // Last, so a slot read by its content ends with it, as the name of an unavailable slot that stays clickable does.
      if (!interactive) {
        const srUnavailable = document.createElement('span');
        srUnavailable.classList.add('sr-only');
        srUnavailable.textContent = `, ${unavailableLabel()}`;
        cell.appendChild(srUnavailable);
      }

      if (interactive) {
        cell.addEventListener('click', () => {
          if (suppressClick) {
            suppressClick = false;
            return;
          }
          selectSlot(key, payload);
        });
      }

      applyConsumerClass(cell, item);
      return cell;
    }

    // === Drag and drop ===
    // Sortable rescheduling: while a slot is dragged, a half-opacity ghost clone
    // follows the pointer and the slot itself (dimmed) relocates live through
    // the day lists as the placeholder, so the surrounding slots part exactly
    // where the drop would land. The picker's own data never changes: a
    // completed drag dispatches `slot-drop` with the proposed day, position,
    // and a ready-to-assign `slots` array, and the consumer applies it (or
    // ignores the event to reject the move). In `dropMode: 'slot'` the slot
    // stays in place instead and is dropped onto another slot marked
    // `droppable`, highlighted under the pointer. Tiles drag too there, and
    // `slot-drop` names the dragged item and the target.

    const SLOT_SELECTOR = '[data-slot="slot-picker-cell"], [data-slot="slot-picker-slot"]';

    // Dragging needs an array to reorder, so only slots taken directly from the
    // consumer's `slots` config qualify (generated slots are fresh objects each
    // render and never match). A tile qualifies through its slot, the `owner`.
    // Inert unavailable slots never drag, clickable ones (bookings) do.
    function canDrag(item, owner = item) {
      return draggable && (item.available !== false || item.clickable === true) && item.draggable !== false && !!explicitSlots && explicitSlots.includes(owner);
    }

    // The slot nodes of a day list in display order: cells and tile groups only,
    // skipping the now indicator (and the dragged node when `except` is given).
    function slotChildren(list, except) {
      return Array.from(list.children).filter((c) => c !== except && c.matches(SLOT_SELECTOR));
    }

    // The proposed new slots array for a drop: the consumer's array with the
    // dragged raw slot removed, shallow-copied onto the target date, and spliced
    // in before the target day's index-th slot (after the day's last slot when
    // index runs past it, at the array end when the day has no explicit slots).
    // Never mutates the consumer's array or objects.
    function buildProposedSlots(raw, date, index) {
      const next = explicitSlots.filter((s) => s !== raw);
      const dayPositions = [];
      next.forEach((s, i) => {
        if (s.date === date) dayPositions.push(i);
      });
      const at = !dayPositions.length ? next.length : index >= dayPositions.length ? dayPositions[dayPositions.length - 1] + 1 : dayPositions[index];
      next.splice(at, 0, { ...raw, date });
      return next;
    }

    // The slot/tile payload dispatched on slot-click and slot-drop.
    function slotPayload(dateStr, slot) {
      return {
        date: dateStr,
        start: slot.start,
        end: slot.end,
        available: slot.available !== false,
        description: slot.description ?? null,
        note: slot.note ?? null,
        color: slot.color ?? null,
        status: slot.status ?? null,
        tileIndex: null,
        item: slot,
        parent: null,
      };
    }

    // Enabled day columns of the current render, hit-tested by rect so day
    // targeting works for both the side-by-side and the stacked responsive
    // layout. Disabled and out-of-range days are never listed, so they can
    // never become drop targets.
    let dayCols = [];

    function resolveDayColumn(x, y) {
      // Clamp the pointer into the day grid so a drag just past an edge (for
      // example below a short column) still targets the nearest day, like the
      // calendar's cell resolution. Skipped without layout (test environments).
      const grid = dayGrid.getBoundingClientRect();
      if (grid.width > 0 && grid.height > 0) {
        x = Math.min(Math.max(x, grid.left), grid.right - 1);
        y = Math.min(Math.max(y, grid.top), grid.bottom - 1);
      }
      for (const c of dayCols) {
        const r = c.el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && x >= r.left && x < r.right && y >= r.top && y < r.bottom) return c;
      }
      return null;
    }

    // Drop target highlight for dropMode 'slot'.
    // `ring-ring/50` is emitted after the event-color rings in the stylesheet,
    // so it wins over a selected colored cell's ring while on and that ring's color returns on removal.
    // The width class is shared with the colored selection ring, so it stays while the
    // target still shows its selection.
    function setDropHighlight(node, on) {
      if (on) node.setAttribute('data-drop-target', 'true');
      else node.removeAttribute('data-drop-target');
      node.classList.toggle('ring-ring/50', on);
      const selectedColored = node.getAttribute('data-colored') === 'true' && node.getAttribute('aria-pressed') === 'true';
      node.classList.toggle('ring-[calc(var(--spacing)*0.75)]', on || selectedColored);
    }

    // The droppable slot node under the pointer in a day list - a cell or a tile
    // group (a tile is never a target itself, dropping on one means its group),
    // never the dragged node or the group the dragged tile belongs to.
    function resolveDropTarget(list, y, source, sourceGroup) {
      const hit = slotChildren(list).find((k) => {
        const r = k.getBoundingClientRect();
        return r.height > 0 && y >= r.top && y < r.bottom;
      });
      if (!hit || hit === source || hit === sourceGroup) return null;
      const info = infoByNode.get(hit);
      return info && info.payload.item.droppable === true ? hit : null;
    }

    function attachSlotDrag(node, opts) {
      const { key, canStart } = opts;
      dragByKey.set(key, { node, ...opts });
      node.addEventListener('pointerdown', (e) => {
        if (e.button > 0) return;
        if (canStart && !canStart(e)) return;
        suppressClick = false;
        // The node the gesture moves and what its drop carries. A render hands them over to the node built for the same key.
        let source = node;
        let { raw, payload, suppress = false } = opts;
        const startX = e.clientX;
        const startY = e.clientY;
        let lastX = startX;
        let lastY = startY;
        const srcRect = node.getBoundingClientRect();
        const toSlot = dropMode === 'slot';
        let homeList = null;
        let homeNext = null;
        let origIdx = -1;
        let sourceGroup = null;
        // Where the source rests, read again for the node a render hands the gesture to.
        const seat = () => {
          homeList = source.parentNode;
          // The restore anchor must be a slot, not the now indicator, which can
          // move on its own while the drag is in flight.
          homeNext = source.nextElementSibling;
          while (homeNext && !homeNext.matches(SLOT_SELECTOR)) homeNext = homeNext.nextElementSibling;
          origIdx = slotChildren(homeList).indexOf(source);
          // A tile's own group is never its target.
          // `source.parentNode` is the tile wrap for a tile and the day list for a cell or group (closest finds nothing there).
          sourceGroup = toSlot ? source.parentNode.closest('[data-slot="slot-picker-slot"]') : null;
        };
        seat();
        let dragging = false;
        let ghost = null;
        let toRem = null;
        let pending = null;
        let dropNode = null;
        const setDropNode = (next) => {
          if (next === dropNode) return;
          if (dropNode) setDropHighlight(dropNode, false);
          dropNode = next;
          if (dropNode) setDropHighlight(dropNode, true);
        };

        const place = (list, ref) => {
          if (source.parentNode === list && source.nextSibling === ref) return;
          list.insertBefore(source, ref);
        };
        const restoreHome = () => place(homeList, homeNext && homeNext.parentNode === homeList ? homeNext : null);

        const move = (me) => {
          if (!source.isConnected) return finish(false);
          if (!dragging) {
            if (Math.abs(me.clientX - startX) < DRAG_THRESHOLD && Math.abs(me.clientY - startY) < DRAG_THRESHOLD) return;
            dragging = true;
            const base = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
            toRem = (px) => `${px / base}rem`;
            // Clone before dimming the source so the ghost keeps the slot's
            // resting look.
            ghost = source.cloneNode(true);
            ghost.setAttribute('data-slot', 'slot-picker-ghost');
            ghost.setAttribute('aria-hidden', 'true');
            ghost.setAttribute('inert', '');
            // Cells carry `relative`, which would win over `absolute` and leave
            // the ghost in the flow.
            ghost.classList.remove('relative');
            ghost.classList.add('absolute', 'opacity-50', 'pointer-events-none', 'z-50', 'shadow-lg');
            ghost.style.width = toRem(srcRect.width);
            ghost.style.height = toRem(srcRect.height);
            el.appendChild(ghost);
            source.setAttribute('data-dragging', 'true');
            source.classList.add('opacity-50');
          }
          // Nudge the scroll body when the pointer nears its edges, before any
          // rect reads so the same move lands consistently.
          const sRect = scrollBody.getBoundingClientRect();
          if (sRect.height > 0) {
            if (me.clientY < sRect.top + 40) scrollBody.scrollTop -= 15;
            else if (me.clientY > sRect.bottom - 40) scrollBody.scrollTop += 15;
            if (me.clientX < sRect.left + 40) scrollBody.scrollLeft -= 15;
            else if (me.clientX > sRect.right - 40) scrollBody.scrollLeft += 15;
          }
          const elRect = el.getBoundingClientRect();
          ghost.style.left = toRem(me.clientX - elRect.left - (startX - srcRect.left));
          ghost.style.top = toRem(me.clientY - elRect.top - (startY - srcRect.top));
          lastX = me.clientX;
          lastY = me.clientY;
          retarget(lastX, lastY);
        };

        // Follows the pointer.
        // The droppable slot under it when in slot mode, otherwise the place the source is parked in.
        const retarget = (x, y) => {
          const target = resolveDayColumn(x, y);
          if (toSlot) {
            // The source stays put. Only the target under the pointer changes.
            setDropNode(target ? resolveDropTarget(target.list, y, source, sourceGroup) : null);
            return;
          }
          if (!target) {
            restoreHome();
            pending = null;
            return;
          }
          const kids = slotChildren(target.list, source);
          const ref =
            kids.find((k) => {
              const r = k.getBoundingClientRect();
              return r.top + r.height / 2 > y;
            }) ?? null;
          place(target.list, ref);
          pending = { date: target.date, index: ref ? kids.indexOf(ref) : kids.length };
        };

        const finish = (commit) => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          window.removeEventListener('pointercancel', cancel);
          abortDrag = null;
          resumeDrag = null;
          releasePointer(source, e);
          if (!dragging) return;
          ghost.remove();
          const drop = dropNode;
          if (toSlot) setDropNode(null);
          else restoreHome();
          source.removeAttribute('data-dragging');
          source.classList.remove('opacity-50');
          // The drag may have parked the node past the now indicator. Re-seat it.
          if (nowIndicatorEl && todaySlotList) positionNowIndicator();
          if (!commit) return;
          if (suppress) suppressClick = true;
          if (toSlot) {
            if (!drop || !source.isConnected) return;
            const info = infoByNode.get(drop);
            el.dispatchEvent(
              new CustomEvent('slot-drop', {
                bubbles: true,
                detail: { slot: { ...payload, key }, target: { ...info.payload, key: info.key } },
              })
            );
            return;
          }
          if (!pending || !source.isConnected) return;
          // Reinserting at the original position leaves the order unchanged.
          if (pending.date === payload.date && pending.index === origIdx) return;
          if (!explicitSlots || !explicitSlots.includes(raw)) return;
          el.dispatchEvent(
            new CustomEvent('slot-drop', {
              bubbles: true,
              detail: { slot: { ...payload, key }, date: pending.date, index: pending.index, slots: buildProposedSlots(raw, pending.date, pending.index) },
            })
          );
        };
        const up = () => finish(true);
        const cancel = () => finish(false);

        // Relocating the node clears pointer capture (removal from the tree),
        // so the gesture listeners must live on window. Capture stays on as a
        // best effort against text selection and stray hovers.
        capturePointer(node, e);
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', cancel);
        abortDrag = () => finish(false);
        // A render replaced every node, as a refresh of `slots` does. The gesture carries on with the node
        // built for the same key, so the drop names the new objects, and ends when there is none.
        resumeDrag = () => {
          const next = dragByKey.get(key);
          if (!next) return finish(false);
          ({ node: source, raw, payload, suppress = false } = next);
          capturePointer(source, e);
          seat();
          if (!dragging) return;
          source.setAttribute('data-dragging', 'true');
          source.classList.add('opacity-50');
          retarget(lastX, lastY);
        };
      });
    }

    // Build a group container for a slot that holds sub-slot tiles. The slot's own
    // time labels the group. Each tile is an individually selectable cell.
    function buildGroup({ dateStr, dayLabel, slot, key: groupKey, payload: groupPayload }) {
      const groupTime = timeRangeLabel(slot.start, slot.end);

      const container = document.createElement('div');
      applyConsumerData(container, slot, OWN_SLOT_DATA);
      container.setAttribute('data-slot', 'slot-picker-slot');
      container.setAttribute('data-key', groupKey);
      container.setAttribute('data-date', dateStr);
      if (slot.start != null) container.setAttribute('data-start', slot.start);
      infoByNode.set(container, { key: groupKey, payload: groupPayload });
      container.classList.add('relative', 'flex', 'flex-col', 'overflow-hidden', 'rounded-md', 'border');
      applyConsumerClass(container, slot);
      container.setAttribute('role', 'group');
      const headerId = `hspg${uuidv4()}`;
      container.setAttribute('aria-labelledby', headerId);

      const header = document.createElement('div');
      header.setAttribute('data-slot', 'slot-picker-slot-header');
      header.setAttribute('id', headerId);
      // A row, so the time and the description stand apart and a long description is cut short.
      header.classList.add('flex', 'justify-center', 'gap-1.5', 'text-center', 'px-2', 'py-1.5', 'text-sm', 'font-medium', 'border-b', 'bg-object-header', 'text-object-header-foreground');
      if (slot.tooltip) header.title = String(slot.tooltip);

      const headerTime = document.createElement('span');
      headerTime.classList.add('shrink-0');
      headerTime.textContent = slot.start;
      header.appendChild(headerTime);
      // The header's time is inset like the time of a slot.
      if (slot.start != null) collectTime('slot', slot.start);
      if (slot.description) {
        const headerDesc = document.createElement('span');
        headerDesc.classList.add('min-w-0', 'text-muted-foreground', 'truncate');
        headerDesc.textContent = slot.description;
        // The space draws nothing in a row. It separates the two in the name the group takes from this header, in every browser.
        header.append(' ', headerDesc);
      }
      container.appendChild(header);

      const tileWrap = document.createElement('div');
      // Padding + gap give each tile's outset selection ring room inside the
      // group's overflow-hidden bounds.
      tileWrap.classList.add('flex', 'flex-col', 'gap-1.5', 'p-1.5');

      slot.tiles.forEach((tile, i) => {
        const key = tileKey(dateStr, slot.start, i);
        const tileTime = tile.start ? timeRangeLabel(tile.start, tile.end) : groupTime;
        const descPart = `, ${tile.description || tileLabel(i)}`;
        const payload = {
          date: dateStr,
          start: tile.start ?? slot.start,
          end: tile.end ?? slot.end,
          available: tile.available !== false,
          description: tile.description ?? null,
          note: tile.note ?? null,
          color: tile.color ?? null,
          status: tile.status ?? null,
          tileIndex: i,
          item: tile,
          parent: slot,
        };
        const cell = buildCell({
          key,
          ariaLabel: `${dayLabel}, ${tileTime}${descPart}`,
          visibleTime: tile.start || null,
          item: tile,
          dataSlot: 'slot-picker-tile',
          isTile: true,
          payload,
        });
        tileWrap.appendChild(cell);
        // Only in slot mode - a tile (a patient in a shared slot) can be dropped onto another slot. Its click handler needs the suppression.
        if (dropMode === 'slot' && canDrag(tile, slot)) attachSlotDrag(cell, { raw: tile, payload, key, suppress: true });
      });

      container.appendChild(tileWrap);
      return container;
    }

    // === Context menu ===
    // One bubbling, cancelable `slot-contextmenu` for four gestures:
    // * a right-click (the native contextmenu event)
    // * ContextMenu key
    // * Shift+F10 on a focused cell
    // * Long touch press.
    // When the page cancels it (`@slot-contextmenu.prevent`), the native event is cancelled too so the browser's own menu does not show.

    const LONG_PRESS_MS = 500;
    let longPressTimer = null;
    let pressX = 0;
    let pressY = 0;
    // Set after a keyboard or long-press dispatch. The browser may fire a native
    // contextmenu for the same gesture (Chrome on keyup, Android after a long
    // press). It must only mirror the page's preventDefault, not dispatch again.
    // A real right-click always starts with a pointerdown, which clears a stale
    // flag first, as does the next keydown.
    let swallowNextContextmenu = null;
    // Set by a long press. The click the release then produces is a leftover of
    // the gesture, not a choice. It must neither select nor reach the page, where
    // a menu the press opened would take it for an outside click and close. The
    // mousedown before it must not pull focus out of that menu either.
    let longPressed = false;

    // The cell, tile or tile group an event target belongs to. The ghost clone carries data-key too but has no entry, so it never resolves.
    function resolveHit(target) {
      const node = target instanceof Element ? target.closest('[data-key]') : null;
      const info = node && infoByNode.get(node);
      return info ? { node, info } : null;
    }

    function dispatchContextMenu(info, x, y) {
      const event = new CustomEvent('slot-contextmenu', {
        bubbles: true,
        cancelable: true,
        detail: { slot: { ...info.payload, key: info.key, selected: selected.includes(info.key) }, x, y },
      });
      el.dispatchEvent(event);
      return event.defaultPrevented;
    }

    const cancelLongPress = () => {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    };

    const onContextMenu = (event) => {
      // Android fires one at about the long-press delay. It takes over from the timer.
      cancelLongPress();
      if (swallowNextContextmenu) {
        if (swallowNextContextmenu.prevent) event.preventDefault();
        swallowNextContextmenu = null;
        return;
      }
      const hit = resolveHit(event.target);
      if (hit && dispatchContextMenu(hit.info, event.clientX, event.clientY)) event.preventDefault();
    };

    const onKeyDown = (event) => {
      swallowNextContextmenu = null;
      if (event.key !== 'ContextMenu' && !(event.key === 'F10' && event.shiftKey)) return;
      const hit = resolveHit(event.target);
      if (!hit) return;
      event.preventDefault();
      // Anchored at the cell's bottom-left corner, where a browser would put it.
      const rect = hit.node.getBoundingClientRect();
      swallowNextContextmenu = { prevent: dispatchContextMenu(hit.info, rect.left, rect.bottom) };
    };

    const onPointerDown = (event) => {
      // Every press starts clean. A click suppression left by a drag or a long
      // press whose click never came, or a swallow flag left by a browser that
      // fired no native contextmenu for the keyboard gesture, must not eat this one.
      suppressClick = false;
      longPressed = false;
      swallowNextContextmenu = null;
      cancelLongPress();
      if (event.pointerType !== 'touch' || !event.isPrimary) return;
      const hit = resolveHit(event.target);
      if (!hit) return;
      pressX = event.clientX;
      pressY = event.clientY;
      longPressTimer = setTimeout(() => {
        longPressTimer = null;
        if (!hit.node.isConnected) return;
        // The press can no longer become a drag, and the click that follows the release is swallowed.
        abortDrag?.();
        longPressed = true;
        swallowNextContextmenu = { prevent: dispatchContextMenu(hit.info, pressX, pressY) };
      }, LONG_PRESS_MS);
    };

    const onPointerMove = (event) => {
      if (longPressTimer === null) return;
      if (Math.abs(event.clientX - pressX) >= DRAG_THRESHOLD || Math.abs(event.clientY - pressY) >= DRAG_THRESHOLD) cancelLongPress();
    };

    const onMouseDown = (event) => {
      if (longPressed) event.preventDefault();
    };

    // Capture phase, so neither the cell's own handler nor the page sees the click.
    const onClick = (event) => {
      if (!longPressed) return;
      longPressed = false;
      event.stopPropagation();
    };

    el.addEventListener('contextmenu', onContextMenu);
    el.addEventListener('keydown', onKeyDown);
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', cancelLongPress);
    el.addEventListener('pointercancel', cancelLongPress);
    el.addEventListener('mousedown', onMouseDown);
    el.addEventListener('click', onClick, true);

    // Now indicator: a red dot + hairline row inside today's slot list, sitting
    // below every slot that has already started. A single timeout aimed at the
    // next slot boundary (or midnight) keeps it moving without polling.

    let nowTimer = null;
    let nowIndicatorEl = null;
    let todaySlotList = null;
    let todayEntries = [];
    let renderedTodayStr = null;

    function buildNowIndicator() {
      const indicator = document.createElement('div');
      indicator.setAttribute('data-slot', 'slot-picker-now');
      indicator.setAttribute('aria-hidden', 'true');
      // -mx-2 cancels the slot list's p-2 so the line runs edge to edge.
      indicator.classList.add('flex', 'items-center', 'pointer-events-none', '-mx-2', 'overflow-visible', 'h-px');
      const dot = document.createElement('div');
      dot.classList.add('size-2', 'rounded-full', 'bg-red-500', 'flex-none');
      const line = document.createElement('div');
      line.classList.add('flex-1', 'h-px', 'bg-red-500');
      indicator.append(dot, line);
      return indicator;
    }

    // Insert the indicator before the first upcoming slot and return the
    // minutes-since-midnight of its next move: that slot's start, or midnight
    // when nothing is upcoming.
    function positionNowIndicator() {
      const now = new Date();
      const nowMins = now.getHours() * 60 + now.getMinutes();
      // A dragged slot can be parked in another column mid-drag, so anchor only
      // on entries still in today's list.
      const next = todayEntries.find((e) => e.startMins > nowMins && e.el.parentNode === todaySlotList);
      todaySlotList.insertBefore(nowIndicatorEl, next ? next.el : null);
      return next ? next.startMins : 24 * 60;
    }

    // setHours rolls a boundary of 1440 over to next-day 00:00.
    function scheduleNowTick(boundaryMins) {
      clearTimeout(nowTimer);
      const now = new Date();
      const target = new Date(now);
      target.setHours(0, boundaryMins, 0, 0);
      nowTimer = setTimeout(nowTick, Math.max(target - now, 1000));
    }

    function nowTick() {
      // Crossing midnight changes which column is today, so re-render. Otherwise
      // move only the indicator element, which never disturbs keyboard focus.
      if (!todaySlotList || toDateString(new Date()) !== renderedTodayStr) render();
      else scheduleNowTick(positionNowIndicator());
    }

    // The visible range, reported to the page as `range-change` whenever it moves.
    // Every report waits a microtask. The first render runs while Alpine still
    // initializes the host, so a listener written after the directive is not
    // attached yet. A later render may run inside the configuration effect, where
    // a handler's assignment to the configuration (loading the slots of the new
    // range) would be ignored, since a running effect never re-runs for its own writes.
    let announcedFrom = null;
    let announcedTo = null;
    let announcedDate = null;

    function announceRange(days) {
      const from = toDateString(days[0]);
      const to = toDateString(days[days.length - 1]);
      if (from === announcedFrom && to === announcedTo) return;
      announcedFrom = from;
      announcedTo = to;
      const date = toDateString(anchorDate);
      queueMicrotask(() => el.dispatchEvent(new CustomEvent('range-change', { bubbles: true, detail: { from, to, date } })));
    }

    // The day the picker was moved to, reported as `date-change` whenever it changes.
    // A day picked inside the range already shown moves no range, so it has an event of its own.
    function announceDate() {
      const date = toDateString(anchorDate);
      if (date === announcedDate) return;
      announcedDate = date;
      queueMicrotask(() => el.dispatchEvent(new CustomEvent('date-change', { bubbles: true, detail: { date } })));
    }

    // Render

    const dtf = createDateTimeFormatCache();

    // Focuses the node a render built in place of the focused one.
    // That is the slot or tile with the same key, wherever it is now, or the header button of the same day.
    // When that one is gone or no longer a button, focus moves to the first button of the day, and then to the day grid, so it never falls to the page.
    // The day grid takes focus out of the tab order, unless it scrolls and is a tab stop already (see `syncScrollTabStop`).
    function restoreFocus({ key, date }) {
      const same = key !== null && Array.from(dayGrid.querySelectorAll('button[data-key]')).find((button) => button.getAttribute('data-key') === key);
      const col = Array.from(dayGrid.children).find((c) => c.getAttribute('data-date') === date);
      const target = same || col?.querySelector('button') || scrollBody;
      if (target === scrollBody && !scrollBody.hasAttribute('tabindex')) scrollBody.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }

    function render() {
      // A drawing reads the language and the labels as they are now, so a label whose change is not reported yet asks for no drawing of its own.
      stale = false;
      labelObserver.takeRecords();
      // A render replaces every node of the grid, the focused one included.
      // Its key (a day header has none) and its day are held, so focus can follow to the new node.
      const focused = activeElement();
      const heldFocus = dayGrid.contains(focused) ? { key: focused.getAttribute('data-key'), date: focused.closest('[data-slot="slot-picker-day"]').getAttribute('data-date') } : null;
      const days = Array.from({ length: dayCount }, (_, i) => addDays(currentDate, i));

      // Reset the now-indicator bookkeeping. Today's column repopulates it below.
      const now = new Date();
      clearTimeout(nowTimer);
      nowIndicatorEl = null;
      todaySlotList = null;
      todayEntries = [];
      renderedTodayStr = toDateString(now);

      // Heading: exposed as reactive state. `x-h-slot-picker-title` control renders it.
      const shortFmt = dtf(locale, { day: 'numeric', month: 'short' });
      const longFmt = dtf(locale, { day: 'numeric', month: 'short', year: 'numeric' });
      // Never read back from the state. The configuration effect would follow the title and build the grid a second time after every move of the range.
      const title = days.length === 1 ? longFmt.format(days[0]) : `${shortFmt.format(days[0])} - ${longFmt.format(days[days.length - 1])}`;
      state.title = title;
      scrollBody.setAttribute('aria-label', title);

      dayGrid.className = '';
      if (responsive) {
        // Opt-in: collapse to a single stacked column below md, then dayCount
        // columns at md and up (md: switches the dividers from horizontal to vertical).
        // Only the side-by-side columns fill the scroll area, stretched stacked days would each end in blank space.
        dayGrid.classList.add('grid', 'grid-cols-1', `md:grid-cols-${dayCount}`, 'divide-y', 'md:divide-y-0', 'md:divide-x', 'md:min-h-full');
      } else {
        // Default: never collapse. Always dayCount columns with vertical dividers.
        // In a narrow container the columns shrink to their day header's width,
        // then the scroll body scrolls sideways. `min-w-min` grows the grid's box
        // with its columns, so resolveDayColumn's clamp still reaches every day.
        // `min-h-full` stretches the columns and their dividers to the bottom of a picker taller than its slots.
        dayGrid.classList.add('grid', 'divide-x', 'min-w-min', 'min-h-full');
        dayGrid.style.gridTemplateColumns = `repeat(${dayCount},minmax(min-content,1fr))`;
      }

      dayGrid.replaceChildren();
      cellByKey.clear();
      dragByKey.clear();
      dayCols = [];
      headerObserver.disconnect();
      dayHeaders = [];

      const dayNameFmt = dtf(locale, { weekday: 'long' });
      const dateFmt = dtf(locale, { day: 'numeric', month: 'long' });
      // A description on any visible day gives every header its row, so the headers stay level.
      const describedRange = days.some((day) => (dayDetails[toDateString(day)] || {}).description);

      days.forEach((day) => {
        const dateStr = toDateString(day);
        const today = isToday(day);
        const dayLabel = `${dayNameFmt.format(day)}, ${dateFmt.format(day)}`;
        const details = dayDetails[dateStr] || {};

        // Day column - a labeled group so the day is announced for its slots.
        // The page's data never replaces the picker's own attributes, and its classes go after the picker's own.
        const col = document.createElement('div');
        applyConsumerData(col, details, OWN_DAY_DATA);
        col.setAttribute('data-slot', 'slot-picker-day');
        col.setAttribute('data-date', dateStr);
        col.classList.add('flex', 'flex-col');
        applyConsumerClass(col, details);

        const dayDisabled = isDayDisabled(dateStr, day.getDay()) || isDayOutOfRange(day);
        // A disabled day's header stays plain text, as inert as the rest of its column.
        const headerButton = clickableHeaders && !dayDisabled;

        // Day header: the day name and the localized date, the day's description
        // when any visible day has one, and the day's icon markers in its top corners.
        // With `clickableHeaders` it is a button dispatching `day-click`, so its
        // rows are spans (a button may not contain divs).
        const hdr = document.createElement(headerButton ? 'button' : 'div');
        hdr.classList.add('sticky', 'top-0', 'border-b', 'p-2', 'text-center', 'bg-background', 'z-1');
        // The default layout's columns are as wide as their header's unwrapped
        // rows. The responsive layout's columns never grow, so its rows wrap.
        if (!responsive) hdr.classList.add('whitespace-nowrap');
        hdr.setAttribute('data-slot', 'slot-picker-header');
        const headerId = `hsp${uuidv4()}`;
        hdr.setAttribute('id', headerId);
        col.setAttribute('role', 'group');
        col.setAttribute('aria-labelledby', headerId);
        if (headerButton) {
          hdr.type = 'button';
          // The same hover as an uncolored slot, and an inset focus ring.
          // The header sits flush against the scroll body, which would clip an outset one.
          hdr.classList.add('w-full', 'cursor-pointer', 'transition-colors', ...UNSELECTED_UNCOLORED, 'focus-visible:outline-none', 'focus-visible:inset-ring-[calc(var(--spacing)*0.75)]', 'focus-visible:inset-ring-ring/50');
          hdr.addEventListener('click', () => el.dispatchEvent(new CustomEvent('day-click', { bubbles: true, detail: { date: dateStr } })));
        }
        const rowTag = headerButton ? 'span' : 'div';

        const nameEl = document.createElement(rowTag);
        nameEl.classList.add('text-sm', 'font-semibold', 'leading-tight');
        if (headerButton) nameEl.classList.add('block');
        nameEl.textContent = dayNameFmt.format(day);

        const dateEl = document.createElement(rowTag);
        dateEl.classList.add('text-xs', 'text-muted-foreground');
        if (headerButton) dateEl.classList.add('block');
        dateEl.textContent = dateFmt.format(day);

        if (today && !dayDisabled) {
          hdr.classList.add('inset-shadow-[0_-.188rem_var(--primary)]');
          // The line is visual only, so the day's group carries the state for assistive technology.
          col.setAttribute('aria-current', 'date');
        }

        hdr.append(nameEl, dateEl);
        // Inside the header, so the description is part of the day's name.
        if (describedRange) hdr.appendChild(makeDayDescription(rowTag, details));
        // Markers sit in the header's top corners like a cell's icons, so a day with markers keeps the height of its neighbours.
        // The sticky header is the markers' positioned ancestor.
        // Deprecated in 3.8.0: `dayIcons` is replaced by the `icons` of `dayDetails`. Remove this branch in the next major version.
        const marks = normalizeIcons(details.icons ? details : { icons: dayIcons[dateStr] });
        const leftMarks = makeIconGroup(marks.left, 'left', HEADER_ICONS.left);
        if (leftMarks) hdr.appendChild(leftMarks);
        const rightMarks = makeIconGroup(marks.right, 'right', HEADER_ICONS.right);
        if (rightMarks) hdr.appendChild(rightMarks);
        // Absolute markers take no room, so reserve it on both sides (the rows stay centered), or a column as narrow as its header puts them over the day name.
        if (leftMarks || rightMarks) hdr.classList.add('px-5');
        col.appendChild(hdr);
        dayHeaders.push(hdr);
        headerObserver.observe(hdr);

        if (dayDisabled) {
          const placeholder = document.createElement('div');
          placeholder.classList.add('flex', 'flex-1', 'items-center', 'justify-center', 'py-4', 'text-sm', 'text-muted-foreground');
          // A column is as tall as the day with the most slots, so a label centered in it would scroll out of view.
          // A sticky box's percentage insets are taken from the scroll area's height, which holds the label in the middle of the visible part of its column, below the header.
          // 0.625rem is half of the label's line.
          const label = document.createElement('span');
          label.classList.add('sticky');
          label.style.top = 'calc(50% + var(--h-slot-picker-header, 0rem) / 2 - 0.625rem)';
          label.style.bottom = 'calc(50% - var(--h-slot-picker-header, 0rem) / 2 - 0.625rem)';
          label.textContent = unavailableLabel();
          placeholder.appendChild(label);
          col.appendChild(placeholder);
          dayGrid.appendChild(col);
          return;
        }
        // Slot list: a chronological vertical stack per day.
        // Its content should never size the column, so a long description clips instead of widening the day.
        const slotList = document.createElement('div');
        slotList.classList.add('flex', 'flex-col', 'gap-1', 'p-2', 'contain-inline-size');
        dayCols.push({ el: col, date: dateStr, list: slotList });

        const slots = getSlotsForDay(dateStr);
        const trackNow = showNowIndicator && today;
        // The responsive layout's columns never grow, so they get no sizer rows.
        dayTimes = responsive ? null : new Map();

        slots.forEach((slot) => {
          const key = slotKey(dateStr, slot.start);
          const payload = slotPayload(dateStr, slot);
          let node;
          if (Array.isArray(slot.tiles) && slot.tiles.length) {
            node = buildGroup({ dateStr, dayLabel, slot, key, payload });
            if (canDrag(slot)) {
              // The group drags as a whole. A press that starts on a tile stays
              // a tile interaction, and no click suppression is needed because
              // the container has no click handler of its own.
              attachSlotDrag(node, {
                raw: slot,
                payload,
                key,
                canStart: (e) => !e.target.closest('[data-slot="slot-picker-tile"]'),
              });
            }
          } else {
            const timeLabel = timeRangeLabel(slot.start, slot.end);
            const descPart = slot.description ? `, ${slot.description}` : '';
            node = buildCell({
              key,
              ariaLabel: `${dayLabel}, ${timeLabel}${descPart}`,
              visibleTime: slot.start,
              item: slot,
              dataSlot: 'slot-picker-cell',
              isTile: false,
              payload,
            });
            if (canDrag(slot)) attachSlotDrag(node, { raw: slot, payload, key, suppress: true });
          }
          slotList.appendChild(node);
          // The now indicator is positioned against these start times. A start-less
          // slot counts as already started (timeToMins would throw on it).
          if (trackNow) todayEntries.push({ el: node, startMins: slot.start ? timeToMins(slot.start) : -1 });
        });

        if (trackNow) {
          todaySlotList = slotList;
          nowIndicatorEl = buildNowIndicator();
        }

        col.appendChild(slotList);
        // After the list, which stays the header's next sibling.
        if (dayTimes) col.append(...makeTimeSizers());
        dayTimes = null;
        dayGrid.appendChild(col);
      });

      // Place the indicator and arm a single timeout for its next move. When today
      // is not visible but tomorrow is, the midnight tick re-renders so the
      // indicator appears in the new today column.
      if (showNowIndicator) {
        if (todaySlotList) scheduleNowTick(positionNowIndicator());
        else if (days.some((d) => toDateString(d) === toDateString(addDays(now, 1)))) scheduleNowTick(24 * 60);
      }

      if (heldFocus) restoreFocus(heldFocus);
      resumeDrag?.();
      updateNavState();
      announceRange(days);
      announceDate();
    }

    // Calendar popover: jump the first day to any date via the shared calendar widget.
    // Built lazily on the first x-h-slot-picker-calendar registration, so a picker whose
    // toolbar has no calendar control never creates the popover or its month grid.
    let calState = null;
    let calPopover = null;
    let calWidget = null;
    let stopNavForwarding = null;
    let closeCalendar = null;
    let syncCalendarToCurrent;
    // The calendar's own change event is internal, so keep it from bubbling out as a
    // slot-picker change. Defined once, wired only when the popover is built.
    const containChange = (event) => event.stopPropagation();

    function createCalPopover() {
      if (calPopover) return;

      calState = Alpine.reactive({ expanded: false });

      calPopover = document.createElement('div');
      calPopover.setAttribute('id', calControls);
      calPopover.setAttribute('role', 'dialog');
      calPopover.setAttribute('aria-modal', 'true');
      calPopover.setAttribute('tabindex', '-1');
      calPopover.setAttribute('data-align', 'bottom-end');
      calPopover.setAttribute('data-slot', 'slot-picker-calendar');
      // Stay hidden until the registered trigger's setupPopover takes over.
      calPopover.classList.add('hidden');
      el.appendChild(calPopover);
      calPopover.addEventListener('change', containChange);

      // Forward the host's calendar nav labels onto the popover so the widget's prev/next
      // month/year buttons can be localized. Without this they fall back to English.
      stopNavForwarding = forwardCalendarNavAria(el, calPopover);

      let syncingCalendar = false;
      calWidget = createCalendarWidget(original, calPopover, {
        Alpine,
        onSelectionChanged: () => {
          if (syncingCalendar) return;
          const selectedDate = calWidget.getSelected();
          if (selectedDate) {
            anchorDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
            currentDate = alignWeek(anchorDate);
            showMove();
          }
          calState.expanded = false;
          calAnchor?.focus();
        },
        onEscape: () => {
          calState.expanded = false;
          calAnchor?.focus();
        },
        onInvalidModel: () => {},
        onModelValid: () => {},
        stopNavPropagation: true,
        tableFullWidth: false,
        cycleSelectionTab: true,
      });
      // Catch up on any locale/firstDay/bounds config applied before this widget existed.
      syncCalendarConfig();

      // Mark the day the picker was moved to in the calendar without firing a selection.
      // The calendar deselects a marked day that is clicked, so marking the first visible day would keep it from being picked.
      syncCalendarToCurrent = () => {
        syncingCalendar = true;
        calWidget.setSelectedAndSync(new Date(anchorDate));
        calWidget.render();
        syncingCalendar = false;
      };

      closeCalendar = (event) => {
        if (event && (eventInsidePicker(calPopover, event) || eventInsidePicker(calAnchor, event))) return;
        calState.expanded = false;
        removeDismiss(el, 'click', closeCalendar);
      };
    }

    // An x-h-slot-picker-calendar control registers its button here. The picker owns the
    // popover, widget, and dismiss. It builds the popover on first use, anchors it to the
    // trigger, names the dialog after the trigger, and wires the toggle using the control's
    // own effect/cleanup so teardown follows it.
    state.registerCalendar = (button, ctx) => {
      createCalPopover();
      calAnchor = button;
      if (!button.id) button.id = `hspb${uuidv4()}`;
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-controls', calControls);
      // The dialog takes its accessible name from the trigger button.
      calPopover.setAttribute('aria-labelledby', button.id);
      setupPopover(calPopover, {
        anchor: button,
        pickerState: { state: calState },
        effect: ctx.effect,
        cleanup: ctx.cleanup,
        onOpen: () => {
          syncCalendarToCurrent();
          calWidget.focusDay();
        },
      });
      const onCalBtn = () => {
        calState.expanded = !calState.expanded;
        Alpine.nextTick(() => {
          if (removed) return;
          if (calState.expanded) addDismiss(el, 'click', closeCalendar);
          else removeDismiss(el, 'click', closeCalendar);
        });
      };
      button.addEventListener('click', onCalBtn);
      ctx.effect(() => button.setAttribute('aria-expanded', String(calState.expanded)));
      ctx.cleanup(() => button.removeEventListener('click', onCalBtn));
    };

    // Config

    // Mirror the locale, first day and bounds onto the calendar popover, so it
    // starts its weeks on the same day and out-of-range days can't be picked there either.
    function syncCalendarConfig() {
      if (calWidget) calWidget.setConfig({ locale, firstDay: firstDay ?? 0, min: minDate ?? undefined, max: maxDate ?? undefined });
    }

    function setConfig(config) {
      // A configuration that is gone is no longer written to, so the picker's own moves render directly.
      if (!config) {
        boundConfig = null;
        return;
      }
      const previousCount = dayCount;
      const previousFirstDay = firstDay;
      if (config.days !== undefined) {
        daysByBreakpoint = config.days !== null && typeof config.days === 'object' ? config.days : null;
        if (daysByBreakpoint) watchBreakpoints();
        dayCount = daysByBreakpoint ? resolveDayCount() : toDayCount(config.days);
      }
      if (config.start !== undefined) slotStart = config.start;
      if (config.end !== undefined) slotEnd = config.end;
      if (config.step !== undefined) slotStep = Number(config.step);
      if (config.slots !== undefined) explicitSlots = Array.isArray(config.slots) ? config.slots : null;
      if (config.fillEmptyDays !== undefined) fillEmptyDays = !!config.fillEmptyDays;
      if (config.multiple !== undefined) multiple = !!config.multiple;
      if (config.showNowIndicator !== undefined) showNowIndicator = !!config.showNowIndicator;
      if (config.draggable !== undefined) draggable = !!config.draggable;
      if (config.dropMode !== undefined) dropMode = config.dropMode === 'slot' ? 'slot' : 'reorder';
      if (config.clickableHeaders !== undefined) clickableHeaders = !!config.clickableHeaders;
      // Deprecated in 3.8.0: `dayIcons` is replaced by the `icons` of `dayDetails`. Remove this line and the `dayIcons` variable in the next major version.
      if (config.dayIcons !== undefined) dayIcons = config.dayIcons && typeof config.dayIcons === 'object' ? config.dayIcons : {};
      if (config.dayDetails !== undefined) dayDetails = config.dayDetails && typeof config.dayDetails === 'object' ? config.dayDetails : {};
      let calChanged = false;
      if (config.firstDay !== undefined) {
        firstDay = config.firstDay === null ? null : Number(config.firstDay) || 0;
        calChanged = true;
      }
      if (config.locale !== undefined) {
        configLocale = config.locale;
        locale = resolveLocale(configLocale);
        calChanged = true;
      }
      if (config.disabledDates !== undefined) disabledDates = Array.isArray(config.disabledDates) ? config.disabledDates : [];
      if (config.disabledDays !== undefined) disabledDays = Array.isArray(config.disabledDays) ? config.disabledDays : [];
      if (config.minDate !== undefined) {
        minDate = toDay(config.minDate, 'minDate');
        calChanged = true;
      }
      if (config.maxDate !== undefined) {
        maxDate = toDay(config.maxDate, 'maxDate');
        calChanged = true;
      }
      if (calChanged) syncCalendarConfig();
      // Last, so a week alignment sees this call's days and first day.
      // A picker that just became a week view shows the week of its anchor, one that just left it starts on the anchor.
      // Any other configuration leaves the window where the user paged it.
      const weekChanged = dayCount !== previousCount || (dayCount === 7 && firstDay !== previousFirstDay);
      let dateChanged = false;
      // A `date` that is missing, empty or not a real day counts as not set.
      // The picker keeps the day it shows, and the configuration effect writes that day back.
      const next = toDay(config.date, 'date');
      if (next) {
        const key = toDateString(next);
        // `date` holds the day shown, so another day is one the page set.
        // A new configuration object that repeats the page's last date is a reload, and keeps the days in view.
        if (key !== heldDate && !(config !== boundConfig && key === appliedDate)) {
          appliedDate = key;
          anchorDate = next;
          dateChanged = true;
        }
        heldDate = key;
      } else {
        heldDate = null;
      }
      boundConfig = config;
      if (dateChanged || weekChanged) currentDate = alignWeek(anchorDate);
      clampCurrentDate();
    }

    // Set by a change of the page's language or of a label, until the next drawing.
    let stale = false;
    // A microtask and a tick cannot be cancelled, so one that is waiting reads this.
    let removed = false;

    // A language switch changes `<html lang>`, the bound labels and often the configuration in one go, and each is reported on its own.
    // So the drawing for a report waits for a microtask, and a drawing made by then has read it all.
    function queueRedraw() {
      if (stale) return;
      stale = true;
      queueMicrotask(() => {
        if (stale && !removed) render();
      });
    }

    // A bound label that changes later, on a language switch, is applied immediately.
    // The observer is made before the first drawing, since every drawing reads what it has not reported yet.
    const labelObserver = new MutationObserver(queueRedraw);
    labelObserver.observe(el, { attributes: true, attributeFilter: ['data-unavailable-label', 'data-time-range-label', 'data-tile-label'] });

    if (expression) {
      const evaluate = evaluateLater(expression);
      effect(() =>
        evaluate((config) => {
          setConfig(config);
          // A `date` that counts as not set, one a bound held back or one a reload repeated is not the day shown.
          // A running effect never re-runs for its own write, so the grid is still built once.
          writeDate();
          render();
        })
      );
    } else {
      render();
    }

    // Without a configured `locale` the days are named in the page's language, so a change of it draws them again.
    const stopLanguage = observeDocumentLanguage(() => {
      const next = resolveLocale(configLocale);
      if (next === locale) return;
      locale = next;
      syncCalendarConfig();
      queueRedraw();
    });

    // Sync `x-model` with the selection from an external value, marking the cells in place as a click does.
    // A click has already written the model, so nothing differs then.
    effect(() => {
      if (!hasModel()) return;
      const val = el._x_model.get();
      const desired = val === null || val === undefined || val === '' ? [] : Array.isArray(val) ? val.map(String) : [String(val)];
      if (sameSelection(desired, selected)) return;
      const prev = selected;
      selected = desired;
      markSelection(prev);
    });

    cleanup(() => {
      abortDrag?.();
      breakpointQueries?.forEach(({ query }) => query.removeEventListener('change', onBreakpointChange));
      resizeObserver.disconnect();
      headerObserver.disconnect();
      removed = true;
      labelObserver.disconnect();
      stopLanguage();
      cancelLongPress();
      el.removeEventListener('contextmenu', onContextMenu);
      el.removeEventListener('keydown', onKeyDown);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', cancelLongPress);
      el.removeEventListener('pointercancel', cancelLongPress);
      el.removeEventListener('mousedown', onMouseDown);
      el.removeEventListener('click', onClick, true);
      clearTimeout(nowTimer);
      if (calPopover) {
        stopNavForwarding();
        calWidget.cleanup();
        calPopover.removeEventListener('change', containChange);
        removeDismiss(el, 'click', closeCalendar);
      }
    });
  });

  Alpine.directive('h-slot-picker-previous', (el, { original }, { effect, cleanup, Alpine }) => {
    const host = findAncestorState(Alpine, el, '_h_slot_picker');
    if (!host) throw new Error(`${original} must be inside a slot picker`);
    const api = host._h_slot_picker;
    const onClick = () => api.previous();
    el.addEventListener('click', onClick);
    effect(() => {
      const disabled = !api.canPrev;
      el.disabled = disabled;
      el.setAttribute('aria-disabled', String(disabled));
    });
    cleanup(() => el.removeEventListener('click', onClick));
  });

  Alpine.directive('h-slot-picker-next', (el, { original }, { effect, cleanup, Alpine }) => {
    const host = findAncestorState(Alpine, el, '_h_slot_picker');
    if (!host) throw new Error(`${original} must be inside a slot picker`);
    const api = host._h_slot_picker;
    const onClick = () => api.next();
    el.addEventListener('click', onClick);
    effect(() => {
      const disabled = !api.canNext;
      el.disabled = disabled;
      el.setAttribute('aria-disabled', String(disabled));
    });
    cleanup(() => el.removeEventListener('click', onClick));
  });

  Alpine.directive('h-slot-picker-today', (el, { original }, { cleanup, Alpine }) => {
    const host = findAncestorState(Alpine, el, '_h_slot_picker');
    if (!host) throw new Error(`${original} must be inside a slot picker`);
    const api = host._h_slot_picker;
    const onClick = () => api.today();
    el.addEventListener('click', onClick);
    cleanup(() => el.removeEventListener('click', onClick));
  });

  Alpine.directive('h-slot-picker-title', (el, { original, modifiers }, { effect, Alpine }) => {
    const host = findAncestorState(Alpine, el, '_h_slot_picker');
    if (!host) throw new Error(`${original} must be inside a slot picker`);
    const api = host._h_slot_picker;
    // `.text-only` suppresses all built-in styling so the consumer can style the
    // title (or its wrapper) themselves. The text, data-slot, and aria-live remain.
    if (!modifiers.includes('text-only')) el.classList.add('flex-1', 'text-sm', 'font-semibold', 'text-center', 'leading-tight', 'line-clamp-3');
    if (!el.hasAttribute('aria-live')) el.setAttribute('aria-live', 'polite');
    el.setAttribute('data-slot', 'slot-picker-title');
    effect(() => {
      el.textContent = api.title;
    });
  });

  Alpine.directive('h-slot-picker-calendar', (el, { original }, { effect, cleanup, Alpine }) => {
    const host = findAncestorState(Alpine, el, '_h_slot_picker');
    if (!host) throw new Error(`${original} must be inside a slot picker`);
    host._h_slot_picker.registerCalendar(el, { effect, cleanup });
  });
}
