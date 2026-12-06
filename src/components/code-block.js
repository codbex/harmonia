import { findAncestorState } from '../common/ancestor';
import { isAssignable } from '../common/assignable';
import { syncScrollTabStop } from '../common/scroll-tab-stop';

// A line is a flex row.
// The gutter cell comes first, then the content wrapper, which holds the text as one item regardless of many elements a highlighter puts inside it.
// Every line paints the content's opaque surface, or an opaque tint, so the gutter cell can inherit the exact color it has to cover while the text scrolls under it.
// An ins or del element can be a line, hence no-underline.
const LINE_CLASSES = [
  'flex',
  'min-h-lh',
  '-mx-4',
  '[[data-slot=code-block][data-size=sm]_&]:-mx-3',
  '[[data-line-numbers=true]_&]:[counter-increment:line]',
  'no-underline',
  'bg-code-block',
  'data-[variant=highlighted]:bg-code-block-highlight',
  'data-[variant=added]:bg-code-block-added',
  'data-[variant=removed]:bg-code-block-removed',
];

// The gutter cell always exists.
// It carries the line's start padding and the diff marker, and in a numbered block it sticks to the scrollport edge and shows the counter.
// The number is generated content inside an aria-hidden element, so a screen reader never meets it and a selection or textContent never contains it,
// and the CSS counter numbers the lines from data-start-line with no script.
// Its width reserves one ch per digit of the last line's number.
const NUMBER_CLASSES = [
  'relative',
  'shrink-0',
  'box-content',
  'bg-inherit',
  'ps-4',
  '[[data-slot=code-block][data-size=sm]_&]:ps-3',
  'text-end',
  'text-code-block-line-number',
  'select-none',
  '[[data-line-numbers=true]_&]:sticky',
  '[[data-line-numbers=true]_&]:start-0',
  '[[data-line-numbers=true]_&]:pe-3',
  '[[data-line-numbers=true]_&]:min-w-[calc(var(--code-block-digits,1)*1ch)]',
  '[[data-line-numbers=true]_&]:before:content-[counter(line)]',
  'after:absolute',
  'after:top-0',
  'after:start-1',
  'after:select-none',
  'after:text-code-block-line-number',
  "[[data-variant=added]>&]:after:content-['+']",
  "[[data-variant=removed]>&]:after:content-['-']",
  '[[data-variant=removed]>&]:after:text-negative',
];

function setupLine(el, text) {
  el.classList.add(...LINE_CLASSES);
  el.setAttribute('data-slot', 'code-block-line');

  const number = document.createElement('span');
  number.classList.add(...NUMBER_CLASSES);
  number.setAttribute('aria-hidden', 'true');
  number.setAttribute('data-slot', 'code-block-line-number');

  const content = document.createElement('span');
  content.classList.add('flex-1', 'min-w-0', 'pe-4', '[[data-slot=code-block][data-size=sm]_&]:pe-3');
  content.setAttribute('data-slot', 'code-block-line-content');

  el.append(number, content);
  if (text === undefined) {
    while (el.firstChild !== number) content.appendChild(el.firstChild);
  } else {
    content.textContent = text;
  }
  // An empty line holds a newline so a copied selection keeps blank lines.
  // A line that holds an element is left alone.
  // Its text may be bound and not rendered yet.
  if (!content.hasChildNodes()) content.textContent = '\n';
}

function getText(pre) {
  if (!pre) return null;
  const code = [...pre.children].find((child) => child.tagName === 'CODE') || pre;
  const lines = code.querySelectorAll('[data-slot=code-block-line]');
  if (lines.length === 0) return code.textContent;
  return Array.from(lines, (line) => line.textContent.replace(/\n$/, '')).join('\n');
}

