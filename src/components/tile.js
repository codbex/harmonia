import { findAncestorState } from '../common/ancestor';
import { classListStartsWith } from '../common/class-list';
import { disabledControlClasses } from '../common/shared-classes';

export default function (Alpine) {
  Alpine.directive('h-tile-group', (el) => {
    // Lets a tile find the group it is in.
    el._h_tile_group = {};
    el.classList.add('group/tile-group', 'gap-2');
    if (!el.hasAttribute('role')) el.setAttribute('role', 'list');
    el.setAttribute('data-slot', 'tile-group');
  });

  Alpine.directive('h-tile', (el, { original }) => {
    el.classList.add(
      'group/tile',
      'flex',
      'items-center',
      'py-3',
      'px-4',
      'has-data-[slot=tile-header]:py-4',
      'gap-2.5',
      'text-sm',
      'rounded-lg',
      'transition-colors',
      'motion-reduce:transition-none',
      'duration-100',
      'flex-wrap',
      'outline-none',
      'focus-ring'
    );
    el.setAttribute('data-slot', 'tile');

    // A list may only hold list items, so a tile in a group that is a list is one.
    // A label, a link and a button keep their own role, and so does a tile the user gave one.
    const group = findAncestorState(Alpine, el, '_h_tile_group');
    if (group?.getAttribute('role') === 'list' && !el.hasAttribute('role') && !['LABEL', 'A', 'BUTTON'].includes(el.tagName)) {
      el.setAttribute('role', 'listitem');
    }

    if (el.tagName === 'LABEL') {
      el.classList.add(
        'cursor-pointer',
        'border',
        'border-border',
        'has-[input:checked]:bg-secondary/20',
        'has-[input:checked]:border-primary',
        '[[data-validate=immediate]_&:has(input:invalid)]:border-negative',
        'has-[input:user-invalid]:border-negative',
        'has-[input[aria-invalid="true"]]:border-negative',
        'has-[input:focus-visible]:ring-primary/50',
        'has-[input:focus-visible]:ring-[calc(var(--spacing)*0.75)]',
        'has-[input:disabled]:opacity-disabled',
        'has-[input:disabled]:cursor-not-allowed'
      );

      if (el.querySelectorAll('button, a[href], input, select, textarea').length > 1) {
        console.warn(`${original}: a selectable tile (label) must contain a single checkbox or radio and no other interactive elements (buttons, links, extra inputs).`);
      }

      return;
    } else {
      if (el.tagName === 'A' || el.tagName === 'BUTTON') {
        // The group lets the description follow the hover.
        // A disabled tile is dimmed and takes no pointer, so it does not light up.
        el.classList.add('group/tile-control', 'hover:bg-secondary-hover', 'hover:text-secondary-foreground', ...disabledControlClasses, 'aria-disabled:pointer-events-none', 'aria-disabled:opacity-disabled');
      }
      // A link shows the pointer and starts its text by itself, a button does neither.
      if (el.tagName === 'BUTTON') {
        el.classList.add('cursor-pointer', 'text-start');
      }
      switch (el.getAttribute('data-variant')) {
        case 'outline':
          el.classList.add('border', 'border-border');
          break;
        case 'shadow':
          el.classList.add('border', 'shadow-sm');
          break;
        case 'muted':
          el.classList.add('bg-muted', '[--badge-ring:var(--muted)]', '[--fade-color:var(--muted)]');
          break;
        default:
          el.classList.add('border', 'bg-transparent', 'border-transparent');
      }
    }
  });

  Alpine.directive('h-tile-header', (el) => {
    el.classList.add('flex', 'basis-full', 'items-center', 'justify-between', 'gap-2');
    el.setAttribute('data-slot', 'tile-header');
  });

  Alpine.directive('h-tile-media', (el) => {
    el.classList.add('flex', 'shrink-0', 'items-center', 'justify-center', 'gap-2', 'group-has-[[data-slot=tile-description]]/tile:self-start', '[&_svg]:pointer-events-none', 'group-has-[[data-slot=tile-description]]/tile:translate-y-0.5');
    el.setAttribute('data-slot', 'tile-media');

    switch (el.getAttribute('data-variant')) {
      case 'icon':
        el.classList.add('size-8', 'border', 'rounded-lg', 'bg-muted', "[&_svg:not([class*='size-'])]:size-4");
        break;
      case 'image':
        el.classList.add('size-10', 'rounded-lg', 'overflow-hidden', '[&_img]:size-full', '[&_img]:object-cover');
        break;
      default:
        el.classList.add('bg-transparent');
    }
  });

  Alpine.directive('h-tile-content', (el) => {
    el.classList.add('vbox', 'flex-1', 'gap-1', '[&+[data-slot=tile-content]]:flex-none');
    el.setAttribute('data-slot', 'tile-content');
  });

  Alpine.directive('h-tile-title', (el) => {
    el.classList.add('flex', 'w-fit', 'items-center', 'gap-2', 'text-sm', 'leading-snug', 'font-medium');
    el.setAttribute('data-slot', 'tile-title');
  });

  Alpine.directive('h-tile-description', (el) => {
    el.classList.add('text-muted-foreground', 'text-sm', 'leading-normal', 'font-normal', '[&>a:hover]:text-primary', '[&>a]:underline', '[&>a]:underline-offset-4');
    // Muted text is too faint on the hover color of a tile written on a link or a button, so there it takes the color of the title.
    el.classList.add('group-hover/tile-control:text-secondary-foreground');
    if (!classListStartsWith(el.classList, 'line-clamp-')) el.classList.add('line-clamp-2');
    el.setAttribute('data-slot', 'tile-description');
  });

  Alpine.directive('h-tile-actions', (el) => {
    el.classList.add('flex', 'items-center', 'gap-2');
    el.setAttribute('data-slot', 'tile-actions');
  });

  Alpine.directive('h-tile-footer', (el) => {
    el.classList.add('flex', 'basis-full', 'items-center', 'justify-between', 'gap-2');
    el.setAttribute('data-slot', 'tile-footer');
  });
}
