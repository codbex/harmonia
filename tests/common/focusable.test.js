import { afterEach, describe, expect, it } from 'vitest';
import { getFocusable, getFocusTargets } from '../../src/common/focusable.js';
import { syncScrollTabStop } from '../../src/common/scroll-tab-stop.js';

describe('getFocusTargets', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('keeps the controls in document order', () => {
    const root = document.createElement('div');
    const link = document.createElement('a');
    link.setAttribute('href', '#');
    const input = document.createElement('input');
    const button = document.createElement('button');
    root.append(link, input, button);
    document.body.appendChild(root);
    expect(getFocusTargets(root)).toEqual([link, input, button]);
  });

  // A component that keeps a native field behind its own UI (the OTP and the
  // select do) marks it aria-hidden and takes it out of the tab order.
  it('drops a control a component keeps behind its own UI', () => {
    const root = document.createElement('div');
    const hidden = document.createElement('input');
    hidden.setAttribute('aria-hidden', 'true');
    hidden.setAttribute('tabindex', '-1');
    const unlisted = document.createElement('input');
    unlisted.setAttribute('tabindex', '-1');
    const assistiveHidden = document.createElement('button');
    assistiveHidden.setAttribute('aria-hidden', 'true');
    const input = document.createElement('input');
    root.append(hidden, unlisted, assistiveHidden, input);
    document.body.appendChild(root);
    expect(getFocusTargets(root)).toEqual([input]);
  });

  // Such an area gets its stop only once it has been laid out, so a surface
  // would start on it on some openings and on its first control on others.
  it('leaves out a scroll area that is a tab stop only so it can be scrolled, which Tab still reaches', () => {
    const root = document.createElement('div');
    const area = document.createElement('div');
    const button = document.createElement('button');
    root.append(area, button);
    document.body.appendChild(root);
    Object.defineProperty(area, 'scrollHeight', { get: () => 900, configurable: true });
    Object.defineProperty(area, 'clientHeight', { get: () => 300, configurable: true });
    syncScrollTabStop(area);
    expect(area.getAttribute('tabindex')).toBe('0');
    expect(getFocusTargets(root)).toEqual([button]);
    expect(getFocusable(root)).toEqual([area, button]);
  });

  it('keeps an element with a tab stop the user wrote', () => {
    const root = document.createElement('div');
    const area = document.createElement('div');
    area.setAttribute('tabindex', '0');
    root.appendChild(area);
    document.body.appendChild(root);
    expect(getFocusTargets(root)).toEqual([area]);
  });
});

describe('getFocusable', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  // The browser skips a negative tabindex whatever the tag, so a select's or an
  // OTP's hidden field and an inactive tab are not stops.
  it('leaves out a control with a negative tabindex', () => {
    const root = document.createElement('div');
    const make = (tag, attrs = {}) => {
      const node = document.createElement(tag);
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
      root.appendChild(node);
      return node;
    };
    make('input', { tabindex: '-1' });
    const input = make('input');
    make('button', { tabindex: '-1' });
    const button = make('button');
    make('a', { href: '#', tabindex: '-1' });
    const link = make('a', { href: '#' });
    const widget = make('div', { tabindex: '0' });
    document.body.appendChild(root);
    expect(getFocusable(root)).toEqual([input, button, link, widget]);
  });

  // Its tabIndex property reads -1 without the attribute, although it is in the
  // tab order, so the attribute is what has to be read.
  it('keeps a contenteditable element without a tabindex', () => {
    const root = document.createElement('div');
    const editor = document.createElement('div');
    editor.setAttribute('contenteditable', '');
    root.appendChild(editor);
    document.body.appendChild(root);
    expect(getFocusable(root)).toEqual([editor]);
  });

  // inert takes a whole subtree out of the tab order, not only the element that
  // carries it, as with the field of an off-screen carousel slide.
  it('leaves out an inert control and a control inside an inert element', () => {
    const root = document.createElement('div');
    const area = document.createElement('div');
    area.setAttribute('inert', '');
    area.appendChild(document.createElement('input'));
    const own = document.createElement('button');
    own.setAttribute('inert', '');
    const input = document.createElement('input');
    root.append(area, own, input);
    document.body.appendChild(root);
    expect(getFocusable(root)).toEqual([input]);
  });
});
