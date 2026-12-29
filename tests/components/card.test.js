import { beforeEach, describe, expect, it } from 'vitest';
import cardPlugin from '../../src/components/card.js';
import { mountDirective } from '../test-utils.js';

describe('h-card', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('registers all card directives', () => {
    const { alpine } = mountDirective(cardPlugin, 'h-card', el);
    expect(alpine._directives['h-card']).toBeDefined();
    expect(alpine._directives['h-card-header']).toBeDefined();
    expect(alpine._directives['h-card-title']).toBeDefined();
    expect(alpine._directives['h-card-description']).toBeDefined();
    expect(alpine._directives['h-card-action']).toBeDefined();
    expect(alpine._directives['h-card-content']).toBeDefined();
    expect(alpine._directives['h-card-footer']).toBeDefined();
  });

  it('adds base classes', () => {
    mountDirective(cardPlugin, 'h-card', el);
    expect(el.classList.contains('bg-card')).toBe(true);
    expect(el.classList.contains('[--badge-ring:var(--card)]')).toBe(true);
    expect(el.classList.contains('[--fade-color:var(--card)]')).toBe(true);
    expect(el.classList.contains('[--table-surface:var(--card)]')).toBe(true);
    expect(el.classList.contains('text-card-foreground')).toBe(true);
    expect(el.classList.contains('rounded-xl')).toBe(true);
    expect(el.classList.contains('border')).toBe(true);
    expect(el.classList.contains('shadow-sm')).toBe(true);
  });

  it('leaves the padding and the spacing to the header, content and footer', () => {
    mountDirective(cardPlugin, 'h-card', el);
    expect(el.classList.contains('py-6')).toBe(false);
    expect(el.classList.contains('gap-4')).toBe(false);
  });

  it('sets data-slot="card"', () => {
    mountDirective(cardPlugin, 'h-card', el);
    expect(el.getAttribute('data-slot')).toBe('card');
  });
});

describe('h-card-header', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('adds grid and gap classes', () => {
    mountDirective(cardPlugin, 'h-card-header', el);
    expect(el.classList.contains('grid')).toBe(true);
    expect(el.classList.contains('px-6')).toBe(true);
  });

  it('pads the top, and the bottom only when it is the last rendered slot', () => {
    mountDirective(cardPlugin, 'h-card-header', el);
    expect(el.classList.contains('pt-6')).toBe(true);
    expect(el.classList.contains('last-rendered:pb-6')).toBe(true);
  });

  it('tightens to 16 under a border, or in an object card', () => {
    // A border-b, or content that brings its own edge, already marks where the
    // header ends, so the header does not have to pay a full 24 against it.
    mountDirective(cardPlugin, 'h-card-header', el);
    expect(el.classList.contains('[.border-b]:pb-4')).toBe(true);
    expect(el.classList.contains('[.border-b]:pb-6')).toBe(false);
    expect(el.classList.contains('[[data-slot=card][data-type=object]_&]:pb-4')).toBe(true);
  });

  it('sets data-slot="card-header"', () => {
    mountDirective(cardPlugin, 'h-card-header', el);
    expect(el.getAttribute('data-slot')).toBe('card-header');
  });

  it('leaves the rows implicit so a lone title gets no gap under it', () => {
    // A declared second row exists even when nothing is placed in it, and the
    // gap before that empty track is still drawn, which left 0.5rem of dead
    // space under a header holding only a title. The rows are placed as the
    // children need them instead, sized by auto-rows-min.
    mountDirective(cardPlugin, 'h-card-header', el);
    expect(el.classList.contains('auto-rows-min')).toBe(true);
    expect(el.classList.contains('grid-rows-[auto_auto]')).toBe(false);
  });

  it('uses a shrinkable minmax(0,1fr) track for the title column', () => {
    // A plain 1fr track is minmax(auto,1fr), whose min-content floor stops the
    // title column from shrinking and pushes the card-action out of bounds on a
    // narrow card. minmax(0,1fr) lets it shrink so the action stays inside.
    mountDirective(cardPlugin, 'h-card-header', el);
    expect(el.classList.contains('grid-cols-[minmax(0,1fr)]')).toBe(true);
    expect(el.classList.contains('grid-cols-[1fr]')).toBe(false);
  });

  it('leaves the second column to the action, so it asks nothing about the action itself', () => {
    // The action sits in col-start-2, and the grid adds that column only while
    // the action is rendered. A selector on the header would also match an
    // action hidden with x-show.
    mountDirective(cardPlugin, 'h-card-header', el);
    expect([...el.classList].some((name) => name.includes('card-action'))).toBe(false);
    const action = document.createElement('div');
    mountDirective(cardPlugin, 'h-card-action', action);
    expect(action.classList.contains('col-start-2')).toBe(true);
  });
});

describe('h-card-title', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('adds font-semibold', () => {
    mountDirective(cardPlugin, 'h-card-title', el);
    expect(el.classList.contains('font-semibold')).toBe(true);
    expect(el.classList.contains('leading-none')).toBe(true);
  });

  it('sets data-slot="card-title"', () => {
    mountDirective(cardPlugin, 'h-card-title', el);
    expect(el.getAttribute('data-slot')).toBe('card-title');
  });
});

