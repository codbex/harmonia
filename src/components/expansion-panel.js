import { findAncestorState } from '../common/ancestor';
import { isAssignable } from '../common/assignable';
import { rejectContentDirectives } from '../common/content';
import { activeElement } from '../common/focus-trap';
import { followId } from '../common/follow-id';
import { ChevronDown, createSvg } from '../common/icons';
import { followScrollTabStop } from '../common/scroll-tab-stop';
import uuidv4 from '../utils/uuid';
export default function (Alpine) {
  Alpine.directive('h-exp-panel', (el) => {
    el.classList.add('vbox', 'h-full', 'group/exp', 'data-[floating=true]:gap-2', 'data-[floating=true]:overflow-visible');
    el.setAttribute('data-slot', 'exp-panel');
  });

  Alpine.directive('h-exp-panel-item', (el, { original, expression }, { evaluate, evaluateLater, effect, Alpine }) => {
    el.classList.add(
      'flex',
      'flex-col',
      'overflow-hidden',
      'transition-all',
      'motion-reduce:transition-none',
      'duration-300',
      'ease-out',
      'h-full',
      'border-b',
      'last:border-b-0',
      'min-h-12',
      '[[data-size=md]_&]:min-h-10',
      '[[data-size=sm]_&]:min-h-8',
      '[[data-floating=true]_&]:border-b-0',
      '[[data-floating=true]_&]:overflow-visible'
    );
    el.setAttribute('data-slot', 'exp-panel-item');

    let itemId, controlsId;
    if (el.hasAttribute('id')) {
      itemId = `${el.getAttribute('id')}-trigger`;
      controlsId = `${el.getAttribute('id')}-content`;
    } else {
      itemId = `epi${uuidv4()}`;
      controlsId = `epi${uuidv4()}`;
    }

    function setExpanded(expanded) {
      if (expanded) {
        el.classList.add('flex-[1_1_0]');
        el.classList.remove('flex-[0_1_0]');
      } else {
        el.classList.add('flex-[0_1_0]');
        el.classList.remove('flex-[1_1_0]');
      }
    }

    el._h_expPanelItem = Alpine.reactive({
      id: itemId,
      controls: controlsId,
      expanded: evaluate(expression || 'false'),
      // The button of the header, which registers itself here.
      trigger: undefined,
    });

    if (expression !== '' && expression !== undefined && expression !== null && expression !== 'true' && expression !== 'false') {
      const getIsExpanded = evaluateLater(expression);

      // The value of the expression as it was last read.
      let bound = el._h_expPanelItem.expanded;

      // The state follows the expression, so a value the page changes expands or collapses the item.
      effect(() => {
        getIsExpanded((expanded) => {
          bound = expanded;
          el._h_expPanelItem.expanded = expanded;
        });
      });

      // The expression is interpolated onto the left of an assignment to write
      // the state back, which only works for a reference. Checked up front
      // because Alpine rethrows the resulting SyntaxError asynchronously, so it
      // would otherwise surface as a bare uncaught error with nothing pointing
      // at the directive that caused it.
      const canWriteExpanded = isAssignable(expression);
      if (!canWriteExpanded) {
        console.error(`${original}: the expression "${expression}" cannot be assigned to, so the expanded state cannot be written back. Use a property such as "panelOpen".`, el);
      }

      // The expression follows the state, which the header's button changes.
      // It is written only once the state has moved away from the value last read.
      // Compared with the expression itself, a value the page had just set would be written back to what it was.
      effect(() => {
        const expanded = el._h_expPanelItem.expanded;
        if (canWriteExpanded && expanded !== bound) {
          evaluate(`${expression} = ${expanded}`);
        }
      });
    }

    // The item is as tall as its state says, whichever of the page and the header's button set it.
    // The header's button and the content read the same state, so the three never disagree.
    effect(() => {
      setExpanded(el._h_expPanelItem.expanded);
    });
  });

  Alpine.directive('h-exp-panel-trigger', (el, { original, expression }, { effect, evaluateLater, Alpine, cleanup }) => {
    if (el.tagName.length !== 2 && !el.tagName.startsWith('H')) {
      throw new Error(`${original} must be a header element`);
    }

    const expPanelItem = findAncestorState(Alpine, el, '_h_expPanelItem');

    if (!expPanelItem) {
      throw new Error(`${original} must have an exp-panel-item parent element`);
    }

    // A text bound on the header would replace the button. The title written inside is read once, so a bound title is the expression.
    rejectContentDirectives(Alpine, el, original, 'give the title as its expression');

    el.classList.add(
      'bg-object-header',
      'border-b',
      '[[data-slot=exp-panel-item]:last-child>&]:not-has-[button[aria-expanded=true]]:group-has-[button[aria-expanded=true]]/exp:border-b-0',
      'flex',
      'h-12',
      'min-h-12',
      'px-4',
      'text-object-header-foreground',
      '[[data-floating=true]_&]:border',
      '[[data-floating=true]_&]:border-b!',
      '[[data-floating=true]_&]:rounded-lg',
      '[[data-floating=true]_&]:shadow-xs',
      '[[data-size=md]_&]:h-10',
      '[[data-size=md]_&]:min-h-10',
      '[[data-size=md]_&]:px-3',
      '[[data-size=sm]_&]:h-8',
      '[[data-size=sm]_&]:min-h-8',
      '[[data-size=sm]_&]:px-2.5',
      '[[data-variant=transparent]_&]:bg-transparent',
      '[[data-variant=transparent]_&]:text-foreground'
    );
    el.setAttribute('tabIndex', '-1');
    el.setAttribute('data-slot', 'exp-panel-header');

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
    button.setAttribute('data-slot', 'exp-panel-trigger');
    button.classList.add(
      'cursor-pointer',
      'focus-ring',
      'flex',
      'flex-1',
      'items-center',
      'justify-between',
      'gap-4',
      'text-left',
      'text-sm',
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

    button.setAttribute('id', expPanelItem._h_expPanelItem.id);
    effect(() => button.setAttribute('aria-controls', expPanelItem._h_expPanelItem.controls));

    // The content hands focus to this button when its panel collapses around the focused element.
    expPanelItem._h_expPanelItem.trigger = button;

    // The state can hold whatever the bound expression gives, such as a count, and the attribute takes `true` or `false` only.
    const setAttributes = () => {
      button.setAttribute('aria-expanded', !!expPanelItem._h_expPanelItem.expanded);
    };

    const handler = () => {
      expPanelItem._h_expPanelItem.expanded = !expPanelItem._h_expPanelItem.expanded;
      setAttributes();
    };
    // In an effect, so an item that the page expands or collapses through its expression is announced too.
    effect(setAttributes);

    el.addEventListener('click', handler);

    cleanup(() => {
      el.removeEventListener('click', handler);
      // An `x-if` swap can mount the new header first, so only this button is cleared.
      if (expPanelItem._h_expPanelItem.trigger === button) expPanelItem._h_expPanelItem.trigger = undefined;
    });
  });

  Alpine.directive('h-exp-panel-content', (el, _, { cleanup, effect, Alpine }) => {
    el.classList.add('flex-1', 'overflow-scroll');
    el.setAttribute('data-slot', 'exp-panel-content');

    // The focus ring of a content that scrolls.
    // The item around the content clips whatever is drawn outside it, so the ring runs along the inside edge.
    el.classList.add('outline-ring/50', '-outline-offset-[--spacing(0.75)]', 'focus-visible:outline-[--spacing(0.75)]');

    const parent = findAncestorState(Alpine, el, '_h_expPanelItem');
    if (parent) {
      cleanup(followId(el, parent._h_expPanelItem.controls, (id) => (parent._h_expPanelItem.controls = id)));
      if (!el.hasAttribute('role')) el.setAttribute('role', 'region');
      el.setAttribute('aria-labelledby', parent._h_expPanelItem.id);

      // A collapsed panel clips its content away but still renders it.
      // `inert` keeps `Tab` and assistive technology out of content that cannot be seen.
      effect(() => {
        const { expanded, trigger } = parent._h_expPanelItem;
        // Focus left in content that goes inert would drop to the page, so it moves to the panel's button first.
        // Engines differ in when they take focus from an element that goes inert, so both happen here, in this order.
        if (!expanded && el.contains(activeElement())) trigger?.focus();
        el.toggleAttribute('inert', !expanded);
      });
    }

    // The content is a tab stop only while its panel is expanded and it can scroll.
    // A collapsed content has no height and still holds everything, so by its sizes alone it would always count as scrolling.
    cleanup(followScrollTabStop(el, { when: () => !parent || !!parent._h_expPanelItem.expanded }));
  });
}
