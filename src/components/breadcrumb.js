import { rejectContentDirectives } from './../common/content';
import { watchEdgeFade } from './../common/edge-fade';
import { ChevronRight, createSvg } from './../common/icons';

export default function (Alpine) {
  Alpine.directive('h-breadcrumb', (el, _, { Alpine, cleanup }) => {
    el.classList.add('flex', 'items-center', 'break-words', 'text-sm', 'text-muted-foreground', 'rounded-control');
    el.setAttribute('role', 'navigation');
    if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) {
      el.setAttribute('aria-label', 'breadcrumb');
    }
    el.setAttribute('data-slot', 'breadcrumb');
    // Right-to-left is not supported yet, so the breadcrumb keeps its left-to-right layout on such a page.
    el.setAttribute('dir', 'ltr');

    const variants = {
      outline: ['border'],
    };
    // The default variant fades the edge that hides more items.
    // Unless it scrolls, it also clips them, since nothing else stops them running past its edge.
    // Its padding keeps a focused link's ring inside that clip.
    const overflow = el.getAttribute('data-overflow');
    const scrolls = overflow === 'scroll';
    const defaultClasses = scrolls ? ['p-1', '[--fade-size:2rem]'] : ['p-1', '[--fade-size:2rem]', 'overflow-hidden'];
    const allVariantClasses = [...Object.values(variants).flat(), ...defaultClasses];
    let fade = null;

    const sizes = {
      default: ['h-9', 'px-3'],
      md: ['h-8', 'px-2.5'],
      sm: ['h-6.5', 'px-2'],
    };
    const allSizeClasses = Object.values(sizes).flat();

    function applyClasses() {
      const variant = el.getAttribute('data-variant');
      const size = el.getAttribute('data-size') ?? 'default';
      el.classList.remove(...allVariantClasses, ...allSizeClasses);
      if (variant && Object.prototype.hasOwnProperty.call(variants, variant)) {
        el.classList.add(...variants[variant]);
        el.classList.add(...(sizes[size] ?? sizes.default));
        // Clipped only when it does not wrap, since a wrapped line would fall outside its fixed height.
        if (overflow === 'nowrap') el.classList.add('overflow-hidden');
        fade?.stop();
        fade = null;
      } else {
        el.classList.add(...defaultClasses);
        if (fade) fade.update();
        else fade = watchEdgeFade(el, () => false);
      }
    }

    applyClasses();

    const observer = new MutationObserver(() => applyClasses());

    observer.observe(el, { attributes: true, attributeFilter: ['data-variant', 'data-size'] });

    cleanup(() => fade?.stop());

    if (scrolls) {
      el.classList.add('overflow-x-scroll', 'scrollbar-none');

      let preserveScroll = false;
      const scrollToEnd = () => {
        el.scrollLeft = el.scrollWidth;
      };

      Alpine.nextTick(scrollToEnd);

      const handleScroll = () => {
        preserveScroll = el.scrollLeft < el.scrollWidth - el.clientWidth - 1;
      };

      const handleResize = () => {
        if (!preserveScroll) scrollToEnd();
      };

      el.addEventListener('scroll', handleScroll);
      window.addEventListener('resize', handleResize);
      cleanup(() => {
        el.removeEventListener('scroll', handleScroll);
        window.removeEventListener('resize', handleResize);
        observer.disconnect();
      });
    } else {
      // The list wraps the items. The host stays on one line, so the fade's overlays share the list's line and span its height.
      el.classList.add('flex-nowrap');
      cleanup(() => observer.disconnect());
    }
  });

  Alpine.directive('h-breadcrumb-list', (el, _, { Alpine }) => {
    el.classList.add('flex', 'items-center', 'gap-1.5');
    el.setAttribute('data-slot', 'breadcrumb-list');

    const nav = Alpine.findClosest(el, (node) => node.getAttribute('data-slot') === 'breadcrumb');
    const overflow = nav?.getAttribute('data-overflow');
    if (overflow === 'scroll' || overflow === 'nowrap') {
      el.classList.add('flex-nowrap');
    } else {
      el.classList.add('flex-wrap');
    }
  });

  Alpine.directive('h-breadcrumb-item', (el, { original }) => {
    // A text bound on the item itself would replace the separator.
    rejectContentDirectives(Alpine, el, original);
    el.classList.add('group', 'inline-flex', 'items-center', 'gap-1.5');
    el.setAttribute('data-slot', 'breadcrumb-item');

    const separator = createSvg({
      icon: ChevronRight,
      classes: 'size-3.5 group-first-of-type:hidden',
      attrs: { 'aria-hidden': 'true', role: 'presentation' },
    });

    el.prepend(separator);
  });

  Alpine.directive('h-breadcrumb-link', (el) => {
    el.classList.add(
      'cursor-pointer',
      'hbox',
      'gap-1.5',
      'items-center',
      'whitespace-nowrap',
      'text-primary',
      'transition-colors',
      'underline-offset-4',
      'hover:underline',
      'hover:text-primary-hover',
      'active:text-primary-active',
      'outline-ring/50',
      'focus-outline',
      '[&>svg]:size-4',
      '[&>svg]:text-current'
    );
    el.setAttribute('data-slot', 'breadcrumb-link');
  });

  Alpine.directive('h-breadcrumb-page', (el) => {
    el.classList.add('hbox', 'gap-1.5', 'items-center', 'whitespace-nowrap', 'text-foreground', 'font-normal', '[&>svg]:size-4', '[&>svg]:text-current');
    el.setAttribute('role', 'link');
    el.setAttribute('aria-current', 'page');
    el.setAttribute('aria-disabled', 'true');
    el.setAttribute('data-slot', 'breadcrumb-page');
  });
}
