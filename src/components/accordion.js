import { findAncestorState } from '../common/ancestor';
import { rejectContentDirectives } from '../common/content';
import { followId } from '../common/follow-id';
import { transitionClose } from '../common/transition-close';
import uuidv4 from '../utils/uuid';
import { ChevronDown, createSvg } from './../common/icons';
export default function (Alpine) {
  Alpine.directive('h-accordion', (el, { expression, modifiers }, { evaluate, Alpine }) => {
    el._h_accordion = modifiers.includes('single')
      ? Alpine.reactive({
          single: true,
          expandedId: expression ? String(evaluate(expression) ?? '') : '',
        })
      : { single: false };
    el.setAttribute('data-slot', 'accordion');
  });

  Alpine.directive('h-accordion-item', (el, { original, expression, modifiers }, { evaluate, Alpine }) => {
    const accordion = findAncestorState(Alpine, el, '_h_accordion');

    if (!accordion) {
      throw new Error(`${original} must be inside an accordion`);
    }

    el.classList.add('border-b', 'last:border-b-0');
    el.setAttribute('data-slot', 'accordion-item');

    const idValue = expression ? evaluate(expression) : null;
    const itemId = idValue == null || idValue === '' ? `ha${uuidv4()}` : String(idValue);

    function getIsExpanded() {
      if (accordion._h_accordion.single) {
        if (accordion._h_accordion.expandedId !== '') {
          return accordion._h_accordion.expandedId === itemId;
        } else if (modifiers.includes('default')) {
          accordion._h_accordion.expandedId = itemId;
          return true;
        }
        return false;
      }
      return modifiers.includes('default');
    }

    el._h_accordionItem = Alpine.reactive({
      id: itemId,
      controls: `ha${uuidv4()}`,
      expanded: getIsExpanded(),
    });
  });

  Alpine.directive('h-accordion-trigger', (el, { original, expression }, { effect, evaluateLater, Alpine, cleanup }) => {
    if (el.tagName.length !== 2 && !el.tagName.startsWith('H')) {
      throw new Error(`${original} must be a header element`);
    }
    const accordion = findAncestorState(Alpine, el, '_h_accordion');

    const accordionItem = findAncestorState(Alpine, el, '_h_accordionItem');

    if (!accordionItem || !accordion) {
      throw new Error(`${original} must have an accordion and accordion item parent elements`);
    }

    // A text bound on the header would replace the button. The title written inside is read once, so a bound title is the expression.
    rejectContentDirectives(Alpine, el, original, 'give the title as its expression');

    el.classList.add('flex', 'text-sm', 'h-12', 'min-h-12', '[[data-size=md]_&]:h-10', '[[data-size=md]_&]:min-h-10', '[[data-size=sm]_&]:h-8', '[[data-size=sm]_&]:min-h-8');
    el.setAttribute('tabIndex', '-1');
    el.setAttribute('data-slot', 'accordion-header');

    // The text written inside the header is the title when the expression is missing or gives null or undefined.
    const fallback = el.textContent.replace(/\s+/g, ' ').trim();
    el.replaceChildren();

    const getLabel = expression ? evaluateLater(expression) : (receive) => receive();

    const chevronDown = createSvg({
      icon: ChevronDown,
      classes: 'text-muted-foreground pointer-events-none size-4 shrink-0 translate-y-0.5 transition-transform motion-reduce:transition-none duration-200',
      attrs: {
        'aria-hidden': true,
        role: 'presentation',
      },
    });

    const button = document.createElement('button');
    button.setAttribute('type', 'button');
    button.setAttribute('tabIndex', '0');
    button.setAttribute('data-slot', 'accordion-trigger');
    button.classList.add(
      'focus-ring',
      'flex',
      'flex-1',
      'items-center',
      'justify-between',
      'gap-4',
      'text-left',
      'text-inherit',
      'font-medium',
      'transition-all',
      'motion-reduce:transition-none',
      'outline-none',
      'hover:underline',
      '[&[aria-expanded=true]>svg]:rotate-180'
    );
    el.appendChild(button);

    effect(() => {
      getLabel((label) => {
        button.innerText = label ?? fallback;
        button.appendChild(chevronDown);
      });
    });

    button.setAttribute('id', accordionItem._h_accordionItem.id);
    effect(() => button.setAttribute('aria-controls', accordionItem._h_accordionItem.controls));

    const setAttributes = () => {
      button.setAttribute('aria-expanded', accordionItem._h_accordionItem.expanded);
    };

    const handler = () => {
      // Claim the expanded slot before toggling, so the collapse effect never
      // sees the new expanded state paired with the previous item's id.
      if (accordion._h_accordion.single) {
        accordion._h_accordion.expandedId = accordionItem._h_accordionItem.id;
      }
      accordionItem._h_accordionItem.expanded = !accordionItem._h_accordionItem.expanded;
      setAttributes();
    };
    setAttributes();

    el.addEventListener('click', handler);

    cleanup(() => {
      el.removeEventListener('click', handler);
    });

    if (accordion._h_accordion.single) {
      effect(() => {
        if (accordion._h_accordion.expandedId !== accordionItem._h_accordionItem.id) {
          accordionItem._h_accordionItem.expanded = false;
          setAttributes();
        }
      });
    }
  });

  Alpine.directive('h-accordion-content', (el, _, { effect, cleanup, Alpine }) => {
    el.classList.add('pb-0', 'overflow-hidden', 'text-sm', 'hidden', 'transition-[opacity,max-height,padding-bottom]', 'motion-reduce:transition-none', 'duration-200', 'ease-out', 'opacity-0');
    el.setAttribute('data-slot', 'accordion-content');
    const parent = findAncestorState(Alpine, el, '_h_accordionItem');
    if (parent) {
      cleanup(followId(el, parent._h_accordionItem.controls, (id) => (parent._h_accordionItem.controls = id)));
      if (!el.hasAttribute('role')) el.setAttribute('role', 'region');
      el.setAttribute('aria-labelledby', parent._h_accordionItem.id);
      // Guarded on the live state, not a class snapshot, so a late transitionend
      // from an abandoned collapse cannot hide content reopened mid-fade.
      // Once the open fade has ended the height limit is lifted, so content added
      // later, or a nested accordion that is opened, is not cut off.
      const closer = transitionClose(el, () => {
        if (parent._h_accordionItem.expanded) {
          el.style.removeProperty('max-height');
        } else {
          el.classList.add('hidden');
        }
      });

      // True from the moment the content is displayed until its opening step, which Alpine runs in a timer, has faded it in.
      let opening = false;

      effect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          el.style.removeProperty('max-height');
          if (parent._h_accordionItem.expanded) {
            closer.cancel();
            el.classList.add('pb-4', '[[data-size=md]_&]:pb-3', '[[data-size=sm]_&]:pb-2');
            el.classList.remove('hidden', 'pb-0', 'opacity-0', 'pointer-events-none');
          } else {
            el.classList.add('hidden', 'pb-0', 'opacity-0');
            el.classList.remove('pb-4', '[[data-size=md]_&]:pb-3', '[[data-size=sm]_&]:pb-2');
          }
        } else if (parent._h_accordionItem.expanded) {
          closer.cancel();
          el.classList.remove('pointer-events-none');
          if (el.classList.contains('hidden')) {
            el.classList.add('pb-4', '[[data-size=md]_&]:pb-3', '[[data-size=sm]_&]:pb-2');
            el.classList.remove('hidden', 'pb-0');
            opening = true;
            Alpine.nextTick(() => {
              opening = false;
              // Closed again before this ran, so fading in now would show closed content.
              if (!parent._h_accordionItem.expanded) return;
              el.style.maxHeight = `${el.scrollHeight}px`;
              el.classList.remove('opacity-0');
              closer.schedule();
            });
          } else if (el.classList.contains('opacity-0')) {
            // Reopened while the collapse fade was still running.
            el.classList.add('pb-4', '[[data-size=md]_&]:pb-3', '[[data-size=sm]_&]:pb-2');
            el.classList.remove('pb-0');
            el.style.maxHeight = `${el.scrollHeight}px`;
            el.classList.remove('opacity-0');
            closer.schedule();
          }
        } else if (opening) {
          // Closed again before the opening step ran. Nothing was shown yet, so there is nothing to fade out,
          // and a collapse would only push the content below down and slide it back.
          el.classList.add('hidden', 'pb-0', 'pointer-events-none');
          el.classList.remove('pb-4', '[[data-size=md]_&]:pb-3', '[[data-size=sm]_&]:pb-2');
        } else {
          if (!el.classList.contains('hidden')) {
            // The height limit was lifted after the open fade, and a height cannot animate from no limit.
            // Setting the current height and reading 'offsetHeight' makes the browser apply it before the collapse starts.
            el.style.maxHeight = `${el.scrollHeight}px`;
            el.offsetHeight;
          }
          el.style.maxHeight = '0px';
          // pointer-events-none from the first frame of the fade, so the
          // collapsing content stops swallowing clicks aimed at the page.
          el.classList.add('opacity-0', 'pb-0', 'pointer-events-none');
          el.classList.remove('pb-4', '[[data-size=md]_&]:pb-3', '[[data-size=sm]_&]:pb-2');
          closer.schedule();
        }
      });

      cleanup(() => {
        closer.dispose();
      });
    }
  });
}
