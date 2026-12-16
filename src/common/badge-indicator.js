const BASE = [
  'absolute',
  'inline-flex',
  'items-center',
  'justify-center',
  'rounded-full',
  'py-0.5',
  'px-1',
  'font-bold',
  'leading-none',
  'shadow-[0_0_0_0.125rem_var(--badge-ring,var(--background))]',
  'data-[dot=true]:p-0',
  'data-[ping=true]:before:absolute',
  'data-[ping=true]:before:inline-flex',
  'data-[ping=true]:before:w-full',
  'data-[ping=true]:before:h-full',
  'data-[ping=true]:before:rounded-full',
  'data-[ping=true]:before:opacity-75',
  'data-[ping=true]:before:animate-ping',
];

const VARIANTS = {
  primary: ['bg-primary', 'text-primary-foreground', 'data-[ping=true]:before:bg-primary'],
  positive: ['bg-positive', 'text-positive-foreground', 'data-[ping=true]:before:bg-positive'],
  negative: ['bg-negative', 'text-negative-foreground', 'data-[ping=true]:before:bg-negative'],
  warning: ['bg-warning', 'text-warning-foreground', 'data-[ping=true]:before:bg-warning'],
  information: ['bg-information', 'text-information-foreground', 'data-[ping=true]:before:bg-information'],
};

const POSITIONS = {
  'top-right': ['-end-0.75', '-top-0.75', '[.rounded-full>&]:-end-0.25', '[.rounded-full>&]:-top-0.25'],
  'top-left': ['-start-0.75', '-top-0.75', '[.rounded-full>&]:-start-0.25', '[.rounded-full>&]:-top-0.25'],
  'bottom-left': ['-start-0.75', '-bottom-0.75', '[.rounded-full>&]:-start-0.25', '[.rounded-full>&]:-bottom-0.25'],
  'bottom-right': ['-end-0.75', '-bottom-0.75', '[.rounded-full>&]:-end-0.25', '[.rounded-full>&]:-bottom-0.25'],
};

const SIZES = {
  default: { regular: ['h-4', 'min-w-4', 'text-xs'], dot: ['h-3', 'min-w-3'] },
  sm: { regular: ['h-3', 'min-w-3', 'text-2xs'], dot: ['h-2.5', 'min-w-2.5'] },
};

// Styles `el` as a badge indicator, by its `data-variant`, `data-position`, `data-size` and `data-dot`.
// Returns the function that reads those attributes again, for an element on which they can change.
export function applyBadgeIndicator(el) {
  el.classList.add(...BASE);
  el.setAttribute('data-slot', 'badge-indicator');

  function setVariant(variant) {
    for (const [_, value] of Object.entries(VARIANTS)) {
      el.classList.remove(...value);
    }
    if (Object.prototype.hasOwnProperty.call(VARIANTS, variant)) el.classList.add(...VARIANTS[variant]);
  }

  function setPosition(position) {
    for (const [_, value] of Object.entries(POSITIONS)) {
      el.classList.remove(...value);
    }
    el.classList.add(...(POSITIONS[position] ?? POSITIONS['top-right']));
  }

  function setSize() {
    el.classList.remove('h-4', 'min-w-4', 'h-3', 'min-w-3', 'h-2.5', 'min-w-2.5', 'text-xs', 'text-2xs');
    const size = SIZES[el.getAttribute('data-size')] ?? SIZES.default;
    el.classList.add(...(el.getAttribute('data-dot') === 'true' ? size.dot : size.regular));
  }

  function sync() {
    setVariant(el.getAttribute('data-variant') ?? 'primary');
    setPosition(el.getAttribute('data-position') ?? 'top-right');
    setSize();
  }

  sync();
  return sync;
}
