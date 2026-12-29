import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import calendarPlugin from '../../src/components/calendar.js';
import { cleanupMounted, createMockAlpine, mountDirective, stubFrames } from '../test-utils.js';

// A change of `<html lang>` then draws only the calendars of the test that makes it.
afterEach(cleanupMounted);

vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false, addListener: vi.fn(), removeListener: vi.fn() }));

function makeEl() {
  const el = document.createElement('div');
  document.body.appendChild(el);
  return el;
}

describe('h-calendar', () => {
  let el;

  beforeEach(() => {
    el = makeEl();
  });

  function mount(expression = '', contextOverrides = {}) {
    return mountDirective(calendarPlugin, 'h-calendar', el, { original: 'h-calendar', expression }, contextOverrides);
  }

  // The all-day strip is the second row of the time grid's sticky header block,
  // and its grid of day cells is that row's last child.
  function allDayGrid() {
    return el.querySelector('.overflow-y-auto.flex-1').firstElementChild.lastElementChild.lastElementChild;
  }

  it('registers h-calendar directive', () => {
    const { alpine } = mount();
    expect(alpine._directives['h-calendar']).toBeDefined();
  });

  it('adds flex and overflow-hidden classes', () => {
    mount();
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('overflow-hidden')).toBe(true);
  });

  it('sets data-slot="calendar"', () => {
    mount();
    expect(el.getAttribute('data-slot')).toBe('calendar');
  });

  it('lays out left to right even on a right-to-left page', () => {
    el.setAttribute('dir', 'rtl');
    mount();
    expect(el.getAttribute('dir')).toBe('ltr');
  });

  it('paints the page background under the views and leaves the toolbar to the surface behind it', () => {
    mount();
    const view = el.querySelector(':scope > [data-slot="calendar-view"]');
    expect(view).toBeTruthy();
    expect(view.classList.contains('bg-background')).toBe(true);
    expect(el.classList.contains('bg-background')).toBe(false);
    const toolbar = el.firstElementChild;
    expect(toolbar).not.toBe(view);
    expect([...toolbar.classList].some((c) => c.startsWith('bg-'))).toBe(false);
  });

  it('renders toolbar with Previous, Today, and Next buttons', () => {
    mount();
    const labels = Array.from(el.querySelectorAll('button')).map((b) => b.getAttribute('aria-label') || b.textContent.trim());
    expect(labels).toContain('Previous');
    expect(labels).toContain('Next');
    expect(labels.some((l) => l === 'Today')).toBe(true);
  });

  it('renders a view-switcher dropdown with Day, Week, Month, Year items', () => {
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month' }) });
    const menu = el.querySelector('ul');
    expect(menu).toBeTruthy();
    const items = Array.from(menu.querySelectorAll('li')).map((i) => i.textContent.trim());
    expect(items).toEqual(['Day', 'Week', 'Month', 'Year']);
    // The trigger button (the menu's preceding sibling) shows the current view.
    expect(menu.previousElementSibling.textContent.trim()).toBe('Month');
  });

  it('follows a later change of its toolbar and event labels, until cleanup', async () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    const events = Array.from({ length: 5 }, (_, i) => ({ id: String(i), title: `Event ${i}`, start: '2026-06-18T10:00:00', end: '2026-06-18T11:00:00', color: 'blue' }));
    const { ctx } = mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18', events }) });
    const [prev, today, next] = el.querySelectorAll('button');
    const menu = el.querySelector('ul');
    const bg = {
      'data-aria-prev': 'Назад',
      'data-aria-next': 'Напред',
      'data-today-label': 'Днес',
      'data-aria-views': 'Смяна на изгледа',
      'data-day-label': 'Ден',
      'data-week-label': 'Седмица',
      'data-month-label': 'Месец',
      'data-year-label': 'Година',
      'data-more-label': 'още {count}',
    };
    for (const [name, value] of Object.entries(bg)) el.setAttribute(name, value);
    await flush();
    expect(prev.getAttribute('aria-label')).toBe('Назад');
    expect(next.getAttribute('aria-label')).toBe('Напред');
    expect(today.textContent).toBe('Днес');
    expect(menu.getAttribute('aria-label')).toBe('Смяна на изгледа');
    expect(Array.from(menu.querySelectorAll('li')).map((i) => i.textContent.trim())).toEqual(['Ден', 'Седмица', 'Месец', 'Година']);
    expect(menu.previousElementSibling.textContent.trim()).toBe('Месец');
    expect(el.querySelector('[data-slot="overflow-more-btn"]').textContent).toBe('още 2');

    el.removeAttribute('data-today-label');
    await flush();
    expect(today.textContent).toBe('Today');

    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    el.setAttribute('data-aria-prev', 'Previous');
    await flush();
    expect(prev.getAttribute('aria-label')).toBe('Назад');
  });

  it('renders a period label with aria-live="polite"', () => {
    mount();
    const heading = el.querySelector('h2');
    expect(heading).toBeTruthy();
    expect(heading.getAttribute('aria-live')).toBe('polite');
    expect(heading.textContent.length).toBeGreaterThan(0);
  });

  it('calls cleanup', () => {
    const { ctx } = mount();
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  it('defaults to month view and renders 42 day cells', () => {
    mount();
    expect(el.querySelectorAll('time').length).toBe(42);
  });

  it('marks today with bg-primary in month view', () => {
    mount();
    const todayCell = Array.from(el.querySelectorAll('time')).find((t) => t.classList.contains('bg-primary'));
    expect(todayCell).toBeTruthy();
  });

  it('accepts config with view: "day" and renders time grid', () => {
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'day', date: '2026-06-18' }) });
    // Day view has no <time> elements; renders a time gutter
    expect(el.querySelectorAll('time').length).toBe(0);
    const nums = Array.from(el.querySelectorAll('span')).filter((s) => s.textContent.trim() === '18');
    expect(nums.length).toBeGreaterThan(0);
  });

  it('accepts config with view: "year" and renders 12 mini-month titles', () => {
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'year', date: '2026-06-18' }) });
    const monthTitles = Array.from(el.querySelectorAll('.grid .text-xs.font-semibold')).filter((e) => e.textContent.trim().length > 0);
    expect(monthTitles.length).toBe(12);
  });

  it('year view marks today only once, not on adjacent-month filler days', () => {
    // Today is the 1st, so it also appears as a trailing filler day in the
    // previous month's mini-month; only the owning month should highlight it.
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 1, 12, 0, 0));
    try {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'year', date: '2026-07-01' }) });
      const todayCells = el.querySelectorAll('[role="gridcell"].bg-primary');
      expect(todayCells.length).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('year view renders every mini-month as complete rows (no ragged trailing week)', () => {
    // Months that spill into a 6th week (e.g. May and Aug 2026) must still fill
    // that row with trailing next-month days rather than cutting it off.
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'year', date: '2026-01-01' }) });
    const grids = el.querySelectorAll('[role="grid"]');
    expect(grids.length).toBe(12);
    grids.forEach((grid) => {
      const cellCount = grid.querySelectorAll('[role="gridcell"]').length;
      expect(cellCount % 7).toBe(0);
    });
  });

  it('renders event pills for events in month view', () => {
    const events = [{ id: '1', title: 'Team Sync', start: '2026-06-18T10:00:00', end: '2026-06-18T11:00:00', color: 'blue' }];
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18', events }) });
    const pills = Array.from(el.querySelectorAll('.cursor-pointer.leading-snug')).filter((p) => p.textContent.trim() === 'Team Sync');
    expect(pills.length).toBeGreaterThan(0);
  });

  it('renders all-day events in the all-day strip of week view', () => {
    const events = [{ id: '1', title: 'Holiday', start: '2026-06-18', allDay: true, color: 'green' }];
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'week', date: '2026-06-18', events }) });
    const pills = Array.from(el.querySelectorAll('.cursor-pointer.leading-snug')).filter((p) => p.textContent.trim() === 'Holiday');
    expect(pills.length).toBeGreaterThan(0);
  });

  describe('all-day strip overflow', () => {
    const allDayEvents = (count) => Array.from({ length: count }, (_, i) => ({ id: String(i), title: `Off-site ${i}`, start: '2026-06-18', allDay: true, color: 'orange' }));

    function strip(count, contextOverrides = {}) {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'week', date: '2026-06-18', events: allDayEvents(count) }), ...contextOverrides });
      return Array.from(allDayGrid().children).find((c) => c.children.length > 0);
    }

    it('shows every pill while the day stays within the cap', () => {
      const cell = strip(3);
      expect(cell.querySelectorAll('button').length).toBe(3);
      expect(cell.querySelector('[data-slot="overflow-more-btn"]')).toBeNull();
    });

    it('past the cap keeps two pills and moves the rest behind a "+N more" trigger', () => {
      const cell = strip(5);
      const more = cell.querySelector('[data-slot="overflow-more-btn"]');
      expect(cell.children.length).toBe(3);
      expect(more.textContent).toBe('+3 more');
      expect(Array.from(cell.querySelectorAll('button')).indexOf(more)).toBe(2);
    });

    it("opens the overflow popover with the day's whole all-day list", () => {
      const cell = strip(5);
      cell.querySelector('[data-slot="overflow-more-btn"]').click();
      const popover = el.querySelector('[role="dialog"]');
      expect(popover.classList.contains('hidden')).toBe(false);
      expect(Array.from(popover.querySelectorAll('button')).map((b) => b.textContent)).toEqual(['Off-site 0', 'Off-site 1', 'Off-site 2', 'Off-site 3', 'Off-site 4']);
    });

    it('builds the trigger label from data-more-label', () => {
      el.setAttribute('data-more-label', 'noch {count}');
      expect(strip(5).querySelector('[data-slot="overflow-more-btn"]').textContent).toBe('noch 3');
    });

    it('closes the popover when the trigger is clicked a second time', () => {
      const more = strip(5).querySelector('[data-slot="overflow-more-btn"]');
      const open = () => !el.querySelector('[role="dialog"]').classList.contains('hidden');
      more.click();
      expect(open()).toBe(true);
      more.click();
      expect(open()).toBe(false);
      more.click();
      expect(open()).toBe(true);
    });

    it('presents the popover as a modal dialog the trigger controls', () => {
      const more = strip(5).querySelector('[data-slot="overflow-more-btn"]');
      const popover = el.querySelector('[role="dialog"]');
      expect(popover.getAttribute('aria-modal')).toBe('true');
      // focusTrap parks focus on the popover itself when it holds nothing focusable.
      expect(popover.getAttribute('tabindex')).toBe('-1');
      expect(more.getAttribute('aria-haspopup')).toBe('dialog');
      expect(more.getAttribute('aria-controls')).toBe(popover.id);
      expect(popover.id).toBeTruthy();
    });

    it('marks the trigger expanded only while its popover is open', () => {
      const more = strip(5).querySelector('[data-slot="overflow-more-btn"]');
      expect(more.getAttribute('aria-expanded')).toBe('false');
      more.click();
      expect(more.getAttribute('aria-expanded')).toBe('true');
      more.click();
      expect(more.getAttribute('aria-expanded')).toBe('false');
    });
  });

  it('keeps the day header and the all-day strip inside the scrolling time grid', () => {
    // Outside it they would keep their full width while a classic scrollbar
    // narrows the day columns, and the columns would slip out from under their headers.
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'week', date: '2026-06-18' }) });
    const scrollArea = el.querySelector('.overflow-y-auto.flex-1');
    const stickyHead = scrollArea.firstElementChild;
    expect(stickyHead.className).toContain('sticky');
    expect(stickyHead.className).toContain('top-0');
    expect(stickyHead.contains(allDayGrid())).toBe(true);
    expect(stickyHead.children.length).toBe(2);
    expect(scrollArea.children.length).toBe(2);
  });

  it('renders timed events in day-view columns', () => {
    const events = [{ id: '1', title: 'Standup', start: '2026-06-18T09:00:00', end: '2026-06-18T10:00:00', color: 'blue' }];
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'day', date: '2026-06-18', events }) });
    const pills = Array.from(el.querySelectorAll('.absolute')).filter((p) => p.querySelector('.font-medium')?.textContent.trim() === 'Standup');
    expect(pills.length).toBeGreaterThan(0);
  });

  it('shows "+N more" when a day has more than 3 events in month view', () => {
    const events = Array.from({ length: 5 }, (_, i) => ({
      id: String(i),
      title: `Event ${i}`,
      start: '2026-06-18T10:00:00',
      end: '2026-06-18T11:00:00',
      color: 'blue',
    }));
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18', events }) });
    const moreEl = Array.from(el.querySelectorAll('.text-muted-foreground')).find((e) => /\+\d+ more/.test(e.textContent));
    expect(moreEl).toBeTruthy();
    expect(moreEl.textContent).toBe('+2 more');
  });

  it('builds the overflow label from data-more-label', () => {
    const events = Array.from({ length: 5 }, (_, i) => ({
      id: String(i),
      title: `Event ${i}`,
      start: '2026-06-18T10:00:00',
      end: '2026-06-18T11:00:00',
      color: 'blue',
    }));
    el.setAttribute('data-more-label', 'noch {count}');
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18', events }) });
    const moreEl = el.querySelector('[data-slot="overflow-more-btn"]');
    expect(moreEl.textContent).toBe('noch 2');
  });

  it('dispatches event-click with event detail when an event pill is clicked', () => {
    const events = [{ id: 'e1', title: 'Clickable', start: '2026-06-18T09:00:00', end: '2026-06-18T10:00:00', color: 'blue' }];
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18', events }) });
    const handler = vi.fn();
    el.addEventListener('event-click', handler);
    const pill = Array.from(el.querySelectorAll('.cursor-pointer.leading-snug')).find((p) => p.textContent.trim() === 'Clickable');
    expect(pill).toBeTruthy();
    pill.click();
    expect(handler).toHaveBeenCalledOnce();
    expect(handler.mock.calls[0][0].detail.event.id).toBe('e1');
  });

  it('leaves out an event whose day does not exist', () => {
    // The Date constructor reads the date-time as 3 March, where the event would show.
    const events = [
      { id: 'real', title: 'Real', start: '2026-03-03T09:00:00', end: '2026-03-03T10:00:00' },
      { id: 'day', title: 'No such day', start: '2026-02-31' },
      { id: 'time', title: 'No such time', start: '2026-02-31T09:00:00', end: '2026-02-31T10:00:00' },
    ];
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-03-03', events }) });
    const titles = Array.from(el.querySelectorAll('.cursor-pointer.leading-snug')).map((p) => p.textContent.trim());
    expect(titles).toEqual(['Real']);
  });

  it('dispatches date-click with a Date when an empty month cell is clicked', () => {
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18', events: [] }) });
    const handler = vi.fn();
    el.addEventListener('date-click', handler);
    const cell = el.querySelector('[datetime]')?.parentElement;
    expect(cell).toBeTruthy();
    cell.click();
    expect(handler).toHaveBeenCalledOnce();
    expect(handler.mock.calls[0][0].detail.date).toBeInstanceOf(Date);
  });

  it('applies blue color classes to events with color: "blue"', () => {
    const events = [{ id: '1', title: 'Blue Event', start: '2026-06-18T09:00:00', end: '2026-06-18T10:00:00', color: 'blue' }];
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18', events }) });
    const pill = Array.from(el.querySelectorAll('.cursor-pointer.leading-snug')).find((p) => p.textContent.trim() === 'Blue Event');
    expect(pill?.className).toContain('bg-blue');
  });

  it('defaults to blue when event has no color', () => {
    const events = [{ id: '1', title: 'No Color', start: '2026-06-18T09:00:00', end: '2026-06-18T10:00:00' }];
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18', events }) });
    const pill = Array.from(el.querySelectorAll('.cursor-pointer.leading-snug')).find((p) => p.textContent.trim() === 'No Color');
    expect(pill?.className).toContain('bg-blue');
  });

  it('marks the active view in the dropdown with data-active', () => {
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'week' }) });
    const active = Array.from(el.querySelectorAll('ul li')).filter((i) => i.getAttribute('data-active') === 'true');
    expect(active.length).toBe(1);
    expect(active[0].textContent.trim()).toBe('Week');
  });

  it('year view mini-month title click switches to month view', () => {
    mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'year', date: '2026-01-01' }) });
    const title = el.querySelector('.grid .text-xs.font-semibold');
    expect(title).toBeTruthy();
    title.click();
    expect(el.querySelectorAll('time').length).toBe(42);
  });

  describe('initial scroll position', () => {
    // The scrollable time grid is the only flex-1 overflow-y-auto container in
    // week/day views (the all-day strip nested in it does not scroll).
    function scrollTop() {
      return el.querySelector('.overflow-y-auto.flex-1').scrollTop;
    }

    function mountGrid(config) {
      const raf = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => cb());
      try {
        mount('calConfig', { evaluateLater: () => (cb) => cb(config) });
      } finally {
        raf.mockRestore();
      }
    }

    it('defaults to 8 am when the range has no today and scrollTo is absent', () => {
      mountGrid({ view: 'day', date: '2020-06-18', events: [{ title: 'Standup', start: '2020-06-18T10:00' }] });
      expect(scrollTop()).toBe(8 * 60);
    });

    it('scrollTo "first-event" anchors 8px above the earliest event', () => {
      mountGrid({ view: 'day', date: '2020-06-18', scrollTo: 'first-event', events: [{ title: 'Standup', start: '2020-06-18T10:00' }] });
      expect(scrollTop()).toBe(592);
    });

    it('scrollTo "first-event" in week view picks the earliest across all visible days', () => {
      mountGrid({
        view: 'week',
        date: '2020-06-18',
        scrollTo: 'first-event',
        events: [
          { title: 'Late', start: '2020-06-18T16:00' },
          { title: 'Early', start: '2020-06-16T09:30' },
          { title: 'Mid', start: '2020-06-17T13:00' },
        ],
      });
      expect(scrollTop()).toBe(562);
    });

    it('scrollTo "first-event" ignores all-day events and falls back', () => {
      mountGrid({ view: 'day', date: '2020-06-18', scrollTo: 'first-event', events: [{ title: 'Holiday', start: '2020-06-18', allDay: true }] });
      expect(scrollTop()).toBe(8 * 60);
    });

    it('scrollTo "first-event" clamps an early-morning event to the top', () => {
      mountGrid({ view: 'day', date: '2020-06-18', scrollTo: 'first-event', events: [{ title: 'Redeye', start: '2020-06-18T00:05' }] });
      expect(scrollTop()).toBe(0);
    });

    it('scrollTo "first-event" ignores a segment continuing from the previous day', () => {
      mountGrid({
        view: 'day',
        date: '2020-06-18',
        scrollTo: 'first-event',
        events: [
          { title: 'Overnight', start: '2020-06-17T22:00', end: '2020-06-18T02:00' },
          { title: 'Standup', start: '2020-06-18T10:00' },
        ],
      });
      expect(scrollTop()).toBe(592);
    });

    it('scrollTo "first-event" falls back when the view only holds a continuation', () => {
      mountGrid({ view: 'day', date: '2020-06-18', scrollTo: 'first-event', events: [{ title: 'Overnight', start: '2020-06-17T22:00', end: '2020-06-18T02:00' }] });
      expect(scrollTop()).toBe(8 * 60);
    });

    it('ignores an invalid scrollTo value', () => {
      mountGrid({ view: 'day', date: '2020-06-18', scrollTo: 'bogus', events: [{ title: 'Standup', start: '2020-06-18T10:00' }] });
      expect(scrollTop()).toBe(8 * 60);
    });
  });

  describe('layout frame', () => {
    // A background tab runs no frames, so a frame that waits there keeps the calendar in memory until the tab is shown again.
    let frames;
    let original;

    beforeEach(() => {
      original = [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame];
      ({ frames } = stubFrames());
    });

    afterEach(() => {
      // Not `vi.unstubAllGlobals()`, which would also drop this file's `matchMedia`.
      [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame] = original;
    });

    const mountWeek = () => mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'week', date: '2020-06-18', events: [{ title: 'Standup', start: '2020-06-18T10:00' }] }) });

    it('lets one frame wait when the time grid is drawn again before it', () => {
      mountWeek();
      expect(frames.size).toBe(1);
      el.querySelector('button[aria-label="Next"]').click();
      expect(frames.size).toBe(1);
    });

    it('lets no frame wait once it is removed', () => {
      mountWeek();
      expect(frames.size).toBe(1);
      cleanupMounted();
      expect(frames.size).toBe(0);
    });
  });

  describe('resize observer', () => {
    // happy-dom has no layout - `clientHeight` is always 0, `scrollTop` stores
    // any value and `ResizeObserver` never fires. The tests emulate the scroll
    // box on the grid and capture the observer so a resize can be fired by hand.
    let observers;
    let OriginalResizeObserver;

    beforeEach(() => {
      observers = [];
      OriginalResizeObserver = global.ResizeObserver;
      global.ResizeObserver = class {
        constructor(cb) {
          this.cb = cb;
          this.observe = vi.fn();
          this.disconnect = vi.fn();
          observers.push(this);
        }
      };
    });

    afterEach(() => {
      global.ResizeObserver = OriginalResizeObserver;
    });

    const resize = () => observers[0].cb();
    const viewItem = (label) => Array.from(el.querySelectorAll('ul li')).find((li) => li.textContent.trim() === label);

    // Browser semantics - a `scrollTop` write on a box without height is dropped.
    function stubScrollBox(area) {
      let height = 0;
      let top = 0;
      Object.defineProperty(area, 'clientHeight', { get: () => height, configurable: true });
      Object.defineProperty(area, 'scrollTop', {
        get: () => top,
        set: (v) => {
          if (height > 0) top = v;
        },
        configurable: true,
      });
      return (box = 600) => {
        height = box;
      };
    }

    // The scroll frame is captured instead of run, so the scroll box can be
    // stubbed before the frame fires, as in a browser where the frame runs
    // after the directive returned.
    function mountHidden(config) {
      const frames = [];
      const raf = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => frames.push(cb));
      try {
        mount('calConfig', { evaluateLater: () => (cb) => cb(config) });
      } finally {
        raf.mockRestore();
      }
      const area = el.querySelector('.overflow-y-auto.flex-1');
      const reveal = stubScrollBox(area);
      return { area, reveal, flush: () => frames.splice(0).forEach((cb) => cb()) };
    }

    const config = { view: 'day', date: '2020-06-18', scrollTo: 'first-event', events: [{ title: 'Standup', start: '2020-06-18T10:00' }] };

    it('applies the initial scroll on the resize that gives the grid a scroll box', () => {
      const { area, reveal, flush } = mountHidden(config);
      flush();
      expect(area.scrollTop).toBe(0);
      resize();
      expect(area.scrollTop).toBe(0);
      reveal();
      resize();
      expect(area.scrollTop).toBe(592);
    });

    it('leaves the user position alone on a resize after the scroll settled', () => {
      const { area, reveal, flush } = mountHidden(config);
      reveal();
      flush();
      expect(area.scrollTop).toBe(592);
      area.scrollTop = 100;
      resize();
      expect(area.scrollTop).toBe(100);
    });

    it('drops the pending scroll when the view re-renders before the reveal', () => {
      const { area, reveal, flush } = mountHidden(config);
      flush();
      viewItem('Month').click();
      reveal();
      resize();
      expect(area.isConnected).toBe(false);
      expect(area.scrollTop).toBe(0);
    });

    it('makes the time grid a tab stop while it can scroll', () => {
      const { area, reveal, flush } = mountHidden({ view: 'week', date: '2020-06-18' });
      let content = 0;
      Object.defineProperty(area, 'scrollHeight', { get: () => content, configurable: true });
      flush();
      expect(area.getAttribute('data-slot')).toBe('calendar-time-grid');
      expect(area.getAttribute('role')).toBe('group');
      expect(area.getAttribute('aria-labelledby')).toBe(el.querySelector('h2').id);
      expect(area.hasAttribute('tabindex')).toBe(false);
      // 24 hours at 60px each, plus the sticky header.
      content = 1500;
      reveal();
      resize();
      expect(area.getAttribute('tabindex')).toBe('0');
      // A box taller than its content takes the grid out of the tab order again.
      reveal(2000);
      resize();
      expect(area.hasAttribute('tabindex')).toBe(false);
    });

    it('stops trimming month cells after leaving the month view', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2020-06-18' }) });
      const cell = Array.from(el.querySelectorAll('*')).find((node) => node._trimFn);
      cell._trimFn = vi.fn();
      viewItem('Week').click();
      resize();
      expect(cell._trimFn).not.toHaveBeenCalled();
    });
  });

  describe('drag and drop', () => {
    const pointer = (target, type, coords = {}) => target.dispatchEvent(new MouseEvent(type, { bubbles: true, ...coords }));

    function stubRect(node, rect) {
      node.getBoundingClientRect = () => ({ left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0, ...rect });
    }

    // The initial-scroll rAF is stubbed to run synchronously so scrollTop is
    // stable before a drag starts.
    function mountDrag(config) {
      const raf = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => cb());
      try {
        mount('calConfig', { evaluateLater: () => (cb) => cb(config) });
      } finally {
        raf.mockRestore();
      }
    }

    function timedEl(title) {
      return Array.from(el.querySelectorAll('.absolute')).find((p) => p.querySelector('.font-medium')?.textContent.trim() === title);
    }

    function scrollArea() {
      return el.querySelector('.overflow-y-auto.flex-1');
    }

    const standup = { id: 'e1', title: 'Standup', start: '2026-06-18T09:00:00', end: '2026-06-18T10:00:00', color: 'blue' };

    it('is inert when draggable is not enabled', () => {
      mountDrag({ view: 'day', date: '2026-06-18', events: [standup] });
      const drops = vi.fn();
      el.addEventListener('event-drop', drops);
      const evEl = timedEl('Standup');
      pointer(evEl, 'pointerdown', { clientX: 50, clientY: 300 });
      pointer(evEl, 'pointermove', { clientX: 50, clientY: 400 });
      pointer(evEl, 'pointerup', { clientX: 50, clientY: 400 });
      expect(evEl.hasAttribute('data-dragging')).toBe(false);
      expect(evEl.style.top).toBe('540px');
      expect(drops).not.toHaveBeenCalled();
    });

    it('keeps sub-threshold moves as plain clicks', () => {
      mountDrag({ view: 'day', date: '2026-06-18', draggable: true, events: [standup] });
      const drops = vi.fn();
      const clicks = vi.fn();
      el.addEventListener('event-drop', drops);
      el.addEventListener('event-click', clicks);
      const evEl = timedEl('Standup');
      pointer(evEl, 'pointerdown', { clientX: 50, clientY: 300 });
      pointer(evEl, 'pointermove', { clientX: 51, clientY: 302 });
      pointer(evEl, 'pointerup', { clientX: 51, clientY: 302 });
      expect(evEl.hasAttribute('data-dragging')).toBe(false);
      expect(drops).not.toHaveBeenCalled();
      evEl.click();
      expect(clicks).toHaveBeenCalledOnce();
    });

    it('moves a day-view event vertically in 15-minute steps and dispatches event-drop', () => {
      mountDrag({ view: 'day', date: '2026-06-18', draggable: true, events: [standup] });
      const drops = vi.fn();
      el.addEventListener('event-drop', drops);
      const evEl = timedEl('Standup');
      pointer(evEl, 'pointerdown', { clientX: 50, clientY: 300 });
      pointer(evEl, 'pointermove', { clientX: 50, clientY: 365 });
      // 65px rounds to the 60-minute step and the preview follows.
      expect(evEl.getAttribute('data-dragging')).toBe('true');
      expect(evEl.classList.contains('z-20')).toBe(true);
      expect(evEl.style.top).toBe('600px');
      expect(evEl.style.left).toBe('0.125rem');
      pointer(evEl, 'pointerup', { clientX: 50, clientY: 365 });
      expect(drops).toHaveBeenCalledOnce();
      const detail = drops.mock.calls[0][0].detail;
      expect(detail.event.id).toBe('e1');
      expect(detail.start).toBe('2026-06-18T10:00');
      expect(detail.end).toBe('2026-06-18T11:00');
      // Snap-back: the drop never mutates the calendar's own rendering.
      expect(evEl.hasAttribute('data-dragging')).toBe(false);
      expect(evEl.classList.contains('z-20')).toBe(false);
      expect(evEl.style.top).toBe('540px');
    });

    it('snaps vertical moves to a configured dragStep', () => {
      mountDrag({ view: 'day', date: '2026-06-18', draggable: true, dragStep: 60, events: [standup] });
      const drops = vi.fn();
      el.addEventListener('event-drop', drops);
      const evEl = timedEl('Standup');
      pointer(evEl, 'pointerdown', { clientX: 50, clientY: 300 });
      pointer(evEl, 'pointermove', { clientX: 50, clientY: 350 });
      // 50px rounds to one 60-minute step (the default 15 would give 45 minutes).
      expect(evEl.style.top).toBe('600px');
      pointer(evEl, 'pointerup', { clientX: 50, clientY: 350 });
      expect(drops.mock.calls[0][0].detail.start).toBe('2026-06-18T10:00');
    });

    it('ignores a non-positive dragStep and keeps the 15-minute default', () => {
      mountDrag({ view: 'day', date: '2026-06-18', draggable: true, dragStep: 0, events: [standup] });
      const drops = vi.fn();
      el.addEventListener('event-drop', drops);
      const evEl = timedEl('Standup');
      pointer(evEl, 'pointerdown', { clientX: 50, clientY: 300 });
      pointer(evEl, 'pointermove', { clientX: 50, clientY: 350 });
      pointer(evEl, 'pointerup', { clientX: 50, clientY: 350 });
      expect(drops.mock.calls[0][0].detail.start).toBe('2026-06-18T09:45');
    });

    it('suppresses the trailing click after a completed drag', () => {
      mountDrag({ view: 'day', date: '2026-06-18', draggable: true, events: [standup] });
      const clicks = vi.fn();
      el.addEventListener('event-click', clicks);
      const evEl = timedEl('Standup');
      pointer(evEl, 'pointerdown', { clientX: 50, clientY: 300 });
      pointer(evEl, 'pointermove', { clientX: 50, clientY: 365 });
      pointer(evEl, 'pointerup', { clientX: 50, clientY: 365 });
      evEl.click();
      expect(clicks).not.toHaveBeenCalled();
      evEl.click();
      expect(clicks).toHaveBeenCalledOnce();
    });

    it('moves an event across week columns and keeps its time', () => {
      mountDrag({ view: 'week', date: '2026-06-18', draggable: true, events: [standup] });
      const drops = vi.fn();
      el.addEventListener('event-drop', drops);
      const evEl = timedEl('Standup');
      // The scroll box holds the sticky header block, then the gutter + columns row.
      const colsGrid = scrollArea().lastElementChild.lastElementChild;
      stubRect(colsGrid, { left: 0, width: 700 });
      // Thu Jun 18 is column 4 of the Sun-Sat week; x 650 is column 6 (Sat).
      pointer(evEl, 'pointerdown', { clientX: 450, clientY: 300 });
      pointer(evEl, 'pointermove', { clientX: 650, clientY: 300 });
      expect(evEl.style.transform).toBe('translateX(200px)');
      pointer(evEl, 'pointerup', { clientX: 650, clientY: 300 });
      expect(drops).toHaveBeenCalledOnce();
      const detail = drops.mock.calls[0][0].detail;
      expect(detail.start).toBe('2026-06-20T09:00');
      expect(detail.end).toBe('2026-06-20T10:00');
      expect(evEl.style.transform).toBe('');
    });

    it('does not dispatch when the event is dropped where it started', () => {
      mountDrag({ view: 'day', date: '2026-06-18', draggable: true, events: [standup] });
      const drops = vi.fn();
      const clicks = vi.fn();
      el.addEventListener('event-drop', drops);
      el.addEventListener('event-click', clicks);
      const evEl = timedEl('Standup');
      pointer(evEl, 'pointerdown', { clientX: 50, clientY: 300 });
      pointer(evEl, 'pointermove', { clientX: 50, clientY: 305 });
      pointer(evEl, 'pointerup', { clientX: 50, clientY: 305 });
      expect(drops).not.toHaveBeenCalled();
      expect(evEl.style.top).toBe('540px');
      // The gesture was still a drag, not a click.
      evEl.click();
      expect(clicks).not.toHaveBeenCalled();
    });

    it('clamps vertical moves to the day', () => {
      mountDrag({ view: 'day', date: '2026-06-18', draggable: true, events: [standup] });
      const drops = vi.fn();
      el.addEventListener('event-drop', drops);
      const evEl = timedEl('Standup');
      pointer(evEl, 'pointerdown', { clientX: 50, clientY: 300 });
      pointer(evEl, 'pointermove', { clientX: 50, clientY: -400 });
      expect(evEl.style.top).toBe('0px');
      pointer(evEl, 'pointerup', { clientX: 50, clientY: -400 });
      expect(drops.mock.calls[0][0].detail.start).toBe('2026-06-18T00:00');
      pointer(evEl, 'pointerdown', { clientX: 50, clientY: 300 });
      pointer(evEl, 'pointermove', { clientX: 50, clientY: 2300 });
      expect(evEl.style.top).toBe('1380px');
      pointer(evEl, 'pointerup', { clientX: 50, clientY: 2300 });
      expect(drops.mock.calls[1][0].detail.start).toBe('2026-06-18T23:00');
      expect(drops.mock.calls[1][0].detail.end).toBe('2026-06-19T00:00');
    });

    it('never forces an event upward when its 30-minute visual floor passes midnight', () => {
      const late = { id: 'e9', title: 'Late', start: '2026-06-18T23:55:00', end: '2026-06-18T23:59:00' };
      mountDrag({ view: 'day', date: '2026-06-18', draggable: true, events: [late] });
      const drops = vi.fn();
      el.addEventListener('event-drop', drops);
      const evEl = timedEl('Late');
      expect(evEl.style.top).toBe('1435px');
      pointer(evEl, 'pointerdown', { clientX: 50, clientY: 1437 });
      pointer(evEl, 'pointermove', { clientX: 50, clientY: 1537 });
      expect(evEl.style.top).toBe('1435px');
      pointer(evEl, 'pointerup', { clientX: 50, clientY: 1537 });
      expect(drops).not.toHaveBeenCalled();
    });

    it('locks segments continuing from an earlier day to day changes', () => {
      const overnight = { id: 'e2', title: 'Overnight', start: '2026-06-17T22:00:00', end: '2026-06-18T02:00:00' };
      mountDrag({ view: 'day', date: '2026-06-18', draggable: true, events: [overnight] });
      const drops = vi.fn();
      el.addEventListener('event-drop', drops);
      const evEl = timedEl('Overnight');
      expect(evEl.style.top).toBe('0px');
      pointer(evEl, 'pointerdown', { clientX: 50, clientY: 60 });
      pointer(evEl, 'pointermove', { clientX: 50, clientY: 180 });
      expect(evEl.getAttribute('data-dragging')).toBe('true');
      expect(evEl.style.top).toBe('0px');
      pointer(evEl, 'pointerup', { clientX: 50, clientY: 180 });
      expect(drops).not.toHaveBeenCalled();
    });

    it('moves a month-view event to the hovered day and keeps its time', () => {
      mountDrag({ view: 'month', date: '2026-06-18', draggable: true, events: [standup] });
      const drops = vi.fn();
      const clicks = vi.fn();
      el.addEventListener('event-drop', drops);
      el.addEventListener('event-click', clicks);
      const grid = el.querySelector('[role="rowgroup"]');
      stubRect(grid, { left: 0, top: 0, width: 700, height: 600 });
      const cells = el.querySelectorAll('[role="gridcell"]');
      const pill = el.querySelector('.event-pill');
      pointer(pill, 'pointerdown', { clientX: 450, clientY: 250 });
      // Hover Jun 30 (row 4, col 2), then Jun 29 (row 4, col 1).
      pointer(pill, 'pointermove', { clientX: 250, clientY: 450 });
      expect(pill.getAttribute('data-dragging')).toBe('true');
      expect(pill.classList.contains('opacity-50')).toBe(true);
      expect(cells[30].getAttribute('data-drop-target')).toBe('true');
      expect(cells[30].classList.contains('bg-muted/50')).toBe(true);
      pointer(pill, 'pointermove', { clientX: 150, clientY: 450 });
      expect(cells[30].hasAttribute('data-drop-target')).toBe(false);
      expect(cells[29].getAttribute('data-drop-target')).toBe('true');
      pointer(pill, 'pointerup', { clientX: 150, clientY: 450 });
      expect(drops).toHaveBeenCalledOnce();
      const detail = drops.mock.calls[0][0].detail;
      expect(detail.start).toBe('2026-06-29T09:00');
      expect(detail.end).toBe('2026-06-29T10:00');
      expect(cells[29].hasAttribute('data-drop-target')).toBe(false);
      expect(pill.classList.contains('opacity-50')).toBe(false);
      pill.click();
      expect(clicks).not.toHaveBeenCalled();
    });

    it('keeps date-only events date-only on a month drag', () => {
      const holiday = { id: 'e3', title: 'Holiday', start: '2026-06-18', allDay: true };
      mountDrag({ view: 'month', date: '2026-06-18', draggable: true, events: [holiday] });
      const drops = vi.fn();
      el.addEventListener('event-drop', drops);
      stubRect(el.querySelector('[role="rowgroup"]'), { left: 0, top: 0, width: 700, height: 600 });
      const pill = el.querySelector('.event-pill');
      pointer(pill, 'pointerdown', { clientX: 450, clientY: 250 });
      pointer(pill, 'pointermove', { clientX: 550, clientY: 250 });
      pointer(pill, 'pointerup', { clientX: 550, clientY: 250 });
      expect(drops).toHaveBeenCalledOnce();
      const detail = drops.mock.calls[0][0].detail;
      expect(detail.start).toBe('2026-06-19');
      expect(detail.end).toBeUndefined();
    });

    it('moves all-day events across days in the week strip', () => {
      const holiday = { id: 'e4', title: 'Holiday', start: '2026-06-18', allDay: true };
      mountDrag({ view: 'week', date: '2026-06-18', draggable: true, events: [holiday] });
      const drops = vi.fn();
      el.addEventListener('event-drop', drops);
      const grid = allDayGrid();
      stubRect(grid, { left: 0, width: 700 });
      const pill = grid.querySelector('button');
      pointer(pill, 'pointerdown', { clientX: 450, clientY: 10 });
      pointer(pill, 'pointermove', { clientX: 550, clientY: 10 });
      expect(grid.children[5].getAttribute('data-drop-target')).toBe('true');
      pointer(pill, 'pointerup', { clientX: 550, clientY: 10 });
      expect(drops).toHaveBeenCalledOnce();
      expect(drops.mock.calls[0][0].detail.start).toBe('2026-06-19');
    });

    it('respects a per-event draggable: false', () => {
      mountDrag({ view: 'day', date: '2026-06-18', draggable: true, events: [{ ...standup, draggable: false }] });
      const drops = vi.fn();
      el.addEventListener('event-drop', drops);
      const evEl = timedEl('Standup');
      pointer(evEl, 'pointerdown', { clientX: 50, clientY: 300 });
      pointer(evEl, 'pointermove', { clientX: 50, clientY: 400 });
      pointer(evEl, 'pointerup', { clientX: 50, clientY: 400 });
      expect(evEl.hasAttribute('data-dragging')).toBe(false);
      expect(drops).not.toHaveBeenCalled();
    });

    it('aborts on pointercancel without dispatching or suppressing clicks', () => {
      mountDrag({ view: 'day', date: '2026-06-18', draggable: true, events: [standup] });
      const drops = vi.fn();
      const clicks = vi.fn();
      el.addEventListener('event-drop', drops);
      el.addEventListener('event-click', clicks);
      const evEl = timedEl('Standup');
      pointer(evEl, 'pointerdown', { clientX: 50, clientY: 300 });
      pointer(evEl, 'pointermove', { clientX: 50, clientY: 365 });
      expect(evEl.style.top).toBe('600px');
      pointer(evEl, 'pointercancel', {});
      expect(evEl.style.top).toBe('540px');
      expect(drops).not.toHaveBeenCalled();
      evEl.click();
      expect(clicks).toHaveBeenCalledOnce();
    });

    it('does not attach dragging to overflow-popover pills', () => {
      const events = Array.from({ length: 5 }, (_, i) => ({
        id: String(i),
        title: `Event ${i}`,
        start: '2026-06-18T10:00:00',
        end: '2026-06-18T11:00:00',
      }));
      mountDrag({ view: 'month', date: '2026-06-18', draggable: true, events });
      const drops = vi.fn();
      el.addEventListener('event-drop', drops);
      el.querySelector('[data-slot="overflow-more-btn"]').click();
      const popover = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => !d.classList.contains('hidden'));
      const pill = popover.querySelector('button');
      pointer(pill, 'pointerdown', { clientX: 100, clientY: 100 });
      pointer(pill, 'pointermove', { clientX: 300, clientY: 300 });
      pointer(pill, 'pointerup', { clientX: 300, clientY: 300 });
      expect(pill.hasAttribute('data-dragging')).toBe(false);
      expect(drops).not.toHaveBeenCalled();
    });

    it('nudges the scroll area when dragging near its edge', () => {
      mountDrag({ view: 'day', date: '2026-06-18', draggable: true, events: [standup] });
      const area = scrollArea();
      const startScroll = area.scrollTop;
      stubRect(area, { top: 0, bottom: 200, height: 200 });
      const evEl = timedEl('Standup');
      pointer(evEl, 'pointerdown', { clientX: 50, clientY: 100 });
      pointer(evEl, 'pointermove', { clientX: 50, clientY: 190 });
      expect(area.scrollTop).toBe(startScroll + 15);
      // The scrolled distance feeds the vertical delta: 90px pointer + 15px scroll.
      expect(evEl.style.top).toBe('645px');
      pointer(evEl, 'pointerup', { clientX: 50, clientY: 190 });
    });

    describe('a refresh of the events during a drag', () => {
      // A background refresh replaces the events while the pointer is down. The grid gets a
      // layout box, so the initial scroll settles and a reload keeps it, as in a browser.
      let boxHeight;
      beforeEach(() => {
        boxHeight = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
      });
      afterEach(() => boxHeight.mockRestore());

      // Like mountDrag, with a reactive config so an assignment re-runs the config effect.
      function mountDragReactive(initial) {
        const cfg = createMockAlpine().reactive({ value: initial });
        const raf = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => cb());
        try {
          mount('calConfig', { evaluateLater: () => (cb) => cb(cfg.value) });
        } finally {
          raf.mockRestore();
        }
        return cfg;
      }

      const refreshed = (events) => events.map((ev) => ({ ...ev, rev: 2 }));

      it('carries a timed drag over to the element built for the same event (#192)', () => {
        const config = { view: 'week', date: '2026-06-18', draggable: true, events: [standup] };
        const cfg = mountDragReactive(config);
        const drops = vi.fn();
        el.addEventListener('event-drop', drops);
        stubRect(scrollArea().lastElementChild.lastElementChild, { left: 0, width: 700 });
        const old = timedEl('Standup');
        pointer(old, 'pointerdown', { clientX: 450, clientY: 300 });
        pointer(old, 'pointermove', { clientX: 650, clientY: 365 });
        expect(old.style.top).toBe('600px');
        cfg.value = { ...config, events: refreshed([standup]) };
        expect(old.isConnected).toBe(false);
        const evEl = timedEl('Standup');
        // The new element takes the drag at once, at the time the pointer is over.
        expect(evEl.getAttribute('data-dragging')).toBe('true');
        expect(evEl.classList.contains('z-20')).toBe(true);
        expect(evEl.style.left).toBe('0.125rem');
        expect(evEl.style.top).toBe('600px');
        // The new day columns carry no rect stub until now.
        stubRect(scrollArea().lastElementChild.lastElementChild, { left: 0, width: 700 });
        pointer(evEl, 'pointermove', { clientX: 650, clientY: 365 });
        expect(evEl.style.transform).toBe('translateX(200px)');
        pointer(evEl, 'pointerup', { clientX: 650, clientY: 365 });
        expect(drops).toHaveBeenCalledOnce();
        const detail = drops.mock.calls[0][0].detail;
        expect(detail.event.rev).toBe(2);
        expect(detail.start).toBe('2026-06-20T10:00');
        expect(detail.end).toBe('2026-06-20T11:00');
        expect(evEl.hasAttribute('data-dragging')).toBe(false);
        expect(evEl.style.top).toBe('540px');
        expect(evEl.style.transform).toBe('');
      });

      it('carries a month drag over to the pill built for the same event and keeps the target (#192)', () => {
        const config = { view: 'month', date: '2026-06-18', draggable: true, events: [standup] };
        const cfg = mountDragReactive(config);
        const drops = vi.fn();
        el.addEventListener('event-drop', drops);
        // The weeks of every month grid the refresh builds have the same box.
        const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
          const box = this.getAttribute('role') === 'rowgroup' ? { width: 700, height: 600 } : { width: 0, height: 0 };
          return { left: 0, top: 0, right: box.width, bottom: box.height, ...box };
        });
        try {
          const old = el.querySelector('.event-pill');
          pointer(old, 'pointerdown', { clientX: 450, clientY: 250 });
          pointer(old, 'pointermove', { clientX: 250, clientY: 450 });
          cfg.value = { ...config, events: refreshed([standup]) };
          expect(old.isConnected).toBe(false);
          const pill = el.querySelector('.event-pill');
          const cells = el.querySelectorAll('[role="gridcell"]');
          expect(pill.getAttribute('data-dragging')).toBe('true');
          expect(pill.classList.contains('opacity-50')).toBe(true);
          expect(cells[30].getAttribute('data-drop-target')).toBe('true');
          pointer(pill, 'pointerup', { clientX: 250, clientY: 450 });
          expect(drops).toHaveBeenCalledOnce();
          const detail = drops.mock.calls[0][0].detail;
          expect(detail.event.rev).toBe(2);
          expect(detail.start).toBe('2026-06-30T09:00');
          expect(cells[30].hasAttribute('data-drop-target')).toBe(false);
          expect(pill.hasAttribute('data-dragging')).toBe(false);
        } finally {
          rect.mockRestore();
        }
      });

      it.each([
        ['is gone from', () => []],
        ['has no id in', () => [{ ...standup, id: undefined }]],
        ['can no longer be dragged in', () => [{ ...standup, draggable: false }]],
      ])('ends a timed drag whose event %s the refreshed events', (_, replace) => {
        const config = { view: 'day', date: '2026-06-18', draggable: true, events: [standup] };
        const cfg = mountDragReactive(config);
        const drops = vi.fn();
        el.addEventListener('event-drop', drops);
        const old = timedEl('Standup');
        pointer(old, 'pointerdown', { clientX: 50, clientY: 300 });
        pointer(old, 'pointermove', { clientX: 50, clientY: 365 });
        cfg.value = { ...config, events: replace() };
        expect(el.querySelector('[data-dragging]')).toBeNull();
        const evEl = timedEl('Standup');
        if (evEl) {
          pointer(evEl, 'pointermove', { clientX: 50, clientY: 425 });
          pointer(evEl, 'pointerup', { clientX: 50, clientY: 425 });
          expect(evEl.style.top).toBe('540px');
        }
        expect(drops).not.toHaveBeenCalled();
      });

      it('ends a month drag whose event is gone from the refreshed events', () => {
        const config = { view: 'month', date: '2026-06-18', draggable: true, events: [standup] };
        const cfg = mountDragReactive(config);
        const drops = vi.fn();
        el.addEventListener('event-drop', drops);
        stubRect(el.querySelector('[role="rowgroup"]'), { left: 0, top: 0, width: 700, height: 600 });
        const old = el.querySelector('.event-pill');
        pointer(old, 'pointerdown', { clientX: 450, clientY: 250 });
        pointer(old, 'pointermove', { clientX: 250, clientY: 450 });
        cfg.value = { ...config, events: [] };
        expect(el.querySelector('[data-dragging]')).toBeNull();
        expect(el.querySelector('[data-drop-target]')).toBeNull();
        // A later refresh finds no drag to hand over.
        cfg.value = { ...config, events: [standup] };
        expect(el.querySelector('[data-dragging]')).toBeNull();
        expect(drops).not.toHaveBeenCalled();
      });
    });
  });

  describe('accessibility', () => {
    it('exposes the calendar as a labeled group', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18' }) });
      expect(el.getAttribute('role')).toBe('group');
      expect(el.getAttribute('aria-label')).toBe('Calendar');
    });

    it('respects an author-set aria-label', () => {
      el.setAttribute('aria-label', 'Team schedule');
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18' }) });
      expect(el.getAttribute('aria-label')).toBe('Team schedule');
    });

    it('month view is a labeled grid of 42 gridcells', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18' }) });
      const grid = el.querySelector('[role="grid"]');
      expect(grid).toBeTruthy();
      expect(grid.getAttribute('aria-labelledby')).toBeTruthy();
      expect(el.querySelectorAll('[role="gridcell"]').length).toBe(42);
    });

    it('month view: the grid holds the weekday header row above six weeks', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18' }) });
      const grid = el.querySelector('[role="grid"]');
      const roles = (parent) => Array.from(parent.children).map((c) => c.getAttribute('role'));
      expect(roles(grid)).toEqual(['row', 'rowgroup']);
      const [header, weeks] = grid.children;
      expect(roles(header)).toEqual(Array(7).fill('columnheader'));
      expect(roles(weeks)).toEqual(Array(6).fill('row'));
      Array.from(weeks.children).forEach((row) => expect(roles(row)).toEqual(Array(7).fill('gridcell')));
      el.querySelectorAll('[role="row"]').forEach((row) => expect(row.closest('[role="grid"]')).toBe(grid));
    });

    it('marks today with aria-current and a single roving tabindex', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month' }) });
      expect(el.querySelector('[role="gridcell"][aria-current="date"]')).toBeTruthy();
      expect(el.querySelectorAll('[role="gridcell"][tabindex="0"]').length).toBe(1);
    });

    it("marks today's column in the week and day views with aria-current", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 6, 1, 12, 0, 0));
      const current = () => el.querySelectorAll('[data-slot="calendar-time-grid"] [role="group"][aria-current="date"]');
      try {
        mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'week', date: '2026-07-01', locale: 'en-US' }) });
        expect(current().length).toBe(1);
        expect(current()[0].getAttribute('aria-label')).toBe('Wednesday, July 1, 2026');

        el.remove();
        el = makeEl();
        mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'day', date: '2026-07-01', locale: 'en-US' }) });
        expect(current().length).toBe(1);
        expect(current()[0].getAttribute('aria-label')).toBe('Wednesday, July 1, 2026');

        el.remove();
        el = makeEl();
        mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'week', date: '2026-06-18', locale: 'en-US' }) });
        expect(el.querySelectorAll('[data-slot="calendar-time-grid"] [role="group"]').length).toBe(7);
        expect(current().length).toBe(0);
      } finally {
        vi.useRealTimers();
      }
    });

    it('arrow keys move the roving focus to the adjacent day', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18' }) });
      expect(el.querySelector('[role="gridcell"][tabindex="0"] time').getAttribute('datetime')).toBe('2026-06-18');
      el.querySelector('[role="grid"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      expect(el.querySelector('[role="gridcell"][tabindex="0"] time').getAttribute('datetime')).toBe('2026-06-19');
    });

    it('PageUp and PageDown from the 31st land on the last day of a shorter month', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-03-31' }) });
      const press = (key) => el.querySelector('[role="grid"]').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      const tabStop = () => el.querySelector('[role="gridcell"][tabindex="0"] time').getAttribute('datetime');
      press('PageUp');
      expect(tabStop()).toBe('2026-02-28');
      press('PageUp');
      press('End');
      expect(tabStop()).toBe('2026-01-31');
      press('PageDown');
      expect(tabStop()).toBe('2026-02-28');
    });

    it('Previous and Next in the month view keep the day of the month, or land on the last day of a shorter month', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-01-31', locale: 'en-US' }) });
      const period = () => el.querySelector('h2').textContent;
      const click = (label) => el.querySelector(`button[aria-label="${label}"]`).click();
      click('Next');
      expect(period()).toBe('February 2026');
      click('Next');
      expect(period()).toBe('March 2026');
      click('Previous');
      click('Previous');
      click('Previous');
      expect(period()).toBe('December 2025');
    });

    it('Next in the year view from 29 February keeps February for the month view', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'year', date: '2028-02-29', locale: 'en-US' }) });
      const period = () => el.querySelector('h2').textContent;
      el.querySelector('button[aria-label="Next"]').click();
      expect(period()).toBe('2029');
      Array.from(el.querySelectorAll('ul li'))
        .find((i) => i.textContent.trim() === 'Month')
        .click();
      expect(period()).toBe('February 2029');
    });

    it('makes a day that takes focus the tab stop the arrow keys start from', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18' }) });
      const cellOf = (date) => el.querySelector(`[role="gridcell"] time[datetime="${date}"]`).parentElement;
      cellOf('2026-06-10').focus();
      expect(Array.from(el.querySelectorAll('[role="gridcell"][tabindex="0"]'))).toEqual([cellOf('2026-06-10')]);
      cellOf('2026-06-10').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      expect(document.activeElement).toBe(cellOf('2026-06-11'));
    });

    it('Enter on the focused day fires date-click', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18' }) });
      const handler = vi.fn();
      el.addEventListener('date-click', handler);
      el.querySelector('[role="gridcell"][tabindex="0"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      expect(handler).toHaveBeenCalledOnce();
      expect(handler.mock.calls[0][0].detail.date).toBeInstanceOf(Date);
    });

    it('renders events as buttons with accessible labels including time', () => {
      const events = [{ id: '1', title: 'Team Sync', start: '2026-06-18T10:00:00', end: '2026-06-18T11:00:00', color: 'blue' }];
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18', events }) });
      const pill = Array.from(el.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') || '').startsWith('Team Sync'));
      expect(pill).toBeTruthy();
      expect(pill.tagName).toBe('BUTTON');
    });

    it('includes unconfirmed status in the event label', () => {
      const events = [{ id: '1', title: 'Tentative', start: '2026-06-18T10:00:00', end: '2026-06-18T11:00:00', status: 'unconfirmed' }];
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18', events }) });
      const pill = Array.from(el.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') || '').startsWith('Tentative'));
      expect(pill.getAttribute('aria-label')).toContain('unconfirmed');
    });

    it('includes rejected status in the event label', () => {
      const events = [{ id: '1', title: 'Declined', start: '2026-06-18T10:00:00', end: '2026-06-18T11:00:00', status: 'rejected' }];
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18', events }) });
      const pill = Array.from(el.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') || '').startsWith('Declined'));
      expect(pill.getAttribute('aria-label')).toContain('rejected');
    });

    it('renders a rejected event pill as a dashed outline (no fill)', () => {
      const events = [{ id: '1', title: 'Declined', start: '2026-06-18T10:00:00', end: '2026-06-18T11:00:00', color: 'blue', status: 'rejected' }];
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18', events }) });
      const pill = Array.from(el.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') || '').startsWith('Declined'));
      expect(pill.className).toContain('border-current');
      expect(pill.className).toContain('text-blue-700');
      expect(pill.className).toContain('border-dashed');
      expect(pill.className).not.toContain('bg-blue-600');
    });

    it('year view: mini-month titles are buttons and each month is a grid', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'year', date: '2026-01-01' }) });
      const titleBtns = Array.from(el.querySelectorAll('button')).filter((b) => /\b\d{4}$/.test(b.getAttribute('aria-label') || ''));
      expect(titleBtns.length).toBe(12);
      expect(el.querySelectorAll('[role="grid"]').length).toBe(12);
    });

    const monthGrid = (label) => {
      const title = Array.from(el.querySelectorAll('button')).find((b) => b.getAttribute('aria-label') === label);
      return el.querySelector(`[role="grid"][aria-labelledby="${title.id}"]`);
    };

    it('year view: every month groups its days into rows of a week under a row of weekday headers', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'year', date: '2026-01-01', locale: 'en-US' }) });
      const grids = Array.from(el.querySelectorAll('[role="grid"]'));
      expect(grids.length).toBe(12);
      const roles = (row) => Array.from(row.children).map((c) => c.getAttribute('role'));
      grids.forEach((grid) => {
        const [header, ...weeks] = Array.from(grid.children);
        expect(header.getAttribute('role')).toBe('row');
        expect(roles(header)).toEqual(Array(7).fill('columnheader'));
        expect([5, 6]).toContain(weeks.length);
        weeks.forEach((row) => {
          expect(row.getAttribute('role')).toBe('row');
          expect(roles(row)).toEqual(Array(7).fill('gridcell'));
        });
      });
      expect(el.querySelector('[role="gridcell"][aria-hidden]')).toBeNull();
    });

    it('year view: the weekday names are the column headers of every month, named in full', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'year', date: '2026-01-01', locale: 'en-US', firstDay: 1 }) });
      const header = monthGrid('March 2026').firstElementChild;
      expect(header.hasAttribute('aria-hidden')).toBe(false);
      const cells = Array.from(header.children);
      expect(cells.map((c) => c.getAttribute('aria-label'))).toEqual(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);
      expect(cells.map((c) => c.textContent)).toEqual(['M', 'T', 'W', 'T', 'F', 'S', 'S']);
      // Nothing outside the grids repeats the weekday names.
      expect(el.querySelector('[aria-hidden="true"].grid-cols-7')).toBeNull();
    });

    it('year view: a day of another month is an empty cell in its weekday column', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'year', date: '2026-01-01', locale: 'en-US' }) });
      const cells = Array.from(monthGrid('July 2026').children[1].children);
      cells.slice(0, 3).forEach((cell, i) => {
        expect(cell.hasAttribute('aria-label')).toBe(false);
        expect(cell.hasAttribute('tabindex')).toBe(false);
        expect(cell.querySelector('[aria-hidden="true"]').textContent).toBe(String(28 + i));
      });
      expect(cells[3].getAttribute('aria-label')).toBe('Wednesday, July 1, 2026');
    });

    it('year view: a week that holds no day of the month is hidden', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'year', date: '2026-01-01', locale: 'en-US' }) });
      const hidden = (label) =>
        Array.from(monthGrid(label).children)
          .slice(1)
          .map((row) => row.getAttribute('aria-hidden'));
      expect(hidden('February 2026')).toEqual([null, null, null, null, 'true']);
      expect(hidden('July 2026')).toEqual([null, null, null, null, null]);
    });

    it('year view: a key that would move focus into another month leaves it where it is', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'year', date: '2026-01-01', locale: 'en-US' }) });
      const day = (label) => el.querySelector(`[role="gridcell"][aria-label="${label}"]`);
      const press = (key) => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      day('Tuesday, March 31, 2026').focus();
      for (const key of ['PageUp', 'PageDown', 'ArrowRight', 'ArrowDown']) {
        press(key);
        expect(document.activeElement).toBe(day('Tuesday, March 31, 2026'));
      }
      press('Home');
      expect(document.activeElement).toBe(day('Sunday, March 1, 2026'));
      for (const key of ['ArrowLeft', 'ArrowUp', 'PageUp']) {
        press(key);
        expect(document.activeElement).toBe(day('Sunday, March 1, 2026'));
      }
    });
  });

  describe('labels', () => {
    const remount = (config, attrs = {}) => {
      el.remove();
      el = makeEl();
      Object.entries(attrs).forEach(([name, value]) => el.setAttribute(name, value));
      return mount('calConfig', { evaluateLater: () => (cb) => cb(config) });
    };
    const cellOf = (date) => el.querySelector(`[role="gridcell"] time[datetime="${date}"]`).parentElement;
    const eventButton = (title) => Array.from(el.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') || '').startsWith(title));
    const timeFmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
    const time = (h) => timeFmt.format(new Date(2026, 5, 18, h));

    it('marks today by aria-current alone, without an English word in its name', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 6, 1, 12, 0, 0));
      try {
        remount({ view: 'month', locale: 'en-US' });
        expect(el.querySelector('[role="gridcell"][aria-current="date"]').getAttribute('aria-label')).toBe('Wednesday, July 1, 2026');
        remount({ view: 'year', locale: 'en-US' });
        expect(el.querySelector('[role="gridcell"][aria-current="date"]').getAttribute('aria-label')).toBe('Wednesday, July 1, 2026');
      } finally {
        vi.useRealTimers();
      }
    });

    it('counts the events of a month day with a template the page can replace', () => {
      const events = [
        { id: '1', title: 'One', start: '2026-06-18T10:00', end: '2026-06-18T11:00' },
        { id: '2', title: 'Two', start: '2026-06-19T10:00', end: '2026-06-19T11:00' },
        { id: '3', title: 'Three', start: '2026-06-19T12:00', end: '2026-06-19T13:00' },
      ];
      const config = { view: 'month', date: '2026-06-18', locale: 'en-US', events };
      remount(config);
      expect(cellOf('2026-06-18').getAttribute('aria-label')).toBe('Thursday, June 18, 2026, 1 event');
      expect(cellOf('2026-06-19').getAttribute('aria-label')).toBe('Friday, June 19, 2026, 2 events');
      remount(config, { 'data-event-count-label': 'Events: {count}' });
      expect(cellOf('2026-06-18').getAttribute('aria-label')).toBe('Thursday, June 18, 2026, Events: 1');
      expect(cellOf('2026-06-19').getAttribute('aria-label')).toBe('Friday, June 19, 2026, Events: 2');
    });

    it('marks a year day with events in words the page can replace', () => {
      const config = { view: 'year', date: '2026-06-18', locale: 'en-US', events: [{ id: '1', title: 'One', start: '2026-06-18T10:00', end: '2026-06-18T11:00' }] };
      const day = () => Array.from(el.querySelectorAll('[role="gridcell"]')).find((c) => (c.getAttribute('aria-label') || '').startsWith('Thursday, June 18, 2026'));
      remount(config);
      expect(day().getAttribute('aria-label')).toBe('Thursday, June 18, 2026, has events');
      remount(config, { 'data-has-events-label': 'with events' });
      expect(day().getAttribute('aria-label')).toBe('Thursday, June 18, 2026, with events');
    });

    it('names the all-day row and an all-day event in words the page can replace', () => {
      const config = { view: 'week', date: '2026-06-18', locale: 'en-US', events: [{ id: '1', title: 'Holiday', start: '2026-06-18', allDay: true }] };
      remount(config);
      expect(allDayGrid().previousElementSibling.textContent).toBe('All day');
      expect(eventButton('Holiday').getAttribute('aria-label')).toBe('Holiday, all day');
      remount(config, { 'data-all-day-label': 'Ganztägig' });
      expect(allDayGrid().previousElementSibling.textContent).toBe('Ganztägig');
      expect(eventButton('Holiday').getAttribute('aria-label')).toBe('Holiday, Ganztägig');
    });

    it('names the time and status of an event in words the page can replace', () => {
      const events = [
        { id: '1', title: 'Tentative', start: '2026-06-18T10:00', end: '2026-06-18T11:00', status: 'unconfirmed' },
        { id: '2', title: 'Declined', start: '2026-06-18T12:00', end: '2026-06-18T13:00', status: 'rejected' },
      ];
      const config = { view: 'day', date: '2026-06-18', locale: 'en-US', events };
      remount(config);
      expect(eventButton('Tentative').getAttribute('aria-label')).toBe(`Tentative, ${time(10)} to ${time(11)}, unconfirmed`);
      expect(eventButton('Declined').getAttribute('aria-label')).toBe(`Declined, ${time(12)} to ${time(13)}, rejected`);
      remount(config, { 'data-time-range-label': '{start} bis {end}', 'data-unconfirmed-label': 'vorläufig', 'data-rejected-label': 'abgelehnt' });
      expect(eventButton('Tentative').getAttribute('aria-label')).toBe(`Tentative, ${time(10)} bis ${time(11)}, vorläufig`);
      expect(eventButton('Declined').getAttribute('aria-label')).toBe(`Declined, ${time(12)} bis ${time(13)}, abgelehnt`);
    });

    it('writes the week heading in the format of the locale', () => {
      remount({ view: 'week', date: '2026-12-31', locale: 'en-US' });
      const heading = el.querySelector('h2').textContent;
      // A week across New Year names both years.
      expect(heading).toContain('December 27, 2026');
      expect(heading).toContain('January 2, 2027');
      remount({ view: 'week', date: '2026-12-09', locale: 'de-DE' });
      expect(el.querySelector('h2').textContent).toMatch(/^6\..*12\. Dezember 2026$/);
    });

    it('names the months of the year view in the order of the locale', () => {
      remount({ view: 'year', date: '2026-07-01', locale: 'de-DE' });
      const july = Array.from(el.querySelectorAll('button')).find((b) => b.textContent === 'Juli');
      expect(july.getAttribute('aria-label')).toBe('Juli 2026');
    });
  });

  describe('following the clock', () => {
    // One minute timer, started at 30 seconds before midnight, so the first tick crosses into 2 July.
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 6, 1, 23, 59, 30));
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    const midnight = () => vi.advanceTimersByTime(30000);
    const current = () => Array.from(el.querySelectorAll('[aria-current="date"]'));
    const cellOf = (date) => el.querySelector(`[role="gridcell"] time[datetime="${date}"]`).parentElement;
    const yearCellOf = (label) => Array.from(el.querySelectorAll('[role="gridcell"]')).find((c) => c.getAttribute('aria-label') === label);
    const eventButton = (title) => Array.from(el.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') || '').startsWith(title));
    const mountWith = (config) => mount('calConfig', { evaluateLater: () => (cb) => cb({ locale: 'en-US', ...config }) });

    it('moves the today marks of the week view to the new day', () => {
      mountWith({ view: 'week', date: '2026-07-01' });
      const circle = () => el.querySelector('[data-slot="calendar-time-grid"] .bg-primary.rounded-full');
      expect(current().map((c) => c.getAttribute('aria-label'))).toEqual(['Wednesday, July 1, 2026']);
      expect(circle().textContent).toBe('1');
      midnight();
      expect(current().map((c) => c.getAttribute('aria-label'))).toEqual(['Thursday, July 2, 2026']);
      expect(circle().textContent).toBe('2');
    });

    it('moves the today mark of the month view to the new day', () => {
      mountWith({ view: 'month', date: '2026-07-01' });
      expect(current()).toEqual([cellOf('2026-07-01')]);
      midnight();
      expect(current()).toEqual([cellOf('2026-07-02')]);
    });

    it('moves the current-time line every minute', () => {
      vi.setSystemTime(new Date(2026, 6, 1, 10, 0, 0));
      mountWith({ view: 'day', date: '2026-07-01' });
      const line = () => el.querySelector('.bg-red-500').parentElement;
      expect(line().style.top).toBe('600px');
      vi.advanceTimersByTime(60000);
      expect(line().style.top).toBe('601px');
      vi.advanceTimersByTime(60000 * 59);
      expect(line().style.top).toBe('660px');
    });

    it('stops following the clock on cleanup', () => {
      const { ctx } = mountWith({ view: 'month', date: '2026-07-01' });
      expect(vi.getTimerCount()).toBe(1);
      ctx.cleanup.mock.calls[0][0]();
      expect(vi.getTimerCount()).toBe(0);
      midnight();
      expect(current()).toEqual([cellOf('2026-07-01')]);
    });

    it('draws nothing before the first configuration arrives', () => {
      mount('calConfig', { evaluateLater: () => (cb) => cb(null) });
      vi.advanceTimersByTime(60000);
      expect(el.querySelector('[role="grid"], [data-slot="calendar-time-grid"]')).toBeNull();
      expect(el.querySelector('h2').textContent).toBe('');
    });

    it('keeps focus on the same month day when the day changes', () => {
      mountWith({ view: 'month', date: '2026-07-01' });
      const old = cellOf('2026-07-15');
      old.focus();
      midnight();
      expect(cellOf('2026-07-15')).not.toBe(old);
      expect(document.activeElement).toBe(cellOf('2026-07-15'));
    });

    it('keeps focus on the same event when the day changes', () => {
      mountWith({ view: 'week', date: '2026-07-01', events: [{ id: 'e1', title: 'Standup', start: '2026-07-01T10:00', end: '2026-07-01T10:30' }] });
      const old = eventButton('Standup');
      old.focus();
      midnight();
      expect(eventButton('Standup')).not.toBe(old);
      expect(document.activeElement).toBe(eventButton('Standup'));
    });

    it('keeps focus and the scroll on the time grid when the day changes', () => {
      const clientHeight = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
      const scrollHeight = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(1500);
      const raf = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => cb());
      try {
        mountWith({ view: 'week', date: '2026-07-01' });
        const grid = () => el.querySelector('[data-slot="calendar-time-grid"]');
        const old = grid();
        old.scrollTop = 900;
        old.focus();
        midnight();
        expect(grid()).not.toBe(old);
        expect(grid().scrollTop).toBe(900);
        expect(document.activeElement).toBe(grid());
      } finally {
        clientHeight.mockRestore();
        scrollHeight.mockRestore();
        raf.mockRestore();
      }
    });

    it('keeps focus on a year day and makes it the tab stop the arrow keys start from', () => {
      mountWith({ view: 'year', date: '2026-07-01' });
      const old = yearCellOf('Wednesday, July 15, 2026');
      old.focus();
      midnight();
      const kept = yearCellOf('Wednesday, July 15, 2026');
      expect(kept).not.toBe(old);
      expect(document.activeElement).toBe(kept);
      expect(kept.getAttribute('tabindex')).toBe('0');
      expect(yearCellOf('Wednesday, July 1, 2026').getAttribute('tabindex')).toBe('-1');
      kept.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      expect(document.activeElement).toBe(yearCellOf('Thursday, July 16, 2026'));
    });

    it('keeps focus inside a shadow root', () => {
      el.remove();
      const host = makeEl();
      const root = host.attachShadow({ mode: 'open' });
      el = document.createElement('div');
      root.appendChild(el);
      mountWith({ view: 'month', date: '2026-07-01' });
      cellOf('2026-07-15').focus();
      midnight();
      expect(root.activeElement).toBe(cellOf('2026-07-15'));
    });
  });

  describe('"+N more" popover across a rebuild', () => {
    // Without layout a month cell shows three pills, so five events on 18 June leave "+2 more".
    const sync = (n) => ({ id: String(n), title: `Sync ${n}`, start: `2026-06-18T${String(8 + n).padStart(2, '0')}:00`, end: `2026-06-18T${String(8 + n).padStart(2, '0')}:30` });
    const events = [1, 2, 3, 4, 5].map(sync);
    const config = (evs) => ({ view: 'month', date: '2026-06-18', locale: 'en-US', events: evs.map((ev) => ({ ...ev })) });

    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 5, 18, 12, 0, 0));
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    function mountReactive(initial) {
      const cfg = createMockAlpine().reactive({ value: initial });
      mount('calConfig', { evaluateLater: () => (cb) => cb(cfg.value) });
      return cfg;
    }
    const popover = () => el.querySelector('[role="dialog"]');
    const popoverPill = (title) => Array.from(popover().querySelectorAll('button')).find((b) => b.textContent === title);
    const trigger = () => el.querySelector('[data-slot="overflow-more-btn"]');
    const expanded = () => Array.from(el.querySelectorAll('[data-slot="overflow-more-btn"][aria-expanded="true"]'));
    const open = () => trigger().click();

    // Focus is in the list as soon as the popover opens, so a key can arrive in the same task.
    it('closes on Escape and on a click outside right after it opened, with no timer in between', () => {
      mountReactive(config(events));
      open();
      expect(popover().contains(document.activeElement)).toBe(true);
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(popover().classList.contains('hidden')).toBe(true);
      expect(document.activeElement).toBe(trigger());

      open();
      expect(popover().classList.contains('hidden')).toBe(false);
      document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(popover().classList.contains('hidden')).toBe(true);
    });

    it('stays open on the rebuilt button, lists the reloaded events and keeps focus on the same event', () => {
      const cfg = mountReactive(config(events));
      open();
      const oldTrigger = trigger();
      popoverPill('Sync 4').focus();
      cfg.value = config(events.map((ev) => (ev.id === '4' ? { ...ev, title: 'Sync 4 moved' } : ev)));
      expect(popover().classList.contains('hidden')).toBe(false);
      expect(trigger()).not.toBe(oldTrigger);
      expect(expanded()).toEqual([trigger()]);
      expect(document.activeElement).toBe(popoverPill('Sync 4 moved'));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(popover().classList.contains('hidden')).toBe(true);
      expect(document.activeElement).toBe(trigger());
    });

    it('closes when the day no longer overflows and moves focus to the same event in the day', () => {
      const cfg = mountReactive(config(events));
      open();
      popoverPill('Sync 1').focus();
      cfg.value = config(events.slice(0, 2));
      expect(popover().classList.contains('hidden')).toBe(true);
      expect(trigger()).toBeNull();
      expect(popover().contains(document.activeElement)).toBe(false);
      expect(document.activeElement.isConnected).toBe(true);
      expect(document.activeElement.textContent).toBe('Sync 1');
    });

    it('moves focus to the day when its events are gone', () => {
      const cfg = mountReactive(config(events));
      open();
      cfg.value = config([]);
      expect(popover().classList.contains('hidden')).toBe(true);
      expect(document.activeElement).toBe(el.querySelector('[role="gridcell"] time[datetime="2026-06-18"]').parentElement);
    });

    it('moves focus to the day when the popover itself had focus and the day no longer overflows', () => {
      const cfg = mountReactive(config(events));
      open();
      popover().focus();
      cfg.value = config(events.slice(0, 2));
      expect(popover().classList.contains('hidden')).toBe(true);
      expect(document.activeElement).toBe(el.querySelector('[role="gridcell"] time[datetime="2026-06-18"]').parentElement);
    });

    it('moves focus once, straight to the same event, when it reopens on the rebuilt button', () => {
      const cfg = mountReactive(config(events));
      open();
      popoverPill('Sync 4').focus();
      const focusins = vi.fn();
      popover().addEventListener('focusin', focusins);
      cfg.value = config(events);
      expect(document.activeElement).toBe(popoverPill('Sync 4'));
      expect(focusins).toHaveBeenCalledOnce();
    });

    it('leaves focus outside the calendar alone when it reopens on the rebuilt button', () => {
      const cfg = mountReactive(config(events));
      open();
      const outside = document.createElement('button');
      document.body.appendChild(outside);
      try {
        outside.focus();
        const blurs = vi.fn();
        outside.addEventListener('blur', blurs);
        cfg.value = config(events);
        expect(popover().classList.contains('hidden')).toBe(false);
        expect(document.activeElement).toBe(outside);
        expect(blurs).not.toHaveBeenCalled();
      } finally {
        outside.remove();
      }
    });

    describe('across a resize', () => {
      let observers;
      let OriginalResizeObserver;
      beforeEach(() => {
        observers = [];
        OriginalResizeObserver = global.ResizeObserver;
        global.ResizeObserver = class {
          constructor(cb) {
            this.observe = vi.fn();
            this.disconnect = vi.fn();
            observers.push(cb);
          }
        };
      });
      afterEach(() => {
        global.ResizeObserver = OriginalResizeObserver;
      });

      it('keeps the button and the open popover', () => {
        mountReactive(config(events));
        open();
        const oldTrigger = trigger();
        const oldPill = popoverPill('Sync 5');
        oldPill.focus();
        observers[0]();
        expect(trigger()).toBe(oldTrigger);
        expect(expanded()).toEqual([trigger()]);
        expect(popover().classList.contains('hidden')).toBe(false);
        expect(popoverPill('Sync 5')).toBe(oldPill);
        expect(document.activeElement).toBe(oldPill);
      });

      it('keeps focus on a "+N more" button', () => {
        mountReactive(config(events));
        const oldTrigger = trigger();
        oldTrigger.focus();
        observers[0]();
        expect(trigger()).toBe(oldTrigger);
        expect(document.activeElement).toBe(oldTrigger);
      });
    });

    it('stays open on the all-day strip of the week view across midnight', () => {
      vi.setSystemTime(new Date(2026, 6, 1, 23, 59, 30));
      const offSites = Array.from({ length: 5 }, (_, i) => ({ id: `a${i}`, title: `Off-site ${i + 1}`, start: '2026-07-01', allDay: true }));
      mount('calConfig', { evaluateLater: () => (cb) => cb({ view: 'week', date: '2026-07-01', locale: 'en-US', events: offSites }) });
      open();
      const oldTrigger = trigger();
      popoverPill('Off-site 4').focus();
      vi.advanceTimersByTime(30000);
      expect(el.querySelector('[aria-current="date"]').getAttribute('aria-label')).toBe('Thursday, July 2, 2026');
      expect(trigger()).not.toBe(oldTrigger);
      expect(expanded()).toEqual([trigger()]);
      expect(popover().classList.contains('hidden')).toBe(false);
      expect(document.activeElement).toBe(popoverPill('Off-site 4'));
    });
  });

  describe('configuration updates', () => {
    // Mount with a reactive config so an assignment re-runs the config effect.
    function mountReactive(initial) {
      const cfg = createMockAlpine().reactive({ value: initial });
      mount('calConfig', { evaluateLater: () => (cb) => cb(cfg.value) });
      return cfg;
    }
    const activeView = () => el.querySelector('ul li[data-active="true"]').textContent.trim();
    const period = () => el.querySelector('h2').textContent;
    const viewItem = (label) => Array.from(el.querySelectorAll('ul li')).find((i) => i.textContent.trim() === label);
    const next = () => el.querySelector('button[aria-label="Next"]').click();

    it('keeps the view the user switched to when the configuration repeats the same view', () => {
      const cfg = mountReactive({ view: 'month', date: '2026-06-18', events: [] });
      viewItem('Week').click();
      expect(activeView()).toBe('Week');
      cfg.value = { view: 'month', date: '2026-06-18', events: [{ title: 'Loaded event', start: '2026-06-18', allDay: true }] };
      expect(activeView()).toBe('Week');
      expect(el.textContent).toContain('Loaded event');
    });

    it('keeps the period the user navigated to when the configuration repeats the same date', () => {
      const cfg = mountReactive({ view: 'month', date: '2026-06-18' });
      next();
      expect(period()).toBe('July 2026');
      cfg.value = { view: 'month', date: '2026-06-18', events: [] };
      expect(period()).toBe('July 2026');
    });

    it('keeps focus on an event when the configuration reloads the events', () => {
      const standup = { id: 'e1', title: 'Standup', start: '2026-06-18T10:00', end: '2026-06-18T10:30' };
      const cfg = mountReactive({ view: 'week', date: '2026-06-18', events: [standup] });
      const button = () => Array.from(el.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') || '').startsWith('Standup'));
      const old = button();
      old.focus();
      cfg.value = { view: 'week', date: '2026-06-18', events: [{ ...standup }] };
      expect(button()).not.toBe(old);
      expect(document.activeElement).toBe(button());
    });

    describe('when the focused event is no longer shown', () => {
      const event = (id, day = '2026-06-18') => ({ id, title: `Event ${id}`, start: `${day}T10:00`, end: `${day}T11:00` });
      const allDay = (id) => ({ id, title: `Event ${id}`, start: '2026-06-18', allDay: true });
      const button = (title) => Array.from(el.querySelectorAll('button')).find((b) => b.textContent === title);
      const more = () => el.querySelector('[data-slot="overflow-more-btn"]');

      // Without layout a month cell shows three pills, so a fourth event hides the last one.
      it('moves focus to the "+N more" button of the month day that hides it', () => {
        const cfg = mountReactive({ view: 'month', date: '2026-06-18', events: ['a', 'b', 'c'].map((id) => event(id)) });
        button('Event c').focus();
        cfg.value = { view: 'month', date: '2026-06-18', events: ['d', 'a', 'b', 'c'].map((id) => event(id)) };
        expect(button('Event c').classList.contains('hidden')).toBe(true);
        expect(document.activeElement).toBe(more());
      });

      it('moves focus to the "+N more" button of the all-day strip that holds it', () => {
        const cfg = mountReactive({ view: 'week', date: '2026-06-18', events: ['a', 'b', 'c'].map(allDay) });
        button('Event c').focus();
        cfg.value = { view: 'week', date: '2026-06-18', events: ['a', 'b', 'c', 'd'].map(allDay) };
        expect(button('Event c')).toBeUndefined();
        expect(document.activeElement).toBe(more());
      });

      it('moves focus to its month day when the event is gone', () => {
        const cfg = mountReactive({ view: 'month', date: '2026-06-18', events: [event('a')] });
        button('Event a').focus();
        cfg.value = { view: 'month', date: '2026-06-18', events: [] };
        expect(document.activeElement).toBe(el.querySelector('[role="gridcell"] time[datetime="2026-06-18"]').parentElement);
      });
    });

    it('switches the view and moves the period when view or date changes', () => {
      const cfg = mountReactive({ view: 'month', date: '2026-06-18' });
      next();
      cfg.value = { view: 'year', date: '2024-03-01' };
      expect(activeView()).toBe('Year');
      expect(period()).toBe('2024');
    });

    describe('two-way view and date', () => {
      // The configuration object itself is reactive here, as one held in x-data is.
      function mountBound(initial) {
        const config = createMockAlpine().reactive(initial);
        mount('calConfig', { evaluateLater: () => (cb) => cb(config) });
        return config;
      }
      const button = (label) => el.querySelector(`button[aria-label="${label}"]`);
      const todayButton = () => Array.from(el.querySelectorAll('button')).find((b) => b.textContent.trim() === 'Today');
      const cellOf = (date) => el.querySelector(`[role="gridcell"] time[datetime="${date}"]`).parentElement;

      it('returns to a date the configuration held before, once the user has navigated away', () => {
        const config = mountBound({ view: 'month', date: '2026-06-18' });
        next();
        next();
        expect(period()).toBe('August 2026');
        config.date = '2026-06-18';
        expect(period()).toBe('June 2026');
      });

      it('returns to a view the configuration held before, once the user has switched views', () => {
        const config = mountBound({ view: 'month', date: '2026-06-18' });
        viewItem('Week').click();
        expect(activeView()).toBe('Week');
        config.view = 'month';
        expect(activeView()).toBe('Month');
      });

      it('writes the date back on next, previous and today', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 5, 22, 12, 0, 0));
        try {
          const config = mountBound({ view: 'week', date: '2026-06-18' });
          next();
          expect(config.date).toBe('2026-06-25');
          button('Previous').click();
          expect(config.date).toBe('2026-06-18');
          todayButton().click();
          expect(config.date).toBe('2026-06-22');
        } finally {
          vi.useRealTimers();
        }
      });

      it('writes the day an arrow key moves to in the month view and keeps focus on it', () => {
        const config = mountBound({ view: 'month', date: '2026-06-18' });
        cellOf('2026-06-18').focus();
        cellOf('2026-06-18').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        expect(config.date).toBe('2026-06-19');
        expect(document.activeElement).toBe(cellOf('2026-06-19'));
      });

      it('writes the view from the switcher, and the view and the date from the year view', () => {
        const config = mountBound({ view: 'year', date: '2026-06-18', locale: 'en-US' });
        button('March 2026').click();
        expect(config).toMatchObject({ view: 'month', date: '2026-03-01' });
        viewItem('Year').click();
        expect(config.view).toBe('year');
        el.querySelector('[role="gridcell"][aria-label="Friday, May 15, 2026"]').click();
        expect(config).toMatchObject({ view: 'day', date: '2026-05-15' });
      });

      it('gives a configuration without a view and a date the ones shown', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 5, 22, 12, 0, 0));
        try {
          const config = mountBound({ events: [] });
          expect(config).toMatchObject({ view: 'month', date: '2026-06-22' });
        } finally {
          vi.useRealTimers();
        }
      });

      it('writes to a configuration that is not reactive and still renders the move', () => {
        const config = { view: 'month', date: '2026-06-18' };
        mount('calConfig', { evaluateLater: () => (cb) => cb(config) });
        next();
        expect(period()).toBe('July 2026');
        expect(config.date).toBe('2026-07-18');
      });

      it('leaves a frozen configuration alone and still moves', () => {
        const config = Object.freeze({ view: 'month', date: '2026-06-18' });
        mount('calConfig', { evaluateLater: () => (cb) => cb(config) });
        expect(() => next()).not.toThrow();
        expect(period()).toBe('July 2026');
        expect(config.date).toBe('2026-06-18');
      });

      // Real Alpine no longer follows the old object, so a write to it would leave the move undrawn.
      it('stops writing to a configuration the expression no longer returns', () => {
        const held = createMockAlpine().reactive({ view: 'month', date: '2026-06-18' });
        const cfg = mountReactive(held);
        cfg.value = null;
        next();
        expect(held.date).toBe('2026-06-18');
        expect(period()).toBe('July 2026');
      });

      it('keeps the view and the period for a new configuration that repeats the last ones the page set, and gives it the ones shown', () => {
        const cfg = mountReactive({ view: 'month', date: '2026-06-18', events: [] });
        viewItem('Week').click();
        next();
        const reloaded = { view: 'month', date: '2026-06-18', events: [] };
        cfg.value = reloaded;
        expect(activeView()).toBe('Week');
        expect(period()).toContain('June 21');
        expect(reloaded).toMatchObject({ view: 'week', date: '2026-06-25' });
      });
    });

    describe('time grid scroll', () => {
      // The grid gets a layout box, so the initial scroll settles as in a browser,
      // and every rAF runs at once.
      let boxHeight;
      let raf;
      beforeEach(() => {
        boxHeight = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
        raf = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => cb());
      });
      afterEach(() => {
        boxHeight.mockRestore();
        raf.mockRestore();
      });

      const grid = () => el.querySelector('[data-slot="calendar-time-grid"]');
      const standup = { id: 'e1', title: 'Standup', start: '2026-06-18T10:00' };
      // Copied for every mount, since the calendar writes the date it shows back to it.
      const config = { view: 'week', date: '2026-06-18', scrollTo: 'first-event', events: [standup] };

      it('keeps the scroll the user chose when the configuration reloads the events', () => {
        const cfg = mountReactive({ ...config });
        expect(grid().scrollTop).toBe(592);
        grid().scrollTop = 900;
        const old = grid();
        cfg.value = { ...config, events: [{ ...standup }] };
        expect(grid()).not.toBe(old);
        expect(grid().scrollTop).toBe(900);
      });

      it('scrolls to the scrollTo target again when the period changes', () => {
        const cfg = mountReactive({ ...config });
        grid().scrollTop = 900;
        next();
        expect(grid().scrollTop).toBe(8 * 60);
        grid().scrollTop = 900;
        cfg.value = { ...config, date: '2026-07-02', events: [{ ...standup, start: '2026-07-02T10:00' }] };
        expect(grid().scrollTop).toBe(592);
      });

      // The calendar wrote the day it shows back to `date`, so a configuration naming it is no move.
      it('keeps the scroll for a new configuration that names the day the calendar shows', () => {
        const cfg = mountReactive({ ...config });
        next();
        grid().scrollTop = 900;
        cfg.value = { ...config, date: '2026-06-25', events: [{ ...standup, start: '2026-06-25T10:00' }] };
        expect(grid().scrollTop).toBe(900);
      });

      it('scrolls a grid that never had a box to the target of the reloaded events', () => {
        boxHeight.mockReturnValue(0);
        const cfg = mountReactive({ ...config });
        cfg.value = { ...config, events: [{ ...standup, start: '2026-06-18T12:00' }] };
        expect(grid().scrollTop).toBe(712);
      });
    });
  });
});