describe('h-card-description', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('adds text-muted-foreground and text-sm', () => {
    mountDirective(cardPlugin, 'h-card-description', el);
    expect(el.classList.contains('text-muted-foreground')).toBe(true);
    expect(el.classList.contains('text-sm')).toBe(true);
  });

  it.each(['hover', 'active', 'aria-pressed', 'aria-current'])('takes the text color of a clickable part in its %s state', (state) => {
    mountDirective(cardPlugin, 'h-card-description', el);
    expect(el.classList.contains(`group-${state}/card-control:text-secondary-foreground`)).toBe(true);
  });

  it('sets data-slot="card-description"', () => {
    mountDirective(cardPlugin, 'h-card-description', el);
    expect(el.getAttribute('data-slot')).toBe('card-description');
  });
});

describe('h-card-action', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('adds positioning classes', () => {
    mountDirective(cardPlugin, 'h-card-action', el);
    expect(el.classList.contains('col-start-2')).toBe(true);
    expect(el.classList.contains('row-span-2')).toBe(true);
    expect(el.classList.contains('self-start')).toBe(true);
  });

  it('sets data-slot="card-action"', () => {
    mountDirective(cardPlugin, 'h-card-action', el);
    expect(el.getAttribute('data-slot')).toBe('card-action');
  });
});

describe('h-card-content', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('adds px-6', () => {
    mountDirective(cardPlugin, 'h-card-content', el);
    expect(el.classList.contains('px-6')).toBe(true);
  });

  it('pays 16 between two slots and 24 against a card edge', () => {
    mountDirective(cardPlugin, 'h-card-content', el);
    expect(el.classList.contains('py-4')).toBe(true);
    expect(el.classList.contains('first-rendered:pt-6')).toBe(true);
    expect(el.classList.contains('last-rendered:pb-6')).toBe(true);
  });

  it('drops the padding with the flush modifier', () => {
    mountDirective(cardPlugin, 'h-card-content', el, { modifiers: ['flush'] });
    for (const padding of ['px-6', 'py-4', 'first-rendered:pt-6', 'last-rendered:pb-6']) {
      expect(el.classList.contains(padding)).toBe(false);
    }
    expect(el.getAttribute('data-slot')).toBe('card-content');
  });

  // What a flush content holds and the focus ring of a scroll area on any content reach the card's curve.
  // The corners come from the card, never from a radius of the content's own, so a radius the page gives the card is followed.
  it.each([[[]], [['flush']]])("takes the card's corners on the end it is an edge of, with the modifiers %j", (modifiers) => {
    mountDirective(cardPlugin, 'h-card-content', el, { modifiers });
    expect(el.classList.contains('first-rendered:rounded-t-[inherit]')).toBe(true);
    expect(el.classList.contains('last-rendered:rounded-b-[inherit]')).toBe(true);
    expect([...el.classList].filter((name) => /rounded-(t|b)-(?!\[inherit\])/.test(name))).toEqual([]);
  });

  it('sets data-slot="card-content"', () => {
    mountDirective(cardPlugin, 'h-card-content', el);
    expect(el.getAttribute('data-slot')).toBe('card-content');
  });
});

describe('h-card-footer', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('adds flex, items-center, and px-6', () => {
    mountDirective(cardPlugin, 'h-card-footer', el);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('px-6')).toBe(true);
  });

  it('pads the bottom, and the top only where no content pays for it', () => {
    mountDirective(cardPlugin, 'h-card-footer', el);
    expect(el.classList.contains('pb-6')).toBe(true);
    expect(el.classList.contains('first-rendered:pt-6')).toBe(true);
    // The 16 under a header with no content comes from src/styles/card.css, which
    // also skips a hidden header or content. The e2e suite measures it.
    expect([...el.classList].some((name) => name.includes('card-header'))).toBe(false);
  });

  it('tightens to 12 on both sides under a border, or in an object card', () => {
    // Same reasoning as the header, but a footer sits between the line and the
    // card edge, so both of its sides tighten rather than only the one.
    mountDirective(cardPlugin, 'h-card-footer', el);
    expect(el.classList.contains('[.border-t]:py-3')).toBe(true);
    expect(el.classList.contains('[.border-t]:pt-6')).toBe(false);
    expect(el.classList.contains('[[data-slot=card][data-type=object]_&]:py-3')).toBe(true);
  });

  it('sets data-slot="card-footer"', () => {
    mountDirective(cardPlugin, 'h-card-footer', el);
    expect(el.getAttribute('data-slot')).toBe('card-footer');
  });
});

