import { describe, expect, it, vi } from 'vitest';
import paginationPlugin from '../../src/components/pagination.js';
import { createMockAlpine, createMockContext, mountDirective } from '../test-utils.js';

describe('h-pagination', () => {
  it('applies base classes', () => {
    const el = document.createElement('nav');
    mountDirective(paginationPlugin, 'h-pagination', el);
    expect(el.classList.contains('mx-auto')).toBe(true);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('justify-center')).toBe(true);
  });

  it('sets role, aria-label, and data-slot attributes', () => {
    const el = document.createElement('nav');
    mountDirective(paginationPlugin, 'h-pagination', el);
    expect(el.getAttribute('role')).toBe('navigation');
    expect(el.getAttribute('aria-label')).toBe('pagination');
    expect(el.getAttribute('data-slot')).toBe('pagination');
  });

  it('keeps an author aria-label or aria-labelledby', () => {
    const named = document.createElement('nav');
    named.setAttribute('aria-label', 'Странициране');
    mountDirective(paginationPlugin, 'h-pagination', named);
    expect(named.getAttribute('aria-label')).toBe('Странициране');

    const labelled = document.createElement('nav');
    labelled.setAttribute('aria-labelledby', 'results-heading');
    mountDirective(paginationPlugin, 'h-pagination', labelled);
    expect(labelled.hasAttribute('aria-label')).toBe(false);
  });
});

describe('h-pagination-content', () => {
  it('applies base classes', () => {
    const el = document.createElement('ul');
    mountDirective(paginationPlugin, 'h-pagination-content', el);
    expect(el.classList.contains('hbox')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('gap-1')).toBe(true);
  });

  it('sets data-slot attribute', () => {
    const el = document.createElement('ul');
    mountDirective(paginationPlugin, 'h-pagination-content', el);
    expect(el.getAttribute('data-slot')).toBe('pagination-content');
  });
});

describe('h-pagination-item', () => {
  it('sets data-slot attribute', () => {
    const el = document.createElement('li');
    mountDirective(paginationPlugin, 'h-pagination-item', el);
    expect(el.getAttribute('data-slot')).toBe('pagination-item');
  });
});

