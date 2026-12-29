import { followScrollTabStop } from '../common/scroll-tab-stop';
export default function (Alpine) {
  Alpine.directive('h-text', (el, { modifiers }, { cleanup }) => {
    switch (modifiers[0]) {
      case 'h1':
        el.classList.add('text-4xl', 'font-extrabold', 'tracking-tight');
        break;
      case 'h2':
        el.classList.add('text-3xl', 'font-semibold', 'tracking-tight');
        break;
      case 'h3':
        el.classList.add('text-2xl', 'font-semibold', 'tracking-tight');
        break;
      case 'h4':
        el.classList.add('text-xl', 'font-semibold', 'tracking-tight');
        break;
      case 'h5':
        el.classList.add('text-base', 'font-semibold', 'tracking-tight');
        break;
      case 'h6':
        el.classList.add('text-sm', 'font-semibold', 'tracking-tight');
        break;
      case 'blockquote':
        el.classList.add('mt-6', 'border-l-2', 'pl-6', 'italic');
        break;
      case 'code-inline':
        el.classList.add('bg-muted', 'relative', 'rounded', 'px-[calc(var(--spacing)*1.2)]', 'py-[calc(var(--spacing)*0.8)]', 'font-mono', 'text-sm', 'font-semibold', 'whitespace-pre');
        break;
      case 'code':
        el.classList.add(
          'bg-muted',
          'relative',
          'rounded',
          'p-3',
          'font-mono',
          'text-sm',
          'font-semibold',
          'whitespace-pre',
          'overflow-x-auto',
          'outline-ring/50',
          '-outline-offset-[--spacing(0.75)]',
          'focus-visible:outline-[--spacing(0.75)]'
        );
        // The text is a tab stop only while a line is too long to fit, so it can be scrolled.
        cleanup(followScrollTabStop(el, { text: true }));
        break;
      case 'lead':
        el.classList.add('text-muted-foreground', 'text-xl');
        break;
      case 'lg':
        el.classList.add('text-lg', 'font-semibold');
        break;
      case 'sm':
        el.classList.add('text-sm', 'leading-none', 'font-medium');
        break;
      case 'xs':
        el.classList.add('text-xs', 'leading-none', 'font-medium');
        break;
      case 'muted':
        el.classList.add(
          'text-muted-foreground',
          'text-sm',
          // Muted text is too faint on the hover and the pressed color of a clickable card part and on the hover color of a tile written on a link or a button, so there it takes the color of the title.
          'group-hover/card-control:text-secondary-foreground',
          'group-active/card-control:text-secondary-foreground',
          'group-aria-pressed/card-control:text-secondary-foreground',
          'group-aria-current/card-control:text-secondary-foreground',
          'group-hover/tile-control:text-secondary-foreground'
        );
        break;
      default:
        el.classList.add('leading-7');
    }
    el.setAttribute('data-slot', 'text');
  });
}
