import { findAncestorState } from '../common/ancestor';
import { classListStartsWith } from '../common/class-list';
import { focusTrap } from '../common/focus-trap';
import { scrollLock } from '../common/scroll-lock';
import { followScrollTabStop } from '../common/scroll-tab-stop';
import { transitionClose } from '../common/transition-close';
import uuidv4 from '../utils/uuid';
export default function (Alpine) {
  Alpine.directive('h-dialog-overlay', (el, _, { cleanup }) => {
    el.classList.add('hidden', 'fixed', 'inset-0', 'z-50', 'bg-black/60', 'transition-[opacity,scale]', 'motion-reduce:transition-none', 'duration-200', 'ease-out', 'opacity-0', '*:scale-95');
    el.setAttribute('tabindex', '-1');
    el.setAttribute('data-slot', 'dialog-overlay');

    // The dialog inside registers itself here. It takes focus when nothing in it is focusable.
    let dialog;
    el._h_dialog_overlay = {
      register(part) {
        dialog = part;
      },
      unregister(part) {
        // A dialog that an x-if swaps in can register before the one it replaces unregisters.
        if (dialog === part) dialog = undefined;
      },
    };

    // Tab and Shift+Tab cycle within the dialog rather than walking out into
    // the page behind it, which is inert to the eye but not to the keyboard.
    const trap = focusTrap(el, () => dialog ?? el);

    // The page behind it must not scroll.
    const scroll = scrollLock();

    // Guarded on the live state, not a class snapshot, so a late transitionend
    // from an abandoned close cannot hide an overlay reopened mid-fade.
    const closer = transitionClose(el, () => {
      if (el.getAttribute('data-open') !== 'true') {
        el.classList.add('hidden');
        // Released once the fade is over rather than when the close starts,
        // so a scrollbar that takes room does not come back and reflow the
        // page under a dialog still fading out.
        scroll.release();
      }
    });

    // Alpine writes a bound data-open again whenever its expression re-runs, even while it stays true, so only a change opens or closes the dialog.
    let shown = false;

    const update = () => {
      const open = el.getAttribute('data-open') === 'true';
      if (open === shown) return;
      shown = open;
      if (open) {
        closer.cancel();
        // Before the autofocus cascade below, which would otherwise be recorded
        // as the opener the dialog has to hand focus back to.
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
        trap.enter();
      } else {
        trap.release();
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          el.classList.add('hidden', '*:scale-95', 'opacity-0');
          scroll.release();
        } else {
          // pointer-events-none from the first frame of the fade, so the
          // invisible overlay stops swallowing clicks aimed at the page.
          el.classList.add('*:scale-95', 'opacity-0', 'pointer-events-none');
          closer.schedule();
        }
      }
    };

    const observer = new MutationObserver(update);
    observer.observe(el, { attributes: true, attributeFilter: ['data-open'] });

    // A bound data-open is applied before this directive runs, so one that is
    // already true never changes afterwards. Deferred until the children have
    // initialised, since the dialog registers then and the open path focuses a control.
    if (el.getAttribute('data-open') === 'true') queueMicrotask(update);

    cleanup(() => {
      observer.disconnect();
      trap.dispose();
      closer.dispose();
      scroll.release();
    });
  });

  Alpine.directive('h-dialog', (el, { original }, { cleanup }) => {
    const overlay = findAncestorState(Alpine, el, '_h_dialog_overlay');
    if (!overlay) {
      throw new Error(`${original} must be placed inside a dialog overlay`);
    }
    const customWidth = classListStartsWith(el.classList, 'max-w-');

    el.classList.add('bg-background', '[--fade-color:var(--background)]', 'fixed', 'z-50', 'vbox', 'outline-none', 'transition-[opacity,scale]', 'motion-reduce:transition-none', 'duration-200', 'ease-out');
    // A role the user set, such as alertdialog, is kept.
    if (!el.hasAttribute('role')) el.setAttribute('role', 'dialog');
    // Always modal, so assistive technologies treat the page behind as inert too.
    el.setAttribute('aria-modal', 'true');
    // So the dialog can take focus itself when it has nothing focusable inside.
    el.setAttribute('tabindex', '-1');
    el.setAttribute('data-slot', 'dialog');

    // 'inset-0' gives the fullscreen surface a definite height, which the
    // scrolling 'dialog-content' slot needs, and 'max-w-none!' outranks a `max-w-` class the user set, so it still fills the viewport.
    // 'position-center' is removed rather than overridden, since it applies the centering transforms.
    const getModeClasses = (fullscreen) =>
      fullscreen ? ['inset-0', 'w-full', 'max-w-none!'] : ['position-center', 'w-[calc(100%-2rem)]', 'max-h-[calc(100%-2rem)]', ...(customWidth ? [] : ['sm:max-w-lg']), 'rounded-lg', 'border', 'shadow-xl'];

    let lastFullscreen;

    const setMode = (fullscreen) => {
      if (fullscreen === lastFullscreen) return;
      if (lastFullscreen !== undefined) {
        el.classList.remove(...getModeClasses(lastFullscreen));
      }
      el.classList.add(...getModeClasses(fullscreen));
      lastFullscreen = fullscreen;
    };

    const observer = new MutationObserver(() => {
      setMode(el.getAttribute('data-fullscreen') === 'true');
    });

    setMode(el.getAttribute('data-fullscreen') === 'true');
    observer.observe(el, { attributes: true, attributeFilter: ['data-fullscreen'] });

    overlay._h_dialog_overlay.register(el);

    cleanup(() => {
      observer.disconnect();
      overlay._h_dialog_overlay.unregister(el);
    });
  });

  Alpine.directive('h-dialog-header', (el) => {
    el.classList.add('grid', 'grid-cols-[minmax(0,1fr)_auto]', 'place-items-start', 'gap-2', 'px-4', 'pt-4', 'last-rendered:pb-4', '[.border-b]:pb-2', 'text-center', 'sm:text-left');
    el.setAttribute('data-slot', 'dialog-header');
  });

  Alpine.directive('h-dialog-title', (el, _, { Alpine }) => {
    el.classList.add('order-1', 'text-lg', 'leading-none', 'font-semibold');
    el.setAttribute('data-slot', 'dialog-title');
    const dialog = Alpine.findClosest(el.parentElement, (parent) => parent.getAttribute('data-slot') === 'dialog');
    if (dialog && !dialog.hasAttribute('aria-labelledby') && !dialog.hasAttribute('aria-label')) {
      if (!el.hasAttribute('id')) {
        const id = `dht${uuidv4()}`;
        el.setAttribute('id', id);
      }
      dialog.setAttribute('aria-labelledby', el.getAttribute('id'));
    }
  });

  Alpine.directive('h-dialog-close', (el) => {
    el.classList.add(
      'order-2',
      'ring-offset-background',
      'focus:ring-ring',
      'rounded-xs',
      'opacity-70',
      'transition-opacity',
      'motion-reduce:transition-none',
      'hover:opacity-100',
      'focus:ring-[calc(var(--spacing)*0.75)]',
      'focus:ring-offset-2',
      'focus:outline-hidden',
      'disabled:pointer-events-none',
      'svg-defaults'
    );
    el.setAttribute('data-slot', 'dialog-close');
    el.setAttribute('type', 'button');
  });

  Alpine.directive('h-dialog-description', (el, _, { Alpine }) => {
    el.classList.add('order-3', 'col-span-full', 'text-muted-foreground', 'text-sm');
    el.setAttribute('data-slot', 'dialog-description');
    const dialog = Alpine.findClosest(el.parentElement, (parent) => parent.getAttribute('data-slot') === 'dialog');
    if (dialog && !dialog.hasAttribute('aria-describedby') && !dialog.hasAttribute('aria-description')) {
      if (!el.hasAttribute('id')) {
        const id = `dhd${uuidv4()}`;
        el.setAttribute('id', id);
      }
      dialog.setAttribute('aria-describedby', el.getAttribute('id'));
    }
  });

  Alpine.directive('h-dialog-content', (el, { modifiers }, { cleanup }) => {
    el.classList.add('flex-1', 'min-h-0', 'overflow-y-auto');
    if (!modifiers.includes('flush')) {
      el.classList.add('p-4');
    }
    el.setAttribute('data-slot', 'dialog-content');
    if (!el.hasAttribute('role')) el.setAttribute('role', 'group');

    // The focus ring of a content that scrolls.
    // The content sits flush with the dialog around it, which leaves no room for a ring around it, so it draws the ring along its inside edge.
    // Where it is the first or the last part of the dialog it takes the dialog's corners, so the ring follows them.
    // A fade on the content reads the width of the ring from `--h-fade-ring` and keeps its edges inside it.
    // The width is set on the two overlays of the fade and not on the content, where everything in the content would inherit it.
    el.classList.add(
      'outline-ring/50',
      '-outline-offset-[--spacing(0.75)]',
      'focus-visible:outline-[--spacing(0.75)]',
      'focus-visible:[&::before]:[--h-fade-ring:calc(var(--spacing)*0.75)]',
      'focus-visible:[&::after]:[--h-fade-ring:calc(var(--spacing)*0.75)]',
      'first-rendered:rounded-t-[inherit]',
      'last-rendered:rounded-b-[inherit]'
    );

    // The content is a tab stop only while it can scroll.
    cleanup(followScrollTabStop(el));
  });

  Alpine.directive('h-dialog-footer', (el) => {
    el.classList.add(
      'flex',
      'flex-col-reverse',
      'gap-2',
      'px-4',
      'pb-4',
      '[[data-slot=dialog-header]~&:not([data-slot=dialog-content]~*,.border-t)]:pt-4',
      '[.border-t]:pt-2',
      '[.border-t]:pb-2',
      'sm:flex-row',
      'sm:flex-wrap',
      'sm:justify-end'
    );
    el.setAttribute('data-slot', 'dialog-footer');
  });
}