export default function (Alpine) {
  Alpine.directive('h-code-block', (el) => {
    el.classList.add(
      'relative',
      'flex',
      'w-full',
      'min-w-0',
      'flex-col',
      'rounded-lg',
      'border',
      'text-sm',
      'text-foreground',
      'data-[size=sm]:text-xs',
      'data-[variant=negative]:border-negative',
      // The content clips at the block's edge, so the focus ring is drawn on the block.
      'has-[>[data-slot=code-block-content]:focus-visible]:border-ring',
      'has-[>[data-slot=code-block-content]:focus-visible]:ring-ring/50',
      'has-[>[data-slot=code-block-content]:focus-visible]:ring-[calc(var(--spacing)*0.75)]'
    );
    el.setAttribute('data-slot', 'code-block');
    el._h_code_block = { content: null };
  });

  Alpine.directive('h-code-block-header', (el) => {
    el.classList.add(
      'flex',
      'min-w-0',
      'shrink-0',
      'items-center',
      'gap-1.5',
      'border-b',
      'svg-defaults',
      '[[data-slot=code-block][data-variant=negative]>&]:border-negative',
      // The default toolbar's colors. The block does not clip, so the header rounds its own corners.
      'bg-object-header',
      '[--badge-ring:var(--object-header)]',
      '[--fade-color:var(--object-header)]',
      'text-object-header-foreground',
      'rounded-t-[inherit]',
      'pl-4',
      'pr-2',
      'py-1',
      'min-h-8.5',
      '[[data-size=sm]>&]:pl-3',
      '*:has-[>[data-slot=code-block-title]]:min-w-0'
    );
    el.setAttribute('data-slot', 'code-block-header');
  });

  Alpine.directive('h-code-block-title', (el) => {
    el.classList.add('min-w-0', 'truncate', 'font-sans', 'text-sm', 'font-medium', '[[data-slot=code-block][data-size=sm]_&]:text-xs');
    el.setAttribute('data-slot', 'code-block-title');
  });

  Alpine.directive('h-code-block-actions', (el) => {
    el.classList.add(
      'flex',
      'flex-1',
      'justify-end',
      'shrink-0',
      'items-center',
      'gap-1',
      // Without a header the actions float over the top end corner and show on hover, on focus and on touch screens.
      // Opacity keeps the buttons in the tab order and in the accessibility tree.
      '[[data-slot=code-block]>&]:absolute',
      '[[data-slot=code-block]>&]:z-10',
      '[[data-slot=code-block]>&]:m-0',
      '[[data-slot=code-block]>&]:top-3',
      '[[data-slot=code-block]>&]:end-3',
      '[[data-slot=code-block][data-size=sm]>&]:top-2',
      '[[data-slot=code-block][data-size=sm]>&]:end-2',
      '[[data-slot=code-block]>&]:opacity-0',
      '[[data-slot=code-block]>&]:transition-opacity',
      'motion-reduce:transition-none',
      '[[data-slot=code-block]:hover>&]:opacity-100',
      '[[data-slot=code-block]:focus-within>&]:opacity-100',
      '[[data-slot=code-block]>&]:pointer-coarse:opacity-100'
    );
    el.setAttribute('data-slot', 'code-block-actions');
  });

  Alpine.directive('h-code-block-footer', (el) => {
    el.classList.add(
      'flex',
      'min-w-0',
      'shrink-0',
      'items-center',
      'gap-1.5',
      'border-t',
      '[[data-slot=code-block][data-variant=negative]>&]:border-negative',
      // The default toolbar's colors. The block does not clip, so the footer rounds its own corners.
      'bg-object-header',
      '[--badge-ring:var(--object-header)]',
      '[--fade-color:var(--object-header)]',
      'text-object-header-foreground',
      'rounded-b-[inherit]',
      'px-2',
      'py-1',
      'min-h-8.5',
      '[[data-size=sm]>&]:px-2'
    );
    el.setAttribute('data-slot', 'code-block-footer');
  });

  Alpine.directive('h-code-block-content', (el, { original }, { cleanup, Alpine }) => {
    if (el.tagName !== 'PRE') {
      throw new Error(`${original} must be a pre element`);
    }
    const root = findAncestorState(Alpine, el, '_h_code_block');
    if (!root) {
      throw new Error(`${original} must be inside an ${Alpine.prefixed('h-code-block')} element`);
    }

    el.classList.add(
      'min-h-0',
      'min-w-0',
      'overflow-auto',
      'text-left',
      'font-mono',
      'outline-none',
      'bg-code-block',
      'text-code-block-foreground',
      '[[data-slot=code-block][data-variant=negative]>&]:text-negative',
      'rounded-[inherit]',
      '[[data-slot=code-block-header]~&]:rounded-t-none',
      'has-[~[data-slot=code-block-footer]]:rounded-b-none',
      'py-4',
      'leading-relaxed',
      'data-[wrap=true]:whitespace-pre-wrap',
      'data-[wrap=true]:wrap-break-word',
      '[[data-slot=code-block-header]~&]:pt-2',
      'has-[~[data-slot=code-block-footer]]:pb-2',
      '[[data-size=sm]>&]:py-3',
      '[[data-size=sm]>[data-slot=code-block-header]~&]:pt-1.5',
      '[[data-size=sm]>&:has(~[data-slot=code-block-footer])]:pb-1.5'
    );
    el.setAttribute('data-slot', 'code-block-content');
    el.setAttribute('dir', 'ltr');

    const start = parseInt(el.getAttribute('data-start-line'), 10) || 1;

    let code;
    Alpine.mutateDom(() => {
      code = [...el.children].find((child) => child.tagName === 'CODE');
      if (!code) {
        code = document.createElement('code');
        code.append(...el.childNodes);
        el.appendChild(code);
      }
      code.classList.add('block', 'min-h-lh', 'min-w-max', 'px-4', '[[data-slot=code-block][data-size=sm]_&]:px-3', '[[data-wrap=true]>&]:min-w-0');
      code.setAttribute('data-slot', 'code-block-code');
      // The counter and the gutter width below are inline styles of the code, not of the pre element.
      // A bound string style on the pre replaces its whole style attribute.
      code.style.setProperty('counter-reset', `line ${start - 1}`);

      // Hand-written lines usually sit on their own source lines.
      // The newlines between them would become blank lines, so they are dropped when every element in the code is a line or a template of lines.
      const lineAttribute = Alpine.prefixed('h-code-block-line');
      if (code.children.length > 0 && [...code.children].every((child) => child.tagName === 'TEMPLATE' || child.hasAttribute(lineAttribute))) {
        for (const node of [...code.childNodes]) {
          if (node.nodeType === Node.TEXT_NODE && node.textContent.trim() === '') node.remove();
        }
      }

      // Plain text gets one line element per line when the block is numbered.
      // A highlighter's markup, or lines the author marked, stay as they are.
      if (el.getAttribute('data-line-numbers') === 'true' && code.children.length === 0 && code.textContent !== '') {
        const lines = code.textContent.replace(/\n$/, '').split('\n');
        code.textContent = '';
        for (const text of lines) {
          const line = document.createElement('span');
          setupLine(line, text);
          code.appendChild(line);
        }
      }
    });

    root._h_code_block.content = el;

    // The gutter fits the widest number.
    // The gutter cell reserves as many ch as the last line's number has digits.
    // Marked lines come and go with x-for, so the count follows the code's subtree.
    const fitGutter = () => {
      const count = code.querySelectorAll('[data-slot=code-block-line]').length;
      code.style.setProperty('--code-block-digits', String(start + count - 1).length);
    };
    fitGutter();
    const mutationObserver = new MutationObserver(fitGutter);
    mutationObserver.observe(code, { childList: true, subtree: true });

    // The block is a tab stop only while it can scroll.
    // The pre's box follows the block and the code's box follows the text and the wrap setting, so both are watched.
    syncScrollTabStop(el);
    const resizeObserver = new ResizeObserver(() => syncScrollTabStop(el));
    resizeObserver.observe(el);
    resizeObserver.observe(code);

    cleanup(() => {
      mutationObserver.disconnect();
      resizeObserver.disconnect();
    });
  });

  Alpine.directive('h-code-block-line', (el, _bindings, { Alpine }) => {
    Alpine.mutateDom(() => setupLine(el));
  });

  Alpine.directive('h-code-block-copy', (el, { original, expression }, { evaluate, cleanup, Alpine }) => {
    const root = findAncestorState(Alpine, el, '_h_code_block');
    if (!root) {
      throw new Error(`${original} must be inside an ${Alpine.prefixed('h-code-block')} element`);
    }

    const canWrite = expression !== '' && isAssignable(expression);
    if (expression !== '' && !canWrite) {
      console.error(`${original}: the expression "${expression}" cannot be assigned to, so the copied state cannot be written back. Use a property such as "copied".`, el);
    }
    const write = (copied) => {
      if (canWrite) evaluate(`${expression} = ${copied}`);
    };

    if (el.tagName === 'BUTTON') el.setAttribute('type', 'button');

    const live = document.createElement('span');
    live.classList.add('sr-only');
    live.setAttribute('aria-live', 'polite');
    el.after(live);

    let timer;
    const reset = () => {
      el.removeAttribute('data-copied');
      live.textContent = '';
      write(false);
    };
    const copied = () => {
      clearTimeout(timer);
      el.setAttribute('data-copied', 'true');
      live.textContent = el.getAttribute('data-copied-label') || 'Copied';
      write(true);
      timer = setTimeout(reset, 2000);
    };
    const onClick = () => {
      const text = getText(root._h_code_block.content);
      if (text === null || !navigator.clipboard) return;
      navigator.clipboard
        .writeText(text)
        .then(copied)
        .catch(() => {});
    };
    el.addEventListener('click', onClick);

    cleanup(() => {
      el.removeEventListener('click', onClick);
      clearTimeout(timer);
      live.remove();
    });
  });
}