describe('h-pagination-link', () => {
  it('applies base classes', () => {
    const el = document.createElement('a');
    mountDirective(paginationPlugin, 'h-pagination-link', el, {
      modifiers: [],
      expression: 'false',
    });
    expect(el.classList.contains('inline-flex')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('rounded-control')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('pagination-link');
  });

  it('is positioned, so a label hidden from view stays inside it', () => {
    const el = document.createElement('a');
    mountDirective(paginationPlugin, 'h-pagination-link', el, { modifiers: ['previous'] });
    expect(el.classList.contains('relative')).toBe(true);
  });

  it('shows the pointer and dims with aria-disabled, whatever element it is', () => {
    const el = document.createElement('button');
    mountDirective(paginationPlugin, 'h-pagination-link', el, { modifiers: ['next'] });
    expect(el.classList.contains('cursor-pointer')).toBe(true);
    expect(el.classList.contains('aria-disabled:pointer-events-none')).toBe(true);
    expect(el.classList.contains('aria-disabled:opacity-disabled')).toBe(true);
    expect(el.classList.contains('disabled:opacity-disabled')).toBe(true);
  });

  it.each(['previous', 'next'])('pads a %s link the same on both sides', (modifier) => {
    const el = document.createElement('a');
    mountDirective(paginationPlugin, 'h-pagination-link', el, { modifiers: [modifier] });
    expect(el.classList.contains('gap-1')).toBe(true);
    expect(el.classList.contains('px-2.5')).toBe(true);
    expect(el.hasAttribute('aria-current')).toBe(false);
  });

  it('marks the link of the current page', () => {
    const el = document.createElement('a');
    mountDirective(paginationPlugin, 'h-pagination-link', el, { expression: 'page === 2' }, { evaluateLater: () => (callback) => callback(true) });
    expect(el.getAttribute('aria-current')).toBe('page');
    expect(el.classList.contains('border')).toBe(true);
    expect(el.classList.contains('bg-background')).toBe(true);
    expect(el.classList.contains('bg-transparent')).toBe(false);
  });

  it('does not mark the link of another page', () => {
    const el = document.createElement('a');
    mountDirective(paginationPlugin, 'h-pagination-link', el, { expression: 'page === 2' }, { evaluateLater: () => (callback) => callback(false) });
    expect(el.getAttribute('aria-current')).toBe('false');
    expect(el.classList.contains('border')).toBe(false);
    expect(el.classList.contains('bg-background')).toBe(false);
    expect(el.classList.contains('bg-transparent')).toBe(true);
  });

  it('follows the value when the current page changes', () => {
    const alpine = createMockAlpine();
    paginationPlugin(alpine);
    const state = alpine.reactive({ page: 1 });
    const el = document.createElement('a');
    const ctx = createMockContext(alpine, { evaluateLater: () => (callback) => callback(state.page === 2) });
    alpine._directives['h-pagination-link'](el, { modifiers: [], expression: 'page === 2' }, ctx);
    expect(el.getAttribute('aria-current')).toBe('false');

    state.page = 2;
    expect(el.getAttribute('aria-current')).toBe('page');
    expect(el.classList.contains('border')).toBe(true);
    expect(el.classList.contains('bg-transparent')).toBe(false);

    state.page = 3;
    expect(el.getAttribute('aria-current')).toBe('false');
    expect(el.classList.contains('border')).toBe(false);
  });

  // Alpine throws on an empty expression, so a link without a value must not evaluate one.
  it('treats a link written without a value as not current, without evaluating anything', () => {
    const el = document.createElement('a');
    const evaluateLater = vi.fn(() => {
      throw new SyntaxError("Unexpected token '}'");
    });
    mountDirective(paginationPlugin, 'h-pagination-link', el, { expression: '' }, { evaluateLater });
    expect(evaluateLater).not.toHaveBeenCalled();
    expect(el.getAttribute('aria-current')).toBe('false');
    expect(el.classList.contains('bg-transparent')).toBe(true);
  });
});

describe('h-pagination-link-label', () => {
  it('is hidden from view below sm, not removed', () => {
    const el = document.createElement('span');
    mountDirective(paginationPlugin, 'h-pagination-link-label', el);
    expect(el.classList.contains('max-sm:sr-only')).toBe(true);
    expect(el.classList.contains('hidden')).toBe(false);
  });

  it('sets data-slot="pagination-link-label"', () => {
    const el = document.createElement('span');
    mountDirective(paginationPlugin, 'h-pagination-link-label', el);
    expect(el.getAttribute('data-slot')).toBe('pagination-link-label');
  });
});

describe('h-pagination-ellipsis', () => {
  it('applies base classes and sets data-slot', () => {
    const el = document.createElement('span');
    mountDirective(paginationPlugin, 'h-pagination-ellipsis', el);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('justify-center')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('pagination-ellipsis');
  });

  it('appends an svg icon', () => {
    const el = document.createElement('span');
    mountDirective(paginationPlugin, 'h-pagination-ellipsis', el);
    const svg = el.querySelector('svg');
    expect(svg).toBeTruthy();
    expect(svg.getAttribute('aria-hidden')).toBe('true');
  });

  it('is a named image by default', () => {
    const el = document.createElement('span');
    mountDirective(paginationPlugin, 'h-pagination-ellipsis', el);
    expect(el.getAttribute('role')).toBe('img');
    expect(el.getAttribute('aria-label')).toBe('More pages');
  });

  it('keeps a role, an aria-label or an aria-labelledby written on it', () => {
    const named = document.createElement('span');
    named.setAttribute('aria-label', 'Още страници');
    mountDirective(paginationPlugin, 'h-pagination-ellipsis', named);
    expect(named.getAttribute('aria-label')).toBe('Още страници');
    expect(named.getAttribute('role')).toBe('img');

    const labelled = document.createElement('span');
    labelled.setAttribute('aria-labelledby', 'more-pages');
    mountDirective(paginationPlugin, 'h-pagination-ellipsis', labelled);
    expect(labelled.hasAttribute('aria-label')).toBe(false);

    const hidden = document.createElement('span');
    hidden.setAttribute('role', 'presentation');
    mountDirective(paginationPlugin, 'h-pagination-ellipsis', hidden);
    expect(hidden.getAttribute('role')).toBe('presentation');
  });
});
