import { followScrollTabStop } from '../common/scroll-tab-stop';

export default function (Alpine) {
  Alpine.directive('h-scroll-area', (el, _, { cleanup }) => {
    el.classList.add('overflow-auto', 'data-[orientation=horizontal]:overflow-y-hidden', 'data-[orientation=vertical]:overflow-x-hidden');

    // A name on a `div` is announced only together with a role, so a `div` becomes a group.
    // Any other element keeps its own meaning.
    // A component on the same element can set a role of its own, such as the list of a tile group or the dialog of a sheet.
    // Which of the two directives runs first follows the order the page wrote them in, so the group waits until all of them have run.
    queueMicrotask(() => {
      if (el.tagName === 'DIV' && !el.hasAttribute('role')) el.setAttribute('role', 'group');
    });

    el.classList.add(
      'outline-ring/50',
      '-outline-offset-[--spacing(0.75)]',
      'focus-visible:outline-[--spacing(0.75)]',
      'focus-visible:[&::before]:[--h-fade-ring:calc(var(--spacing)*0.75)]',
      'focus-visible:[&::after]:[--h-fade-ring:calc(var(--spacing)*0.75)]'
    );

    // The area is a tab stop only while it can scroll.
    cleanup(followScrollTabStop(el));
  });
}
