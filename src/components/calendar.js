import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom';
import { addMonths, createCalendarWidget, isToday, nextFocusDate, parseDateValue, sameDay, startOfWeek, toDateString } from '../common/calendar';
import { attachDayDrag, capturePointer, DRAG_THRESHOLD, releasePointer } from '../common/drag';
import { colorClasses } from '../common/event-colors';
import { activeElement, focusTrap } from '../common/focus-trap';
import { ChevronDown, ChevronLeft, ChevronRight, createSvg } from '../common/icons';
import { createDateTimeFormatCache } from '../common/intl';
import { findModelAttribute, rejectModelEventModifiers } from '../common/model';
import { eventInsidePicker } from '../common/picker-popover';
import { syncScrollTabStop } from '../common/scroll-tab-stop';
import { observeDocumentLanguage, resolveLocale } from '../utils/language';
import uuidv4 from '../utils/uuid';

export default function (Alpine) {
  Alpine.directive('h-calendar-inline', (el, { original, expression }, { effect, evaluateLater, cleanup }) => {
    rejectModelEventModifiers(Alpine, el, original);
    el.classList.add('gap-2', 'p-2', 'overflow-visible', 'data-[invalid=true]:inset-ring-[calc(var(--spacing)*0.75)]', 'data-[invalid=true]:inset-ring-negative/20', 'dark:data-[invalid=true]:inset-ring-negative/40');
    el.setAttribute('tabindex', '-1');
    el.setAttribute('data-slot', 'calendar-inline');

    const widget = createCalendarWidget(original, el, {
      Alpine,
      onSelectionChanged: () => el.setAttribute('data-invalid', 'false'),
      onEscape: () => {},
      onInvalidModel: () => el.setAttribute('data-invalid', 'true'),
      onModelValid: () => el.setAttribute('data-invalid', 'false'),
      stopNavPropagation: false,
      tableFullWidth: true,
    });

    if (expression) {
      const getConfig = evaluateLater(expression);
      effect(() => {
        getConfig((config) => {
          widget.setConfig(config);
        });
      });
    } else {
      widget.setConfig({});
    }
    // A configuration without `locale` formats for the page's language.
    cleanup(observeDocumentLanguage(widget.refreshLocale));

    if (Object.prototype.hasOwnProperty.call(el, '_x_model')) {
      const modelExpression = findModelAttribute(Alpine, el)?.value;
      const evaluateModel = evaluateLater(modelExpression);

      effect(() => {
        evaluateModel((value) => {
          // An emptied model is valid too.
          if (widget.applyModel(value)) el.setAttribute('data-invalid', 'false');
        });
      });
    }

    cleanup(() => widget.cleanup());
  });

  Alpine.directive('h-calendar', (el, { expression }, { effect, evaluateLater, cleanup, Alpine }) => {
    let view = 'month';
    let focusDate = new Date();
    focusDate.setHours(0, 0, 0, 0);
    // The day with keyboard focus within the grid (roving tabindex anchor).
    let focusedDay = new Date(focusDate);
    // Set when a keyboard action triggered the re-render, so we restore focus.
    let pendingFocus = false;
    let events = [];
    // The configured `locale`, which falls back to the page's language when it is not set.
    let configLocale;
    let locale = resolveLocale();
    let firstDay = 0;
    let showNowIndicator = true;
    let showViewSwitcher = true;
    let scrollTo = 'now';
    let currentTrimAll = null;
    // Keeps the time grid's scroll padding level with its sticky header, so a
    // focused event is never scrolled underneath it.
    let currentStickyPad = null;
    // Keeps the time grid a tab stop while it can scroll, so the keyboard reaches
    // it in every browser, and out of the tab order once it fits.
    let currentTabStop = null;
    // The time grid's initial scroll, saved until the grid has a scroll box that could use it.
    let pendingScroll = null;
    // The frame that finishes the time grid's layout after a drawing.
    // One waits at a time, and none once the calendar is removed, since a background tab runs no frames and a waiting one keeps the calendar in memory.
    let gridFrame = 0;
    // Set by a change of the page's language or of a label the view shows, until the next drawing.
    let stale = false;
    // A microtask cannot be cancelled, so the one that is waiting reads this.
    let removed = false;
    let draggable = false;
    let dragStep = 15;
    // Set when a drag just completed so the click that follows it does not fire event-click.
    let suppressClick = false;
    // The draggable event elements of the current render by key, with what their drag needs, so a drag in flight carries on after a render.
    const dragByKey = new Map();
    // Hands the drag in flight to the element a render built for the same event on the same day (see attachTimedDrag).
    let resumeDrag = null;
    // The time grid's scroll position a render keeps instead of applying `scrollTo`.
    let keptScroll = null;
    // The last `view` and `date` the page set.
    let appliedView = null;
    let appliedDate = null;
    // `view` and `date` are two-way.
    // The calendar writes the view and the day the user moved to back to them (see writeBack).
    // The configuration object last applied, and the `view` and `date` it holds as last read or written.
    let boundConfig = null;
    let heldView = null;
    let heldDate = null;
    // Set while a move the user made, waits for the configuration to re-run for the view and date it wrote.
    let userMoved = false;
    // The day the last render marked as today, the hook that moves the week and day views' current-time line, and the timer that follows the clock.
    let markedDay = null;
    let currentNowLine = null;
    let clockTimer = null;

    // The ring for a focused time grid is drawn inside the calendar by an overlay, since the grid's sticky header paints above an outline on the grid or on the calendar.
    // The overlay sits above the header's `z-30` and below the overflow popover's `z-50`.
    // Its `relative` has no specificity, so a page that positions the calendar keeps that position.
    el.classList.add(
      'flex',
      'flex-col',
      'h-full',
      'overflow-hidden',
      '[:where(&)]:relative',
      'after:pointer-events-none',
      'after:absolute',
      'after:inset-0',
      'after:z-40',
      'after:rounded-[inherit]',
      'after:outline-ring/50',
      'after:-outline-offset-[--spacing(0.75)]',
      '[&:has([data-slot=calendar-time-grid]:focus-visible)]:after:outline-[--spacing(0.75)]'
    );
    el.setAttribute('data-slot', 'calendar');
    // Right-to-left is not supported yet, so the calendar keeps its left-to-right layout on such a page.
    el.setAttribute('dir', 'ltr');
    el.setAttribute('role', 'group');
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', 'Calendar');

    // === Toolbar ===
    const toolbar = document.createElement('div');
    toolbar.classList.add('flex', 'items-center', 'p-1', 'md:p-2', 'border-b', 'flex-none', 'gap-1', 'md:gap-2');

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.setAttribute(Alpine.prefixed('h-button'), '');
    prevBtn.setAttribute('data-variant', 'transparent');
    prevBtn.setAttribute('data-size', 'icon');
    prevBtn.appendChild(createSvg({ icon: ChevronLeft, classes: 'size-4 shrink-0 pointer-events-none', attrs: { 'aria-hidden': 'true', role: 'presentation' } }));

    const todayBtn = document.createElement('button');
    todayBtn.type = 'button';
    todayBtn.setAttribute(Alpine.prefixed('h-button'), '');
    todayBtn.setAttribute('data-variant', 'outline');

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.setAttribute(Alpine.prefixed('h-button'), '');
    nextBtn.setAttribute('data-variant', 'transparent');
    nextBtn.setAttribute('data-size', 'icon');
    nextBtn.appendChild(createSvg({ icon: ChevronRight, classes: 'size-4 shrink-0 pointer-events-none', attrs: { 'aria-hidden': 'true', role: 'presentation' } }));

    const navGroup = document.createElement('div');
    navGroup.classList.add('flex', 'items-center', 'gap-1');
    navGroup.append(prevBtn, todayBtn, nextBtn);

    const periodLabel = document.createElement('h2');
    periodLabel.classList.add('flex-1', 'text-xs', 'md:text-sm', 'font-semibold', 'text-center', 'leading-snug', 'line-clamp-2');
    periodLabel.setAttribute('aria-live', 'polite');
    periodLabel.setAttribute('id', `hcl${uuidv4()}`);

    // `label` is set by `applyLabels` below.
    const VIEW_OPTIONS = [
      { key: 'day', attr: 'data-day-label', fallback: 'Day' },
      { key: 'week', attr: 'data-week-label', fallback: 'Week' },
      { key: 'month', attr: 'data-month-label', fallback: 'Month' },
      { key: 'year', attr: 'data-year-label', fallback: 'Year' },
    ];

    // The view switcher is a dropdown built from the h-menu directive.
    const viewSwitcher = document.createElement('div');

    const viewTriggerLabel = document.createElement('span');
    const viewTrigger = document.createElement('button');
    viewTrigger.type = 'button';
    viewTrigger.setAttribute(Alpine.prefixed('h-button'), '');
    viewTrigger.setAttribute('data-variant', 'outline');
    viewTrigger.setAttribute(`${Alpine.prefixed('h-menu-trigger')}.dropdown.chevron`, '');
    viewTrigger.append(viewTriggerLabel, createSvg({ icon: ChevronDown, classes: 'size-4 shrink-0 opacity-70', attrs: { 'aria-hidden': 'true', role: 'presentation' } }));

    const viewMenu = document.createElement('ul');
    viewMenu.setAttribute(Alpine.prefixed('h-menu'), '');
    const viewItems = {};
    VIEW_OPTIONS.forEach(({ key }) => {
      const li = document.createElement('li');
      li.setAttribute(Alpine.prefixed('h-menu-item'), '');
      li.addEventListener('click', () => switchView(key));
      viewMenu.appendChild(li);
      viewItems[key] = li;
    });

    function applyLabels() {
      prevBtn.setAttribute('aria-label', el.getAttribute('data-aria-prev') || 'Previous');
      todayBtn.textContent = el.getAttribute('data-today-label') || 'Today';
      nextBtn.setAttribute('aria-label', el.getAttribute('data-aria-next') || 'Next');
      viewMenu.setAttribute('aria-label', el.getAttribute('data-aria-views') || 'Change view');
      VIEW_OPTIONS.forEach((option) => {
        option.label = el.getAttribute(option.attr) || option.fallback;
        viewItems[option.key].textContent = option.label;
      });
    }
    applyLabels();

    viewSwitcher.append(viewTrigger, viewMenu);

    toolbar.append(navGroup, periodLabel, viewSwitcher);
    el.appendChild(toolbar);
    Alpine.initTree(toolbar);

    // The views take the page background wherever the calendar sits. The toolbar shows the page or card behind it.
    const viewArea = document.createElement('div');
    viewArea.setAttribute('data-slot', 'calendar-view');
    viewArea.classList.add('flex', 'flex-col', 'flex-1', 'min-h-0', 'overflow-hidden', 'bg-background');
    el.appendChild(viewArea);

    // Shared popover for "+N more" overflow
    const overflowPopover = document.createElement('div');
    overflowPopover.classList.add('fixed', 'hidden', 'z-50', 'bg-popover', 'text-popover-foreground', 'border', 'rounded-md', 'shadow-md', 'w-auto', 'flex', 'flex-col');
    overflowPopover.setAttribute('role', 'dialog');
    overflowPopover.setAttribute('aria-modal', 'true');
    // Holds focus itself when the list is empty, without becoming a tab stop.
    overflowPopover.setAttribute('tabindex', '-1');
    overflowPopover.setAttribute('id', `hco${uuidv4()}`);
    el.appendChild(overflowPopover);
    // Tab and Shift+Tab cycle within the popover instead of walking out of an
    // open dialog into the grid it covers.
    const overflowTrap = focusTrap(overflowPopover);
    let overflowAutoUpdate = null;
    let overflowOutsideHandler = null;
    let overflowKeydownHandler = null;
    let overflowTrigger = null;

    function closeOverflowPopover(restoreFocus = false) {
      overflowPopover.classList.add('hidden');
      // `dispose` rather than `release`. The explicit restore below is the one
      // that runs, since Safari leaves a clicked button unfocused and the trap
      // would then have recorded the document body as the opener.
      overflowTrap.dispose();
      overflowTrigger?.setAttribute('aria-expanded', 'false');
      if (overflowAutoUpdate) {
        overflowAutoUpdate();
        overflowAutoUpdate = null;
      }
      if (overflowOutsideHandler) {
        document.removeEventListener('click', overflowOutsideHandler, true);
        overflowOutsideHandler = null;
      }
      if (overflowKeydownHandler) {
        document.removeEventListener('keydown', overflowKeydownHandler);
        overflowKeydownHandler = null;
      }
      const trigger = overflowTrigger;
      overflowTrigger = null;
      if (restoreFocus && trigger && trigger.isConnected) trigger.focus();
    }

    // Focus lands on the event whose `_focusKey` is `focusKey`, or on the first one.
    // `false` leaves focus where it is.
    function showOverflowPopover(anchor, day, dayEvs, focusKey) {
      overflowPopover.replaceChildren();
      // Opening straight from another day's trigger leaves that one expanded.
      overflowTrigger?.setAttribute('aria-expanded', 'false');
      overflowTrigger = anchor;
      overflowPopover.setAttribute('aria-label', dtf(locale, { weekday: 'long', month: 'long', day: 'numeric' }).format(day));

      const heading = document.createElement('div');
      heading.classList.add('text-xs', 'font-semibold', 'shrink-0', 'py-1', 'px-2');
      heading.textContent = dtf(locale, { weekday: 'long', month: 'long', day: 'numeric' }).format(day);
      overflowPopover.appendChild(heading);

      const list = document.createElement('div');
      list.classList.add('overflow-y-auto', 'flex', 'flex-col', 'gap-1', 'max-h-48', 'px-2', 'pt-1', 'pb-2');
      dayEvs.forEach((ev) => {
        const pill = makeEventPill(ev);
        pill._focusKey = `event ${ev.id} ${toDateString(day)}`;
        list.appendChild(pill);
      });
      overflowPopover.appendChild(list);

      overflowPopover.classList.remove('hidden');
      anchor.setAttribute('aria-expanded', 'true');
      // Trap before focus moves in, so it records the trigger as the opener
      // rather than the pill it is about to focus. Related to the Safari shenanigans.
      overflowTrap.trap();
      // Move focus into the popover so keyboard users land on the event list.
      if (focusKey !== false) (Array.from(list.children).find((pill) => pill._focusKey === focusKey) ?? list.firstChild)?.focus();

      function updatePosition() {
        computePosition(anchor, overflowPopover, {
          placement: 'bottom-start',
          strategy: 'fixed',
          middleware: [offset(4), flip(), shift({ padding: 4 })],
        }).then(({ x, y }) => {
          Object.assign(overflowPopover.style, { left: `${x}px`, top: `${y}px` });
        });
      }
      if (overflowAutoUpdate) overflowAutoUpdate();
      overflowAutoUpdate = autoUpdate(anchor, overflowPopover, updatePosition);

      overflowOutsideHandler = (e) => {
        if (!eventInsidePicker(overflowPopover, e) && !eventInsidePicker(anchor, e)) closeOverflowPopover();
      };
      overflowKeydownHandler = (e) => {
        if (e.key === 'Escape') closeOverflowPopover(true);
      };
      // Added at once. Focus is already in the list, so a key can arrive before any timer runs.
      // The click that opened the popover is not taken as one outside it, since the trigger counts as inside.
      document.addEventListener('click', overflowOutsideHandler, true);
      document.addEventListener('keydown', overflowKeydownHandler);
    }

    // A render builds the "+N more" buttons again, and a trim removes the one of a day that fits again.
    // An open popover moves to the button built for its day and lists that day's events anew, or closes when the day no longer overflows or has left the view.
    // Closing first removes the document listeners bound to the old button, and both steps run in one task, so nothing paints between them.
    function followOverflowTrigger() {
      if (!overflowTrigger || overflowTrigger.isConnected) return;
      const key = overflowTrigger._focusKey;
      const focused = activeElement();
      const inside = overflowPopover.contains(focused);
      const focusKey = focused?._focusKey;
      closeOverflowPopover();
      const next = findByFocusKey(key);
      // Back on the event it was on, with focus left alone when it was outside the popover.
      if (next) next._open(inside ? focusKey : false);
      else if (inside) restoreFocus(focusKey ?? key);
    }

    // The shown element a render or a trim built for `key`.
    function findByFocusKey(key) {
      if (key === undefined) return undefined;
      return Array.from(viewArea.querySelectorAll('button, [tabindex]')).find((node) => node._focusKey === key && !node.classList.contains('hidden'));
    }

    // Focuses the element built for `key`.
    // When that one is not shown, focus moves to its day's "+N more" button,
    // to the day, or to the view's tab stop, which in the week and day views is inside the time grid.
    function restoreFocus(key) {
      // The time grid is a tab stop only once it has been measured.
      currentTabStop?.();
      const day = /\d{4}-\d{2}-\d{2}$/.exec(key)?.[0];
      const candidates = [
        () => findByFocusKey(key),
        () => day && findByFocusKey(`more ${day}`),
        () => day && findByFocusKey(`day ${day}`),
        () => viewArea.querySelector('[tabindex="0"]'),
        () => viewArea.querySelector('button:not(.hidden)'),
      ];
      for (const candidate of candidates) {
        const target = candidate();
        if (!target) continue;
        target.focus({ preventScroll: true });
        if (activeElement() === target) return;
      }
    }

    // A grid rendered without a layout box (`x-show`, an inactive tab panel, a
    // closed dialog, etc.) drops the `scrollTop` write, so the target waits for the
    // resize that reveals the calendar. Settling on the first real box means
    // later resizes never fight the user's scrolling.
    function applyPendingScroll() {
      if (!pendingScroll) return;
      const { area, top } = pendingScroll;
      area.scrollTop = top;
      if (area.clientHeight > 0) pendingScroll = null;
    }

    const resizeObserver = new ResizeObserver(() => {
      // A trim hides the events that no longer fit and removes the "+N more" button of a day that fits again.
      const focused = activeElement();
      const focusKey = viewArea.contains(focused) ? focused._focusKey : undefined;
      currentTrimAll?.();
      if (focusKey !== undefined && (!focused.isConnected || focused.classList.contains('hidden'))) restoreFocus(focusKey);
      currentStickyPad?.();
      currentTabStop?.();
      applyPendingScroll();
      followOverflowTrigger();
    });
    resizeObserver.observe(el);

    // === Helpers ===

    // Reused across all views; Intl formatters are memoized per locale+options.
    const dtf = createDateTimeFormatCache();

    const isTodayDate = isToday;

    function getWeekStart(d) {
      return startOfWeek(d, firstDay);
    }

    function getLocalizedWeekdayNames(style) {
      const fmt = dtf(locale, { weekday: style });
      // Oct 4, 2020 is a Sunday; dayIdx 0-6 maps Sunday-Saturday
      return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2020, 9, 4 + ((firstDay + i) % 7))));
    }

    function formatPeriodLabel() {
      if (view === 'year') return String(focusDate.getFullYear());
      if (view === 'month') return dtf(locale, { month: 'long', year: 'numeric' }).format(focusDate);
      if (view === 'day') return dtf(locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(focusDate);
      // week
      const ws = getWeekStart(focusDate);
      const we = new Date(ws);
      we.setDate(ws.getDate() + 6);
      return dtf(locale, { month: 'long', day: 'numeric', year: 'numeric' }).formatRange(ws, we);
    }

    function eventSpansDay(ev, day) {
      const ds = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0, 0, 0);
      const de = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59, 59, 999);
      return ev.startDate <= de && ev.endDate >= ds;
    }

    function eventsForDay(day) {
      return events.filter((ev) => eventSpansDay(ev, day));
    }

    function parseEventDate(str) {
      if (!str) return null;
      return parseDateValue(str);
    }

    function normalizeEvent(ev) {
      const startDate = parseEventDate(ev.start) || new Date();
      const rawEnd = parseEventDate(ev.end);
      const endDate = rawEnd || new Date(startDate);
      if (!ev.end && ev.allDay) endDate.setHours(23, 59, 59, 999);
      return {
        ...ev,
        id: ev.id ?? `cal-ev-${Math.random().toString(36).slice(2)}`,
        color: ev.color || 'blue',
        status: ev.status === 'unconfirmed' || ev.status === 'rejected' ? ev.status : 'confirmed',
        startDate,
        endDate,
        allDay: ev.allDay ?? false,
      };
    }

    function eventAriaLabel(ev) {
      const parts = [ev.title];
      if (ev.allDay) {
        parts.push(el.getAttribute('data-all-day-label') || 'all day');
      } else {
        const timeFmt = dtf(locale, { hour: 'numeric', minute: '2-digit' });
        parts.push((el.getAttribute('data-time-range-label') || '{start} to {end}').replace('{start}', timeFmt.format(ev.startDate)).replace('{end}', timeFmt.format(ev.endDate)));
      }
      if (ev.status === 'unconfirmed') parts.push(el.getAttribute('data-unconfirmed-label') || 'unconfirmed');
      else if (ev.status === 'rejected') parts.push(el.getAttribute('data-rejected-label') || 'rejected');
      return parts.join(', ');
    }

    function makeEventPill(ev) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.classList.add('text-xs', 'px-1', 'py-0.5', 'rounded', 'cursor-pointer', 'leading-snug', 'hbox', 'items-center', 'w-full', 'text-left', 'outline-ring/50', 'focus-outline', ...colorClasses(ev.color, ev.status));
      pill.setAttribute('aria-label', eventAriaLabel(ev));
      const span = document.createElement('span');
      span.classList.add('truncate');
      span.textContent = ev.title;
      pill.appendChild(span);
      if (ev.description) pill.title = ev.description;
      pill.addEventListener('click', (e) => {
        e.stopPropagation();
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        el.dispatchEvent(new CustomEvent('event-click', { detail: { event: ev }, bubbles: true }));
      });
      return pill;
    }

    function moreLabel(count) {
      return (el.getAttribute('data-more-label') || '+{count} more').replace('{count}', String(count));
    }

    // A set template is used for every count, so it is written to read well for any number.
    function eventCountLabel(count) {
      const template = el.getAttribute('data-event-count-label');
      return template ? template.replace('{count}', String(count)) : `${count} event${count === 1 ? '' : 's'}`;
    }

    // Toggles `dayEvs` in the shared overflow popover. Used by the month cell and
    // by the week/day all-day strip, which cap what they show for the same reason.
    function makeMoreButton(count, day, dayEvs) {
      const more = document.createElement('button');
      more.type = 'button';
      more.classList.add(
        'text-xs',
        'text-muted-foreground',
        'px-1',
        'py-0.5',
        'hbox',
        'items-center',
        'text-left',
        'w-full',
        'rounded',
        'border',
        'hover:bg-secondary-hover',
        'hover:text-secondary-foreground',
        'cursor-pointer',
        'outline-ring/50',
        'focus-outline'
      );
      more.setAttribute('data-slot', 'overflow-more-btn');
      more._focusKey = `more ${toDateString(day)}`;
      // Also called by followOverflowTrigger, to reopen the popover on a rebuilt button with the day's new events.
      more._open = (focusKey) => showOverflowPopover(more, day, dayEvs, focusKey);
      more.setAttribute('aria-haspopup', 'dialog');
      more.setAttribute('aria-controls', overflowPopover.id);
      more.setAttribute('aria-expanded', 'false');
      // The button has no aria-label, so this text is also its accessible name.
      more.textContent = moreLabel(count);
      more.addEventListener('click', (e) => {
        e.stopPropagation();
        // The outside-click handler counts the trigger as inside, so a second
        // click on it has to close the popover itself.
        if (overflowTrigger === more) closeOverflowPopover(true);
        else more._open();
      });
      return more;
    }

    function trimMonthCell(cell, day, dayEvs) {
      const pills = Array.from(cell.querySelectorAll('.event-pill'));
      // Kept across trims, so a resize leaves focus on it and a popover open from it.
      // It follows the pills, so it does not move them while they are measured.
      const existing = cell.querySelector('button[data-slot="overflow-more-btn"]');
      pills.forEach((p) => p.classList.remove('hidden'));
      if (pills.length === 0) return;

      // In real layout, compare viewport rects; in test/no-layout env, fall back to 3 visible
      let overflowIdx;
      if (cell.clientHeight > 0) {
        const cellBottom = cell.getBoundingClientRect().bottom;
        overflowIdx = pills.findIndex((p) => p.getBoundingClientRect().bottom > cellBottom);
      } else {
        overflowIdx = pills.length > 3 ? 3 : -1;
      }
      if (overflowIdx === -1) {
        existing?.remove();
        return;
      }

      pills.slice(overflowIdx).forEach((p) => p.classList.add('hidden'));
      let hiddenCount = pills.length - overflowIdx;

      const more = existing ?? cell.appendChild(makeMoreButton(hiddenCount, day, dayEvs));
      more.textContent = moreLabel(hiddenCount);

      // If the more button itself overflows, sacrifice one more pill for it
      const cellBottom = cell.getBoundingClientRect().bottom;
      if (cell.clientHeight > 0 && more.getBoundingClientRect().bottom > cellBottom && overflowIdx > 0) {
        pills[overflowIdx - 1].classList.add('hidden');
        hiddenCount++;
        more.textContent = moreLabel(hiddenCount);
      }
    }

    // === Drag and drop ===
    // Rescheduling by drag never mutates the calendar's own data: a completed
    // drag restores the element and dispatches `event-drop` with the proposed
    // new start/end strings, and the consumer applies them to its events array
    // (which re-renders the calendar). Time-grid math relies on renderTimeGrid's
    // scale of 1px per minute (HOUR_H = 60).

    const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

    function canDrag(ev) {
      return draggable && ev.draggable !== false;
    }

    // Local YYYY-MM-DDTHH:MM string, the minute-precision form of an event's start/end.
    function toDateTimeString(d) {
      return `${toDateString(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }

    // Shift by whole days, then minutes, with wall-clock semantics across DST.
    function shiftDate(date, dayDelta, minsDelta) {
      const d = new Date(date);
      d.setDate(d.getDate() + dayDelta);
      if (minsDelta) d.setMinutes(d.getMinutes() + minsDelta);
      return d;
    }

    // Keep the consumer's string shape: a date-only field stays date-only while
    // the time of day is unchanged (month and all-day drags), otherwise emit a
    // datetime string.
    function dropValue(original, shifted, timeChanged) {
      return !timeChanged && typeof original === 'string' && DATE_ONLY_RE.test(original) ? toDateString(shifted) : toDateTimeString(shifted);
    }

    function dispatchEventDrop(ev, dayDelta, minsDelta) {
      el.dispatchEvent(
        new CustomEvent('event-drop', {
          detail: {
            event: ev,
            start: dropValue(ev.start, shiftDate(ev.startDate, dayDelta, minsDelta), minsDelta !== 0),
            end: ev.end ? dropValue(ev.end, shiftDate(ev.endDate, dayDelta, minsDelta), minsDelta !== 0) : undefined,
          },
          bubbles: true,
        })
      );
    }

    // A render rebuilds every event element. The key finds the element the new
    // render built for the same event on the same day, in the same kind of drag
    // (`month`, `all-day` or `timed`), so a drag in flight carries on there.
    function dragKey(kind, ev, day) {
      return `${kind} ${ev.id} ${toDateString(day)}`;
    }

    // Timed events in the week/day grid: vertical moves snap to dragStep minutes
    // (15 by default), horizontal moves follow the pointer across day columns. Listeners live on
    // the element the drag moves (pointer capture routes moves there), so nothing
    // outlives the directive. A render hands the drag to the element it built for
    // the same event on the same day, and ends it when there is none.
    function attachTimedDrag(evEl, ev, geometry) {
      const key = dragKey('timed', ev, geometry.days[geometry.dayIdx]);
      const handle = { node: evEl, ev, ...geometry };
      dragByKey.set(key, handle);
      evEl.addEventListener('pointerdown', (e) => {
        if (e.button > 0) return;
        suppressClick = false;
        const startX = e.clientX;
        const startY = e.clientY;
        // A render that reloads the events keeps the grid's scroll, so the offset holds for the element it hands the drag to.
        const startScroll = geometry.scrollArea.scrollTop;
        let lastX = startX;
        let lastY = startY;
        let dragging = false;
        let minsDelta = 0;
        let dayDelta = 0;
        // The element the drag moves with its layout, and its resting look, read again for the element a render hands the drag to.
        let cur = null;
        let orig = null;
        let maxDelta = 0;
        const seat = (next) => {
          cur = next;
          const { node, timeEl, startMins, durMins } = cur;
          orig = { top: node.style.top, left: node.style.left, width: node.style.width, time: timeEl ? timeEl.textContent : '' };
          // The 30-minute visual floor can render past the day's end.
          // Never force the event upward because of it.
          maxDelta = Math.max(24 * 60 - startMins - durMins, 0);
        };
        seat(handle);

        const lift = () => {
          cur.node.setAttribute('data-dragging', 'true');
          cur.node.classList.add('z-20', 'shadow-lg');
          cur.node.style.left = '0.125rem';
          cur.node.style.width = 'calc(100% - 0.25rem)';
        };

        // Moves the element to the time and day under the pointer.
        const place = (x, y) => {
          const { node, ev, colsGrid, scrollArea, days, dayIdx, startMins, lockVertical, timeEl } = cur;
          if (!lockVertical) {
            const dy = y - startY + (scrollArea.scrollTop - startScroll);
            minsDelta = Math.min(Math.max(Math.round(dy / dragStep) * dragStep, -startMins), maxDelta);
            node.style.top = `${startMins + minsDelta}px`;
            if (timeEl) timeEl.textContent = dtf(locale, { hour: 'numeric', minute: '2-digit' }).format(shiftDate(ev.startDate, 0, minsDelta));
          }
          const gRect = colsGrid.getBoundingClientRect();
          const colW = gRect.width / days.length;
          if (colW > 0) {
            const targetCol = Math.min(Math.max(Math.floor((x - gRect.left) / colW), 0), days.length - 1);
            dayDelta = targetCol - dayIdx;
            node.style.transform = dayDelta ? `translateX(${dayDelta * colW}px)` : '';
          }
        };

        const move = (me) => {
          if (!cur.node.isConnected) return finish(false);
          if (!dragging) {
            if (Math.abs(me.clientX - startX) < DRAG_THRESHOLD && Math.abs(me.clientY - startY) < DRAG_THRESHOLD) return;
            dragging = true;
            lift();
          }
          // Nudge the scroll area when the pointer nears its edges, before the
          // delta math so the same move lands consistently. The sticky header
          // covers the top of the scroll box, so the upward band starts below it.
          const { scrollArea, stickyHead } = cur;
          const sRect = scrollArea.getBoundingClientRect();
          if (sRect.height > 0) {
            if (me.clientY < stickyHead.getBoundingClientRect().bottom + 40) scrollArea.scrollTop -= 15;
            else if (me.clientY > sRect.bottom - 40) scrollArea.scrollTop += 15;
          }
          lastX = me.clientX;
          lastY = me.clientY;
          place(lastX, lastY);
        };

        const finish = (commit) => {
          resumeDrag = null;
          const { node, timeEl } = cur;
          unlisten(node);
          releasePointer(node, e);
          if (!dragging) return;
          node.removeAttribute('data-dragging');
          node.classList.remove('z-20', 'shadow-lg');
          node.style.top = orig.top;
          node.style.left = orig.left;
          node.style.width = orig.width;
          node.style.transform = '';
          if (timeEl) timeEl.textContent = orig.time;
          if (commit) {
            suppressClick = true;
            if ((dayDelta !== 0 || minsDelta !== 0) && node.isConnected) dispatchEventDrop(cur.ev, dayDelta, minsDelta);
          }
        };
        const up = () => finish(true);
        const cancel = () => finish(false);

        const listen = (node) => {
          node.addEventListener('pointermove', move);
          node.addEventListener('pointerup', up);
          node.addEventListener('pointercancel', cancel);
        };
        const unlisten = (node) => {
          node.removeEventListener('pointermove', move);
          node.removeEventListener('pointerup', up);
          node.removeEventListener('pointercancel', cancel);
        };

        resumeDrag = () => {
          const next = dragByKey.get(key);
          if (!next) return finish(false);
          unlisten(cur.node);
          seat(next);
          listen(cur.node);
          capturePointer(cur.node, e);
          if (!dragging) return;
          lift();
          place(lastX, lastY);
        };

        capturePointer(evEl, e);
        listen(evEl);
      });
    }

    // Day-only drag for month cells and the week all-day strip: the pill stays
    // in place while the hovered day cell is highlighted. Dropping shifts the
    // event by whole days and keeps its time of day. A render hands the drag to
    // the pill it built for the same event on the same day, like a timed drag.
    function attachEventDayDrag(pill, ev, originDay, resolveCell, kind) {
      const key = dragKey(kind, ev, originDay);
      const handle = {
        source: pill,
        resolveTarget: resolveCell,
        onDrop: (target) => {
          suppressClick = true;
          const dayDelta = target ? Math.round((target.date - originDay) / 86400000) : 0;
          if (dayDelta !== 0 && pill.isConnected) dispatchEventDrop(ev, dayDelta, 0);
        },
      };
      dragByKey.set(key, handle);
      attachDayDrag(pill, {
        ...handle,
        onPointerDown: (resume) => {
          suppressClick = false;
          resumeDrag = () => resume(dragByKey.get(key));
        },
        onEnd: () => (resumeDrag = null),
      });
    }

    function setConfig(config) {
      // A configuration that is gone is no longer written to, so a move the user makes renders directly.
      if (!config) {
        boundConfig = null;
        return;
      }
      configLocale = config.locale;
      locale = resolveLocale(configLocale);
      if (config.firstDay !== undefined) firstDay = config.firstDay;
      if (config.showNowIndicator !== undefined) showNowIndicator = config.showNowIndicator;
      if (config.scrollTo !== undefined && ['now', 'first-event'].includes(config.scrollTo)) scrollTo = config.scrollTo;
      if (config.draggable !== undefined) draggable = !!config.draggable;
      if (config.dragStep > 0) dragStep = +config.dragStep;
      if (config.views !== undefined) {
        showViewSwitcher = config.views;
        viewSwitcher.classList.toggle('hidden', !showViewSwitcher);
      }
      events = (config.events || []).map(normalizeEvent);
      // `view` and `date` hold what the calendar shows, so a value that differs is one the page set.
      // A new configuration object that repeats the page's last `view` or `date` (an events reload) keeps the view, the period and the time grid's scroll the user chose.
      const reload = config !== boundConfig;
      let moved = false;
      if (config.view !== heldView && ['month', 'week', 'day', 'year'].includes(config.view) && !(reload && config.view === appliedView)) {
        appliedView = config.view;
        view = config.view;
        moved = true;
      }
      heldView = config.view ?? null;
      const m = config.date ? /^(\d{4})-(\d{2})-(\d{2})/.exec(config.date) : null;
      const key = m ? m[0] : null;
      if (key && key !== heldDate && !(reload && key === appliedDate)) {
        appliedDate = key;
        focusDate = new Date(+m[1], +m[2] - 1, +m[3]);
        focusDate.setHours(0, 0, 0, 0);
        focusedDay = new Date(focusDate);
        moved = true;
      }
      heldDate = key;
      boundConfig = config;
      // A move the user made draws as a move, also when this run is the configuration answering the view and date it wrote.
      const asMove = moved || userMoved;
      userMoved = false;
      // A missing `view` or `date`, or one a reload repeated, is not what the calendar shows.
      // A running effect never re-runs for its own write, so the view is still built once.
      writeBack();
      render(!asMove);
    }

    // Writes the view and the day the user moved to into the configuration's `view` and `date`.
    // The page reads them there, and a value it assigns later is a new one even when the configuration held it before.
    // Each held value is set before its own write, so an effect that re-runs at once never reads a half-written configuration.
    // `Reflect.set` leaves a frozen configuration alone instead of throwing.
    // True when the configuration is reactive, so it re-runs for the write and draws the move.
    function writeBack() {
      const config = boundConfig;
      if (!config) return false;
      let wrote = false;
      if (view !== heldView) {
        heldView = view;
        wrote = Reflect.set(config, 'view', view) || wrote;
      }
      const date = toDateString(focusDate);
      if (date !== heldDate) {
        heldDate = date;
        wrote = Reflect.set(config, 'date', date) || wrote;
      }
      return wrote && Alpine.raw(config) !== config;
    }

    // Ends a move the user made. With a reactive configuration the view is built once, by the configuration effect the write re-runs.
    function showMove() {
      userMoved = true;
      if (writeBack()) return;
      userMoved = false;
      render();
    }

    function navigate(dir) {
      let d = new Date(focusDate);
      if (view === 'day') d.setDate(d.getDate() + dir);
      else if (view === 'week') d.setDate(d.getDate() + dir * 7);
      // The same day of the other month or year, or the last day of a shorter month.
      else if (view === 'month') d = addMonths(d, dir);
      else d = addMonths(d, dir * 12);
      focusDate = d;
      focusedDay = new Date(d);
      showMove();
    }

    function goToToday() {
      focusDate = new Date();
      focusDate.setHours(0, 0, 0, 0);
      focusedDay = new Date(focusDate);
      showMove();
    }

    function switchView(v) {
      view = v;
      showMove();
    }

    function updateViewSwitcher() {
      const current = VIEW_OPTIONS.find((o) => o.key === view);
      viewTriggerLabel.textContent = current ? current.label : '';
      VIEW_OPTIONS.forEach(({ key }) => {
        if (key === view) viewItems[key].setAttribute('data-active', 'true');
        else viewItems[key].removeAttribute('data-active');
      });
    }

    // === Render ===

    // `keepScroll` keeps the time grid where the user scrolled it. A grid still
    // waiting for its first layout box has not been seen, so it takes the
    // `scrollTo` target of the new events instead. It also keeps focus on the
    // element built in place of the focused one, found by its `_focusKey`.
    function render(keepScroll = false) {
      // A drawing reads the language and the labels as they are now, so a label whose change is not reported yet asks for no drawing of its own.
      stale = false;
      if (labelObserver.takeRecords().length) applyLabels();
      periodLabel.textContent = formatPeriodLabel();
      updateViewSwitcher();
      const oldGrid = keepScroll && !pendingScroll ? viewArea.querySelector('[data-slot="calendar-time-grid"]') : null;
      keptScroll = oldGrid ? oldGrid.scrollTop : null;
      const focused = activeElement();
      const focusKey = keepScroll && viewArea.contains(focused) ? focused._focusKey : undefined;
      markedDay = toDateString(new Date());
      viewArea.replaceChildren();
      dragByKey.clear();
      cancelAnimationFrame(gridFrame);
      pendingScroll = null;
      currentTrimAll = null;
      currentStickyPad = null;
      currentTabStop = null;
      currentNowLine = null;
      if (view === 'month') renderMonth();
      else if (view === 'week') renderWeek();
      else if (view === 'day') renderDay();
      else renderYear();
      if (focusKey !== undefined) restoreFocus(focusKey);
      keptScroll = null;
      resumeDrag?.();
      followOverflowTrigger();
    }

    // A language switch changes `<html lang>`, the bound labels and often the configuration in one go, and each is reported on its own.
    // So the drawing for a report waits for a microtask, and a drawing made by then has read it all.
    function queueRedraw() {
      if (stale) return;
      stale = true;
      queueMicrotask(() => {
        if (!stale || removed) return;
        stale = false;
        // Nothing is drawn before the first configuration arrives.
        if (markedDay) render(true);
      });
    }

    // Follows the clock. Every minute the current-time line moves, and a new day
    // redraws the view so the today marks move to it. A single timer aimed at
    // midnight could fire hours late, because the time a timer waits does not
    // count the time the computer sleeps on every system.
    function scheduleClockTick() {
      const now = new Date();
      clockTimer = setTimeout(onClockTick, 60000 - (now.getSeconds() * 1000 + now.getMilliseconds()));
    }

    function onClockTick() {
      // Nothing is drawn before the first configuration arrives.
      if (markedDay && toDateString(new Date()) !== markedDay) render(true);
      else currentNowLine?.();
      scheduleClockTick();
    }

    function renderMonth() {
      // The grid holds the weekday header row above the rowgroup of weeks, so every row has the grid as its parent.
      const monthGrid = document.createElement('div');
      monthGrid.classList.add('flex', 'flex-col', 'flex-1', 'min-h-0');
      monthGrid.setAttribute('role', 'grid');
      monthGrid.setAttribute('aria-labelledby', periodLabel.getAttribute('id'));

      // Weekday header row
      const weekdayHeader = document.createElement('div');
      weekdayHeader.classList.add('grid', 'grid-cols-7', 'flex-none', 'text-xs', 'font-medium', 'text-center', 'text-muted-foreground');
      weekdayHeader.setAttribute('role', 'row');
      const shortNames = getLocalizedWeekdayNames('short');
      const fullNames = getLocalizedWeekdayNames('long');
      shortNames.forEach((name, idx) => {
        const cell = document.createElement('div');
        cell.classList.add('py-2');
        cell.setAttribute('role', 'columnheader');
        cell.setAttribute('aria-label', fullNames[idx]);
        cell.textContent = name;
        weekdayHeader.appendChild(cell);
      });
      monthGrid.appendChild(weekdayHeader);

      // 6×7 day rows. 'role=rowgroup' with 6 role=row, each 7 role=gridcell
      const grid = document.createElement('div');
      grid.classList.add('flex', 'flex-col', 'flex-1', 'border-t', 'overflow-hidden');
      grid.setAttribute('role', 'rowgroup');

      const year = focusDate.getFullYear();
      const month = focusDate.getMonth();
      const gridStart = getWeekStart(new Date(year, month, 1));
      const dayLabelFmt = dtf(locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      const dayCells = [];

      // Map a pointer position to a day cell: the 6 rows and 7 columns divide
      // the grid evenly, so one rect suffices. Out-of-grid pointers clamp to
      // the nearest cell.
      const resolveMonthCell = (x, y) => {
        const rect = grid.getBoundingClientRect();
        if (!(rect.width > 0) || !(rect.height > 0)) return null;
        const c = Math.min(Math.max(Math.floor(((x - rect.left) / rect.width) * 7), 0), 6);
        const r = Math.min(Math.max(Math.floor(((y - rect.top) / rect.height) * 6), 0), 5);
        const cell = dayCells[r * 7 + c];
        return cell ? { el: cell, date: cell._date } : null;
      };

      for (let r = 0; r < 6; r++) {
        const rowEl = document.createElement('div');
        rowEl.classList.add('grid', 'grid-cols-7', 'flex-1', 'min-h-0');
        if (r < 5) rowEl.classList.add('border-b');
        rowEl.setAttribute('role', 'row');

        for (let c = 0; c < 7; c++) {
          const d = new Date(gridStart);
          d.setDate(gridStart.getDate() + r * 7 + c);

          const cell = document.createElement('div');
          cell.classList.add('p-1', 'overflow-hidden', 'flex', 'flex-col', 'gap-1', 'min-h-0', 'outline-none', 'focus-visible:ring-[calc(var(--spacing)*0.75)]', 'focus-visible:ring-ring/50', 'focus-visible:ring-inset');
          if (c < 6) cell.classList.add('border-r');
          cell.setAttribute('role', 'gridcell');

          const isCurrentMonth = d.getMonth() === month;
          const isToday = isTodayDate(d);

          if (!isToday && isCurrentMonth) cell.classList.add('hover:bg-muted/50', 'cursor-pointer');

          const dayNum = document.createElement('time');
          dayNum.setAttribute('datetime', toDateString(d));
          dayNum.setAttribute('aria-hidden', 'true');
          dayNum.classList.add('text-xs', 'font-medium', 'flex', 'items-center', 'justify-center', 'size-5', 'rounded-full', 'self-start', 'shrink-0');
          dayNum.textContent = d.getDate();

          if (isToday) dayNum.classList.add('bg-primary', 'text-primary-foreground');
          else if (!isCurrentMonth) dayNum.classList.add('text-muted-foreground/40');
          else dayNum.classList.add('text-foreground');

          cell.appendChild(dayNum);

          const dayEvs = eventsForDay(d);
          const capturedDay = new Date(d);

          const labelParts = [dayLabelFmt.format(d)];
          if (dayEvs.length) labelParts.push(eventCountLabel(dayEvs.length));
          cell.setAttribute('aria-label', labelParts.join(', '));
          if (isToday) cell.setAttribute('aria-current', 'date');
          cell.setAttribute('tabindex', sameDay(d, focusedDay) ? '0' : '-1');
          cell._date = capturedDay;
          cell._focusKey = `day ${toDateString(d)}`;
          dayCells.push(cell);

          dayEvs.forEach((ev) => {
            const pill = makeEventPill(ev);
            pill._focusKey = `event ${ev.id} ${toDateString(d)}`;
            pill.classList.add('event-pill');
            if (canDrag(ev)) attachEventDayDrag(pill, ev, capturedDay, resolveMonthCell, 'month');
            cell.appendChild(pill);
          });
          cell._trimFn = () => trimMonthCell(cell, capturedDay, dayEvs);

          cell.addEventListener('click', (e) => {
            if (e.target === cell || e.target === dayNum || e.target.tagName === 'TIME') {
              el.dispatchEvent(new CustomEvent('date-click', { detail: { date: new Date(d) }, bubbles: true }));
            }
          });

          rowEl.appendChild(cell);
        }
        grid.appendChild(rowEl);
      }

      monthGrid.addEventListener('keydown', onMonthKeydown);
      // The focused day is the grid's tab stop, so a day that takes focus from a click or from a render that keeps focus is where the arrow keys start.
      monthGrid.addEventListener('focusin', (e) => {
        const cell = dayCells.find((c) => c === e.target);
        if (!cell || sameDay(cell._date, focusedDay)) return;
        focusedDay = new Date(cell._date);
        dayCells.forEach((c) => c.setAttribute('tabindex', c === cell ? '0' : '-1'));
      });
      monthGrid.appendChild(grid);
      viewArea.appendChild(monthGrid);
      currentTrimAll = () => dayCells.forEach((c) => c._trimFn?.());
      currentTrimAll();

      if (pendingFocus) {
        pendingFocus = false;
        const target = dayCells.find((c) => sameDay(c._date, focusedDay));
        if (target) target.focus();
      }
    }

    function onMonthKeydown(e) {
      if (e.key === 'Enter' || e.key === ' ') {
        const cell = e.target.closest && e.target.closest('[role="gridcell"]');
        if (cell && e.target === cell) {
          e.preventDefault();
          el.dispatchEvent(new CustomEvent('date-click', { detail: { date: new Date(cell._date) }, bubbles: true }));
        }
        return;
      }
      const target = nextFocusDate(focusedDay, e.key);
      if (!target) return;
      e.preventDefault();
      focusedDay = target;
      focusDate = new Date(target);
      focusDate.setHours(0, 0, 0, 0);
      pendingFocus = true;
      showMove();
    }

    function renderTimeGrid(days) {
      const HOUR_H = 60;
      const HOURS = 24;
      // Rows an all-day cell shows before the rest move into the overflow popover.
      const ALL_DAY_ROWS = 3;
      // The px gap between the grid's top edge and the first event when `scrollTo` is set to `first-event`.
      const EVENT_GAP = 8;
      const cols = days.length;
      const now = new Date();
      const nowMins = now.getHours() * 60 + now.getMinutes();

      const scrollArea = document.createElement('div');
      // A tab stop of its own while it can scroll, named by the period heading like
      // the month grid. The calendar draws the focus ring, so the grid has none.
      scrollArea.classList.add('flex-1', 'min-h-0', 'overflow-y-auto', 'outline-none');
      scrollArea.setAttribute('data-slot', 'calendar-time-grid');
      scrollArea.setAttribute('role', 'group');
      scrollArea.setAttribute('aria-labelledby', periodLabel.getAttribute('id'));
      scrollArea._focusKey = 'grid';
      const stickyHead = document.createElement('div');
      // Above the timed events' `z-10` and the `z-20` a dragged event takes.
      stickyHead.classList.add('sticky', 'top-0', 'z-30', 'bg-background');

      // Day header row
      const dayHeader = document.createElement('div');
      dayHeader.classList.add('flex', 'border-b');
      const hSpacer = document.createElement('div');
      hSpacer.classList.add('w-14', 'flex-none', 'border-r');
      dayHeader.appendChild(hSpacer);
      const dayHeaderGrid = document.createElement('div');
      dayHeaderGrid.classList.add('grid', 'flex-1');
      dayHeaderGrid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      const shortDayFmt = dtf(locale, { weekday: 'short' });
      days.forEach((day) => {
        const hCell = document.createElement('div');
        hCell.classList.add('py-1', 'vbox', 'md:hbox', 'items-center', 'justify-center', 'gap-1', 'text-xs', 'border-r', 'last:border-r-0');
        const abbr = document.createElement('span');
        abbr.classList.add('text-muted-foreground');
        abbr.textContent = shortDayFmt.format(day) + ' ';
        const num = document.createElement('span');
        num.classList.add('font-semibold');
        if (isTodayDate(day)) num.classList.add('flex', 'items-center', 'justify-center', 'bg-primary', 'text-primary-foreground', 'rounded-full', 'aspect-square', 'size-5');
        else num.classList.add('text-foreground');
        num.textContent = day.getDate();
        hCell.append(abbr, num);
        dayHeaderGrid.appendChild(hCell);
      });
      dayHeader.appendChild(dayHeaderGrid);
      stickyHead.appendChild(dayHeader);

      // All-day strip
      const allDayRow = document.createElement('div');
      allDayRow.classList.add('flex', 'border-b');
      const allDayLabel = document.createElement('div');
      allDayLabel.classList.add('w-14', 'flex-none', 'text-xs', 'text-right', 'pr-2', 'py-1', 'text-muted-foreground', 'border-r');
      allDayLabel.textContent = el.getAttribute('data-all-day-label') || 'All day';
      allDayRow.appendChild(allDayLabel);
      const allDayGrid = document.createElement('div');
      allDayGrid.classList.add('grid', 'flex-1');
      allDayGrid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      const adCells = [];
      const resolveAllDayCell = (x) => {
        const rect = allDayGrid.getBoundingClientRect();
        if (!(rect.width > 0)) return null;
        const c = Math.min(Math.max(Math.floor(((x - rect.left) / rect.width) * cols), 0), cols - 1);
        return { el: adCells[c], date: days[c] };
      };
      days.forEach((day) => {
        const adCell = document.createElement('div');
        adCell.classList.add('border-r', 'last:border-r-0', 'p-0.5', 'space-y-0.5', 'min-h-7');
        // Past the cap the last row becomes the overflow button. That bounds the
        // strip's height on its own, so it needs no max-height and never scrolls.
        const dayAllDay = events.filter((ev) => ev.allDay && eventSpansDay(ev, day));
        const shown = dayAllDay.length > ALL_DAY_ROWS ? ALL_DAY_ROWS - 1 : dayAllDay.length;
        dayAllDay.slice(0, shown).forEach((ev) => {
          const pill = makeEventPill(ev);
          pill._focusKey = `event ${ev.id} ${toDateString(day)}`;
          // A day-only drag is meaningful only when there is another day column.
          if (cols > 1 && canDrag(ev)) attachEventDayDrag(pill, ev, day, resolveAllDayCell, 'all-day');
          adCell.appendChild(pill);
        });
        if (shown < dayAllDay.length) adCell.appendChild(makeMoreButton(dayAllDay.length - shown, day, dayAllDay));
        adCells.push(adCell);
        allDayGrid.appendChild(adCell);
      });
      allDayRow.appendChild(allDayGrid);
      stickyHead.appendChild(allDayRow);
      scrollArea.appendChild(stickyHead);

      // Time grid
      const bodyRow = document.createElement('div');
      bodyRow.classList.add('flex');

      // Time gutter
      const gutter = document.createElement('div');
      gutter.classList.add('w-14', 'flex-none', 'border-r', 'select-none');
      gutter.style.height = `${HOURS * HOUR_H}px`;
      const timeFmt = dtf(locale, { hour: 'numeric' });
      for (let h = 0; h < HOURS; h++) {
        const row = document.createElement('div');
        row.classList.add('relative', 'text-xs', 'text-muted-foreground', 'pr-2');
        row.style.height = `${HOUR_H}px`;
        if (h > 0) {
          const span = document.createElement('span');
          span.classList.add('absolute', 'right-2', '-top-2');
          span.textContent = timeFmt.format(new Date(2000, 0, 1, h));
          row.appendChild(span);
        }
        gutter.appendChild(row);
      }
      bodyRow.appendChild(gutter);

      // Day columns
      const colsGrid = document.createElement('div');
      colsGrid.classList.add('grid', 'flex-1');
      colsGrid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      colsGrid.style.height = `${HOURS * HOUR_H}px`;

      const colDayFmt = dtf(locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      days.forEach((day, dayIdx) => {
        const col = document.createElement('div');
        col.classList.add('border-r', 'last:border-r-0', 'relative');
        col.style.height = `${HOURS * HOUR_H}px`;
        col.setAttribute('role', 'group');
        col.setAttribute('aria-label', colDayFmt.format(day));
        if (isTodayDate(day)) col.setAttribute('aria-current', 'date');

        // Hour grid lines
        for (let h = 0; h < HOURS; h++) {
          const line = document.createElement('div');
          line.classList.add('absolute', 'inset-x-0', 'border-t', 'border-muted/50');
          line.style.top = `${h * HOUR_H}px`;
          col.appendChild(line);
        }

        // Current-time indicator
        if (showNowIndicator && isTodayDate(day)) {
          const indicator = document.createElement('div');
          indicator.classList.add('absolute', 'inset-x-0', 'z-10', 'pointer-events-none', 'flex', 'items-center');
          const dot = document.createElement('div');
          dot.classList.add('size-2.5', 'rounded-full', 'bg-red-500', 'flex-none', '-ml-1.5');
          const timeLine = document.createElement('div');
          timeLine.classList.add('flex-1', 'h-px', 'bg-red-500');
          indicator.append(dot, timeLine);
          col.appendChild(indicator);
          // Called again by the clock tick every minute.
          currentNowLine = () => {
            const at = new Date();
            indicator.style.top = `${((at.getHours() * 60 + at.getMinutes()) / 60) * HOUR_H}px`;
          };
          currentNowLine();
        }

        // Timed events - compute overlap columns so concurrent events share width
        const startOfDay = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0, 0, 0);
        const timedEvs = events
          .filter((ev) => !ev.allDay && eventSpansDay(ev, day))
          .map((ev) => {
            const startMins = Math.max((ev.startDate - startOfDay) / 60000, 0);
            const endMins = Math.min((ev.endDate - startOfDay) / 60000, HOURS * 60);
            return { ev, startMins, endMins, durMins: Math.max(endMins - startMins, 30) };
          });

        // Greedy column assignment: sort by start, place each event in the first
        // column whose last event has already ended.
        timedEvs.sort((a, b) => a.startMins - b.startMins);
        const colEnds = [];
        timedEvs.forEach((item) => {
          let c = colEnds.findIndex((end) => end <= item.startMins);
          if (c === -1) c = colEnds.length;
          colEnds[c] = item.endMins;
          item.slotCol = c;
        });

        // For each event, slotTotal = max(slotCol+1) across all events it overlaps with.
        timedEvs.forEach((item) => {
          let maxCol = item.slotCol;
          for (const other of timedEvs) {
            if (other !== item && other.startMins < item.endMins && other.endMins > item.startMins) {
              if (other.slotCol > maxCol) maxCol = other.slotCol;
            }
          }
          item.slotTotal = maxCol + 1;
        });

        timedEvs.forEach(({ ev, startMins, durMins, slotCol, slotTotal }) => {
          const evEl = document.createElement('button');
          evEl.type = 'button';
          evEl.classList.add('absolute', 'rounded', 'px-1.5', 'py-0.5', 'cursor-pointer', 'overflow-hidden', 'text-xs', 'text-left', 'outline-ring/50', 'focus-outline', ...colorClasses(ev.color, ev.status));
          evEl.setAttribute('aria-label', eventAriaLabel(ev));
          evEl._focusKey = `event ${ev.id} ${toDateString(day)}`;
          const pct = 100 / slotTotal;
          evEl.style.top = `${(startMins / 60) * HOUR_H}px`;
          evEl.style.height = `${(durMins / 60) * HOUR_H}px`;
          evEl.style.left = `calc(${slotCol * pct}% + 0.125rem)`;
          evEl.style.width = `calc(${pct}% - 0.25rem)`;

          evEl.title = ev.title;

          const titleEl = document.createElement('div');
          titleEl.classList.add('font-medium', 'truncate', 'leading-tight');
          titleEl.textContent = ev.title;
          evEl.appendChild(titleEl);

          let timeEl = null;
          if (durMins >= 45) {
            timeEl = document.createElement('div');
            timeEl.classList.add('leading-tight');
            timeEl.textContent = dtf(locale, { hour: 'numeric', minute: '2-digit' }).format(ev.startDate);
            evEl.appendChild(timeEl);
          }

          evEl.addEventListener('click', (e) => {
            e.stopPropagation();
            if (suppressClick) {
              suppressClick = false;
              return;
            }
            el.dispatchEvent(new CustomEvent('event-click', { detail: { event: ev }, bubbles: true }));
          });
          if (canDrag(ev)) {
            // Segments continuing from an earlier day render clamped to the top,
            // so a vertical move would disagree with the applied result. Lock
            // them to day changes.
            attachTimedDrag(evEl, ev, { colsGrid, scrollArea, stickyHead, days, dayIdx, startMins, durMins, lockVertical: ev.startDate < startOfDay, timeEl });
          }
          col.appendChild(evEl);
        });

        // Empty slot click → date-click event
        col.addEventListener('click', (e) => {
          if (e.target === col) {
            const rect = col.getBoundingClientRect();
            const totalMins = Math.floor((((e.clientY - rect.top) / HOUR_H) * 60) / 15) * 15;
            const h = Math.min(Math.floor(totalMins / 60), 23);
            const m = totalMins % 60;
            const clickDate = new Date(day);
            clickDate.setHours(h, m, 0, 0);
            el.dispatchEvent(
              new CustomEvent('date-click', {
                detail: { date: clickDate, time: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` },
                bubbles: true,
              })
            );
          }
        });

        colsGrid.appendChild(col);
      });

      bodyRow.appendChild(colsGrid);
      scrollArea.appendChild(bodyRow);
      viewArea.appendChild(scrollArea);

      // Scroll to just above the earliest timed event, the current time (-60min buffer), or 8 am
      const hasToday = days.some((d) => isTodayDate(d));
      let firstEventMins = null;
      if (scrollTo === 'first-event') {
        days.forEach((day) => {
          const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0, 0, 0);
          // An event anchors the grid only on the day it starts. A segment
          // continuing from an earlier day renders clamped to 00:00 and would
          // otherwise pull the grid to midnight.
          events
            .filter((ev) => !ev.allDay && ev.startDate >= dayStart && eventSpansDay(ev, day))
            .forEach((ev) => {
              const mins = (ev.startDate - dayStart) / 60000;
              if (firstEventMins === null || mins < firstEventMins) firstEventMins = mins;
            });
        });
      }
      let scrollTarget = 8 * HOUR_H;
      if (firstEventMins !== null) scrollTarget = Math.max(firstEventMins * (HOUR_H / 60) - EVENT_GAP, 0);
      else if (hasToday) scrollTarget = Math.max((nowMins - 60) * (HOUR_H / 60), 0);
      if (keptScroll !== null) {
        // Applied at once, so a drag handed to this render reads the scroll it started with.
        pendingScroll = { area: scrollArea, top: keptScroll };
        applyPendingScroll();
      } else {
        pendingScroll = { area: scrollArea, top: scrollTarget };
      }
      currentStickyPad = () => {
        const base = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        scrollArea.style.scrollPaddingTop = `${stickyHead.offsetHeight / base}rem`;
      };
      currentTabStop = () => syncScrollTabStop(scrollArea);
      gridFrame = requestAnimationFrame(() => {
        currentStickyPad?.();
        currentTabStop?.();
        applyPendingScroll();
      });
    }

    function renderWeek() {
      const ws = getWeekStart(focusDate);
      renderTimeGrid(
        Array.from({ length: 7 }, (_, i) => {
          const d = new Date(ws);
          d.setDate(ws.getDate() + i);
          return d;
        })
      );
    }

    function renderDay() {
      renderTimeGrid([new Date(focusDate)]);
    }

    function renderYear() {
      const scrollWrap = document.createElement('div');
      scrollWrap.classList.add('overflow-y-auto', 'flex-1', 'p-6');
      const grid = document.createElement('div');
      grid.classList.add('grid', 'gap-8', 'max-w-5xl', 'mx-auto');
      grid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(11.25rem, 1fr))';
      const year = focusDate.getFullYear();
      for (let m = 0; m < 12; m++) grid.appendChild(renderMiniMonth(year, m));
      scrollWrap.appendChild(grid);
      viewArea.appendChild(scrollWrap);
    }

    function renderMiniMonth(year, month) {
      const wrap = document.createElement('div');
      wrap.classList.add('vbox', 'gap-1');

      const titleId = `hmm${uuidv4()}`;
      const monthName = dtf(locale, { month: 'long' }).format(new Date(year, month, 1));
      const title = document.createElement('button');
      title.type = 'button';
      title.setAttribute('id', titleId);
      title.classList.add('text-xs', 'font-semibold', 'cursor-pointer', 'hover:text-primary', 'rounded', 'outline-ring/50', 'focus-outline');
      title.textContent = monthName;
      title.setAttribute('aria-label', dtf(locale, { month: 'long', year: 'numeric' }).format(new Date(year, month, 1)));
      title._focusKey = `month ${month}`;
      title.addEventListener('click', () => {
        focusDate = new Date(year, month, 1);
        focusedDay = new Date(focusDate);
        switchView('month');
      });
      wrap.appendChild(title);

      const daysGrid = document.createElement('div');
      daysGrid.classList.add('vbox', 'gap-0.5', 'text-xs', 'text-center');
      daysGrid.setAttribute('role', 'grid');
      daysGrid.setAttribute('aria-labelledby', titleId);

      // The weekday letters are the grid's column headers, named in full as in the month view.
      // With the grid's gap, its padding keeps the 0.25rem above the first week the row had outside the grid.
      const hdr = document.createElement('div');
      hdr.classList.add('grid', 'grid-cols-7', 'pb-0.5', 'text-muted-foreground');
      hdr.setAttribute('role', 'row');
      const fullNames = getLocalizedWeekdayNames('long');
      getLocalizedWeekdayNames('narrow').forEach((n, idx) => {
        const c = document.createElement('div');
        c.setAttribute('role', 'columnheader');
        c.setAttribute('aria-label', fullNames[idx]);
        c.textContent = n;
        hdr.appendChild(c);
      });
      daysGrid.appendChild(hdr);
      const firstOfMonth = new Date(year, month, 1);
      const gridStart = getWeekStart(firstOfMonth);
      const dayLabelFmt = dtf(locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

      const miniCells = [];
      let miniFocus = new Date(year, month, 1);

      // Render 5 rows, or a full 6th row (with trailing days) only when the month
      // spills past the fifth week, so every mini-month is a complete grid.
      const leadingDays = (firstOfMonth.getDay() - firstDay + 7) % 7;
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const totalCells = leadingDays + daysInMonth > 35 ? 42 : 35;
      const lastOfMonth = new Date(year, month, daysInMonth);

      let rowEl;
      for (let i = 0; i < totalCells; i++) {
        const d = new Date(gridStart);
        d.setDate(gridStart.getDate() + i);

        if (i % 7 === 0) {
          rowEl = document.createElement('div');
          rowEl.classList.add('grid', 'grid-cols-7', 'gap-0.5');
          rowEl.setAttribute('role', 'row');
          // A week after the month's last day, as in a February that starts on the first day of the week.
          if (d > lastOfMonth) rowEl.setAttribute('aria-hidden', 'true');
          daysGrid.appendChild(rowEl);
        }

        const isCurrentMonth = d.getMonth() === month;
        // Only the owning month marks today; trailing/leading filler days from
        // adjacent months are decorative and must not be highlighted.
        const isToday = isCurrentMonth && isTodayDate(d);
        const hasEvents = isCurrentMonth && eventsForDay(d).length > 0;

        const cell = document.createElement('div');
        cell.setAttribute('role', 'gridcell');
        cell.classList.add('relative', 'rounded-xs', 'leading-none', 'outline-none', 'p-1.5');
        if (isCurrentMonth) cell.textContent = d.getDate();
        else {
          // A day of another month keeps its weekday's column as an empty cell.
          const num = document.createElement('span');
          num.setAttribute('aria-hidden', 'true');
          num.textContent = d.getDate();
          cell.appendChild(num);
        }

        if (isToday) cell.classList.add('bg-primary', 'text-primary-foreground', 'font-semibold', 'hover:bg-primary-hover');
        else if (!isCurrentMonth) cell.classList.add('text-foreground', 'opacity-50');
        else cell.classList.add('text-foreground', 'hover:bg-secondary-hover');

        if (hasEvents && !isToday) {
          const dot = document.createElement('div');
          dot.classList.add('absolute', 'bottom-0', 'left-1/2', '-translate-x-1/2', 'size-1', 'rounded-full', 'bg-primary');
          cell.appendChild(dot);
        }

        if (isCurrentMonth) {
          const captured = new Date(d);
          cell.classList.add('cursor-pointer', 'focus-visible:bg-secondary-hover', '[[aria-current]:focus-visible]:bg-primary-hover');
          const labelParts = [dayLabelFmt.format(d)];
          if (hasEvents) labelParts.push(el.getAttribute('data-has-events-label') || 'has events');
          cell.setAttribute('aria-label', labelParts.join(', '));
          if (isToday) cell.setAttribute('aria-current', 'date');
          cell.setAttribute('tabindex', d.getDate() === 1 ? '0' : '-1');
          cell._focusKey = `day ${toDateString(d)}`;
          miniCells.push({ el: cell, date: captured });
          cell.addEventListener('click', () => {
            focusDate = new Date(captured);
            focusedDay = new Date(captured);
            switchView('day');
          });
        }

        rowEl.appendChild(cell);
      }

      daysGrid.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          focusDate = new Date(miniFocus);
          focusedDay = new Date(miniFocus);
          switchView('day');
          return;
        }
        const t = nextFocusDate(miniFocus, e.key);
        if (!t || t.getMonth() !== month || t.getFullYear() !== year) return;
        e.preventDefault();
        const entry = miniCells.find((c) => sameDay(c.date, t));
        if (!entry) return;
        miniFocus = new Date(t);
        miniCells.forEach((c) => c.el.setAttribute('tabindex', sameDay(c.date, miniFocus) ? '0' : '-1'));
        entry.el.focus();
      });
      // The focused day is the grid's tab stop, so a day that takes focus from a click or from a render that keeps focus is where the arrow keys start.
      daysGrid.addEventListener('focusin', (e) => {
        const entry = miniCells.find((c) => c.el === e.target);
        if (!entry || sameDay(entry.date, miniFocus)) return;
        miniFocus = new Date(entry.date);
        miniCells.forEach((c) => c.el.setAttribute('tabindex', c === entry ? '0' : '-1'));
      });

      wrap.appendChild(daysGrid);
      return wrap;
    }

    // === Wire toolbar buttons ===

    function onPrev() {
      navigate(-1);
    }
    function onNext() {
      navigate(1);
    }
    function onToday() {
      goToToday();
    }

    prevBtn.addEventListener('click', onPrev);
    nextBtn.addEventListener('click', onNext);
    todayBtn.addEventListener('click', onToday);

    // The labels of the view itself, such as an event's, which only a new drawing writes again.
    const VIEW_LABELS = ['data-all-day-label', 'data-time-range-label', 'data-unconfirmed-label', 'data-rejected-label', 'data-more-label', 'data-event-count-label', 'data-has-events-label'];
    // A bound label that changes later, on a language switch, is applied immediately.
    // The observer is made before the first configuration is applied, since every drawing reads what it has not reported yet.
    const labelObserver = new MutationObserver((records) => {
      applyLabels();
      updateViewSwitcher();
      // The toolbar's labels need no new drawing.
      if (records.some((record) => VIEW_LABELS.includes(record.attributeName))) queueRedraw();
    });
    labelObserver.observe(el, {
      attributes: true,
      attributeFilter: ['data-aria-prev', 'data-aria-next', 'data-aria-views', 'data-today-label', 'data-day-label', 'data-week-label', 'data-month-label', 'data-year-label', ...VIEW_LABELS],
    });

    // === Config ===

    if (expression) {
      const getConfig = evaluateLater(expression);
      effect(() => getConfig((cfg) => setConfig(cfg)));
    } else {
      setConfig({});
    }
    scheduleClockTick();

    // A configuration without `locale` formats for the page's language, so a change of it draws again.
    const stopLanguage = observeDocumentLanguage(() => {
      const next = resolveLocale(configLocale);
      if (next === locale) return;
      locale = next;
      queueRedraw();
    });

    cleanup(() => {
      removed = true;
      labelObserver.disconnect();
      stopLanguage();
      clearTimeout(clockTimer);
      cancelAnimationFrame(gridFrame);
      prevBtn.removeEventListener('click', onPrev);
      nextBtn.removeEventListener('click', onNext);
      todayBtn.removeEventListener('click', onToday);
      resizeObserver.disconnect();
      closeOverflowPopover();
      overflowPopover.remove();
      Alpine.destroyTree(toolbar);
    });
  });
}
