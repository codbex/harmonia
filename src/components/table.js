import { findAncestorState } from '../common/ancestor';
import { classListStartsWith } from '../common/class-list';
import uuidv4 from '../utils/uuid';
import { ChevronRight, createSvg } from './../common/icons';
export default function (Alpine) {
  Alpine.directive('h-table-container', (el, { modifiers }) => {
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
        '[&_tbody_tr_th[data-slot|=table]]:z-1'
      );
    } else {
      el.classList.add('w-full', 'overflow-x-auto');
    }
    el.setAttribute('data-slot', 'table-container');

    el.classList.add('data-[border=true]:border', 'data-[border=true]:rounded-md');
  });

  Alpine.directive('h-table', (el) => {
    el.classList.add('group', 'w-full', 'caption-bottom', 'text-sm', 'border-separate', 'border-spacing-0');
    // Firefox resolves a percentage height inside a cell against the cell's own
    // declared height unless the table has one, so a header button would stop
    // short of a row that a wrapping header made taller.
    // A table height is only a minimum, so 1px changes nothing else.
    el.classList.add('[&:has([data-slot=table-head-button])]:h-px');
    if (el.getAttribute('data-fixed') === 'true') el.classList.add('table-fixed');
    el.setAttribute('data-slot', 'table');

    el._h_table = {
      borders: el.getAttribute('data-borders'),
    };

    switch (el._h_table.borders) {
      case 'rows':
        el.classList.add('[&_tr_td[data-slot|=table]]:border-b', '[&_tr_th[data-slot|=table]]:border-b', 'first:[&_tfoot_tr_td[data-slot|=table]]:border-t', 'first:[&_tfoot_tr_th[data-slot|=table]]:border-t');
        break;
      case 'columns':
        // The pinned end cell draws the seam, so the cell before it drops its divider.
        el.classList.add('[&_tr[data-slot|=table]]:divide-x', '[&_tr>:has(+[data-sticky=end])]:border-e-0');
        break;
      case 'both':
        el.classList.add(
          '[&_tr_td[data-slot|=table]]:border-b',
          '[&_tr_th[data-slot|=table]]:border-b',
          'first:[&_tfoot_tr_td[data-slot|=table]]:border-t',
          'first:[&_tfoot_tr_th[data-slot|=table]]:border-t',
          '[&_tr[data-slot|=table]]:divide-x',
          '[&_tr>:has(+[data-sticky=end])]:border-e-0'
        );
        break;
    }
  });

  Alpine.directive('h-table-header', (el) => {
    el.classList.add('bg-table-header', '[&_th[data-sticky]]:bg-table-header', '[&_td[data-sticky]]:bg-table-header');
    el.setAttribute('data-slot', 'table-header');
  });

  Alpine.directive('h-table-head', (el) => {
    const table = findAncestorState(Alpine, el, '_h_table');
    if (!classListStartsWith(el.classList, 'whitespace-')) {
      el.classList.add('whitespace-nowrap');
    }
    el.classList.add(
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
      '[&[data-sticky]:has([aria-haspopup][aria-expanded=true])]:z-50',
      '[&[data-sticky]:has([role=combobox][aria-expanded=true])]:z-50',
      '[&[data-sticky]]:bg-(--table-surface,var(--background))',
      '[&[data-sticky=start]]:start-0',
      '[&[data-sticky=end]]:end-0'
    );
    if (table._h_table.borders === 'columns' || table._h_table.borders === 'both') {
      el.classList.add('[&[data-sticky=start]]:border-e', '[&[data-sticky=end]]:border-s');
    }
    el.setAttribute('data-slot', 'table-head');
  });

  // Makes a header cell interactive, such as a sortable column. It is a
  // real button inside the cell rather than the cell itself, which the keyboard
  // cannot reach. The page owns the sort and the icon, if any.
  Alpine.directive('h-table-head-button', (el, { original }) => {
    if (el.tagName !== 'BUTTON') {
      throw new Error(`${original} must be a button element`);
    }
    // The cell gives its padding only to a direct child, so a button further
    // down would not fill it.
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

  Alpine.directive('h-table-cell', (el, _, { Alpine }) => {
    const table = findAncestorState(Alpine, el, '_h_table');
    if (!classListStartsWith(el.classList, 'whitespace-')) {
      el.classList.add('whitespace-nowrap');
    }
    el.classList.add(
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
      // Lifted to the popup's own level only while a popup is open from it, so the menu layers like one from a plain cell.
      // An expanded row toggle would otherwise keep the cell above the sticky header.
      '[&[data-sticky]:has([aria-haspopup][aria-expanded=true])]:z-50',
      '[&[data-sticky]:has([role=combobox][aria-expanded=true])]:z-50',
      '[&[data-sticky]]:bg-(--table-surface,var(--background))',
      '[&[data-sticky=start]]:start-0',
      '[&[data-sticky=end]]:end-0'
    );
    if (table._h_table.borders === 'columns' || table._h_table.borders === 'both') {
      el.classList.add('[&[data-sticky=start]]:border-e', '[&[data-sticky=end]]:border-s');
    }
    el.setAttribute('data-slot', 'table-cell');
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
    el.classList.add('[&[data-collapsed=true]>tr:not([data-slot=table-group-row])]:hidden');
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
