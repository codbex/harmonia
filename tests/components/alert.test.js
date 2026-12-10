import { beforeEach, describe, expect, it } from 'vitest';
import alertPlugin from '../../src/components/alert.js';
import { mountDirective } from '../test-utils.js';

describe('h-alert', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
    document.body.appendChild(el);
  });

  it('registers all alert directives', () => {
    const { alpine } = mountDirective(alertPlugin, 'h-alert', el);
    expect(alpine._directives['h-alert']).toBeDefined();
    expect(alpine._directives['h-alert-title']).toBeDefined();
    expect(alpine._directives['h-alert-description']).toBeDefined();
    expect(alpine._directives['h-alert-actions']).toBeDefined();
  });

  it('adds base classes including relative and w-full', () => {
    mountDirective(alertPlugin, 'h-alert', el);
    expect(el.classList.contains('relative')).toBe(true);
    expect(el.classList.contains('w-full')).toBe(true);
    expect(el.classList.contains('rounded-lg')).toBe(true);
    expect(el.classList.contains('border')).toBe(true);
    expect(el.classList.contains('px-3')).toBe(true);
    expect(el.classList.contains('py-2')).toBe(true);
  });

  it("leaves the width to an author's w- class", () => {
    for (const width of ['w-auto', 'w-1/2']) {
      const alert = document.createElement('div');
      alert.classList.add(width);
      mountDirective(alertPlugin, 'h-alert', alert);
      expect(alert.classList.contains('w-full')).toBe(false);
      expect(alert.classList.contains(width)).toBe(true);
    }
  });

  it('keeps the default width beside a w- class with a breakpoint, a max-w- or a min-w- class', () => {
    el.classList.add('md:w-1/2', 'max-w-md', 'min-w-0');
    mountDirective(alertPlugin, 'h-alert', el);
    expect(el.classList.contains('w-full')).toBe(true);
  });

  it('sets role="alert"', () => {
    mountDirective(alertPlugin, 'h-alert', el);
    expect(el.getAttribute('role')).toBe('alert');
  });

  it('sets data-slot="alert"', () => {
    mountDirective(alertPlugin, 'h-alert', el);
    expect(el.getAttribute('data-slot')).toBe('alert');
  });

  it('applies default variant class text-foreground when no data-variant', () => {
    mountDirective(alertPlugin, 'h-alert', el);
    expect(el.classList.contains('text-foreground')).toBe(true);
  });

  it('applies positive variant class', () => {
    el.setAttribute('data-variant', 'positive');
    mountDirective(alertPlugin, 'h-alert', el);
    expect(el.classList.contains('text-positive')).toBe(true);
    expect(el.classList.contains('text-foreground')).toBe(false);
  });

  it('applies negative variant class', () => {
    el.setAttribute('data-variant', 'negative');
    mountDirective(alertPlugin, 'h-alert', el);
    expect(el.classList.contains('text-negative')).toBe(true);
  });

  it('applies warning variant class', () => {
    el.setAttribute('data-variant', 'warning');
    mountDirective(alertPlugin, 'h-alert', el);
    expect(el.classList.contains('text-warning')).toBe(true);
  });

  it('applies information variant class', () => {
    el.setAttribute('data-variant', 'information');
    mountDirective(alertPlugin, 'h-alert', el);
    expect(el.classList.contains('text-information')).toBe(true);
  });

  it('adds shadow-lg with floating modifier', () => {
    mountDirective(alertPlugin, 'h-alert', el, { modifiers: ['floating'] });
    expect(el.classList.contains('shadow-lg')).toBe(true);
  });

  it('does not add shadow-lg without floating modifier', () => {
    mountDirective(alertPlugin, 'h-alert', el);
    expect(el.classList.contains('shadow-lg')).toBe(false);
  });

  it('keeps an authored role', () => {
    el.setAttribute('role', 'note');
    mountDirective(alertPlugin, 'h-alert', el);
    expect(el.getAttribute('role')).toBe('note');
  });

  it('pronounced keeps the card look and the padding', () => {
    mountDirective(alertPlugin, 'h-alert', el, { modifiers: ['pronounced'] });
    for (const c of ['rounded-lg', 'bg-card', 'border', 'px-3', 'py-2']) expect(el.classList.contains(c)).toBe(true);
    expect(el.getAttribute('role')).toBe('alert');
    expect(el.getAttribute('data-slot')).toBe('alert');
  });

  it('strip drops the card look and keeps the padding', () => {
    mountDirective(alertPlugin, 'h-alert', el, { modifiers: ['strip'] });
    for (const c of ['rounded-lg', 'bg-card', 'border']) expect(el.classList.contains(c)).toBe(false);
    for (const c of ['px-3', 'py-2']) expect(el.classList.contains(c)).toBe(true);
    expect(el.getAttribute('role')).toBe('alert');
    expect(el.getAttribute('data-slot')).toBe('alert');
  });

  it('inline drops the card look and the padding', () => {
    mountDirective(alertPlugin, 'h-alert', el, { modifiers: ['inline'] });
    for (const c of ['rounded-lg', 'bg-card', 'border', 'px-3', 'py-2']) expect(el.classList.contains(c)).toBe(false);
    expect(el.getAttribute('role')).toBe('alert');
    expect(el.getAttribute('data-slot')).toBe('alert');
  });

  const variants = ['positive', 'negative', 'warning', 'information'];
  const tint = (variant) => [`bg-${variant}/5`, `border-${variant}`];
  const tints = variants.flatMap(tint);
  // The variant is followed by a mutation observer, whose callback is a microtask.
  const observed = () => new Promise((resolve) => setTimeout(resolve));

  describe.each(['pronounced', 'strip'])('%s', (modifier) => {
    it.each(variants)('tints the background and the border of the %s variant only', (variant) => {
      el.setAttribute('data-variant', variant);
      mountDirective(alertPlugin, 'h-alert', el, { modifiers: [modifier] });
      for (const c of tints) expect(el.classList.contains(c)).toBe(tint(variant).includes(c));
    });

    it('carries no tint without a variant', () => {
      mountDirective(alertPlugin, 'h-alert', el, { modifiers: [modifier] });
      for (const c of tints) expect(el.classList.contains(c)).toBe(false);
    });

    it('swaps the tint when data-variant changes and drops it when the variant goes', async () => {
      el.setAttribute('data-variant', 'positive');
      mountDirective(alertPlugin, 'h-alert', el, { modifiers: [modifier] });
      el.setAttribute('data-variant', 'warning');
      await observed();
      for (const c of tints) expect(el.classList.contains(c)).toBe(tint('warning').includes(c));
      el.removeAttribute('data-variant');
      await observed();
      for (const c of tints) expect(el.classList.contains(c)).toBe(false);
    });
  });

  it.each([{ modifiers: [] }, { modifiers: ['inline'] }])('a variant does not tint the background with modifiers $modifiers', ({ modifiers }) => {
    el.setAttribute('data-variant', 'negative');
    mountDirective(alertPlugin, 'h-alert', el, { modifiers });
    for (const c of tints) expect(el.classList.contains(c)).toBe(false);
  });

  const edges = [
    ['left', 'border-l'],
    ['right', 'border-r'],
    ['top', 'border-t'],
    ['bottom', 'border-b'],
    ['horizontal', 'border-y'],
    ['vertical', 'border-x'],
  ];

  it.each(edges)('strip data-border="%s" draws %s', (value, cls) => {
    mountDirective(alertPlugin, 'h-alert', el, { modifiers: ['strip'] });
    expect(el.classList.contains(`data-[border=${value}]:${cls}`)).toBe(true);
  });

  it.each([{ modifiers: [] }, { modifiers: ['pronounced'] }, { modifiers: ['inline'] }])('data-border is ignored with modifiers $modifiers', ({ modifiers }) => {
    mountDirective(alertPlugin, 'h-alert', el, { modifiers });
    for (const [value, cls] of edges) expect(el.classList.contains(`data-[border=${value}]:${cls}`)).toBe(false);
  });

  it('calls cleanup', () => {
    const { ctx } = mountDirective(alertPlugin, 'h-alert', el);
    expect(ctx.cleanup).toHaveBeenCalled();
  });
});

