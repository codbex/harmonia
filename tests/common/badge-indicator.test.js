import { beforeEach, describe, expect, it } from 'vitest';
import { applyBadgeIndicator } from '../../src/common/badge-indicator.js';

describe('applyBadgeIndicator', () => {
  let el;
  const has = (...names) => names.every((name) => el.classList.contains(name));

  beforeEach(() => {
    el = document.createElement('span');
  });

  it('adds the base classes and the data slot', () => {
    applyBadgeIndicator(el);
    expect(has('absolute', 'inline-flex', 'items-center', 'justify-center', 'rounded-full', 'font-bold', 'leading-none')).toBe(true);
    expect(el.getAttribute('data-slot')).toBe('badge-indicator');
  });

  it('defaults to the primary variant, the top right corner and the regular size', () => {
    applyBadgeIndicator(el);
    expect(has('bg-primary', 'text-primary-foreground', '-end-0.75', '-top-0.75', 'h-4', 'min-w-4', 'text-xs')).toBe(true);
  });

  it('reads the variant, the position and the size from the element', () => {
    el.setAttribute('data-variant', 'warning');
    el.setAttribute('data-position', 'bottom-left');
    el.setAttribute('data-size', 'sm');
    applyBadgeIndicator(el);
    expect(has('bg-warning', 'text-warning-foreground', '-start-0.75', '-bottom-0.75', 'h-3', 'min-w-3', 'text-2xs')).toBe(true);
    expect(has('bg-primary') || has('-top-0.75') || has('h-4') || has('text-xs')).toBe(false);
  });

  it('sizes a dot smaller than a badge with text', () => {
    el.setAttribute('data-dot', 'true');
    applyBadgeIndicator(el);
    expect(has('h-3', 'min-w-3')).toBe(true);
    expect(has('h-4') || has('text-xs')).toBe(false);
    el = document.createElement('span');
    el.setAttribute('data-dot', 'true');
    el.setAttribute('data-size', 'sm');
    applyBadgeIndicator(el);
    expect(has('h-2.5', 'min-w-2.5')).toBe(true);
    expect(has('h-3')).toBe(false);
  });

  it('leaves an unknown variant without a color and an unknown position on the top right corner', () => {
    el.setAttribute('data-variant', 'default');
    el.setAttribute('data-position', 'center');
    applyBadgeIndicator(el);
    expect(['bg-primary', 'bg-positive', 'bg-negative', 'bg-warning', 'bg-information'].some((name) => el.classList.contains(name))).toBe(false);
    expect(has('-end-0.75', '-top-0.75')).toBe(true);
  });

  it('returns the function that reads the attributes again', () => {
    const sync = applyBadgeIndicator(el);
    el.setAttribute('data-variant', 'negative');
    el.setAttribute('data-position', 'top-left');
    el.setAttribute('data-size', 'sm');
    el.setAttribute('data-dot', 'true');
    expect(has('bg-primary', '-end-0.75', 'h-4')).toBe(true);
    sync();
    expect(has('bg-negative', '-start-0.75', '-top-0.75', 'h-2.5', 'min-w-2.5')).toBe(true);
    expect(has('bg-primary') || has('-end-0.75') || has('h-4') || has('text-xs')).toBe(false);
  });
});
