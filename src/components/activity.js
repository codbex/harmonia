import { findAncestorState } from '../common/ancestor';
import { isAssignable } from '../common/assignable';
import { ChevronRight, createSvg } from '../common/icons';
import { transitionClose } from '../common/transition-close';
import uuidv4 from '../utils/uuid';

export default function (Alpine) {
  Alpine.directive('h-activity', (el) => {
    el.classList.add('flex', 'w-full', 'min-w-0', 'flex-col', 'gap-2');
    el.setAttribute('data-slot', 'activity');
  });

  Alpine.directive('h-activity-line', (el) => {
    el.classList.add(
      'flex',
      'w-fit',
      'max-w-full',
      'min-w-0',
      'items-center',
      'gap-2',
      'text-sm',
      'text-foreground',
      'transition-colors',
      'motion-reduce:transition-none',
      'data-[variant=positive]:text-positive',
      'data-[variant=negative]:text-negative',
      'data-[variant=warning]:text-warning',
      'data-[variant=information]:text-information',
      'data-[status=pending]:opacity-disabled'
    );
    el.setAttribute('data-slot', 'activity-line');
  });

  Alpine.directive('h-activity-icon', (el) => {
    el.classList.add('flex', 'shrink-0', 'items-center', 'justify-center', 'size-4', 'svg-defaults', '[[data-slot=activity-title]~&]:-ml-1');
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('data-slot', 'activity-icon');
  });

  Alpine.directive('h-activity-title', (el) => {
    el.classList.add('min-w-0', 'truncate', 'underline-offset-4');
    el.setAttribute('data-slot', 'activity-title');
  });

  Alpine.directive('h-activity-description', (el) => {
    el.classList.add('shrink-0', 'text-muted-foreground', 'tabular-nums');
    el.setAttribute('data-slot', 'activity-description');
  });

  Alpine.directive('h-activity-item', (el, { original, expression }, { evaluate, evaluateLater, effect, Alpine }) => {
    el.classList.add('flex', 'w-full', 'min-w-0', 'flex-col');
    el.setAttribute('data-slot', 'activity-item');

    let itemId, controlsId;
    if (el.hasAttribute('id')) {
      itemId = `${el.getAttribute('id')}-trigger`;
      controlsId = `${el.getAttribute('id')}-content`;
    } else {
      itemId = `hact${uuidv4()}`;
      controlsId = `hact${uuidv4()}`;
    }

    const isControlled = expression !== '' && expression !== 'true' && expression !== 'false';

    el._h_activity_item = Alpine.reactive({
      id: itemId,
      controls: controlsId,
      expanded: expression === 'true',
    });

    const canWriteExpanded = !isControlled || isAssignable(expression);
    if (!canWriteExpanded) {
      console.error(`${original}: the expression "${expression}" cannot be assigned to, so the open state cannot be written back. Use a property such as "stepOpen".`, el);
    }

    el._h_activity_item.toggle = () => {
      const expanded = !el._h_activity_item.expanded;
      if (!isControlled) {
        el._h_activity_item.expanded = expanded;
      } else if (canWriteExpanded) {
        evaluate(`${expression} = ${expanded}`);
      }
    };

    if (isControlled) {
      const getExpanded = evaluateLater(expression);
      effect(() => {
        getExpanded((expanded) => {
          el._h_activity_item.expanded = !!expanded;
        });
      });
    }
  });

  Alpine.directive('h-activity-trigger', (el, { original }, { effect, cleanup, Alpine }) => {
    if (el.tagName !== 'BUTTON') {
      throw new Error(`${original} must be a button element`);
    }
    const item = findAncestorState(Alpine, el, '_h_activity_item');
    if (!item) {
      throw new Error(`${original} must be inside an ${Alpine.prefixed('h-activity-item')} element`);
    }

    el.setAttribute('type', 'button');

    el.classList.add(
      'flex',
      'w-fit',
      'max-w-full',
      'min-w-0',
      'cursor-pointer',
      'items-center',
      'gap-1',
      'rounded-lg',
      'text-left',
      'text-foreground',
      'transition-colors',
      'motion-reduce:transition-none',
      'outline-none',
      // Hover underlines the title alone, so the description and the icons stay clean.
      '[&:hover_[data-slot=activity-title]]:underline',
      'has-[[data-variant=positive]]:text-positive',
      'has-[[data-variant=negative]]:text-negative',
      'has-[[data-variant=warning]]:text-warning',
      'has-[[data-variant=information]]:text-information',
      'focus-ring'
    );
    el.setAttribute('data-slot', 'activity-trigger');

    if (el.hasAttribute('id')) {
      item._h_activity_item.id = el.getAttribute('id');
    } else {
      el.setAttribute('id', item._h_activity_item.id);
    }
    effect(() => {
      el.setAttribute('aria-controls', item._h_activity_item.controls);
    });

    el.appendChild(
      createSvg({
        icon: ChevronRight,
        classes: 'size-4 shrink-0 pointer-events-none transition-transform motion-reduce:transition-none duration-200 [[aria-expanded=true]>&]:rotate-90',
        attrs: {
          'aria-hidden': true,
          role: 'presentation',
          'data-slot': 'activity-chevron',
        },
      })
    );

    effect(() => {
      el.setAttribute('aria-expanded', item._h_activity_item.expanded);
    });

    const onClick = () => item._h_activity_item.toggle();
    el.addEventListener('click', onClick);

    cleanup(() => {
      el.removeEventListener('click', onClick);
    });
  });

  Alpine.directive('h-activity-content', (el, { original }, { effect, cleanup, Alpine }) => {
    const item = findAncestorState(Alpine, el, '_h_activity_item');
    if (!item) {
      throw new Error(`${original} must be inside an ${Alpine.prefixed('h-activity-item')} element`);
    }

    el.classList.add(
      'hidden',
      'overflow-hidden',
      'min-w-0',
      'wrap-break-word',
      'text-sm',
      'text-foreground',
      'leading-relaxed',
      'ml-2',
      'border-l',
      'pl-4',
      'pr-1',
      'pt-0',
      'pb-0',
      'opacity-0',
      'transition-[opacity,max-height,padding]',
      'motion-reduce:transition-none',
      'duration-200',
      'ease-out'
    );
    el.setAttribute('data-slot', 'activity-content');

    if (el.hasAttribute('id')) {
      item._h_activity_item.controls = el.getAttribute('id');
    } else {
      el.setAttribute('id', item._h_activity_item.controls);
    }
    effect(() => {
      el.setAttribute('aria-labelledby', item._h_activity_item.id);
    });

    const state = item._h_activity_item;
    // The vertical space is padding, not margin, so the clipped box collapses to nothing and the paddings fade with the height.
    const padOpen = () => {
      el.classList.add('pt-2', 'pb-1');
      el.classList.remove('pt-0', 'pb-0');
    };
    const padClosed = () => {
      el.classList.add('pt-0', 'pb-0');
      el.classList.remove('pt-2', 'pb-1');
    };

    const closer = transitionClose(el, () => {
      if (state.expanded) {
        el.style.removeProperty('max-height');
      } else {
        el.classList.add('hidden');
      }
    });

    effect(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        el.style.removeProperty('max-height');
        if (state.expanded) {
          closer.cancel();
          padOpen();
          el.classList.remove('hidden', 'opacity-0', 'pointer-events-none');
        } else {
          padClosed();
          el.classList.add('hidden', 'opacity-0');
        }
      } else if (state.expanded) {
        closer.cancel();
        el.classList.remove('pointer-events-none');
        if (el.classList.contains('hidden')) {
          padOpen();
          el.classList.remove('hidden');
          Alpine.nextTick(() => {
            el.style.maxHeight = `${el.scrollHeight}px`;
            el.classList.remove('opacity-0');
            closer.schedule();
          });
        } else if (el.classList.contains('opacity-0')) {
          padOpen();
          el.style.maxHeight = `${el.scrollHeight}px`;
          el.classList.remove('opacity-0');
          closer.schedule();
        }
      } else {
        if (!el.classList.contains('hidden')) {
          // Reading 'offsetHeight' forces the browser to apply pending styles first.
          // This guarantees that the animation will always happen.
          el.style.maxHeight = `${el.scrollHeight}px`;
          el.offsetHeight;
        }
        el.style.maxHeight = '0px';
        // pointer-events-none from the first frame of the fade, so the collapsing content stops swallowing clicks aimed at the page.
        el.classList.add('opacity-0', 'pointer-events-none');
        padClosed();
        closer.schedule();
      }
    });

    cleanup(() => {
      closer.dispose();
    });
  });
}
