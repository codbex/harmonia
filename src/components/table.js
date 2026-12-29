import { findAncestorState } from '../common/ancestor';
import { rejectContentDirectives } from '../common/content';
import { syncScrollTabStop } from '../common/scroll-tab-stop';
import uuidv4 from '../utils/uuid';
import { ChevronRight, createSvg } from './../common/icons';

// The classes behind `data-borders`. The table swaps them when the attribute
// changes, so a bound value is followed after the table was initialized too.
const ROW_BORDERS = ['[&_tr_td[data-slot|=table]]:border-b', '[&_tr_th[data-slot|=table]]:border-b', 'first:[&_tfoot_tr_td[data-slot|=table]]:border-t', 'first:[&_tfoot_tr_th[data-slot|=table]]:border-t'];
const COLUMN_BORDERS = [
  '[&_tr[data-slot|=table]]:divide-x',
  // The pinned end cell draws the seam, so the cell before it drops its divider.
  '[&_tr>:has(+[data-sticky=end])]:border-e-0',
  // A pinned cell draws a line on its inner edge. The selector is no more
  // specific than that, so the rule above still wins for a pinned start cell
  // that sits right before a pinned end cell.
  '[&_[data-sticky=start]]:border-e',
  '[&_[data-sticky=end]]:border-s',
];

// For each `data-sticky-from` size, the class that unpins the cell while its table container is narrower than that size.
const STICKY_FROM = {
  xs: "[&_[data-sticky-from='xs']]:@max-xs/table-container:static!",
  sm: "[&_[data-sticky-from='sm']]:@max-sm/table-container:static!",
  md: "[&_[data-sticky-from='md']]:@max-md/table-container:static!",
  lg: "[&_[data-sticky-from='lg']]:@max-lg/table-container:static!",
  xl: "[&_[data-sticky-from='xl']]:@max-xl/table-container:static!",
  '2xl': "[&_[data-sticky-from='2xl']]:@max-2xl/table-container:static!",
  '3xl': "[&_[data-sticky-from='3xl']]:@max-3xl/table-container:static!",
};

const reportedStickyFrom = new Set();
let reportedNoContainer = false;

