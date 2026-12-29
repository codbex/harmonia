// What HTML does not allow inside a link or a button.
const CONTROLS = 'a[href], button, input:not([type="hidden"]), select, textarea';

// A header or a content written on a link or a button is a control.
// It shows the pointer, a hover color, a pressed color and a focus ring.
// It adds no border and no space of its own, since the lines around it are the page's to draw.
function makeControl(el, original) {
  if (el.tagName !== 'A' && el.tagName !== 'BUTTON') return;
  if (el.querySelector(CONTROLS)) {
    throw new Error(`${original} on a link or a button cannot contain a button, a link or a form control`);
  }
  if (el.tagName === 'BUTTON') el.setAttribute('type', 'button');
  el.classList.add(
    'cursor-pointer',
    'text-start',
    'transition-colors',
    'duration-100',
    'motion-reduce:transition-none',
    'hover:bg-secondary-hover',
    'hover:text-secondary-foreground',
    'hover:[--badge-ring:var(--secondary-hover)]',
    'hover:[--fade-color:var(--secondary-hover)]',
    'hover:[--table-surface:var(--secondary-hover)]',
    'active:bg-secondary-active',
    'active:text-secondary-foreground',
    'active:[--badge-ring:var(--secondary-active)]',
    'active:[--fade-color:var(--secondary-active)]',
    'active:[--table-surface:var(--secondary-active)]',
    'aria-pressed:bg-secondary-active',
    'aria-pressed:text-secondary-foreground',
    'aria-pressed:[--badge-ring:var(--secondary-active)]',
    'aria-pressed:[--fade-color:var(--secondary-active)]',
    'aria-pressed:[--table-surface:var(--secondary-active)]',
    'aria-current:bg-secondary-active',
    'aria-current:text-secondary-foreground',
    'aria-current:[--badge-ring:var(--secondary-active)]',
    'aria-current:[--fade-color:var(--secondary-active)]',
    'aria-current:[--table-surface:var(--secondary-active)]',
    'group/card-control',
    'outline-ring/50',
    '-outline-offset-[--spacing(0.75)]',
    'focus-visible:outline-[--spacing(0.75)]',
    'first-rendered:rounded-t-[inherit]',
    'last-rendered:rounded-b-[inherit]',
    'disabled:pointer-events-none',
    'disabled:opacity-disabled',
    'aria-disabled:pointer-events-none',
    'aria-disabled:opacity-disabled'
  );
}

export default function (Alpine) {
  Alpine.directive('h-card', (el) => {
    el.classList.add('bg-card', '[--badge-ring:var(--card)]', '[--fade-color:var(--card)]', '[--table-surface:var(--card)]', 'text-card-foreground', 'vbox', 'rounded-xl', 'border', 'shadow-sm');
    el.setAttribute('data-slot', 'card');
  });

  Alpine.directive('h-card-header', (el, { original }) => {
    makeControl(el, original);
    el.classList.add('grid', 'auto-rows-min', 'items-start', 'gap-2', 'px-6', 'pt-6', 'last-rendered:pb-6', 'grid-cols-[minmax(0,1fr)]', '[.border-b]:pb-4', '[[data-slot=card][data-type=object]_&]:pb-4');
    el.setAttribute('data-slot', 'card-header');
  });

  Alpine.directive('h-card-title', (el) => {
    el.classList.add('leading-none', 'font-semibold');
    el.setAttribute('data-slot', 'card-title');
  });

  Alpine.directive('h-card-description', (el) => {
    // Muted text is too faint on the hover and the pressed color of a clickable part, so there it takes the color of the title.
    el.classList.add(
      'text-muted-foreground',
      'text-sm',
      'group-hover/card-control:text-secondary-foreground',
      'group-active/card-control:text-secondary-foreground',
      'group-aria-pressed/card-control:text-secondary-foreground',
      'group-aria-current/card-control:text-secondary-foreground'
    );
    el.setAttribute('data-slot', 'card-description');
  });

  Alpine.directive('h-card-action', (el) => {
    el.classList.add('col-start-2', 'row-span-2', 'row-start-1', 'self-start', 'justify-self-end');
    el.setAttribute('data-slot', 'card-action');
  });

  Alpine.directive('h-card-content', (el, { modifiers, original }) => {
    makeControl(el, original);
    el.setAttribute('data-slot', 'card-content');
    el.classList.add('min-h-0', 'first-rendered:rounded-t-[inherit]', 'last-rendered:rounded-b-[inherit]');
    if (!modifiers.includes('flush')) {
      el.classList.add('px-6', 'py-4', 'first-rendered:pt-6', 'last-rendered:pb-6');
    }
  });

  Alpine.directive('h-card-footer', (el) => {
    // The 16 between a header and the content is paid by the content, so a
    // footer only pays it where there is no content to do so. An x-if template
    // between the two is a sibling that renders nothing, so the header cannot be
    // matched with '+'. Asking for "a header before me and no content before me"
    // instead picks the same set given the slot order, and no template defeats it.
    // A header or a content hidden with `x-show` or the `hidden` attribute is not rendered either.
    // Asking for rendered ones takes more than a class name can say briefly, so that rule lives in src/styles/card.css.
    el.classList.add('flex', 'items-center', 'px-6', 'pb-6', 'first-rendered:pt-6', '[.border-t]:py-3', '[[data-slot=card][data-type=object]_&]:py-3');
    el.setAttribute('data-slot', 'card-footer');
  });
}
