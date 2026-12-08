import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { focusTrap } from '../../src/common/focus-trap.js';

describe('focusTrap', () => {
  let opener;
  let el;
  let first;
  let last;
  let trap;

  const tab = (shiftKey = false) => {
    const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true });
    (document.activeElement ?? el).dispatchEvent(event);
    return event;
  };

  beforeEach(() => {
    opener = document.createElement('button');
    document.body.appendChild(opener);
    el = document.createElement('div');
    el.setAttribute('tabindex', '-1');
    document.body.appendChild(el);
    first = document.createElement('input');
    last = document.createElement('button');
    el.append(first, last);
    trap = focusTrap(el);
  });

  afterEach(() => {
    // The trap listens on the document, so it has to be torn down rather than
    // just dropped, or it keeps trapping into the next test.
    trap.dispose();
    document.body.innerHTML = '';
  });

  it('wraps forward from the last focusable element to the first', () => {
    opener.focus();
    trap.trap();
    last.focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
  });

  it('wraps backward from the first focusable element to the last', () => {
    trap.trap();
    first.focus();
    expect(tab(true).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(last);
  });

  it('leaves Tab between two inner elements to the browser', () => {
    trap.trap();
    first.focus();
    expect(tab().defaultPrevented).toBe(false);
  });

  it('pulls focus in when it is somewhere outside', () => {
    trap.trap();
    opener.focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
  });

  it('holds focus on the element itself when it has nothing focusable inside', () => {
    el.replaceChildren();
    trap.trap();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(el);
  });

  it('hands focus to the fallback instead when one is given', () => {
    const inner = document.createElement('div');
    inner.setAttribute('tabindex', '-1');
    el.replaceChildren(inner);
    trap.dispose();
    trap = focusTrap(el, () => inner);
    trap.trap();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(inner);
  });

  it('skips a disabled control when wrapping', () => {
    last.setAttribute('disabled', '');
    trap.trap();
    first.focus();
    expect(tab(true).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
  });

  // A select or an OTP keeps a field out of the tab order with tabindex="-1".
  // Counted as the first stop, it let Shift+Tab from the real first control
  // out of the element and sent a forward wrap to the hidden field.
  it('wraps around a control a component keeps out of the tab order', () => {
    const hidden = document.createElement('input');
    hidden.setAttribute('tabindex', '-1');
    el.prepend(hidden);
    trap.trap();
    first.focus();
    expect(tab(true).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(last);
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
  });

  // A click on the element's blank area focuses the element itself through its
  // tabindex="-1". Inside the element but not a stop, it let the browser move
  // Shift+Tab to the previous control on the page behind.
  it('wraps from the element itself after a click on its blank area', () => {
    trap.trap();
    el.focus();
    expect(tab(true).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(last);
    el.focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
  });

  it('wraps from an inner element that is not a tab stop', () => {
    const inner = document.createElement('div');
    inner.setAttribute('tabindex', '-1');
    el.append(inner);
    trap.trap();
    inner.focus();
    expect(tab(true).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(last);
  });

  it('picks up content added after it started trapping', () => {
    trap.trap();
    const added = document.createElement('button');
    el.appendChild(added);
    added.focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
  });

  it('returns focus to whatever had it when the trap started', () => {
    opener.focus();
    trap.trap();
    first.focus();
    trap.release();
    expect(document.activeElement).toBe(opener);
  });

  it('leaves focus alone when the opener is gone by the time it is released', () => {
    opener.focus();
    trap.trap();
    first.focus();
    opener.remove();
    trap.release();
    expect(document.activeElement).toBe(first);
  });

  it('stops containing focus once released', () => {
    trap.trap();
    trap.release();
    last.focus();
    expect(tab().defaultPrevented).toBe(false);
  });

  it('stops containing focus once disposed, without moving focus', () => {
    opener.focus();
    trap.trap();
    first.focus();
    trap.dispose();
    expect(document.activeElement).toBe(first);
    last.focus();
    expect(tab().defaultPrevented).toBe(false);
  });
});

// Two surfaces can be open at once, such as a confirm dialog over a backdrop.
// Every trap listens on the document, so each would pull focus back to itself
// in turn and Tab would never move in the one on top.
describe('focusTrap under a newer trap', () => {
  let lowerFirst;
  let upperFirst;
  let upperLast;
  let lowerTrap;
  let upperTrap;

  const tab = (shiftKey = false) => {
    const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true });
    document.activeElement.dispatchEvent(event);
    return event;
  };

  const surface = () => {
    const el = document.createElement('div');
    el.setAttribute('tabindex', '-1');
    el.append(document.createElement('input'), document.createElement('button'));
    document.body.appendChild(el);
    return el;
  };

  beforeEach(() => {
    const lower = surface();
    const upper = surface();
    lowerFirst = lower.firstElementChild;
    upperFirst = upper.firstElementChild;
    upperLast = upper.lastElementChild;
    lowerTrap = focusTrap(lower);
    upperTrap = focusTrap(upper);
    lowerTrap.trap();
    upperTrap.trap();
  });

  afterEach(() => {
    lowerTrap.dispose();
    upperTrap.dispose();
    document.body.innerHTML = '';
  });

  it('leaves Tab between two elements of the newer trap to the browser', () => {
    upperFirst.focus();
    expect(tab().defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(upperFirst);
  });

  it('wraps within the newer trap', () => {
    upperLast.focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(upperFirst);
  });

  it('hands Tab back to the older trap once the newer one is released', () => {
    upperTrap.release();
    upperFirst.focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(lowerFirst);
  });

  it('hands Tab back to the older trap once the newer one is disposed', () => {
    upperTrap.dispose();
    upperFirst.focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(lowerFirst);
  });
});

// A confirm dialog opened from a sheet often closes together with it. The
// dialog's opener is a button inside the sheet, which is on its way out, so
// focus handed back to that button is lost once the sheet hides.
describe('focusTrap closing together with the surface it was opened from', () => {
  let pageButton;
  let outerButton;
  let innerButton;
  let outerTrap;
  let innerTrap;

  const surface = () => {
    const el = document.createElement('div');
    el.setAttribute('tabindex', '-1');
    const button = document.createElement('button');
    el.append(button);
    document.body.appendChild(el);
    return { el, button };
  };

  beforeEach(() => {
    pageButton = document.createElement('button');
    document.body.appendChild(pageButton);
    const outer = surface();
    const inner = surface();
    outerButton = outer.button;
    innerButton = inner.button;
    outerTrap = focusTrap(outer.el);
    innerTrap = focusTrap(inner.el);
    pageButton.focus();
    outerTrap.trap();
    outerButton.focus();
    innerTrap.trap();
    innerButton.focus();
  });

  afterEach(() => {
    outerTrap.dispose();
    innerTrap.dispose();
    document.body.innerHTML = '';
  });

  it('returns focus to the first opener when the outer surface closes first', () => {
    outerTrap.release();
    innerTrap.release();
    expect(document.activeElement).toBe(pageButton);
  });

  it('returns focus to the first opener when the inner surface closes first', () => {
    innerTrap.release();
    outerTrap.release();
    expect(document.activeElement).toBe(pageButton);
  });

  it('returns focus into the outer surface when only the inner one closes', () => {
    innerTrap.release();
    expect(document.activeElement).toBe(outerButton);
  });

  it('keeps an opener that is outside the closing surface', () => {
    innerTrap.release();
    const other = document.createElement('button');
    document.body.appendChild(other);
    other.focus();
    innerTrap.trap();
    innerButton.focus();
    outerTrap.release();
    innerTrap.release();
    expect(document.activeElement).toBe(other);
  });
});

// document.activeElement stops at the shadow host, so a trap that reads it
// directly sees every Tab as focus arriving from outside and pins focus to the
// first or last element instead of letting it move.
describe('focusTrap inside a shadow root', () => {
  let host;
  let root;
  let opener;
  let el;
  let first;
  let middle;
  let last;
  let trap;

  // composed, like a real key event: without it the keydown would not cross the
  // shadow boundary and would never reach the document-level listener.
  const tab = (shiftKey = false) => {
    const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true, composed: true });
    (root.activeElement ?? el).dispatchEvent(event);
    return event;
  };

  beforeEach(() => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = host.attachShadow({ mode: 'open' });
    opener = document.createElement('button');
    el = document.createElement('div');
    el.setAttribute('tabindex', '-1');
    root.append(opener, el);
    first = document.createElement('input');
    middle = document.createElement('input');
    last = document.createElement('button');
    el.append(first, middle, last);
    trap = focusTrap(el);
  });

  afterEach(() => {
    trap.dispose();
    document.body.innerHTML = '';
  });

  it('leaves Tab between two inner elements to the browser', () => {
    trap.trap();
    first.focus();
    expect(tab().defaultPrevented).toBe(false);
    middle.focus();
    expect(tab().defaultPrevented).toBe(false);
  });

  it('leaves Shift+Tab between two inner elements to the browser', () => {
    trap.trap();
    middle.focus();
    expect(tab(true).defaultPrevented).toBe(false);
  });

  it('still wraps at the ends', () => {
    trap.trap();
    last.focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(root.activeElement).toBe(first);
    expect(tab(true).defaultPrevented).toBe(true);
    expect(root.activeElement).toBe(last);
  });

  it('returns focus to the opener inside the shadow root', () => {
    opener.focus();
    trap.trap();
    first.focus();
    trap.release();
    expect(root.activeElement).toBe(opener);
  });
});

