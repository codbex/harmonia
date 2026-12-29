import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import tablePlugin from '../../src/components/table.js';
import { createMockAlpine, mountDirective } from '../test-utils.js';

// The collapsed state has to be a tracked proxy for the aria-expanded effect to
// re-run. activeEffect is module scoped in the test utils, so a proxy from this
// instance is picked up by an effect from any mounted directive's context.
const { reactive } = createMockAlpine();

describe('h-table-container', () => {
  // The first cell of the top header row and a footer row header, pinned with the body row headers.
  const ROW_HEADER_COLUMN = ['[:where(&:has(tbody_tr>th[data-slot|=table])_thead>tr:first-of-type>[data-slot|=table])]:first-rendered', '[:where(&:has(tbody_tr>th[data-slot|=table])_tfoot_tr>th[data-slot|=table])]'].flatMap((variant) =>
    ['sticky', 'start-0', 'z-1', 'bg-table-header'].map((utility) => `${variant}:${utility}`)
  );

  it('applies base classes (non-scroll)', () => {
    const el = document.createElement('div');
    mountDirective(tablePlugin, 'h-table-container', el, { modifiers: [] });
    expect(el.classList.contains('relative')).toBe(false);
    expect(el.classList.contains('w-full')).toBe(true);
    expect(el.classList.contains('overflow-x-auto')).toBe(true);
    for (const name of ROW_HEADER_COLUMN) expect(el.classList.contains(name)).toBe(false);
    expect(el.getAttribute('data-slot')).toBe('table-container');
  });

  it('applies scroll classes for scroll modifier', () => {
    const el = document.createElement('div');
    mountDirective(tablePlugin, 'h-table-container', el, { modifiers: ['scroll'] });
    expect(el.classList.contains('overflow-scroll')).toBe(true);
    expect(el.classList.contains('[&_tbody_tr_th[data-slot|=table]]:sticky')).toBe(true);
    expect(el.classList.contains('[&_tbody_tr_th[data-slot|=table]]:start-0')).toBe(true);
    expect(el.classList.contains('[&_tbody_tr_th[data-slot|=table]]:z-1')).toBe(true);
    expect(el.classList.contains('[&_tbody_tr_th[data-slot|=table]]:left-0')).toBe(false);
    for (const name of ROW_HEADER_COLUMN) expect(el.classList.contains(name)).toBe(true);
  });

  it('draws the border from the live data-border attribute', () => {
    const el = document.createElement('div');
    mountDirective(tablePlugin, 'h-table-container', el, { modifiers: [] });
    expect(el.classList.contains('data-[border=true]:border')).toBe(true);
    expect(el.classList.contains('data-[border=true]:rounded-md')).toBe(true);
  });

  it('is a group, unless the user set a role', () => {
    const el = document.createElement('div');
    mountDirective(tablePlugin, 'h-table-container', el);
    expect(el.getAttribute('role')).toBe('group');

    const region = document.createElement('div');
    region.setAttribute('role', 'region');
    mountDirective(tablePlugin, 'h-table-container', region);
    expect(region.getAttribute('role')).toBe('region');
  });

  it('draws its focus ring around a border, and along its inside edge without one', () => {
    const el = document.createElement('div');
    mountDirective(tablePlugin, 'h-table-container', el);
    for (const name of ['outline-ring/50', '-outline-offset-[--spacing(0.75)]', 'focus-visible:outline-[--spacing(0.75)]']) {
      expect(el.classList.contains(name)).toBe(true);
    }
    for (const name of ['outline-none', 'border-ring', 'ring-ring/50', 'ring-[calc(var(--spacing)*0.75)]']) {
      expect(el.classList.contains(`data-[border=true]:focus-visible:${name}`)).toBe(true);
    }
  });

  describe('a container that scrolls', () => {
    let observers;
    let OriginalResizeObserver;

    beforeEach(() => {
      observers = [];
      OriginalResizeObserver = global.ResizeObserver;
      global.ResizeObserver = class {
        constructor(cb) {
          this.cb = cb;
          this.observe = vi.fn();
          this.unobserve = vi.fn();
          this.disconnect = vi.fn();
          observers.push(this);
        }
      };
    });

    afterEach(() => {
      global.ResizeObserver = OriginalResizeObserver;
      document.body.innerHTML = '';
    });

    function setBox(el, { scrollWidth = 300, clientWidth = 300, scrollHeight = 200, clientHeight = 200 } = {}) {
      for (const [name, value] of Object.entries({ scrollWidth, clientWidth, scrollHeight, clientHeight })) {
        Object.defineProperty(el, name, { value, configurable: true });
      }
    }

    it.each([
      ['down, with the scroll modifier', ['scroll'], { scrollHeight: 900 }],
      ['sideways, without the scroll modifier', [], { scrollWidth: 800 }],
    ])('is a tab stop only while it scrolls %s', (_, modifiers, overflow) => {
      const el = document.createElement('div');
      document.body.appendChild(el);
      mountDirective(tablePlugin, 'h-table-container', el, { modifiers });
      // Nothing reads the layout while the page is still being initialized.
      expect(el.hasAttribute('tabindex')).toBe(false);

      setBox(el, overflow);
      observers[0].cb();
      expect(el.getAttribute('tabindex')).toBe('0');

      setBox(el);
      observers[0].cb();
      expect(el.hasAttribute('tabindex')).toBe(false);
    });

    it('watches its own box and the box of the table inside it', () => {
      const el = document.createElement('div');
      const table = document.createElement('table');
      el.appendChild(table);
      document.body.appendChild(el);
      const container = mountDirective(tablePlugin, 'h-table-container', el);
      expect(observers.length).toBe(1);
      expect(observers[0].observe).toHaveBeenCalledWith(el);

      const inside = mountDirective(tablePlugin, 'h-table', table);
      expect(observers[0].observe).toHaveBeenCalledWith(table);

      inside.ctx.cleanup.mock.calls.forEach(([fn]) => fn());
      expect(observers[0].unobserve).toHaveBeenCalledWith(table);

      container.ctx.cleanup.mock.calls.forEach(([fn]) => fn());
      expect(observers[0].disconnect).toHaveBeenCalled();
    });
  });
});