// Everything a header or a content takes when it is written on a link or a button.
const CONTROL_CLASSES = [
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
  // While the pointer or a key is down.
  'active:bg-secondary-active',
  'active:text-secondary-foreground',
  'active:[--badge-ring:var(--secondary-active)]',
  'active:[--fade-color:var(--secondary-active)]',
  'active:[--table-surface:var(--secondary-active)]',
  // While the page marks the part as selected.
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
  // What the description follows the states of the part by.
  'group/card-control',
  'outline-ring/50',
  '-outline-offset-[--spacing(0.75)]',
  'focus-visible:outline-[--spacing(0.75)]',
  'first-rendered:rounded-t-[inherit]',
  'last-rendered:rounded-b-[inherit]',
  'disabled:pointer-events-none',
  'disabled:opacity-disabled',
  'aria-disabled:pointer-events-none',
  'aria-disabled:opacity-disabled',
];

describe.each(['h-card-header', 'h-card-content'])('%s on a link or a button', (name) => {
  const child = (tag, attrs = {}) => {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
  };

  const mount = (tag, inside) => {
    const el = document.createElement(tag);
    if (inside) el.appendChild(inside);
    mountDirective(cardPlugin, name, el);
    return el;
  };

  it.each(['a', 'button'])('is a control on <%s>', (tag) => {
    const el = mount(tag);
    for (const className of CONTROL_CLASSES) expect(el.classList.contains(className), className).toBe(true);
    expect(el.getAttribute('data-slot')).toBe(name.slice(2));
  });

  it.each(['a', 'button'])('adds no border and no padding of its own on <%s>', (tag) => {
    // Every line around a part that is a control is written by the page, so the
    // control takes the classes of the plain part and the look, and nothing else.
    // A content takes the card's corners also as a plain part, so the classes the two share are left out of both.
    const plain = [...mount('div').classList].filter((className) => !CONTROL_CLASSES.includes(className));
    const rest = [...mount(tag).classList].filter((className) => !CONTROL_CLASSES.includes(className));
    expect(rest).toEqual(plain);
  });

  it('is no control on a div', () => {
    const el = mount('div');
    // A plain content takes the card's corners too, for what it holds and for the ring of a scroll area on it.
    const plain = name === 'h-card-content' ? ['first-rendered:rounded-t-[inherit]', 'last-rendered:rounded-b-[inherit]'] : [];
    for (const className of CONTROL_CLASSES.filter((className) => !plain.includes(className))) expect(el.classList.contains(className), className).toBe(false);
    expect(el.hasAttribute('type')).toBe(false);
  });

  it('makes a button a plain button, whatever type the page wrote, and gives a link none', () => {
    expect(mount('button').getAttribute('type')).toBe('button');

    // A card never submits a form. That is the job of a button of its own.
    const submit = child('button', { type: 'submit' });
    mountDirective(cardPlugin, name, submit);
    expect(submit.getAttribute('type')).toBe('button');

    // On a link `type` names the kind of resource it leads to.
    expect(mount('a').hasAttribute('type')).toBe(false);
  });

  it.each([
    ['a button', 'button', {}],
    ['a link', 'a', { href: '/orders' }],
    ['an input', 'input', {}],
    ['a select', 'select', {}],
    ['a textarea', 'textarea', {}],
  ])('refuses %s inside it', (_, tag, attrs) => {
    for (const host of ['a', 'button']) {
      const wrapper = child('div');
      wrapper.appendChild(child(tag, attrs));
      expect(() => mount(host, wrapper), `in <${host}>`).toThrow('cannot contain a button, a link or a form control');
    }
  });

  it('names the directive as the page wrote it', () => {
    const el = child('a');
    el.appendChild(child('button'));
    expect(() => mountDirective(cardPlugin, name, el, { original: `data-x-${name}` }, {}, { prefix: 'data-x-' })).toThrow(`data-x-${name} on a link or a button cannot contain a button, a link or a form control`);
  });

  it.each([
    ['a hidden input', 'input', { type: 'hidden' }],
    ['a link without href', 'a', {}],
    ['a div', 'div', {}],
    ['a paragraph', 'p', {}],
    ['an image', 'img', { alt: '' }],
    ['an svg', 'svg', {}],
  ])('accepts %s inside it', (_, tag, attrs) => {
    for (const host of ['a', 'button']) expect(() => mount(host, child(tag, attrs)), `in <${host}>`).not.toThrow();
  });

  it('accepts controls inside it on a div', () => {
    // A header with a menu button and a content that holds a form are plain parts.
    for (const tag of ['button', 'input', 'select', 'textarea']) expect(() => mount('div', child(tag)), tag).not.toThrow();
    expect(() => mount('div', child('a', { href: '/orders' }))).not.toThrow();
  });
});

describe('h-card-content.flush on a link', () => {
  it('is a control without padding', () => {
    const el = document.createElement('a');
    mountDirective(cardPlugin, 'h-card-content', el, { modifiers: ['flush'] });
    for (const className of CONTROL_CLASSES) expect(el.classList.contains(className), className).toBe(true);
    for (const padding of ['px-6', 'py-4', 'first-rendered:pt-6', 'last-rendered:pb-6']) expect(el.classList.contains(padding), padding).toBe(false);
  });
});
