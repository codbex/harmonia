import { followScrollTabStop } from '../common/scroll-tab-stop';

export default function (Alpine) {
  Alpine.directive('h-scroll-area', (el, _, { cleanup }) => {
    el.classList.add('overflow-auto', 'data-[orientation=horizontal]:overflow-y-hidden', 'data-[orientation=vertical]:overflow-x-hidden');

    // A name on a `div` is announced only together with a role, so a `div` becomes a group.
    // Any other element keeps its own meaning.
    if (el.tagName === 'DIV' && !el.hasAttribute('role')) el.setAttribute('role', 'group');

    el.classList.add('outline-ring/50', '-outline-offset-[--spacing(0.75)]', 'focus-visible:outline-[--spacing(0.75)]', 'focus-visible:[--h-fade-ring:calc(var(--spacing)*0.75)]');

    // The area is a tab stop only while it can scroll.
    cleanup(followScrollTabStop(el));
  });
}