describe('h-table', () => {
  it('applies base classes', () => {
    const el = document.createElement('table');
    mountDirective(tablePlugin, 'h-table', el);
    expect(el.classList.contains('group')).toBe(true);
    expect(el.classList.contains('w-full')).toBe(true);
    expect(el.classList.contains('text-sm')).toBe(true);
    expect(el.classList.contains('caption-bottom')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('table');
  });

  it('gives itself a minimum height while it holds a header button, so the button fills a taller header row', () => {
    const el = document.createElement('table');
    mountDirective(tablePlugin, 'h-table', el);
    expect(el.classList.contains('[&:has([data-slot=table-head-button])]:h-px')).toBe(true);
  });

  it('takes the fixed layout from the live data-fixed attribute', () => {
    const el = document.createElement('table');
    mountDirective(tablePlugin, 'h-table', el);
    expect(el.classList.contains('data-[fixed=true]:table-fixed')).toBe(true);
    expect(el.classList.contains('table-fixed')).toBe(false);
  });

  it('adds row border classes for rows borders', () => {
    const el = document.createElement('table');
    el.setAttribute('data-borders', 'rows');
    mountDirective(tablePlugin, 'h-table', el);
    expect(el.classList.contains('[&_tr_td[data-slot|=table]]:border-b')).toBe(true);
  });

  it('adds column border classes for columns borders', () => {
    const el = document.createElement('table');
    el.setAttribute('data-borders', 'columns');
    mountDirective(tablePlugin, 'h-table', el);
    expect(el.classList.contains('[&_tr[data-slot|=table]]:divide-x')).toBe(true);
  });

  it('drops the divider of the cell before a pinned end cell when it has column borders', () => {
    for (const borders of ['columns', 'both']) {
      const el = document.createElement('table');
      el.setAttribute('data-borders', borders);
      mountDirective(tablePlugin, 'h-table', el);
      expect(el.classList.contains('[&_tr>:has(+[data-sticky=end])]:border-e-0')).toBe(true);
    }
    const rows = document.createElement('table');
    rows.setAttribute('data-borders', 'rows');
    mountDirective(tablePlugin, 'h-table', rows);
    expect(rows.classList.contains('[&_tr>:has(+[data-sticky=end])]:border-e-0')).toBe(false);
  });

  it('draws a line on the inner edge of its pinned cells when it has column borders', () => {
    for (const borders of ['columns', 'both']) {
      const el = document.createElement('table');
      el.setAttribute('data-borders', borders);
      mountDirective(tablePlugin, 'h-table', el);
      expect(el.classList.contains('[&_[data-sticky=start]]:border-e')).toBe(true);
      expect(el.classList.contains('[&_[data-sticky=end]]:border-s')).toBe(true);
    }
    const rows = document.createElement('table');
    rows.setAttribute('data-borders', 'rows');
    mountDirective(tablePlugin, 'h-table', rows);
    expect(rows.classList.contains('[&_[data-sticky=start]]:border-e')).toBe(false);
    expect(rows.classList.contains('[&_[data-sticky=end]]:border-s')).toBe(false);
  });

  describe('a data-borders that changes after the table was initialized', () => {
    const ROW = '[&_tr_td[data-slot|=table]]:border-b';
    const FOOTER = 'first:[&_tfoot_tr_td[data-slot|=table]]:border-t';
    const COLUMN = '[&_tr[data-slot|=table]]:divide-x';
    const PINNED = '[&_[data-sticky=end]]:border-s';
    const drawn = (el) => [ROW, FOOTER, COLUMN, PINNED].filter((name) => el.classList.contains(name));
    // MutationObserver callbacks are asynchronous.
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

    it('swaps the border classes with each value', async () => {
      const el = document.createElement('table');
      mountDirective(tablePlugin, 'h-table', el);
      expect(drawn(el)).toEqual([]);

      el.setAttribute('data-borders', 'rows');
      await flush();
      expect(drawn(el)).toEqual([ROW, FOOTER]);

      el.setAttribute('data-borders', 'columns');
      await flush();
      expect(drawn(el)).toEqual([COLUMN, PINNED]);

      el.setAttribute('data-borders', 'both');
      await flush();
      expect(drawn(el)).toEqual([ROW, FOOTER, COLUMN, PINNED]);

      el.removeAttribute('data-borders');
      await flush();
      expect(drawn(el)).toEqual([]);
    });

    it('leaves the other classes of the table alone', async () => {
      const el = document.createElement('table');
      el.classList.add('my-table');
      el.setAttribute('data-borders', 'both');
      mountDirective(tablePlugin, 'h-table', el);
      el.removeAttribute('data-borders');
      await flush();
      expect(el.classList.contains('my-table')).toBe(true);
      expect(el.classList.contains('w-full')).toBe(true);
      expect(el.classList.contains('data-[fixed=true]:table-fixed')).toBe(true);
    });

    it('stops following the attribute once the table is cleaned up', async () => {
      const el = document.createElement('table');
      const { ctx } = mountDirective(tablePlugin, 'h-table', el);
      for (const [cleanup] of ctx.cleanup.mock.calls) cleanup();
      el.setAttribute('data-borders', 'both');
      await flush();
      expect(drawn(el)).toEqual([]);
    });
  });
});

describe('h-table-header', () => {
  it('applies base classes and data-slot', () => {
    const el = document.createElement('thead');
    mountDirective(tablePlugin, 'h-table-header', el);
    expect(el.classList.contains('bg-table-header')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('table-header');
  });

  it('paints its pinned cells with the header surface', () => {
    const el = document.createElement('thead');
    mountDirective(tablePlugin, 'h-table-header', el);
    expect(el.classList.contains('[&_th[data-sticky]]:bg-table-header')).toBe(true);
    expect(el.classList.contains('[&_td[data-sticky]]:bg-table-header')).toBe(true);
  });
});

describe('h-table-head', () => {
  let parentEl;

  beforeEach(() => {
    parentEl = document.createElement('div');
    document.body.appendChild(parentEl);
  });

  it('applies base classes and data-slot', () => {
    const el = document.createElement('th');
    parentEl.appendChild(el);
    mountDirective(tablePlugin, 'h-table-head', el);
    expect(el.classList.contains('h-10')).toBe(true);
    expect(el.classList.contains('px-2')).toBe(true);
    expect(el.classList.contains('font-medium')).toBe(true);
    expect(el.classList.contains('text-left')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('table-head');
  });

  it('keeps its text on one line through a default that any whitespace class overrides', () => {
    // The plain whitespace-nowrap would beat a whitespace-normal that a
    // binding adds after the cell was initialized.
    for (const own of [null, 'whitespace-normal']) {
      const el = document.createElement('th');
      if (own) el.classList.add(own);
      parentEl.appendChild(el);
      mountDirective(tablePlugin, 'h-table-head', el);
      expect(el.classList.contains('[:where(&)]:whitespace-nowrap')).toBe(true);
      expect(el.classList.contains('whitespace-nowrap')).toBe(false);
      if (own) expect(el.classList.contains(own)).toBe(true);
    }
  });

  it('applies the header data-bordered variant classes', () => {
    const el = document.createElement('th');
    parentEl.appendChild(el);
    mountDirective(tablePlugin, 'h-table-head', el);
    expect(el.classList.contains('[[data-slot=table-header][data-bordered=true]_&]:border-t')).toBe(true);
    expect(el.classList.contains('[[data-slot=table-header][data-bordered=true]_&]:border-b')).toBe(true);
    expect(el.classList.contains('[[data-slot=table-header][data-bordered=true]_&:first-child]:border-l')).toBe(true);
    expect(el.classList.contains('[[data-slot=table-header][data-bordered=true]_&:last-child]:border-r')).toBe(true);
    expect(el.classList.contains('[[data-slot=table-header][data-bordered=horizontal]_&]:border-t')).toBe(true);
    expect(el.classList.contains('[[data-slot=table-header][data-bordered=horizontal]_&]:border-b')).toBe(true);
  });

  it('pins a data-sticky header cell to its inline edge', () => {
    const el = document.createElement('th');
    parentEl.appendChild(el);
    mountDirective(tablePlugin, 'h-table-head', el);
    expect(el.classList.contains('[&[data-sticky]]:sticky')).toBe(true);
    expect(el.classList.contains('[&[data-sticky=start]]:start-0')).toBe(true);
    expect(el.classList.contains('[&[data-sticky=end]]:end-0')).toBe(true);
  });

  // Without `[data-sticky]`, so the sticky row header of a scroll container is lifted as well.
  it('lifts a header cell holding an open popup or a shown tooltip, not one holding any expanded control', () => {
    const el = document.createElement('th');
    parentEl.appendChild(el);
    mountDirective(tablePlugin, 'h-table-head', el);
    expect(el.classList.contains('[&:has([aria-haspopup][aria-expanded=true])]:z-50')).toBe(true);
    expect(el.classList.contains('[&:has([role=combobox][aria-expanded=true])]:z-50')).toBe(true);
    expect(el.classList.contains('[&:has([data-slot=tooltip][data-state=open])]:z-50')).toBe(true);
    expect(el.classList.contains('[&[data-sticky]:has([aria-haspopup][aria-expanded=true])]:z-50')).toBe(false);
    expect(el.classList.contains('[&[data-sticky]:has([aria-haspopup][aria-expanded=true])]:z-3')).toBe(false);
    expect(el.classList.contains('[&[data-sticky]:has([aria-expanded=true])]:z-3')).toBe(false);
    expect(el.classList.contains('[&:has([aria-expanded=true])]:z-50')).toBe(false);
  });

  it('gives its padding and height to a header button directly inside it', () => {
    const el = document.createElement('th');
    parentEl.appendChild(el);
    mountDirective(tablePlugin, 'h-table-head', el);
    expect(el.classList.contains('[&:has(>[data-slot=table-head-button])]:p-0')).toBe(true);
    expect(el.classList.contains('[&:has(>[data-slot=table-head-button])]:h-full')).toBe(true);
  });
});

describe('h-table-head-button', () => {
  function mountHeadButton(el, parent = 'th') {
    const table = document.createElement('table');
    const cell = document.createElement(parent);
    table.appendChild(cell);
    document.body.appendChild(table);
    if (parent === 'th') mountDirective(tablePlugin, 'h-table-head', cell);
    cell.appendChild(el);
    return mountDirective(tablePlugin, 'h-table-head-button', el, { original: 'x-h-table-head-button' });
  }

  it('applies base classes and attributes', () => {
    const el = document.createElement('button');
    mountHeadButton(el);
    expect(el.getAttribute('data-slot')).toBe('table-head-button');
    expect(el.getAttribute('type')).toBe('button');
    for (const cls of ['size-full', 'min-h-10', 'px-2', 'justify-between', 'cursor-pointer', 'svg-defaults', 'hover:bg-table-hover', 'active:bg-table-active!', 'focus-visible:inset-ring-ring/50']) {
      expect(el.classList.contains(cls)).toBe(true);
    }
  });

  it('leaves the icon to the author', () => {
    const el = document.createElement('button');
    el.textContent = 'Name';
    mountHeadButton(el);
    expect(el.querySelector('svg')).toBe(null);
    expect([...el.classList].some((cls) => cls.includes('_svg]:opacity'))).toBe(false);
  });

  it('is never a submit button', () => {
    const el = document.createElement('button');
    el.setAttribute('type', 'submit');
    mountHeadButton(el);
    expect(el.getAttribute('type')).toBe('button');
  });

  it('throws when not placed on a button element', () => {
    const el = document.createElement('div');
    expect(() => mountHeadButton(el)).toThrow('must be a button element');
  });

  it('throws when not a direct child of a table head', () => {
    const nested = document.createElement('button');
    const wrapper = document.createElement('div');
    wrapper.appendChild(nested);
    const table = document.createElement('table');
    const cell = document.createElement('th');
    table.appendChild(cell);
    mountDirective(tablePlugin, 'h-table-head', cell);
    cell.appendChild(wrapper);
    expect(() => mountDirective(tablePlugin, 'h-table-head-button', nested, { original: 'x-h-table-head-button' })).toThrow('must be a direct child of a x-h-table-head element');

    const inCell = document.createElement('button');
    expect(() => mountHeadButton(inCell, 'td')).toThrow('must be a direct child of a x-h-table-head element');
  });
});

describe('h-table-cell', () => {
  let parentEl;

  beforeEach(() => {
    parentEl = document.createElement('div');
    document.body.appendChild(parentEl);
  });

  it('applies base classes and data-slot', () => {
    const el = document.createElement('td');
    parentEl.appendChild(el);
    mountDirective(tablePlugin, 'h-table-cell', el);
    expect(el.classList.contains('p-2')).toBe(true);
    expect(el.classList.contains('align-middle')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('table-cell');
  });

  it('keeps its text on one line through a default that any whitespace class overrides', () => {
    // The plain whitespace-nowrap would beat a whitespace-normal that a
    // binding adds after the cell was initialized.
    for (const own of [null, 'whitespace-normal']) {
      const el = document.createElement('td');
      if (own) el.classList.add(own);
      parentEl.appendChild(el);
      mountDirective(tablePlugin, 'h-table-cell', el);
      expect(el.classList.contains('[:where(&)]:whitespace-nowrap')).toBe(true);
      expect(el.classList.contains('whitespace-nowrap')).toBe(false);
      if (own) expect(el.classList.contains(own)).toBe(true);
    }
  });

  it('drops the padding around a group button', () => {
    const el = document.createElement('td');
    parentEl.appendChild(el);
    mountDirective(tablePlugin, 'h-table-cell', el);
    expect(el.classList.contains('[&:has([data-slot=table-group-button])]:p-0')).toBe(true);
  });

  it('pins a data-sticky cell above the scrolled cells, on the table surface', () => {
    const el = document.createElement('td');
    parentEl.appendChild(el);
    mountDirective(tablePlugin, 'h-table-cell', el);
    expect(el.classList.contains('[&[data-sticky]]:sticky')).toBe(true);
    expect(el.classList.contains('[&[data-sticky]]:z-1')).toBe(true);
    expect(el.classList.contains('[&[data-sticky]]:bg-(--table-surface,var(--background))')).toBe(true);
    expect(el.classList.contains('[&[data-sticky=start]]:start-0')).toBe(true);
    expect(el.classList.contains('[&[data-sticky=end]]:end-0')).toBe(true);
  });

  it('lifts a pinned cell holding an open popup or a shown tooltip, not one holding any expanded control', () => {
    const el = document.createElement('td');
    parentEl.appendChild(el);
    mountDirective(tablePlugin, 'h-table-cell', el);
    expect(el.classList.contains('[&[data-sticky]:has([aria-haspopup][aria-expanded=true])]:z-50')).toBe(true);
    expect(el.classList.contains('[&[data-sticky]:has([role=combobox][aria-expanded=true])]:z-50')).toBe(true);
    expect(el.classList.contains('[&[data-sticky]:has([data-slot=tooltip][data-state=open])]:z-50')).toBe(true);
    expect(el.classList.contains('[&[data-sticky]:has([aria-haspopup][aria-expanded=true])]:z-3')).toBe(false);
    expect(el.classList.contains('[&[data-sticky]:has([aria-expanded=true])]:z-3')).toBe(false);
  });
});

describe('data-sticky-from', () => {
  const SIZES = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'];

  function mountContainer() {
    const container = document.createElement('div');
    document.body.appendChild(container);
    mountDirective(tablePlugin, 'h-table-container', container);
    return container;
  }

  function mountCell(parent, value, directive = 'h-table-cell', original = `x-${directive}`, options = {}) {
    const cell = document.createElement(directive === 'h-table-cell' ? 'td' : 'th');
    if (value !== null) cell.setAttribute('data-sticky-from', value);
    parent.appendChild(cell);
    mountDirective(tablePlugin, directive, cell, { original }, {}, options);
    return cell;
  }

  it('measures the container only while it holds a data-sticky-from cell, and unpins each size below it', () => {
    const container = mountContainer();
    expect(container.classList.contains('[&:has([data-sticky-from])]:@container/table-container')).toBe(true);
    for (const size of SIZES) {
      expect(container.classList.contains(`[&_[data-sticky-from='${size}']]:@max-${size}/table-container:static!`)).toBe(true);
    }
  });

  it('warns once for each unknown value, under the name the page wrote, and not for a size or an empty value', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const container = mountContainer();
    for (const value of ['tablet', 'tablet', ...SIZES, '', null]) mountCell(container, value);
    mountCell(container, 'phone', 'h-table-head', 'data-x-h-table-head', { prefix: 'data-x-' });
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledWith("x-h-table-cell: 'data-sticky-from' must be xs, sm, md, lg, xl, 2xl or 3xl - tablet");
    expect(warn).toHaveBeenCalledWith("data-x-h-table-head: 'data-sticky-from' must be xs, sm, md, lg, xl, 2xl or 3xl - phone");
    warn.mockRestore();
  });

  // The warning is once per page, so no other test mounts a size outside a container.
  it('warns once when a cell is not inside a table container, naming it with the prefix the page set', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    mountCell(parent, 'md', 'h-table-cell', 'data-x-h-table-cell', { prefix: 'data-x-' });
    mountCell(parent, 'lg', 'h-table-head', 'data-x-h-table-head', { prefix: 'data-x-' });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith("data-x-h-table-cell: 'data-sticky-from' must be used inside an data-x-h-table-container element");
    warn.mockRestore();
  });
});

describe('h-table-cell-button', () => {
  it('applies base classes and attributes', () => {
    const el = document.createElement('button');
    mountDirective(tablePlugin, 'h-table-cell-button', el);
    expect(el.classList.contains('px-2')).toBe(true);
    expect(el.classList.contains('cursor-pointer')).toBe(true);
    expect(el.classList.contains('inline-flex')).toBe(true);
    expect(el.getAttribute('type')).toBe('button');
    expect(el.getAttribute('data-slot')).toBe('cell-input-button');
  });
});

describe('h-table-body', () => {
  it('applies base classes and data-slot', () => {
    const el = document.createElement('tbody');
    mountDirective(tablePlugin, 'h-table-body', el);
    expect(el.getAttribute('data-slot')).toBe('table-body');
  });

  it('drops the last row border via last-of-type, not last-child', () => {
    // last-of-type targets the last <tr> even when a trailing non-<tr> sibling
    // (e.g. an Alpine x-for/x-if <template>) is the actual last child, which
    // would otherwise leave the last row bordered and collide with the
    // container border. See the customers example in the dashboard template.
    // The reset is also scoped to the last tbody, so with one tbody per group
    // the seam border above each following group header stays put.
    const el = document.createElement('tbody');
    mountDirective(tablePlugin, 'h-table-body', el);
    expect(el.classList.contains('[&:last-of-type_tr:last-of-type_td[data-slot|=table]]:border-b-0')).toBe(true);
    expect(el.classList.contains('[&:last-of-type_tr:last-of-type_th[data-slot|=table]]:border-b-0')).toBe(true);
    expect(el.classList.contains('[&:last-of-type_tr:last-child_td[data-slot|=table]]:border-b-0')).toBe(false);
    expect(el.classList.contains('[&:last-of-type_tr:last-child_th[data-slot|=table]]:border-b-0')).toBe(false);
  });
});

describe('h-table-row', () => {
  it('applies base classes and data-slot', () => {
    const el = document.createElement('tr');
    mountDirective(tablePlugin, 'h-table-row', el);
    expect(el.classList.contains('data-[state=selected]:bg-table-active')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('table-row');
  });

  it('paints its pinned cells with its hover, active and selected states', () => {
    const el = document.createElement('tr');
    mountDirective(tablePlugin, 'h-table-row', el);
    expect(el.classList.contains('[&[data-hoverable=true]:hover>[data-sticky]]:bg-table-hover')).toBe(true);
    expect(el.classList.contains('[&[data-activable=true]:active>[data-sticky]]:bg-table-active!')).toBe(true);
    expect(el.classList.contains('[&[data-state=selected]>[data-sticky]]:bg-table-active')).toBe(true);
  });
});

describe('h-table-group', () => {
  function mountGroup(el, bindings = {}, ctxOverrides = {}) {
    return mountDirective(tablePlugin, 'h-table-group', el, { original: 'x-h-table-group', ...bindings }, { evaluate: () => false, ...ctxOverrides });
  }

  it('hides member rows through the tbody attribute, sparing the group row', () => {
    const el = document.createElement('tbody');
    mountGroup(el);
    expect(el.classList.contains('[&[data-collapsed=true]>tr:not([data-slot=table-group-row])]:hidden')).toBe(true);
  });

  it('drops the group row line while the last group is collapsed', () => {
    // The member rows are hidden then, so the group row is the last row of the
    // table and its line would sit against the container border.
    const el = document.createElement('tbody');
    mountGroup(el);
    expect(el.classList.contains('[&:last-of-type[data-collapsed=true]>tr[data-slot=table-group-row]>td[data-slot|=table]]:border-b-0')).toBe(true);
    expect(el.classList.contains('[&:last-of-type[data-collapsed=true]>tr[data-slot=table-group-row]>th[data-slot|=table]]:border-b-0')).toBe(true);
  });

  it('starts expanded and leaves data-slot to h-table-body', () => {
    const el = document.createElement('tbody');
    mountGroup(el);
    expect(el._h_table_group.state.collapsed).toBe(false);
    expect(el.getAttribute('data-collapsed')).toBe('false');
    expect(el.hasAttribute('data-slot')).toBe(false);
  });

  it('mints an id for aria-controls and keeps an author-supplied one', () => {
    const el = document.createElement('tbody');
    mountGroup(el);
    expect(el.id.startsWith('tgc')).toBe(true);
    expect(el._h_table_group.controls).toBe(el.id);

    const named = document.createElement('tbody');
    named.setAttribute('id', 'orders');
    mountGroup(named);
    expect(named.id).toBe('orders');
    expect(named._h_table_group.controls).toBe('orders');
  });

  it('throws when not placed on a tbody element', () => {
    const el = document.createElement('div');
    expect(() => mountGroup(el)).toThrow();
  });

  it('starts collapsed when the expression evaluates true', () => {
    const el = document.createElement('tbody');
    mountGroup(el, { expression: 'true' }, { evaluate: () => true, evaluateLater: () => (callback) => callback(true) });
    expect(el._h_table_group.state.collapsed).toBe(true);
    expect(el.getAttribute('data-collapsed')).toBe('true');
  });

  it('reflects a collapse driven from outside', () => {
    const el = document.createElement('tbody');
    mountGroup(el);
    el._h_table_group.state.collapsed = true;
    expect(el.getAttribute('data-collapsed')).toBe('true');
    el._h_table_group.state.collapsed = false;
    expect(el.getAttribute('data-collapsed')).toBe('false');
  });

  it('follows a bound expression', () => {
    const el = document.createElement('tbody');
    let push;
    mountGroup(
      el,
      { expression: 'allCollapsed' },
      {
        evaluate: () => false,
        evaluateLater: () => (callback) => {
          push = callback;
          callback(false);
        },
      }
    );
    expect(el.getAttribute('data-collapsed')).toBe('false');
    push(true);
    expect(el.getAttribute('data-collapsed')).toBe('true');
  });
});

describe('h-table-group-row', () => {
  it('applies base classes and data-slot', () => {
    const el = document.createElement('tr');
    mountDirective(tablePlugin, 'h-table-group-row', el);
    expect(el.classList.contains('bg-table-header')).toBe(true);
    expect(el.classList.contains('text-table-header-foreground')).toBe(true);
    expect(el.classList.contains('font-medium')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('table-group-row');
  });
});

describe('h-table-group-button', () => {
  function mountGroupButton(el, collapsed = false) {
    const group = document.createElement('tbody');
    group._h_table_group = {
      controlId: undefined,
      controls: 'tgc-test',
      state: reactive({ collapsed }),
    };
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.appendChild(el);
    row.appendChild(cell);
    group.appendChild(row);
    const mounted = mountDirective(tablePlugin, 'h-table-group-button', el, { original: 'x-h-table-group-button' });
    return { ...mounted, group };
  }

  it('applies base classes and attributes', () => {
    const el = document.createElement('button');
    mountGroupButton(el);
    expect(el.classList.contains('px-2')).toBe(true);
    expect(el.classList.contains('cursor-pointer')).toBe(true);
    expect(el.classList.contains('inline-flex')).toBe(true);
    expect(el.classList.contains('justify-start')).toBe(true);
    expect(el.classList.contains('justify-between')).toBe(false);
    expect(el.classList.contains('[&[data-state=open]>svg:only-child]:rotate-180')).toBe(false);
    expect(el.getAttribute('type')).toBe('button');
    expect(el.getAttribute('data-slot')).toBe('table-group-button');
  });

  it('throws when not placed on a button element', () => {
    const el = document.createElement('div');
    expect(() => mountGroupButton(el)).toThrow();
  });

  it('throws when not placed inside a table group', () => {
    const el = document.createElement('button');
    expect(() => mountDirective(tablePlugin, 'h-table-group-button', el, { original: 'x-h-table-group-button' })).toThrow();
  });

  // Each of these replaces the content of its element, and the collapse arrow with it.
  it.each(['x-text', 'x-html', 'x-h-translate', 'x-h-date-format', 'x-h-include'])('throws for %s on the button itself', (attribute) => {
    const el = document.createElement('button');
    el.setAttribute(attribute, 'label');
    expect(() => mountGroupButton(el)).toThrow(`x-h-table-group-button cannot be used on an element with ${attribute}`);
  });

  it('leads with the collapse arrow, which the author does not supply', () => {
    const el = document.createElement('button');
    el.textContent = 'Fruits';
    mountGroupButton(el);
    const svg = el.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(el.firstChild).toBe(svg);
    // The arrow turns off the button's aria-expanded rather than a class of its own.
    expect(svg.getAttribute('class')).toContain('[[aria-expanded=true]>&]:rotate-90');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
  });

  it('reports the starting state through aria-expanded', () => {
    const open = document.createElement('button');
    mountGroupButton(open, false);
    expect(open.getAttribute('aria-expanded')).toBe('true');
    const shut = document.createElement('button');
    mountGroupButton(shut, true);
    expect(shut.getAttribute('aria-expanded')).toBe('false');
  });

  it('follows a collapse driven from outside, not just a click', () => {
    const el = document.createElement('button');
    const { group } = mountGroupButton(el);
    expect(el.getAttribute('aria-expanded')).toBe('true');
    group._h_table_group.state.collapsed = true;
    expect(el.getAttribute('aria-expanded')).toBe('false');
    group._h_table_group.state.collapsed = false;
    expect(el.getAttribute('aria-expanded')).toBe('true');
  });

  it('toggles the state and the attribute on click', () => {
    const el = document.createElement('button');
    const { group } = mountGroupButton(el);
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(group._h_table_group.state.collapsed).toBe(true);
    expect(el.getAttribute('aria-expanded')).toBe('false');
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(group._h_table_group.state.collapsed).toBe(false);
    expect(el.getAttribute('aria-expanded')).toBe('true');
  });

  it('wires the ids between the button and the group', () => {
    const el = document.createElement('button');
    const { group } = mountGroupButton(el);
    expect(el.id.startsWith('tgb')).toBe(true);
    expect(el.getAttribute('aria-controls')).toBe('tgc-test');
    expect(group.getAttribute('aria-labelledby')).toBe(el.id);

    const named = document.createElement('button');
    named.setAttribute('id', 'fruits');
    const { group: namedGroup } = mountGroupButton(named);
    expect(named.id).toBe('fruits');
    expect(namedGroup.getAttribute('aria-labelledby')).toBe('fruits');
  });

  it('registers a cleanup for the click listener', () => {
    const el = document.createElement('button');
    const { ctx } = mountGroupButton(el);
    expect(ctx.cleanup).toHaveBeenCalled();
  });
});

describe('h-table-caption', () => {
  it('applies base classes and data-slot', () => {
    const el = document.createElement('caption');
    mountDirective(tablePlugin, 'h-table-caption', el);
    expect(el.classList.contains('text-muted-foreground')).toBe(true);
    expect(el.classList.contains('text-sm')).toBe(true);
    expect(el.classList.contains('border-t')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('table-caption');
  });
});

describe('h-table-footer', () => {
  it('applies base classes and data-slot', () => {
    const el = document.createElement('tfoot');
    mountDirective(tablePlugin, 'h-table-footer', el);
    expect(el.classList.contains('bg-table-header')).toBe(true);
    expect(el.classList.contains('font-medium')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('table-footer');
  });

  it('paints its pinned cells with the footer surface', () => {
    const el = document.createElement('tfoot');
    mountDirective(tablePlugin, 'h-table-footer', el);
    expect(el.classList.contains('[&_th[data-sticky]]:bg-table-header')).toBe(true);
    expect(el.classList.contains('[&_td[data-sticky]]:bg-table-header')).toBe(true);
  });
});
