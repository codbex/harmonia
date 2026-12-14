import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import codeBlockPlugin from '../../src/components/code-block.js';
import { mountDirective } from '../test-utils.js';

const DIRECTIVES = ['h-code-block', 'h-code-block-header', 'h-code-block-title', 'h-code-block-actions', 'h-code-block-footer', 'h-code-block-content', 'h-code-block-line', 'h-code-block-copy'];

let observers;
let OriginalResizeObserver;

beforeEach(() => {
  observers = [];
  OriginalResizeObserver = global.ResizeObserver;
  global.ResizeObserver = class {
    constructor(cb) {
      this.cb = cb;
      this.observe = vi.fn();
      this.disconnect = vi.fn();
      observers.push(this);
    }
  };
});

afterEach(() => {
  global.ResizeObserver = OriginalResizeObserver;
  document.body.innerHTML = '';
});

function createRoot() {
  const root = document.createElement('div');
  root._h_code_block = { content: null };
  document.body.appendChild(root);
  return root;
}

function createPre(root, text) {
  const pre = document.createElement('pre');
  if (text !== undefined) {
    const code = document.createElement('code');
    code.textContent = text;
    pre.appendChild(code);
  }
  root.appendChild(pre);
  return pre;
}

function createLine(text, parent = document.body) {
  const line = document.createElement('span');
  line.textContent = text;
  parent.appendChild(line);
  mountDirective(codeBlockPlugin, 'h-code-block-line', line);
  return line;
}

// MutationObserver callbacks are microtasks, so a change driven by one shows up after a task.
const flushObserver = () => new Promise((resolve) => setTimeout(resolve, 0));

function setScroll(el, scrollWidth, clientWidth) {
  Object.defineProperty(el, 'scrollWidth', { value: scrollWidth, configurable: true });
  Object.defineProperty(el, 'clientWidth', { value: clientWidth, configurable: true });
  Object.defineProperty(el, 'scrollHeight', { value: 0, configurable: true });
  Object.defineProperty(el, 'clientHeight', { value: 0, configurable: true });
}

describe('h-code-block', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('registers all code block directives', () => {
    const { alpine } = mountDirective(codeBlockPlugin, 'h-code-block', el);
    for (const name of DIRECTIVES) {
      expect(alpine._directives[name]).toBeDefined();
    }
  });

  it('sets data-slot="code-block"', () => {
    mountDirective(codeBlockPlugin, 'h-code-block', el);
    expect(el.getAttribute('data-slot')).toBe('code-block');
  });

  it('holds the state the content registers on', () => {
    mountDirective(codeBlockPlugin, 'h-code-block', el);
    expect(el._h_code_block).toEqual({ content: null });
  });

  it('lays out left to right even on a right-to-left page', () => {
    el.setAttribute('dir', 'rtl');
    mountDirective(codeBlockPlugin, 'h-code-block', el);
    expect(el.getAttribute('dir')).toBe('ltr');
  });

  it('adds the size, variant and focus ring classes and leaves the surfaces to its parts', () => {
    mountDirective(codeBlockPlugin, 'h-code-block', el);
    expect(el.classList.contains('relative')).toBe(true);
    expect(el.classList.contains('border')).toBe(true);
    expect(el.classList.contains('border-input')).toBe(false);
    expect(el.classList.contains('bg-input-inner')).toBe(false);
    expect(el.classList.contains('data-[size=sm]:text-xs')).toBe(true);
    expect(el.classList.contains('data-[variant=negative]:border-negative')).toBe(true);
    expect(el.classList.contains('data-[variant=negative]:border-negative/30')).toBe(false);
    expect(el.classList.contains('data-[variant=negative]:text-negative')).toBe(false);
    expect(el.classList.contains('has-[>[data-slot=code-block-content]:focus-visible]:border-ring')).toBe(true);
  });

  // A select or a popover opened from the header has to reach past the block.
  it('does not clip its content', () => {
    mountDirective(codeBlockPlugin, 'h-code-block', el);
    expect([...el.classList].some((name) => name.startsWith('overflow-'))).toBe(false);
  });
});