describe('h-calendar-inline', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
    document.body.appendChild(el);
  });

  it('registers h-calendar-inline directive', () => {
    const { alpine } = mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    expect(alpine._directives['h-calendar-inline']).toBeDefined();
  });

  it('adds gap-2 and p-2 classes', () => {
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    expect(el.classList.contains('gap-2')).toBe(true);
    expect(el.classList.contains('p-2')).toBe(true);
  });

  it('sets tabindex="-1"', () => {
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    expect(el.getAttribute('tabindex')).toBe('-1');
  });

  it('sets data-slot="calendar-inline"', () => {
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    expect(el.getAttribute('data-slot')).toBe('calendar-inline');
  });

  it('does not add absolute or hidden classes', () => {
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    expect(el.classList.contains('absolute')).toBe(false);
    expect(el.classList.contains('hidden')).toBe(false);
  });

  it('does not set role="dialog"', () => {
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    expect(el.getAttribute('role')).not.toBe('dialog');
  });

  it('appends header element with navigation buttons', () => {
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    const buttons = el.querySelectorAll('button');
    expect(buttons.length).toBeGreaterThanOrEqual(4);
  });

  it('appends a table for dates', () => {
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    expect(el.querySelector('table')).toBeTruthy();
  });

  it('table has 6 rows of 7 cells each', () => {
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    const rows = el.querySelectorAll('tbody tr');
    expect(rows.length).toBe(6);
    rows.forEach((row) => {
      expect(row.querySelectorAll('td').length).toBe(7);
    });
  });

  it('does not hijack Enter/Space pressed on a header nav button', () => {
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    const nextBtn = Array.from(el.querySelectorAll('button')).find((b) => b.getAttribute('aria-label') === 'next month');
    // The grid keydown handler (on the root) must not preventDefault keys aimed at a header button.
    for (const key of ['Enter', ' ', 'ArrowRight']) {
      const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      nextBtn.dispatchEvent(ev);
      expect(ev.defaultPrevented).toBe(false);
    }
  });

  it('handles Enter on a focused day cell (selects the day)', () => {
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    const handler = vi.fn();
    el.addEventListener('change', handler);
    const cell = el.querySelector('td[role="gridcell"][tabindex="0"]') || el.querySelector('td[role="gridcell"][data-day]');
    const ev = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    cell.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect(handler).toHaveBeenCalled();
  });

  it('clicking the selected day again deselects it and writes an empty model', () => {
    let model;
    Object.defineProperty(el, '_x_model', { value: { get: () => model, set: (v) => (model = v) }, configurable: true });
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    const changes = [];
    el.addEventListener('change', (event) => changes.push(event.detail));
    const cell = el.querySelector('td[data-day="10"]');

    cell.click();
    expect(model).toBeTruthy();
    expect(cell.getAttribute('aria-selected')).toBe('true');

    cell.click();
    expect(model).toBe('');
    expect(changes[1].date).toBeUndefined();
    expect(cell.getAttribute('aria-selected')).toBe('false');
  });

  // Alpine's .lazy listener would write the change event's detail object over
  // the bound value, so the event modifiers are rejected at init.
  it('rejects x-model event modifiers with a console error', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    el.setAttribute('x-model.lazy', 'date');
    Object.defineProperty(el, '_x_model', { value: { get: () => '', set: () => {} }, configurable: true });
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    expect(error).toHaveBeenCalledWith('h-calendar-inline: x-model.lazy is not supported, the model always updates immediately', el);
    error.mockRestore();
  });

  it('reports a model value that is not a date under the name the page wrote', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    Object.defineProperty(el, '_x_model', { value: { get: () => 'not a date', set: () => {} }, configurable: true });
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'data-x-h-calendar-inline', expression: '' }, {}, { prefix: 'data-x-' });
    expect(error).toHaveBeenCalledWith('data-x-h-calendar-inline: input value is not a valid date - not a date');
    error.mockRestore();
  });

  // The x-model attribute name carries any modifiers, so the model expression
  // has to be read through them rather than from a literal 'x-model' lookup.
  it('reads the model expression through x-model modifiers', () => {
    let expr;
    el.setAttribute('x-model.fill', 'date');
    Object.defineProperty(el, '_x_model', { value: { get: () => '', set: () => {} }, configurable: true });
    mountDirective(
      calendarPlugin,
      'h-calendar-inline',
      el,
      { original: 'h-calendar-inline', expression: '' },
      {
        evaluateLater: (expression) => {
          expr = expression;
          return (cb) => cb('');
        },
      }
    );
    expect(expr).toBe('date');
  });

  it('exposes grid roles and is labelled by the month heading', () => {
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    const table = el.querySelector('table');
    expect(table.getAttribute('role')).toBe('grid');
    const heading = el.querySelector('h2');
    expect(heading.getAttribute('id')).toBeTruthy();
    expect(table.getAttribute('aria-labelledby')).toBe(heading.getAttribute('id'));
    expect(el.querySelectorAll('th[role="columnheader"]').length).toBe(7);
    expect(el.querySelectorAll('td[role="gridcell"]').length).toBe(42);
    expect(el.querySelectorAll('tr[role="row"]').length).toBe(7);
  });

  it('calls cleanup', () => {
    const { ctx } = mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    expect(ctx.cleanup).toHaveBeenCalled();
  });

  // Like Alpine, the mock reads the configuration again on a model change, before the model's own update.
  it('marks a model that is not a date with a ring inside its edge until the model is valid again', () => {
    const state = createMockAlpine().reactive({ date: '2026-06-10' });
    el.setAttribute('x-model', 'date');
    Object.defineProperty(el, '_x_model', { value: { get: () => state.date, set: (v) => (state.date = v) }, configurable: true });
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: 'config' }, { evaluateLater: (expression) => (cb) => cb(expression === 'date' ? state.date : { locale: 'en-US' }) });
    expect(el.classList.contains('data-[invalid=true]:inset-ring-[calc(var(--spacing)*0.75)]')).toBe(true);

    state.date = 'not a date';
    expect(el.getAttribute('data-invalid')).toBe('true');
    expect(el.querySelectorAll('td[aria-selected="true"]').length).toBe(0);
    state.date = '2026-06-20';
    expect(el.getAttribute('data-invalid')).toBe('false');

    state.date = 'not a date';
    expect(el.getAttribute('data-invalid')).toBe('true');
    state.date = '';
    expect(el.getAttribute('data-invalid')).toBe('false');
    error.mockRestore();
  });

  it('range mode: selecting two days marks the connected range', () => {
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: 'config' }, { evaluateLater: () => (cb) => cb({ range: true }) });
    const cell = (d) => el.querySelector(`td[data-day="${d}"]`);
    cell(10).click();
    cell(12).click();
    expect(cell(10).getAttribute('data-range')).toBe('start');
    expect(cell(11).getAttribute('data-range')).toBe('middle');
    expect(cell(12).getAttribute('data-range')).toBe('end');
    expect(cell(11).getAttribute('aria-selected')).toBe('true');
  });

  it('range mode: writes a {start,end} object to the model', () => {
    let model;
    Object.defineProperty(el, '_x_model', { value: { get: () => model, set: (v) => (model = v) }, configurable: true });
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: 'config' }, { evaluateLater: () => (cb) => cb({ range: true }) });
    const cell = (d) => el.querySelector(`td[data-day="${d}"]`);
    cell(5).click();
    cell(8).click();
    expect(model.start).toBeDefined();
    expect(model.end).toBeDefined();
  });

  it('navigation buttons use default aria-labels when data attributes absent', () => {
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    const buttons = el.querySelectorAll('button');
    const labels = Array.from(buttons).map((b) => b.getAttribute('aria-label'));
    expect(labels).toContain('previous year');
    expect(labels).toContain('previous month');
    expect(labels).toContain('next month');
    expect(labels).toContain('next year');
  });

  it('navigation buttons use data attribute values for aria-labels when present', () => {
    el.setAttribute('data-aria-prev-year', 'Предишна година');
    el.setAttribute('data-aria-prev-month', 'Предишен месец');
    el.setAttribute('data-aria-next-month', 'Следващия месец');
    el.setAttribute('data-aria-next-year', 'Следващата година');
    mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: '' });
    const buttons = el.querySelectorAll('button');
    const labels = Array.from(buttons).map((b) => b.getAttribute('aria-label'));
    expect(labels).toContain('Предишна година');
    expect(labels).toContain('Предишен месец');
    expect(labels).toContain('Следващия месец');
    expect(labels).toContain('Следващата година');
  });
});