describe('h-alert-title', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('adds base classes', () => {
    mountDirective(alertPlugin, 'h-alert-title', el);
    expect(el.classList.contains('col-start-2')).toBe(true);
    expect(el.classList.contains('font-medium')).toBe(true);
  });

  it('sets data-slot="alert-title"', () => {
    mountDirective(alertPlugin, 'h-alert-title', el);
    expect(el.getAttribute('data-slot')).toBe('alert-title');
  });
});

describe('h-alert-description', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('adds base classes', () => {
    mountDirective(alertPlugin, 'h-alert-description', el);
    expect(el.classList.contains('text-muted-foreground')).toBe(true);
    expect(el.classList.contains('col-start-2')).toBe(true);
  });

  it('takes the foreground color inside an alert that has a variant', () => {
    mountDirective(alertPlugin, 'h-alert-description', el);
    expect(el.classList.contains('[[data-variant]>&]:text-foreground')).toBe(true);
  });

  // In a flex column every run of text becomes a row of its own and splits a sentence.
  it('lays out its content as running text', () => {
    mountDirective(alertPlugin, 'h-alert-description', el);
    for (const c of ['vbox', 'flex', 'grid']) expect(el.classList.contains(c)).toBe(false);
  });

  it('sets data-slot="alert-description"', () => {
    mountDirective(alertPlugin, 'h-alert-description', el);
    expect(el.getAttribute('data-slot')).toBe('alert-description');
  });
});

describe('h-alert-actions', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('div');
  });

  it('adds base classes', () => {
    mountDirective(alertPlugin, 'h-alert-actions', el);
    expect(el.classList.contains('col-start-3')).toBe(true);
    expect(el.classList.contains('row-start-1')).toBe(true);
  });

  // Attribute variants, so a bound data-position moves the actions without a re-run.
  it('data-position="bottom" places the actions on a row of their own under the text', () => {
    mountDirective(alertPlugin, 'h-alert-actions', el);
    for (const c of ['col-[2/-1]', 'row-start-auto', 'pt-2']) expect(el.classList.contains(`data-[position=bottom]:${c}`)).toBe(true);
  });

  it('sets data-slot="alert-actions"', () => {
    mountDirective(alertPlugin, 'h-alert-actions', el);
    expect(el.getAttribute('data-slot')).toBe('alert-actions');
  });
});
