import { findAncestorState } from '../common/ancestor';
import { isAssignable } from '../common/assignable';
import { syncScrollTabStop } from '../common/scroll-tab-stop';

// A line is a flex row.
// The gutter cell comes first, then the content wrapper, which holds the text as one item, however many elements a highlighter puts inside it.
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
// The line number color is too faint on a tint, so on a line with a variant the number and the marker take the content's text color.
const NUMBER_CLASSES = [
  'relative',
  'shrink-0',
  'box-content',
  'bg-inherit',
  'ps-4',
  '[[data-slot=code-block][data-size=sm]_&]:ps-3',
  'text-end',
  'text-code-block-line-number',
  '[[data-variant]>&]:text-inherit',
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
  "[[data-variant=added]>&]:after:content-['+']",
  "[[data-variant=removed]>&]:after:content-['-']",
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
  // An empty line ends with a newline, so a copied selection keeps blank lines.
  // So does a line that holds an element, since the element's text may be bound and empty, now or later.
  // The newline adds no row, because a line break at the end of a block starts no new line.
  if (!content.hasChildNodes() || (content.childElementCount > 0 && !content.textContent.endsWith('\n'))) content.append('\n');
}

// Marked lines usually sit on their own source lines, and a highlighter separates the lines it hands over with newlines.
// Those newlines would become blank rows, so they are dropped when every element in the code is a line or a template of lines.
function dropLineGaps(code, lineAttribute) {
  if (code.children.length === 0 || ![...code.children].every((child) => child.tagName === 'TEMPLATE' || child.hasAttribute(lineAttribute))) return;
  for (const node of [...code.childNodes]) {
    if (node.nodeType === Node.TEXT_NODE && node.textContent.trim() === '') node.remove();
  }
}

// The lines are read from the code's subtree, here and for the gutter width, and are not registered by `x-h-code-block-line`.
// A line split from plain text is created by the content and carries no directive.
// The copied text also needs the lines in document order, which a list of registered lines loses when `x-for` inserts or reorders them.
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
    // Right-to-left is not supported yet, so the code block keeps its left-to-right layout on such a page.
    el.setAttribute('dir', 'ltr');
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
      'bg-object-header',
      '[--badge-ring:var(--object-header)]',
      '[--fade-color:var(--object-header)]',
      'text-object-header-foreground',
      'rounded-t-[inherit]',
      'pl-4',
      'pr-2',
      'py-1',
      'box-content',
      'min-h-6.5',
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
      'bg-object-header',
      '[--badge-ring:var(--object-header)]',
      '[--fade-color:var(--object-header)]',
      'text-object-header-foreground',
      'rounded-b-[inherit]',
      'px-2',
      'py-1',
      'box-content',
      'min-h-6.5'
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
    // Code reads left to right in every language, so this must stay even when right-to-left support is added.
    el.setAttribute('dir', 'ltr');

    // The number of the first line, which can be 0.
    // A value that is not a whole number is reported, and the lines are then numbered from 1.
    const startValue = el.getAttribute('data-start-line');
    let start = 1;
    if (startValue !== null && startValue.trim() !== '') {
      if (Number.isInteger(Number(startValue))) start = Number(startValue);
      else console.warn(`${original}: data-start-line is not a whole number - ${startValue}`);
    }

    const lineAttribute = Alpine.prefixed('h-code-block-line');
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

      dropLineGaps(code, lineAttribute);

      // Plain text gets one line element per line when the block is numbered.
      // A highlighter's markup, or lines the user marked, stay as they are.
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
    // Lines can also arrive after the block initialized, as the output of a highlighter that finished later does, with newlines between them.
    const mutationObserver = new MutationObserver(() => {
      dropLineGaps(code, lineAttribute);
      fitGutter();
    });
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
      // An `x-if` swap can mount the new content first, so only this content is cleared.
      if (root._h_code_block.content === el) root._h_code_block.content = null;
    });
  });

  Alpine.directive('h-code-block-line', (el, { original }, { Alpine }) => {
    // Text or HTML bound on the line replaces everything inside it, the gutter cell with the number and the marker included.
    for (const name of ['text', 'html']) {
      if (el.hasAttribute(Alpine.prefixed(name))) {
        throw new Error(`${original} cannot be used on an element with ${Alpine.prefixed('text')} or ${Alpine.prefixed('html')}. Bind the text on an element inside the line.`);
      }
    }
    Alpine.mutateDom(() => setupLine(el));
  });

  Alpine.directive('h-code-block-copy', (el, { original, expression }, { evaluateLater, cleanup, Alpine }) => {
    const root = findAncestorState(Alpine, el, '_h_code_block');
    if (!root) {
      throw new Error(`${original} must be inside an ${Alpine.prefixed('h-code-block')} element`);
    }

    const canWrite = expression !== '' && isAssignable(expression);
    if (expression !== '' && !canWrite) {
      console.error(`${original}: the expression "${expression}" cannot be assigned to, so the copied state cannot be written back. Use a property such as "copied".`, el);
    }
    // The setter keeps the scope it was created in, so it can still write after the button left the page.
    const assign = canWrite ? evaluateLater(`${expression} = __h_code_block_copied`) : null;
    const write = (copied) => {
      if (assign) assign(() => {}, { scope: { __h_code_block_copied: copied } });
    };

    if (el.tagName === 'BUTTON') el.setAttribute('type', 'button');

    const live = document.createElement('span');
    live.classList.add('sr-only');
    live.setAttribute('aria-live', 'polite');
    live.setAttribute('data-slot', 'code-block-copy-status');
    el.after(live);

    let timer;
    let removed = false;
    const reset = () => {
      el.removeAttribute('data-copied');
      live.textContent = '';
      write(false);
    };
    const copied = () => {
      // A copy that finishes after the button was removed is not reported.
      if (removed) return;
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

    // The timer of a copy that is still reported is left running.
    // A page may swap the button for a label while the state is true, and without the reset the state would never return and bring the button back.
    cleanup(() => {
      removed = true;
      el.removeEventListener('click', onClick);
      live.remove();
    });
  });
}