describe('h-code-block-header', () => {
  it('sets data-slot="code-block-header" and the toolbar look', () => {
    const el = document.createElement('div');
    mountDirective(codeBlockPlugin, 'h-code-block-header', el);
    expect(el.getAttribute('data-slot')).toBe('code-block-header');
    expect(el.classList.contains('border-b')).toBe(true);
    expect(el.classList.contains('[[data-slot=code-block][data-variant=negative]>&]:border-negative')).toBe(true);
    expect(el.classList.contains('bg-object-header')).toBe(true);
    expect(el.classList.contains('text-object-header-foreground')).toBe(true);
    expect(el.classList.contains('[--badge-ring:var(--object-header)]')).toBe(true);
    expect(el.classList.contains('[--fade-color:var(--object-header)]')).toBe(true);
    expect(el.classList.contains('rounded-t-[inherit]')).toBe(true);
    expect([...el.classList].some((name) => name.includes('shadow'))).toBe(false);
    // A bar as tall as the buttons it holds, with the title inset further than the actions.
    expect(el.classList.contains('pl-4')).toBe(true);
    expect(el.classList.contains('pr-2')).toBe(true);
    expect(el.classList.contains('py-1')).toBe(true);
    // The minimum is the height of a small button, measured without the padding and the border,
    // so a bar without a button is exactly as tall as one with a button.
    expect(el.classList.contains('box-content')).toBe(true);
    expect(el.classList.contains('min-h-6.5')).toBe(true);
    expect(el.classList.contains('min-h-8.5')).toBe(false);
    expect(el.classList.contains('[[data-size=sm]>&]:pl-3')).toBe(true);
    // An icon anywhere in the header takes the default icon size, not only one inside the title.
    expect(el.classList.contains('svg-defaults')).toBe(true);
  });
});

describe('h-code-block-title', () => {
  it('sets data-slot="code-block-title" and truncates', () => {
    const el = document.createElement('span');
    mountDirective(codeBlockPlugin, 'h-code-block-title', el);
    expect(el.getAttribute('data-slot')).toBe('code-block-title');
    expect(el.classList.contains('truncate')).toBe(true);
    // It takes the header's color, like a toolbar title.
    expect(el.classList.contains('text-foreground')).toBe(false);
    // The header sizes the icons, so the title carries no icon classes of its own.
    expect(el.classList.contains('svg-defaults')).toBe(false);
    expect([...el.classList].some((name) => name.includes('svg'))).toBe(false);
  });
});

describe('h-code-block-actions', () => {
  it('sets data-slot="code-block-actions" and the floating classes', () => {
    const el = document.createElement('div');
    mountDirective(codeBlockPlugin, 'h-code-block-actions', el);
    expect(el.getAttribute('data-slot')).toBe('code-block-actions');
    // In a header the actions take the rest of the row and sit at its end.
    expect(el.classList.contains('flex-1')).toBe(true);
    expect(el.classList.contains('justify-end')).toBe(true);
    expect(el.classList.contains('[[data-slot=code-block]>&]:absolute')).toBe(true);
    expect(el.classList.contains('[[data-slot=code-block]:focus-within>&]:opacity-100')).toBe(true);
    // The actions carry no margin, so the floating ones have none to reset.
    expect([...el.classList].some((name) => name.endsWith(':m-0'))).toBe(false);
  });
});

describe('h-code-block-footer', () => {
  it('sets data-slot="code-block-footer" and the toolbar look', () => {
    const el = document.createElement('div');
    mountDirective(codeBlockPlugin, 'h-code-block-footer', el);
    expect(el.getAttribute('data-slot')).toBe('code-block-footer');
    expect(el.classList.contains('border-t')).toBe(true);
    expect(el.classList.contains('[[data-slot=code-block][data-variant=negative]>&]:border-negative')).toBe(true);
    expect(el.classList.contains('bg-object-header')).toBe(true);
    expect(el.classList.contains('text-object-header-foreground')).toBe(true);
    expect(el.classList.contains('[--badge-ring:var(--object-header)]')).toBe(true);
    expect(el.classList.contains('[--fade-color:var(--object-header)]')).toBe(true);
    expect(el.classList.contains('rounded-b-[inherit]')).toBe(true);
    expect([...el.classList].some((name) => name.includes('shadow'))).toBe(false);
    // The same bar height as the header.
    expect(el.classList.contains('px-2')).toBe(true);
    expect(el.classList.contains('py-1')).toBe(true);
    expect(el.classList.contains('box-content')).toBe(true);
    expect(el.classList.contains('min-h-6.5')).toBe(true);
    expect(el.classList.contains('min-h-8.5')).toBe(false);
    // The small size keeps the same padding, so it has no class of its own.
    expect(el.classList.contains('[[data-size=sm]>&]:px-2')).toBe(false);
  });
});