describe('focusTrap enter', () => {
  let el;
  let trap;

  beforeEach(() => {
    el = document.createElement('div');
    el.setAttribute('tabindex', '-1');
    document.body.appendChild(el);
  });

  afterEach(() => {
    trap?.dispose();
    trap = null;
    document.body.innerHTML = '';
  });

  const make = (tag, attrs = {}) => {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    return node;
  };

  function enter(...children) {
    el.replaceChildren(...children);
    trap?.dispose();
    trap = focusTrap(el);
    trap.enter();
  }

  it('starts on the first field', () => {
    const button = make('button');
    const input = make('input');
    enter(button, input);
    expect(document.activeElement).toBe(input);
  });

  it('honours autofocus on a button', () => {
    const input = make('input');
    const button = make('button', { autofocus: '' });
    enter(input, button);
    expect(document.activeElement).toBe(button);
  });

  it('puts a widget before a plain button', () => {
    const button = make('button');
    const widget = make('div', { tabindex: '0' });
    enter(button, widget);
    expect(document.activeElement).toBe(widget);
  });

  it('puts a select trigger before a plain button', () => {
    const button = make('button');
    const trigger = make('button', { role: 'combobox' });
    enter(button, trigger);
    expect(document.activeElement).toBe(trigger);
  });

  // An element playing a button is one of the actions, not a widget: a sidebar
  // menu action or a collapsible group label must not outrank a field.
  it('ranks an element with role="button" as a button', () => {
    const playing = make('div', { role: 'button', tabindex: '0' });
    const input = make('input');
    enter(playing, input);
    expect(document.activeElement).toBe(input);
    const link = make('a', { href: '#' });
    enter(link, playing);
    expect(document.activeElement).toBe(playing);
  });

  it('puts a button before a link', () => {
    const link = make('a', { href: '#' });
    const button = make('button');
    enter(link, button);
    expect(document.activeElement).toBe(button);
  });

  it('skips a control a component keeps behind its own UI', () => {
    const hidden = make('input', { 'aria-hidden': 'true', tabindex: '-1' });
    const input = make('input');
    enter(hidden, input);
    expect(document.activeElement).toBe(input);
  });

  it('skips a disabled button', () => {
    const disabled = make('button', { disabled: '' });
    const link = make('a', { href: '#' });
    enter(disabled, link);
    expect(document.activeElement).toBe(link);
  });

  it('focuses the element itself when nothing inside is focusable', () => {
    enter(make('p'));
    expect(document.activeElement).toBe(el);
  });

  it('focuses the fallback instead when one is given', () => {
    const inner = make('div', { tabindex: '-1' });
    el.replaceChildren(inner);
    trap = focusTrap(el, () => inner);
    trap.enter();
    expect(document.activeElement).toBe(inner);
  });

  // A surface can name a control of its own to start on, such as the current
  // item of a sidebar in a sheet. It ranks below autofocus and above the rest.
  it('starts on the preferred control when one is given', () => {
    const input = make('input');
    const link = make('a', { href: '#' });
    el.replaceChildren(input, link);
    trap = focusTrap(el);
    trap.enter(() => link);
    expect(document.activeElement).toBe(link);
  });

  it('puts autofocus before the preferred control', () => {
    const link = make('a', { href: '#' });
    const marked = make('input', { autofocus: '' });
    el.replaceChildren(link, marked);
    trap = focusTrap(el);
    trap.enter(() => link);
    expect(document.activeElement).toBe(marked);
  });

  it('keeps the usual order when nothing is preferred', () => {
    const button = make('button');
    const input = make('input');
    el.replaceChildren(button, input);
    trap = focusTrap(el);
    trap.enter(() => undefined);
    expect(document.activeElement).toBe(input);
  });
});