export default function (Alpine) {
  function checkStickyFrom(el, original) {
    const value = el.getAttribute('data-sticky-from');
    if (!value) return;
    if (!Object.hasOwn(STICKY_FROM, value)) {
      if (!reportedStickyFrom.has(value)) console.warn(`${original}: 'data-sticky-from' must be xs, sm, md, lg, xl, 2xl or 3xl - ${value}`);
      reportedStickyFrom.add(value);
      return;
    }
    if (!findAncestorState(Alpine, el, '_h_table_container') && !reportedNoContainer) {
      reportedNoContainer = true;
      console.warn(`${original}: 'data-sticky-from' must be used inside an ${Alpine.prefixed('h-table-container')} element`);
    }
  }

  Alpine.directive('h-table-container', (el, { modifiers }, { cleanup }) => {
    if (modifiers.includes('scroll')) {
      el.classList.add(
        'overflow-scroll',
        '[&_thead[data-slot|=table]]:sticky',
        '[&_thead[data-slot|=table]]:top-0',
        '[&_thead[data-slot|=table]]:z-2',
        '[&_tfoot[data-slot|=table]]:sticky',
        '[&_tfoot[data-slot|=table]]:bottom-0',
        '[&_tfoot[data-slot|=table]]:z-2',
        '[&_tbody_tr_th[data-slot|=table]]:sticky',
        '[&_tbody_tr_th[data-slot|=table]]:start-0',
        '[&_tbody_tr_th[data-slot|=table]]:z-1',
        '[:where(&:has(tbody_tr>th[data-slot|=table])_thead>tr:first-of-type>[data-slot|=table])]:first-rendered:sticky',
        '[:where(&:has(tbody_tr>th[data-slot|=table])_thead>tr:first-of-type>[data-slot|=table])]:first-rendered:start-0',
        '[:where(&:has(tbody_tr>th[data-slot|=table])_thead>tr:first-of-type>[data-slot|=table])]:first-rendered:z-1',
        '[:where(&:has(tbody_tr>th[data-slot|=table])_thead>tr:first-of-type>[data-slot|=table])]:first-rendered:bg-table-header',
        '[:where(&:has(tbody_tr>th[data-slot|=table])_tfoot_tr>th[data-slot|=table])]:sticky',
        '[:where(&:has(tbody_tr>th[data-slot|=table])_tfoot_tr>th[data-slot|=table])]:start-0',
        '[:where(&:has(tbody_tr>th[data-slot|=table])_tfoot_tr>th[data-slot|=table])]:z-1',
        '[:where(&:has(tbody_tr>th[data-slot|=table])_tfoot_tr>th[data-slot|=table])]:bg-table-header'
      );
    } else {
      el.classList.add('w-full', 'overflow-x-auto');
    }
    el.setAttribute('data-slot', 'table-container');
    if (!el.hasAttribute('role')) el.setAttribute('role', 'group');

    el.classList.add('data-[border=true]:border', 'data-[border=true]:rounded-md', '[&:has([data-sticky-from])]:@container/table-container', ...Object.values(STICKY_FROM));

    // The focus ring of a container that scrolls.
    // A container with a border draws it around itself, as an input does.
    // One without a border sits flush with the box around it, which would cut such a ring off, so it draws the ring along its inside edge.
    el.classList.add(
      'outline-ring/50',
      '-outline-offset-[--spacing(0.75)]',
      'focus-visible:outline-[--spacing(0.75)]',
      'data-[border=true]:focus-visible:outline-none',
      'data-[border=true]:focus-visible:border-ring',
      'data-[border=true]:focus-visible:ring-ring/50',
      'data-[border=true]:focus-visible:ring-[calc(var(--spacing)*0.75)]'
    );

    // The container is a tab stop only while it can scroll.
    // Its box follows the layout around it and the table's box follows the rows and columns, so both are watched.
    // The first check comes with the observer's first report, so nothing reads the layout while a large table is still being initialized.
    const resizeObserver = new ResizeObserver(() => syncScrollTabStop(el));
    resizeObserver.observe(el);

    // The table registers here to have its box watched.
    // A `data-sticky-from` cell looks for this and warns when it is outside any table container.
    el._h_table_container = {
      register: (table) => resizeObserver.observe(table),
      unregister: (table) => resizeObserver.unobserve(table),
    };

    cleanup(() => resizeObserver.disconnect());
  });

  Alpine.directive('h-table', (el, _, { cleanup }) => {
    // A table container watches the box of its table, to stay a tab stop while the table scrolls.
    const container = findAncestorState(Alpine, el, '_h_table_container');
    container?._h_table_container.register(el);

    el.classList.add('group', 'w-full', 'caption-bottom', 'text-sm', 'border-separate', 'border-spacing-0', 'data-[fixed=true]:table-fixed');
    // A header button fills its cell through a percentage height, and the cell
    // takes a percentage height too (see h-table-head). Those percentages only
    // resolve when the table has a height of its own. Without one, the button
    // stops short of a row that a wrapping header made taller, in every engine.
    // A table height is only a minimum, so 1px changes nothing else.
    el.classList.add('[&:has([data-slot=table-head-button])]:h-px');
    el.setAttribute('data-slot', 'table');

    const applyBorders = () => {
      const borders = el.getAttribute('data-borders');
      const rows = borders === 'rows' || borders === 'both';
      const columns = borders === 'columns' || borders === 'both';
      for (const name of ROW_BORDERS) el.classList.toggle(name, rows);
      for (const name of COLUMN_BORDERS) el.classList.toggle(name, columns);
    };
    applyBorders();

    const observer = new MutationObserver(applyBorders);
    observer.observe(el, { attributes: true, attributeFilter: ['data-borders'] });
    cleanup(() => {
      observer.disconnect();
      container?._h_table_container.unregister(el);
    });
  });

  Alpine.directive('h-table-header', (el) => {
    el.classList.add('bg-table-header', '[&_th[data-sticky]]:bg-table-header', '[&_td[data-sticky]]:bg-table-header');
    el.setAttribute('data-slot', 'table-header');
  });

  Alpine.directive('h-table-head', (el, { original }) => {
    // The one-line default has no specificity, so a `whitespace-` class on
    // the cell wins whenever it is present, a bound one that arrives after
    // the cell was initialized included, and the default returns when that
    // class is removed.
    el.classList.add(
      '[:where(&)]:whitespace-nowrap',
      'text-foreground',
      '[&[data-hoverable=true]:hover]:bg-table-hover',
      '[&[data-hoverable=true]:hover]:text-table-hover-foreground',
      '[&[data-activable=true]:active]:bg-table-active!',
      '[&[data-activable=true]:active]:text-table-active-foreground!',
      '[[data-slot=table-header][data-bordered=true]_&]:border-t',
      '[[data-slot=table-header][data-bordered=true]_&]:border-b',
      '[[data-slot=table-header][data-bordered=true]_&:first-child]:border-l',
      '[[data-slot=table-header][data-bordered=true]_&:last-child]:border-r',
      '[[data-slot=table-header][data-bordered=horizontal]_&]:border-t',
      '[[data-slot=table-header][data-bordered=horizontal]_&]:border-b',
      'h-10',
      'px-2',
      'text-left',
      'align-middle',
      'font-medium',
      '[&:has([role=checkbox])]:pr-0',
      '[&:has(>[data-slot=table-head-button])]:p-0',
      '[&:has(>[data-slot=table-head-button])]:h-full',
      '[&>[role=checkbox]]:flex',
      '[&>[role=checkbox]]:items-center',
      '[&[data-sticky]]:sticky',
      '[&[data-sticky]]:z-1',
      '[&:has([aria-haspopup][aria-expanded=true])]:z-50',
      '[&:has([role=combobox][aria-expanded=true])]:z-50',
      '[&:has([data-slot=tooltip][data-state=open])]:z-50',
      '[&[data-sticky]]:bg-(--table-surface,var(--background))',
      '[&[data-sticky=start]]:start-0',
      '[&[data-sticky=end]]:end-0'
    );
    el.setAttribute('data-slot', 'table-head');
    checkStickyFrom(el, original);
  });

  // Makes a header cell interactive, such as a sortable column. It is a
  // real button inside the cell rather than the cell itself, which the keyboard
  // cannot reach. The page owns the sort and the icon, if any.
  Alpine.directive('h-table-head-button', (el, { original }) => {
    if (el.tagName !== 'BUTTON') {
      throw new Error(`${original} must be a button element`);
    }
    // The cell drops its padding only for a button that is its direct child, so a button further down would not fill it.
    if (el.parentElement?.getAttribute('data-slot') !== 'table-head') {
      throw new Error(`${original} must be a direct child of a ${Alpine.prefixed('h-table-head')} element`);
    }
    el.classList.add(
      'flex',
      'size-full',
      'min-h-10',
      'px-2',
      'items-center',
      'justify-between',
      'gap-2',
      'text-left',
      'cursor-pointer',
      'outline-none',
      'svg-defaults',
      'transition-[color,box-shadow]',
      'motion-reduce:transition-none',
      'focus-visible:inset-ring-ring/50',
      'focus-visible:inset-ring-[calc(var(--spacing)*0.75)]',
      'hover:bg-table-hover',
      'hover:text-table-hover-foreground',
      'active:bg-table-active!',
      'active:text-table-active-foreground!'
    );
    el.setAttribute('type', 'button');
    el.setAttribute('data-slot', 'table-head-button');
  });

  Alpine.directive('h-table-cell', (el, { original }) => {
    // See h-table-head for why the whitespace class is written this way.
    el.classList.add(
      '[:where(&)]:whitespace-nowrap',
      'p-2',
      '[&:has([data-slot|=cell-input])]:p-0',
      '[&:has([data-slot=table-group-button])]:p-0',
      'align-middle',
      '[&:has([role=checkbox])]:pr-0',
      '[&>[role=checkbox]]:flex',
      '[&>[role=checkbox]]:items-center',
      '[&[data-hoverable=true]:hover]:bg-table-hover',
      '[&[data-hoverable=true]:hover]:text-table-hover-foreground',
      '[&[data-activable=true]:active]:bg-table-active!',
      '[&[data-activable=true]:active]:text-table-active-foreground!',
      '[&[data-sticky]]:sticky',
      '[&[data-sticky]]:z-1',
      '[&[data-sticky]:has([aria-haspopup][aria-expanded=true])]:z-50',
      '[&[data-sticky]:has([role=combobox][aria-expanded=true])]:z-50',
      '[&[data-sticky]:has([data-slot=tooltip][data-state=open])]:z-50',
      '[&[data-sticky]]:bg-(--table-surface,var(--background))',
      '[&[data-sticky=start]]:start-0',
      '[&[data-sticky=end]]:end-0'
    );
    el.setAttribute('data-slot', 'table-cell');
    checkStickyFrom(el, original);
  });

  Alpine.directive('h-table-cell-button', (el) => {
    el.classList.add(
      'px-2',
      'size-full',
      'h-10',
      'cursor-pointer',
      'inline-flex',
      'items-center',
      'justify-between',
      'outline-none',
      'gap-2',
      'transition-[color,box-shadow]',
      'motion-reduce:transition-none',
      'svg-defaults',
      '[&_svg]:opacity-70',
      '[&_svg]:text-foreground',
      '[&_svg]:transition-transform',
      'motion-reduce:[&_svg]:transition-none',
      '[&_svg]:duration-200',
      'shrink-0',
      'focus-visible:inset-ring-ring/50',
      'focus-visible:inset-ring-[calc(var(--spacing)*0.75)]',
      'hover:bg-table-hover',
      'hover:text-table-hover-foreground',
      'active:bg-table-active!',
      'active:text-table-active-foreground!',
      '[&[data-state=open]>svg:not(:first-child):last-child]:rotate-180',
      '[&[data-state=open]>svg:only-child]:rotate-180'
    );
    el.setAttribute('type', 'button');
    el.setAttribute('data-slot', 'cell-input-button');
  });

  Alpine.directive('h-table-body', (el) => {
    el.classList.add(
      '[&:last-of-type_tr:last-of-type_td[data-slot|=table]]:border-b-0',
      '[&:last-of-type_tr:last-of-type_th[data-slot|=table]]:border-b-0',
      '[&_tr_th[data-slot|=table]]:bg-table-header',
      '[&_tr[data-hoverable=true]:hover_th[data-slot|=table]]:bg-table-hover',
      '[&_tr[data-hoverable=true]:hover_th[data-slot|=table]]:text-table-hover-foreground',
      '[&_tr[data-activable=true]:active_th[data-slot|=table]]:bg-table-active!',
      '[&_tr[data-activable=true]:active_th[data-slot|=table]]:text-table-active-foreground!'
    );
    el.setAttribute('data-slot', 'table-body');
  });

  Alpine.directive('h-table-row', (el) => {
    el.classList.add(
      '[&[data-hoverable=true]:hover]:bg-table-hover',
      '[&[data-hoverable=true]:hover]:text-table-hover-foreground',
      '[&[data-activable=true]:active]:bg-table-active!',
      '[&[data-activable=true]:active]:text-table-active-foreground!',
      'data-[state=selected]:bg-table-active',
      'data-[state=selected]:text-table-active-foreground',
      // A pinned cell paints its own background over the scrolled cells, so it repeats the row's state.
      '[&[data-hoverable=true]:hover>[data-sticky]]:bg-table-hover',
      '[&[data-activable=true]:active>[data-sticky]]:bg-table-active!',
      '[&[data-state=selected]>[data-sticky]]:bg-table-active'
    );
    el.setAttribute('data-slot', 'table-row');
  });

  Alpine.directive('h-table-group', (el, { expression, original }, { effect, evaluate, evaluateLater, Alpine }) => {
    if (el.tagName !== 'TBODY') {
      throw new Error(`${original} must be a tbody element`);
    }
    // A collapsed last group ends the table at its group row, so that row drops its line, as the last row of an expanded table does.
    el.classList.add(
      '[&[data-collapsed=true]>tr:not([data-slot=table-group-row])]:hidden',
      '[&:last-of-type[data-collapsed=true]>tr[data-slot=table-group-row]>td[data-slot|=table]]:border-b-0',
      '[&:last-of-type[data-collapsed=true]>tr[data-slot=table-group-row]>th[data-slot|=table]]:border-b-0'
    );
    if (!el.hasAttribute('id')) el.setAttribute('id', `tgc${uuidv4()}`);
    el._h_table_group = {
      controlId: undefined,
      controls: el.getAttribute('id'),
      state: Alpine.reactive({
        collapsed: evaluate(expression || 'false'),
      }),
    };
    if (expression) {
      const getCollapsed = evaluateLater(expression);
      effect(() => {
        getCollapsed((collapsed) => {
          el._h_table_group.state.collapsed = collapsed;
        });
      });
    }
    effect(() => {
      el.setAttribute('data-collapsed', el._h_table_group.state.collapsed);
    });
  });

  Alpine.directive('h-table-group-row', (el) => {
    el.classList.add('bg-table-header', 'text-table-header-foreground', 'font-medium');
    el.setAttribute('data-slot', 'table-group-row');
  });

  Alpine.directive('h-table-group-button', (el, { original }, { cleanup, effect }) => {
    if (el.tagName !== 'BUTTON') {
      throw new Error(`${original} must be a button element`);
    }
    const group = findAncestorState(Alpine, el, '_h_table_group');
    if (!group) {
      throw new Error(`${original} must be placed inside a table group`);
    }
    // A text bound on the button itself would replace the collapse arrow.
    rejectContentDirectives(Alpine, el, original);
    el.classList.add(
      'px-2',
      'size-full',
      'h-10',
      'cursor-pointer',
      'inline-flex',
      'items-center',
      'justify-start',
      'outline-none',
      'gap-2',
      'transition-[color,box-shadow]',
      'motion-reduce:transition-none',
      'svg-defaults',
      '[&_svg]:opacity-70',
      '[&_svg]:text-foreground',
      '[&_svg]:transition-transform',
      'motion-reduce:[&_svg]:transition-none',
      '[&_svg]:duration-200',
      'shrink-0',
      'focus-visible:inset-ring-ring/50',
      'focus-visible:inset-ring-[calc(var(--spacing)*0.75)]',
      'hover:bg-table-hover',
      'hover:text-table-hover-foreground',
      'active:bg-table-active!',
      'active:text-table-active-foreground!'
    );
    el.setAttribute('type', 'button');
    el.setAttribute('data-slot', 'table-group-button');

    if (el.hasAttribute('id')) {
      group._h_table_group.controlId = el.getAttribute('id');
    } else {
      group._h_table_group.controlId = `tgb${uuidv4()}`;
      el.setAttribute('id', group._h_table_group.controlId);
    }
    el.setAttribute('aria-controls', group._h_table_group.controls);
    group.setAttribute('aria-labelledby', group._h_table_group.controlId);

    // Written through an effect rather than once, since a bound expression can
    // collapse the group without the click handler ever running. The arrow
    // turns off this attribute, so it would point the wrong way too.
    effect(() => {
      el.setAttribute('aria-expanded', !group._h_table_group.state.collapsed);
    });

    const handler = () => {
      group._h_table_group.state.collapsed = !group._h_table_group.state.collapsed;
    };

    el.prepend(
      createSvg({
        icon: ChevronRight,
        classes: 'pointer-events-none size-4 shrink-0 transition-transform motion-reduce:transition-none duration-200 [[aria-expanded=true]>&]:rotate-90',
        attrs: {
          'aria-hidden': true,
          role: 'presentation',
        },
      })
    );

    el.addEventListener('click', handler);

    cleanup(() => {
      el.removeEventListener('click', handler);
    });
  });

  Alpine.directive('h-table-caption', (el) => {
    el.classList.add('text-muted-foreground', 'py-2', 'text-sm', 'border-t');
    el.setAttribute('data-slot', 'table-caption');
  });

  Alpine.directive('h-table-footer', (el) => {
    el.classList.add('bg-table-header', 'font-medium', 'last:[&>tr_td[data-slot|=table]]:border-b-0', 'last:[&>tr_th[data-slot|=table]]:border-b-0', '[&_th[data-sticky]]:bg-table-header', '[&_td[data-sticky]]:bg-table-header');
    el.setAttribute('data-slot', 'table-footer');
  });
}