describe('a later change of <html lang>', () => {
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  afterEach(() => {
    document.documentElement.removeAttribute('lang');
    document.body.replaceChildren();
  });

  it('names the month again in the calendar, unless a locale is configured, until cleanup', async () => {
    document.documentElement.setAttribute('lang', 'en-US');
    const el = makeEl();
    const { ctx } = mountDirective(calendarPlugin, 'h-calendar', el, { original: 'h-calendar', expression: 'calConfig' }, { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18' }) });
    const pinned = makeEl();
    mountDirective(calendarPlugin, 'h-calendar', pinned, { original: 'h-calendar', expression: 'calConfig' }, { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18', locale: 'en-US' }) });
    expect(el.textContent).toContain('June 2026');

    document.documentElement.setAttribute('lang', 'de-DE');
    await flush();
    expect(el.textContent).toContain('Juni 2026');
    expect(pinned.textContent).toContain('June 2026');

    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    document.documentElement.setAttribute('lang', 'en-US');
    await flush();
    expect(el.textContent).toContain('Juni 2026');
  });

  it('names the month and the days again in the inline calendar, unless a locale is configured, until cleanup', async () => {
    document.documentElement.setAttribute('lang', 'en-US');
    const mount = (config) => {
      const el = makeEl();
      Object.defineProperty(el, '_x_model', { value: { get: () => '2026-06-18', set: () => {} }, configurable: true });
      const { ctx } = mountDirective(calendarPlugin, 'h-calendar-inline', el, { original: 'h-calendar-inline', expression: 'config' }, { evaluateLater: (expression) => (cb) => cb(expression === 'config' ? config : '2026-06-18') });
      return { el, ctx };
    };
    const { el, ctx } = mount({});
    const { el: pinned } = mount({ locale: 'en-US' });
    const firstWeekday = (host) => host.querySelector('th').getAttribute('aria-label') ?? host.querySelector('th').textContent;
    expect(el.textContent).toContain('June');
    const englishDay = firstWeekday(el);

    document.documentElement.setAttribute('lang', 'de-DE');
    await flush();
    expect(el.textContent).toContain('Juni');
    expect(firstWeekday(el)).not.toBe(englishDay);
    expect(pinned.textContent).toContain('June');

    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    document.documentElement.setAttribute('lang', 'en-US');
    await flush();
    expect(el.textContent).toContain('Juni');
  });

  it('keeps the month the user moved to in the inline calendar, across a change of <html lang> and of the configuration', async () => {
    document.documentElement.setAttribute('lang', 'en-US');
    const el = makeEl();
    Object.defineProperty(el, '_x_model', { value: { get: () => '2026-01-15', set: () => {} }, configurable: true });
    let configure;
    mountDirective(
      calendarPlugin,
      'h-calendar-inline',
      el,
      { original: 'h-calendar-inline', expression: 'config' },
      {
        evaluateLater: (expression) => (cb) => {
          if (expression !== 'config') return cb('2026-01-15');
          configure = cb;
          cb({});
        },
      }
    );
    const heading = () => el.querySelector('h2').textContent;
    const next = el.querySelector('button[aria-label="next month"]');
    next.click();
    next.click();
    expect(heading()).toBe('March 2026');

    document.documentElement.setAttribute('lang', 'de-DE');
    await flush();
    expect(heading()).toBe('März 2026');

    configure({ max: '2026-12-31' });
    expect(heading()).toBe('März 2026');
  });

  it('draws the calendar again only for a new locale or a label of the view itself', async () => {
    document.documentElement.setAttribute('lang', 'en-US');
    const el = makeEl();
    mountDirective(calendarPlugin, 'h-calendar', el, { original: 'h-calendar', expression: 'calConfig' }, { evaluateLater: () => (cb) => cb({ view: 'month', date: '2026-06-18', locale: 'en-US' }) });
    // A new drawing replaces the grid of the view.
    const drawn = el.querySelector('[role="grid"]');

    document.documentElement.setAttribute('lang', 'de-DE');
    await flush();
    expect(el.querySelector('[role="grid"]')).toBe(drawn);

    el.setAttribute('data-today-label', 'Heute');
    el.setAttribute('data-month-label', 'Monat');
    await flush();
    expect(el.querySelector('[role="grid"]')).toBe(drawn);
    expect(el.textContent).toContain('Heute');
    expect(el.textContent).toContain('Monat');

    el.setAttribute('data-more-label', '+{count}');
    await flush();
    expect(el.querySelector('[role="grid"]')).not.toBe(drawn);
  });
});

// A language switch changes `<html lang>`, the bound labels and often the configuration in one go, and each is reported on its own.
describe('a language switch draws the calendar once', () => {
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
  // Five events on one day, so the month view shows the overflow button that `data-more-label` names.
  const events = Array.from({ length: 5 }, (_, i) => ({ id: String(i), title: `Event ${i}`, start: '2026-06-18T10:00:00', end: '2026-06-18T11:00:00', color: 'blue' }));
  let el;
  let ctx;
  // Applies a configuration, as the effect does when it runs again.
  let configure;
  // The calls that empty the view, one for each drawing.
  let drawn;

  beforeEach(() => {
    document.documentElement.setAttribute('lang', 'en-US');
    el = makeEl();
    ({ ctx } = mountDirective(
      calendarPlugin,
      'h-calendar',
      el,
      { original: 'h-calendar', expression: 'calConfig' },
      {
        evaluateLater: () => (cb) => {
          configure = cb;
          cb({ view: 'month', date: '2026-06-18', events });
        },
      }
    ));
    drawn = vi.spyOn(el.querySelector('[data-slot="calendar-view"]'), 'replaceChildren');
  });

  afterEach(() => {
    document.documentElement.removeAttribute('lang');
    document.body.replaceChildren();
  });

  const today = () => el.querySelectorAll('button')[1].textContent;
  const more = () => el.querySelector('[data-slot="overflow-more-btn"]').textContent;

  // The two are reported in the order they were written.
  it.each([
    ['<html lang> first', ['lang', 'label']],
    ['the label first', ['label', 'lang']],
  ])('when <html lang> and a label of the view change in one run, %s', async (_order, steps) => {
    const write = { lang: () => document.documentElement.setAttribute('lang', 'de-DE'), label: () => el.setAttribute('data-more-label', 'noch {count}') };
    steps.forEach((step) => write[step]());
    await flush();
    expect(drawn).toHaveBeenCalledTimes(1);
    expect(el.textContent).toContain('Juni 2026');
    expect(more()).toBe('noch 2');
  });

  it('when the labels are written a microtask after <html lang>, as the i18next plugin writes them', async () => {
    document.documentElement.setAttribute('lang', 'de-DE');
    queueMicrotask(() => {
      el.setAttribute('data-more-label', 'noch {count}');
      el.setAttribute('data-today-label', 'Heute');
    });
    await flush();
    expect(drawn).toHaveBeenCalledTimes(1);
    expect(el.textContent).toContain('Juni 2026');
    expect(more()).toBe('noch 2');
    expect(today()).toBe('Heute');
  });

  it('when labels are written and the configuration runs again', async () => {
    el.setAttribute('data-more-label', 'noch {count}');
    el.setAttribute('data-today-label', 'Heute');
    configure({ view: 'month', date: '2026-06-18', events, locale: 'de-DE' });
    await flush();
    expect(drawn).toHaveBeenCalledTimes(1);
    expect(el.textContent).toContain('Juni 2026');
    expect(more()).toBe('noch 2');
    expect(today()).toBe('Heute');
  });

  it('when the configuration runs again while the drawing for <html lang> waits', async () => {
    document.documentElement.setAttribute('lang', 'de-DE');
    queueMicrotask(() => configure({ view: 'month', date: '2026-06-18', events }));
    await flush();
    expect(drawn).toHaveBeenCalledTimes(1);
    expect(el.textContent).toContain('Juni 2026');
  });

  it('and not at all once the calendar is removed while the drawing waits', async () => {
    el.setAttribute('data-more-label', 'noch {count}');
    el.setAttribute('data-today-label', 'Heute');
    // The report applies the toolbar label at once, and the drawing it asks for comes after it.
    for (let i = 0; i < 10 && today() !== 'Heute'; i++) await Promise.resolve();
    expect(today()).toBe('Heute');
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    await flush();
    expect(drawn).not.toHaveBeenCalled();
    expect(more()).toBe('+2 more');
  });
});
