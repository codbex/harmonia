import { focusTrap } from '../common/focus-trap';
import { scrollLock } from '../common/scroll-lock';
import { transitionClose } from '../common/transition-close';

export default function (Alpine) {
  Alpine.directive('h-backdrop', (el, _, { cleanup }) => {
    el.classList.add('hidden', 'fixed', 'inset-0', 'z-50', 'bg-black/60', 'outline-none', 'transition-[opacity,scale]', 'motion-reduce:transition-none', 'duration-200', 'ease-out', 'opacity-0', '*:scale-95');
    el.setAttribute('tabindex', '-1');
    el.setAttribute('data-slot', 'backdrop');

    // Tab and Shift+Tab cycle within the backdrop rather than walking out into
    // the page behind it, which is inert to the eye but not to the keyboard.
    const trap = focusTrap(el);

    // The page behind it must not scroll.
    const scroll = scrollLock();

    // Guarded on the live state, not a class snapshot, so a late transitionend
    // from an abandoned close cannot hide a backdrop reopened mid-fade.
    const closer = transitionClose(el, () => {
      if (el.getAttribute('data-open') !== 'true') {
        el.classList.add('hidden');
        // Released once the fade is over rather than when the close starts,
        // so a scrollbar that takes room does not come back and reflow the
        // page under a backdrop still fading out.
        scroll.release();
      }
    });

    // Alpine writes a bound data-open again whenever its expression re-runs, even while it stays true, so only a change opens or closes the backdrop.
    let shown = false;

    const update = () => {
      const open = el.getAttribute('data-open') === 'true';
      if (open === shown) return;
      shown = open;
      if (open) {
        closer.cancel();
        trap.trap();
        scroll.hold();
        el.classList.remove('hidden', 'pointer-events-none');
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          el.classList.remove('*:scale-95', 'opacity-0');
        } else {
          Alpine.nextTick(() => {
            // Reading 'offsetHeight' forces the browser to apply pending styles first.
            // This guarantees that the animation will always happen.
            el.offsetHeight;
            el.classList.remove('*:scale-95', 'opacity-0');
          });
        }
        // Focus moves in, so no key press reaches the control that opened it.
        trap.enter();
      } else {
        trap.release();
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          el.classList.add('hidden', '*:scale-95', 'opacity-0');
          scroll.release();
        } else {
          // pointer-events-none from the first frame of the fade, so the
          // invisible backdrop stops swallowing clicks aimed at the page.
          el.classList.add('*:scale-95', 'opacity-0', 'pointer-events-none');
          closer.schedule();
        }
      }
    };

    const observer = new MutationObserver(update);
    observer.observe(el, { attributes: true, attributeFilter: ['data-open'] });

    // A bound data-open is applied before this directive runs, so one that is
    // already true never changes afterwards. Deferred until the children have
    // initialised, as the dialog overlay does, so a backdrop behaves the same.
    if (el.getAttribute('data-open') === 'true') queueMicrotask(update);

    cleanup(() => {
      observer.disconnect();
      trap.dispose();
      closer.dispose();
      scroll.release();
    });
  });

  Alpine.directive('h-backdrop-item', (el) => {
    el.classList.add('transition-[opacity,scale]', 'motion-reduce:transition-none', 'duration-200', 'ease-out');
  });
}
