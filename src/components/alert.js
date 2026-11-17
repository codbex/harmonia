export default function (Alpine) {
  Alpine.directive('h-alert', (el, { modifiers }, { cleanup }) => {
    const look = ['pronounced', 'strip', 'inline'].find((m) => modifiers.includes(m)) ?? 'default';
    el.classList.add('relative', 'w-full', 'text-sm', 'grid', 'has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr_auto]', 'grid-cols-[0_1fr_auto]', 'has-[>svg]:gap-x-2', 'gap-y-0.5', 'items-center', '[&>svg]:size-4', '[&>svg]:text-current');
    if (look !== 'inline') el.classList.add('px-3', 'py-2');
    if (look === 'default' || look === 'pronounced') el.classList.add('rounded-lg', 'bg-card', 'border');
    if (look === 'pronounced' || look === 'strip') {
      el.classList.add(
        'data-[variant="positive"]:bg-positive/5',
        'data-[variant="positive"]:border-positive',
        'data-[variant="negative"]:bg-negative/5',
        'data-[variant="negative"]:border-negative',
        'data-[variant="warning"]:bg-warning/5',
        'data-[variant="warning"]:border-warning',
        'data-[variant="information"]:bg-information/5',
        'data-[variant="information"]:border-information'
      );
    }
    if (look === 'strip') {
      el.classList.add('data-[border=left]:border-l', 'data-[border=right]:border-r', 'data-[border=top]:border-t', 'data-[border=bottom]:border-b', 'data-[border=vertical]:border-y', 'data-[border=horizontal]:border-x');
    }
    if (modifiers.includes('floating')) {
      el.classList.add('shadow-lg');
    }
    el.setAttribute('data-slot', 'alert');
    if (!el.hasAttribute('role')) el.setAttribute('role', 'alert');

    const variants = {
      default: ['text-foreground'],
      positive: ['text-positive'],
      negative: ['text-negative'],
      warning: ['text-warning'],
      information: ['text-information'],
    };

    function setVariant(variant) {
      for (const [_, value] of Object.entries(variants)) {
        el.classList.remove(...value);
      }
      if (Object.prototype.hasOwnProperty.call(variants, variant)) el.classList.add(...variants[variant]);
    }

    setVariant(el.getAttribute('data-variant') ?? 'default');

    const observer = new MutationObserver(() => {
      setVariant(el.getAttribute('data-variant') ?? 'default');
    });

    observer.observe(el, { attributes: true, attributeFilter: ['data-variant'] });

    cleanup(() => {
      observer.disconnect();
    });
  });

  Alpine.directive('h-alert-title', (el) => {
    el.classList.add('col-start-2', 'line-clamp-1', 'min-h-4', 'font-medium', 'tracking-tight');
    el.setAttribute('data-slot', 'alert-title');
  });

  Alpine.directive('h-alert-description', (el) => {
    el.classList.add('text-muted-foreground', 'col-start-2', 'vbox', 'gap-1', 'text-sm', '[&_p]:leading-relaxed');
    el.setAttribute('data-slot', 'alert-description');
  });

  Alpine.directive('h-alert-actions', (el) => {
    el.classList.add('col-start-3', 'row-start-1');
    el.setAttribute('data-slot', 'alert-actions');
  });
}