describe('h-code-block-content', () => {
  let root;

  beforeEach(() => {
    root = createRoot();
  });

  it('throws when it is not a pre element', () => {
    const div = document.createElement('div');
    root.appendChild(div);
    expect(() => mountDirective(codeBlockPlugin, 'h-code-block-content', div, { original: 'x-h-code-block-content' })).toThrow('x-h-code-block-content must be a pre element');
  });

  it('throws outside a code block', () => {
    const pre = document.createElement('pre');
    document.body.appendChild(pre);
    expect(() => mountDirective(codeBlockPlugin, 'h-code-block-content', pre, { original: 'x-h-code-block-content' })).toThrow('x-h-code-block-content must be inside an x-h-code-block element');
  });

  it('sets data-slot="code-block-content", reads left to right and scrolls', () => {
    const pre = createPre(root, 'echo ok');
    mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    expect(pre.getAttribute('data-slot')).toBe('code-block-content');
    expect(pre.getAttribute('dir')).toBe('ltr');
    expect(pre.classList.contains('overflow-auto')).toBe(true);
    expect(pre.classList.contains('font-mono')).toBe(true);
    expect(pre.classList.contains('data-[wrap=true]:whitespace-pre-wrap')).toBe(true);
  });

  it('takes the block radius at the corners no header or footer covers', () => {
    const pre = createPre(root, 'echo ok');
    mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    expect(pre.classList.contains('rounded-[inherit]')).toBe(true);
    expect(pre.classList.contains('[[data-slot=code-block-header]~&]:rounded-t-none')).toBe(true);
    expect(pre.classList.contains('has-[~[data-slot=code-block-footer]]:rounded-b-none')).toBe(true);
  });

  it('paints its surface and text from the code block tokens', () => {
    const pre = createPre(root, 'echo ok');
    mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    expect(pre.classList.contains('bg-code-block')).toBe(true);
    expect(pre.classList.contains('text-code-block-foreground')).toBe(true);
    expect(pre.classList.contains('[[data-slot=code-block][data-variant=negative]>&]:text-negative')).toBe(true);
  });

  it('scopes the line counter to the block and starts it at data-start-line', () => {
    const pre = createPre(root, 'a');
    mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    expect(pre.firstElementChild.style.getPropertyValue('counter-reset')).toBe('line 0');

    const numbered = createPre(root, 'a');
    numbered.setAttribute('data-start-line', '42');
    mountDirective(codeBlockPlugin, 'h-code-block-content', numbered);
    expect(numbered.firstElementChild.style.getPropertyValue('counter-reset')).toBe('line 41');
  });

  it('numbers from 0 when data-start-line is 0', () => {
    const pre = createPre(root, 'a\nb');
    pre.setAttribute('data-line-numbers', 'true');
    pre.setAttribute('data-start-line', '0');
    mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    expect(pre.firstElementChild.style.getPropertyValue('counter-reset')).toBe('line -1');
    expect(pre.firstElementChild.style.getPropertyValue('--code-block-digits')).toBe('1');
  });

  it('reports a data-start-line that is not a whole number and numbers from 1', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const value of ['abc', '4.5']) {
      const pre = createPre(root, 'a');
      pre.setAttribute('data-start-line', value);
      mountDirective(codeBlockPlugin, 'h-code-block-content', pre, { original: 'x-h-code-block-content' });
      expect(pre.firstElementChild.style.getPropertyValue('counter-reset')).toBe('line 0');
      expect(warn).toHaveBeenLastCalledWith(`x-h-code-block-content: data-start-line is not a whole number - ${value}`);
    }
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it('stays silent for an empty or missing data-start-line', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const missing = createPre(root, 'a');
    mountDirective(codeBlockPlugin, 'h-code-block-content', missing);
    const empty = createPre(root, 'a');
    empty.setAttribute('data-start-line', '');
    mountDirective(codeBlockPlugin, 'h-code-block-content', empty);
    expect(empty.firstElementChild.style.getPropertyValue('counter-reset')).toBe('line 0');
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  // A bound string style on the pre replaces its whole style attribute, so the
  // counter and the gutter width are kept on the code element instead.
  it('keeps the counter and the gutter width off the pre, whose style a page may bind', () => {
    const pre = createPre(root, 'a\nb');
    pre.setAttribute('data-line-numbers', 'true');
    pre.setAttribute('data-start-line', '98');
    mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    expect(pre.getAttribute('style')).toBe(null);
    pre.setAttribute('style', 'max-height: 8rem');
    expect(pre.firstElementChild.style.getPropertyValue('counter-reset')).toBe('line 97');
    expect(pre.firstElementChild.style.getPropertyValue('--code-block-digits')).toBe('2');
  });

  it('wraps bare content in a code element, keeping the nodes in order', () => {
    const pre = createPre(root);
    pre.appendChild(document.createTextNode('first\n'));
    const marked = document.createElement('span');
    marked.textContent = 'second';
    pre.appendChild(marked);
    mountDirective(codeBlockPlugin, 'h-code-block-content', pre);

    expect(pre.children.length).toBe(1);
    const code = pre.firstElementChild;
    expect(code.tagName).toBe('CODE');
    expect(code.getAttribute('data-slot')).toBe('code-block-code');
    expect(code.classList.contains('block')).toBe(true);
    expect(code.classList.contains('min-w-max')).toBe(true);
    expect(code.childNodes[0].textContent).toBe('first\n');
    expect(code.childNodes[1]).toBe(marked);
  });

  it('adopts an existing code element', () => {
    const pre = createPre(root, 'echo ok');
    const code = pre.firstElementChild;
    mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    expect(pre.firstElementChild).toBe(code);
    expect(pre.children.length).toBe(1);
    expect(code.getAttribute('data-slot')).toBe('code-block-code');
    expect(code.textContent).toBe('echo ok');
  });

  it('splits plain text into lines when numbered, dropping one trailing newline', () => {
    const pre = createPre(root, 'const a = 1;\n\nconst b = 2;\n');
    pre.setAttribute('data-line-numbers', 'true');
    mountDirective(codeBlockPlugin, 'h-code-block-content', pre);

    const lines = pre.querySelectorAll('[data-slot=code-block-line]');
    expect(lines.length).toBe(3);
    expect(lines[0].querySelector('[data-slot=code-block-line-content]').textContent).toBe('const a = 1;');
    expect(lines[1].querySelector('[data-slot=code-block-line-content]').textContent).toBe('\n');
    expect(lines[2].querySelector('[data-slot=code-block-line-content]').textContent).toBe('const b = 2;');
    for (const line of lines) {
      const number = line.querySelector('[data-slot=code-block-line-number]');
      expect(number.getAttribute('aria-hidden')).toBe('true');
      expect(number.textContent).toBe('');
    }
  });

  it('leaves plain text alone without data-line-numbers', () => {
    const pre = createPre(root, 'const a = 1;\nconst b = 2;');
    mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    const code = pre.firstElementChild;
    expect(code.children.length).toBe(0);
    expect(code.textContent).toBe('const a = 1;\nconst b = 2;');
  });

  it('leaves a highlighter markup alone when numbered', () => {
    const pre = createPre(root);
    const code = document.createElement('code');
    const token = document.createElement('span');
    token.textContent = 'const';
    code.append(token, document.createTextNode(' a = 1;\n'));
    pre.appendChild(code);
    pre.setAttribute('data-line-numbers', 'true');
    mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    expect(code.children.length).toBe(1);
    expect(code.firstElementChild).toBe(token);
    expect(code.textContent).toBe('const a = 1;\n');
  });

  it('drops the whitespace between marked lines so the block gets no blank lines', () => {
    const pre = createPre(root);
    const code = document.createElement('code');
    code.appendChild(document.createTextNode('\n  '));
    const first = document.createElement('span');
    first.setAttribute('x-h-code-block-line', '');
    first.textContent = 'a';
    code.appendChild(first);
    code.appendChild(document.createTextNode('\n  '));
    const second = document.createElement('span');
    second.setAttribute('x-h-code-block-line', '');
    second.textContent = 'b';
    code.appendChild(second);
    code.appendChild(document.createTextNode('\n'));
    pre.appendChild(code);
    mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    expect(code.childNodes.length).toBe(2);
    expect(code.childNodes[0]).toBe(first);
    expect(code.childNodes[1]).toBe(second);
  });

  // A highlighter that finishes after the block initialized hands over lines
  // with a newline between them.
  it('drops the whitespace between lines that arrive after the block initialized', async () => {
    const pre = createPre(root, '');
    pre.setAttribute('data-line-numbers', 'true');
    mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    const code = pre.firstElementChild;

    const first = document.createElement('span');
    first.setAttribute('x-h-code-block-line', '');
    const second = document.createElement('span');
    second.setAttribute('x-h-code-block-line', '');
    code.append(first, document.createTextNode('\n'), second, document.createTextNode('\n'));
    await flushObserver();
    expect([...code.childNodes]).toEqual([first, second]);
  });

  it('keeps the whitespace of text that arrives later beside elements that are not lines', async () => {
    const pre = createPre(root, '');
    mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    const code = pre.firstElementChild;

    const token = document.createElement('span');
    token.textContent = 'const';
    code.append(token, document.createTextNode('\n'));
    await flushObserver();
    expect(code.childNodes.length).toBe(2);
    expect(code.textContent).toBe('const\n');
  });

  it('registers itself on the block', () => {
    const pre = createPre(root, 'a');
    mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    expect(root._h_code_block.content).toBe(pre);
  });

  it('unregisters on cleanup, so the copy button stops copying a removed content', () => {
    const pre = createPre(root, 'a');
    const { ctx } = mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    ctx.cleanup.mock.calls[0][0]();
    expect(root._h_code_block.content).toBe(null);
  });

  // An x-if swap can mount the new content before the old one is cleaned up.
  it('leaves a newer content registered when it is cleaned up after it', () => {
    const old = createPre(root, 'a');
    const { ctx } = mountDirective(codeBlockPlugin, 'h-code-block-content', old);
    const next = createPre(root, 'b');
    mountDirective(codeBlockPlugin, 'h-code-block-content', next);
    ctx.cleanup.mock.calls[0][0]();
    expect(root._h_code_block.content).toBe(next);
  });

  it('reserves the digits of the last line number and follows lines that come and go', async () => {
    const pre = createPre(root, 'a\nb\nc');
    pre.setAttribute('data-line-numbers', 'true');
    pre.setAttribute('data-start-line', '98');
    const { ctx } = mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    const code = pre.firstElementChild;
    expect(code.style.getPropertyValue('--code-block-digits')).toBe('3');

    createLine('d', code);
    await flushObserver();
    expect(code.style.getPropertyValue('--code-block-digits')).toBe('3');

    code.children[3].remove();
    code.children[2].remove();
    await flushObserver();
    expect(code.style.getPropertyValue('--code-block-digits')).toBe('2');

    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    ctx.cleanup.mock.calls[0][0]();
    expect(disconnect).toHaveBeenCalled();
    disconnect.mockRestore();
  });

  it('counts plain lines from 1 and widens the gutter at the tenth line', async () => {
    const pre = createPre(root, 'a\nb\nc\nd\ne\nf\ng\nh\ni');
    pre.setAttribute('data-line-numbers', 'true');
    mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    const code = pre.firstElementChild;
    expect(code.style.getPropertyValue('--code-block-digits')).toBe('1');

    createLine('j', code);
    await flushObserver();
    expect(code.style.getPropertyValue('--code-block-digits')).toBe('2');
  });

  it('is a tab stop only while it scrolls, watching the pre and the code', () => {
    const pre = createPre(root, 'a');
    setScroll(pre, 400, 200);
    const { ctx } = mountDirective(codeBlockPlugin, 'h-code-block-content', pre);
    expect(pre.getAttribute('tabindex')).toBe('0');

    expect(observers.length).toBe(1);
    expect(observers[0].observe).toHaveBeenCalledWith(pre);
    expect(observers[0].observe).toHaveBeenCalledWith(pre.firstElementChild);

    setScroll(pre, 200, 200);
    observers[0].cb();
    expect(pre.hasAttribute('tabindex')).toBe(false);

    ctx.cleanup.mock.calls[0][0]();
    expect(observers[0].disconnect).toHaveBeenCalled();
  });
});

describe('h-code-block-line', () => {
  it('sets data-slot="code-block-line" and the line classes', () => {
    const line = createLine('a');
    expect(line.getAttribute('data-slot')).toBe('code-block-line');
    expect(line.classList.contains('flex')).toBe(true);
    expect(line.classList.contains('bg-code-block')).toBe(true);
    expect(line.classList.contains('data-[variant=highlighted]:bg-code-block-highlight')).toBe(true);
    expect(line.classList.contains('data-[variant=added]:bg-code-block-added')).toBe(true);
    expect(line.classList.contains('no-underline')).toBe(true);
    expect(line.classList.contains('[[data-line-numbers=true]_&]:[counter-increment:line]')).toBe(true);
    expect(line.classList.contains('data-[variant=removed]:bg-code-block-removed')).toBe(true);
    expect([...line.classList].some((name) => name.includes('after:'))).toBe(false);
  });

  it('adds an empty aria-hidden gutter cell first and a content wrapper second', () => {
    const line = createLine('a');
    expect(line.children.length).toBe(2);
    const number = line.children[0];
    expect(number.getAttribute('data-slot')).toBe('code-block-line-number');
    expect(number.getAttribute('aria-hidden')).toBe('true');
    expect(number.textContent).toBe('');
    expect(number.classList.contains('hidden')).toBe(false);
    expect(number.classList.contains('bg-inherit')).toBe(true);
    expect(number.classList.contains('text-code-block-line-number')).toBe(true);
    // On a line with a variant the number takes the content's text color, and the
    // marker has no color of its own, so it takes the number's.
    expect(number.classList.contains('[[data-variant]>&]:text-inherit')).toBe(true);
    expect([...number.classList].some((name) => name.includes('after:text-'))).toBe(false);
    expect(number.classList.contains('box-content')).toBe(true);
    expect(number.classList.contains('[[data-line-numbers=true]_&]:sticky')).toBe(true);
    expect(number.classList.contains('[[data-line-numbers=true]_&]:start-0')).toBe(true);
    expect(number.classList.contains('[[data-line-numbers=true]_&]:before:content-[counter(line)]')).toBe(true);
    expect(number.classList.contains('[[data-line-numbers=true]_&]:min-w-[calc(var(--code-block-digits,1)*1ch)]')).toBe(true);
    expect(number.classList.contains("[[data-variant=added]>&]:after:content-['+']")).toBe(true);
    expect(number.classList.contains("[[data-variant=removed]>&]:after:content-['-']")).toBe(true);
    const content = line.children[1];
    expect(content.getAttribute('data-slot')).toBe('code-block-line-content');
    expect(content.classList.contains('flex-1')).toBe(true);
    expect(content.classList.contains('min-w-0')).toBe(true);
    expect(content.classList.contains('pe-4')).toBe(true);
    expect(content.textContent).toBe('a');
  });

  it('moves every child node into the wrapper in order', () => {
    const line = document.createElement('span');
    line.appendChild(document.createTextNode('const '));
    const token = document.createElement('b');
    token.textContent = 'a';
    line.appendChild(token);
    line.appendChild(document.createTextNode(' = 1;'));
    document.body.appendChild(line);
    mountDirective(codeBlockPlugin, 'h-code-block-line', line);

    const content = line.querySelector('[data-slot=code-block-line-content]');
    expect(content.childNodes[0].textContent).toBe('const ');
    expect(content.childNodes[1]).toBe(token);
    expect(content.childNodes[2].textContent).toBe(' = 1;');
    expect(line.textContent).toBe('const a = 1;\n');
  });

  it('holds a newline in an empty line so a copied selection keeps it', () => {
    const line = createLine('');
    expect(line.querySelector('[data-slot=code-block-line-content]').textContent).toBe('\n');
  });

  it('leaves a line of plain text without a newline', () => {
    const line = createLine('a');
    expect(line.querySelector('[data-slot=code-block-line-content]').textContent).toBe('a');
  });

  // A line rendered by x-for holds an element whose bound text Alpine renders
  // after the line initializes, so an element that is still empty has to stay.
  // The text may also be empty for good, so the line ends with a newline that
  // keeps it in a copied selection.
  it('keeps an element inside the line that has no text yet and ends the line with a newline', () => {
    const line = document.createElement('span');
    const bound = document.createElement('span');
    line.appendChild(bound);
    document.body.appendChild(line);
    mountDirective(codeBlockPlugin, 'h-code-block-line', line);

    const content = line.querySelector('[data-slot=code-block-line-content]');
    expect(content.firstChild).toBe(bound);
    expect(content.childNodes.length).toBe(2);
    expect(line.textContent).toBe('\n');
    bound.textContent = 'ready';
    expect(line.textContent).toBe('ready\n');
  });

  it('adds no second newline to a line with an element that already ends with one', () => {
    const line = document.createElement('span');
    const token = document.createElement('b');
    token.textContent = 'a';
    line.append(token, document.createTextNode('\n'));
    document.body.appendChild(line);
    mountDirective(codeBlockPlugin, 'h-code-block-line', line);
    expect(line.textContent).toBe('a\n');
  });

  // Text or HTML bound on the line would replace its number and its marker.
  it.each(['x-text', 'x-html'])('throws on an element with %s', (attribute) => {
    const line = document.createElement('span');
    line.setAttribute(attribute, 'line');
    document.body.appendChild(line);
    expect(() => mountDirective(codeBlockPlugin, 'h-code-block-line', line, { original: 'x-h-code-block-line' })).toThrow(
      'x-h-code-block-line cannot be used on an element with x-text or x-html. Bind the text on an element inside the line.'
    );
    expect(line.hasAttribute('data-slot')).toBe(false);
  });

  it('keeps the variant the user set', () => {
    const line = document.createElement('span');
    line.setAttribute('data-variant', 'added');
    line.textContent = 'a';
    document.body.appendChild(line);
    mountDirective(codeBlockPlugin, 'h-code-block-line', line);
    expect(line.getAttribute('data-variant')).toBe('added');
  });
});

describe('h-code-block-copy', () => {
  let root;
  let button;
  let writeText;

  beforeEach(() => {
    writeText = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    root = createRoot();
    button = document.createElement('button');
    button.textContent = 'copy';
    root.appendChild(button);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function createNumberedContent(lines) {
    const pre = document.createElement('pre');
    const code = document.createElement('code');
    pre.appendChild(code);
    root.appendChild(pre);
    for (const text of lines) createLine(text, code);
    root._h_code_block.content = pre;
    return pre;
  }

  async function flush() {
    await Promise.resolve();
    await Promise.resolve();
  }

  // Stands in for Alpine's evaluateLater. The setter it returns records each
  // value the directive writes to the expression.
  function createSetter() {
    const written = [];
    const evaluateLater = vi.fn(
      () =>
        (_receiver, { scope }) =>
          written.push(scope.__h_code_block_copied)
    );
    return { evaluateLater, written };
  }

  it('throws outside a code block', () => {
    const stray = document.createElement('button');
    document.body.appendChild(stray);
    expect(() => mountDirective(codeBlockPlugin, 'h-code-block-copy', stray, { original: 'x-h-code-block-copy' })).toThrow('x-h-code-block-copy must be inside an x-h-code-block element');
  });

  it('adds no slot, no classes and no label of its own', () => {
    mountDirective(codeBlockPlugin, 'h-code-block-copy', button);
    expect(button.hasAttribute('data-slot')).toBe(false);
    expect(button.hasAttribute('aria-label')).toBe(false);
    expect(button.className).toBe('');
  });

  it('never submits the form the block sits in', () => {
    mountDirective(codeBlockPlugin, 'h-code-block-copy', button);
    expect(button.getAttribute('type')).toBe('button');
  });

  // The Clipboard API is missing outside a secure context.
  it('does nothing where the Clipboard API is missing', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    createNumberedContent(['a']);
    mountDirective(codeBlockPlugin, 'h-code-block-copy', button);
    expect(() => button.click()).not.toThrow();
    await flush();
    expect(button.hasAttribute('data-copied')).toBe(false);
  });

  it('copies the lines joined by newlines, with blank lines kept and no numbers', async () => {
    createNumberedContent(['REGION=eu', '', 'REPLICAS=3']);
    mountDirective(codeBlockPlugin, 'h-code-block-copy', button);
    button.click();
    expect(writeText).toHaveBeenCalledWith('REGION=eu\n\nREPLICAS=3');
  });

  it('copies the plain text when the content has no lines', () => {
    const pre = document.createElement('pre');
    const code = document.createElement('code');
    code.textContent = 'echo ok\n';
    pre.appendChild(code);
    root.appendChild(pre);
    root._h_code_block.content = pre;
    mountDirective(codeBlockPlugin, 'h-code-block-copy', button);
    button.click();
    expect(writeText).toHaveBeenCalledWith('echo ok\n');
  });

  it('does nothing without content', () => {
    mountDirective(codeBlockPlugin, 'h-code-block-copy', button);
    button.click();
    expect(writeText).not.toHaveBeenCalled();
  });

  it('reports the copy for two seconds and announces it', async () => {
    vi.useFakeTimers();
    createNumberedContent(['a']);
    mountDirective(codeBlockPlugin, 'h-code-block-copy', button);
    const live = button.nextElementSibling;
    expect(live.getAttribute('data-slot')).toBe('code-block-copy-status');
    expect(live.classList.contains('sr-only')).toBe(true);
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(live.textContent).toBe('');

    button.click();
    await flush();
    expect(button.getAttribute('data-copied')).toBe('true');
    expect(live.textContent).toBe('Copied');

    await vi.advanceTimersByTimeAsync(2000);
    expect(button.hasAttribute('data-copied')).toBe(false);
    expect(live.textContent).toBe('');
  });

  it('announces the label the user set', async () => {
    createNumberedContent(['a']);
    button.setAttribute('data-copied-label', 'Kopiert');
    mountDirective(codeBlockPlugin, 'h-code-block-copy', button);
    button.click();
    await flush();
    expect(button.nextElementSibling.textContent).toBe('Kopiert');
  });

  it('writes the copied state to an assignable expression and back', async () => {
    vi.useFakeTimers();
    createNumberedContent(['a']);
    const { evaluateLater, written } = createSetter();
    mountDirective(codeBlockPlugin, 'h-code-block-copy', button, { expression: 'copied' }, { evaluateLater });
    // The setter is built once, when the directive starts, so it keeps that scope.
    expect(evaluateLater).toHaveBeenCalledTimes(1);
    expect(evaluateLater).toHaveBeenCalledWith('copied = __h_code_block_copied');
    button.click();
    await flush();
    expect(written).toEqual([true]);
    await vi.advanceTimersByTimeAsync(2000);
    expect(written).toEqual([true, false]);
  });

  it('reports a non-assignable expression instead of failing with a bare SyntaxError', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    createNumberedContent(['a']);
    const { evaluateLater, written } = createSetter();
    mountDirective(codeBlockPlugin, 'h-code-block-copy', button, { original: 'x-h-code-block-copy', expression: 'a || b' }, { evaluateLater });
    expect(error).toHaveBeenCalledTimes(1);
    expect(error.mock.calls[0][0]).toContain('cannot be assigned to');
    button.click();
    await flush();
    expect(evaluateLater).not.toHaveBeenCalled();
    expect(written).toEqual([]);
  });

  it('restarts the two seconds on a second copy', async () => {
    vi.useFakeTimers();
    createNumberedContent(['a']);
    mountDirective(codeBlockPlugin, 'h-code-block-copy', button);
    button.click();
    await flush();
    await vi.advanceTimersByTimeAsync(1500);
    button.click();
    await flush();
    await vi.advanceTimersByTimeAsync(1500);
    expect(button.getAttribute('data-copied')).toBe('true');
    await vi.advanceTimersByTimeAsync(500);
    expect(button.hasAttribute('data-copied')).toBe(false);
  });

  it('removes the listener and the announcer on cleanup', async () => {
    createNumberedContent(['a']);
    const { ctx } = mountDirective(codeBlockPlugin, 'h-code-block-copy', button);
    const live = button.nextElementSibling;
    ctx.cleanup.mock.calls[0][0]();
    expect(live.isConnected).toBe(false);
    button.click();
    expect(writeText).not.toHaveBeenCalled();
  });

  // A page may swap the button for a label while the state is true. Without
  // the reset the state would stay true and the button would never come back.
  it('still writes the copied state back two seconds after a cleanup', async () => {
    vi.useFakeTimers();
    createNumberedContent(['a']);
    const { evaluateLater, written } = createSetter();
    const { ctx } = mountDirective(codeBlockPlugin, 'h-code-block-copy', button, { expression: 'copied' }, { evaluateLater });
    button.click();
    await flush();
    expect(written).toEqual([true]);
    ctx.cleanup.mock.calls[0][0]();
    button.remove();
    await vi.advanceTimersByTimeAsync(1999);
    expect(written).toEqual([true]);
    await vi.advanceTimersByTimeAsync(1);
    expect(written).toEqual([true, false]);
  });

  it('does not report a copy that finishes after a cleanup', async () => {
    vi.useFakeTimers();
    let finish;
    writeText.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    createNumberedContent(['a']);
    const { evaluateLater, written } = createSetter();
    const { ctx } = mountDirective(codeBlockPlugin, 'h-code-block-copy', button, { expression: 'copied' }, { evaluateLater });
    button.click();
    ctx.cleanup.mock.calls[0][0]();
    finish();
    await flush();
    await vi.advanceTimersByTimeAsync(2000);
    expect(button.hasAttribute('data-copied')).toBe(false);
    expect(written).toEqual([]);
  });
});
