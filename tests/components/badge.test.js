import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import badgePlugin from '../../src/components/badge.js';
import { mountDirective } from '../test-utils.js';

describe('h-badge', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('span');
    document.body.appendChild(el);
  });

  it('registers h-badge and h-badge-indicator directives', () => {
    const { alpine } = mountDirective(badgePlugin, 'h-badge', el);
    expect(alpine._directives['h-badge']).toBeDefined();
    expect(alpine._directives['h-badge-indicator']).toBeDefined();
  });

  it('adds base classes', () => {
    mountDirective(badgePlugin, 'h-badge', el);
    expect(el.classList.contains('inline-flex')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('rounded-full')).toBe(true);
    expect(el.classList.contains('border')).toBe(true);
    expect(el.classList.contains('px-2')).toBe(true);
    expect(el.classList.contains('font-medium')).toBe(true);
  });

  it('sets data-slot="badge"', () => {
    mountDirective(badgePlugin, 'h-badge', el);
    expect(el.getAttribute('data-slot')).toBe('badge');
  });

  it('applies default variant classes', () => {
    mountDirective(badgePlugin, 'h-badge', el);
    expect(el.classList.contains('bg-secondary')).toBe(true);
    expect(el.classList.contains('text-secondary-foreground')).toBe(true);
  });

  it('applies primary variant classes', () => {
    el.setAttribute('data-variant', 'primary');
    mountDirective(badgePlugin, 'h-badge', el);
    expect(el.classList.contains('bg-primary')).toBe(true);
    expect(el.classList.contains('text-primary-foreground')).toBe(true);
  });

  it('applies positive variant classes', () => {
    el.setAttribute('data-variant', 'positive');
    mountDirective(badgePlugin, 'h-badge', el);
    expect(el.classList.contains('bg-positive')).toBe(true);
    expect(el.classList.contains('text-positive-foreground')).toBe(true);
  });

  it('applies negative variant classes', () => {
    el.setAttribute('data-variant', 'negative');
    mountDirective(badgePlugin, 'h-badge', el);
    expect(el.classList.contains('bg-negative')).toBe(true);
    expect(el.classList.contains('text-negative-foreground')).toBe(true);
  });

  it('applies warning variant classes', () => {
    el.setAttribute('data-variant', 'warning');
    mountDirective(badgePlugin, 'h-badge', el);
    expect(el.classList.contains('bg-warning')).toBe(true);
    expect(el.classList.contains('text-warning-foreground')).toBe(true);
  });

  it('applies information variant classes', () => {
    el.setAttribute('data-variant', 'information');
    mountDirective(badgePlugin, 'h-badge', el);
    expect(el.classList.contains('bg-information')).toBe(true);
    expect(el.classList.contains('text-information-foreground')).toBe(true);
  });

  it('applies outline variant classes', () => {
    el.setAttribute('data-variant', 'outline');
    mountDirective(badgePlugin, 'h-badge', el);
    expect(el.classList.contains('bg-background')).toBe(true);
    expect(el.classList.contains('text-foreground')).toBe(true);
  });

  it('does not apply classes from other variants', () => {
    el.setAttribute('data-variant', 'primary');
    mountDirective(badgePlugin, 'h-badge', el);
    expect(el.classList.contains('bg-secondary')).toBe(false);
    expect(el.classList.contains('bg-negative')).toBe(false);
  });

  it('includes the compact size classes', () => {
    mountDirective(badgePlugin, 'h-badge', el);
    for (const cls of ['data-[size=sm]:h-5', 'data-[size=sm]:min-w-5', 'data-[size=sm]:px-1', 'data-[size=sm]:py-0']) {
      expect(el.classList.contains(cls), cls).toBe(true);
    }
  });

  it('calls cleanup', () => {
    const { ctx } = mountDirective(badgePlugin, 'h-badge', el);
    expect(ctx.cleanup).toHaveBeenCalled();
  });
});

describe('h-badge-indicator', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('span');
    document.body.appendChild(el);
  });

  it('adds base classes', () => {
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('absolute')).toBe(true);
    expect(el.classList.contains('inline-flex')).toBe(true);
    expect(el.classList.contains('rounded-full')).toBe(true);
    expect(el.classList.contains('font-bold')).toBe(true);
  });

  it('sets data-slot="badge-indicator"', () => {
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.getAttribute('data-slot')).toBe('badge-indicator');
  });

  it('applies primary variant by default', () => {
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('bg-primary')).toBe(true);
    expect(el.classList.contains('text-primary-foreground')).toBe(true);
  });

  it('applies negative variant', () => {
    el.setAttribute('data-variant', 'negative');
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('bg-negative')).toBe(true);
    expect(el.classList.contains('text-negative-foreground')).toBe(true);
    expect(el.classList.contains('bg-primary')).toBe(false);
  });

  it('applies warning variant', () => {
    el.setAttribute('data-variant', 'warning');
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('bg-warning')).toBe(true);
  });

  it('applies information variant', () => {
    el.setAttribute('data-variant', 'information');
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('bg-information')).toBe(true);
  });

  it('adds ping animation variant classes', () => {
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('data-[ping=true]:before:animate-ping')).toBe(true);
    expect(el.classList.contains('data-[ping=true]:before:absolute')).toBe(true);
    expect(el.classList.contains('data-[ping=true]:before:inline-flex')).toBe(true);
    expect(el.classList.contains('data-[ping=true]:before:w-full')).toBe(true);
    expect(el.classList.contains('data-[ping=true]:before:h-full')).toBe(true);
    expect(el.classList.contains('data-[ping=true]:before:rounded-full')).toBe(true);
    expect(el.classList.contains('data-[ping=true]:before:opacity-75')).toBe(true);
  });

  it('includes variant-specific ping background class for default (primary) variant', () => {
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('data-[ping=true]:before:bg-primary')).toBe(true);
  });

  it('includes variant-specific ping background class when data-variant is set', () => {
    el.setAttribute('data-variant', 'negative');
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('data-[ping=true]:before:bg-negative')).toBe(true);
    expect(el.classList.contains('data-[ping=true]:before:bg-primary')).toBe(false);
  });

  it('applies default size for a regular badge', () => {
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('h-4')).toBe(true);
    expect(el.classList.contains('min-w-4')).toBe(true);
    expect(el.classList.contains('text-xs')).toBe(true);
  });

  it('applies default size for a dot badge', () => {
    el.setAttribute('data-dot', 'true');
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('h-3')).toBe(true);
    expect(el.classList.contains('min-w-3')).toBe(true);
    expect(el.classList.contains('h-4')).toBe(false);
    expect(el.classList.contains('min-w-4')).toBe(false);
  });

  it('applies sm size for a regular badge', () => {
    el.setAttribute('data-size', 'sm');
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('h-3')).toBe(true);
    expect(el.classList.contains('min-w-3')).toBe(true);
    expect(el.classList.contains('text-2xs')).toBe(true);
    expect(el.classList.contains('h-4')).toBe(false);
    expect(el.classList.contains('min-w-4')).toBe(false);
    expect(el.classList.contains('text-xs')).toBe(false);
  });

  it('applies sm size for a dot badge', () => {
    el.setAttribute('data-size', 'sm');
    el.setAttribute('data-dot', 'true');
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('h-2.5')).toBe(true);
    expect(el.classList.contains('min-w-2.5')).toBe(true);
    expect(el.classList.contains('h-3')).toBe(false);
    expect(el.classList.contains('min-w-3')).toBe(false);
  });

  it('applies top-right position by default', () => {
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('-end-0.75')).toBe(true);
    expect(el.classList.contains('-top-0.75')).toBe(true);
    expect(el.classList.contains('[.rounded-full>&]:-end-0.25')).toBe(true);
    expect(el.classList.contains('[.rounded-full>&]:-top-0.25')).toBe(true);
  });

  it('applies top-left position', () => {
    el.setAttribute('data-position', 'top-left');
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('-start-0.75')).toBe(true);
    expect(el.classList.contains('-top-0.75')).toBe(true);
    expect(el.classList.contains('-end-0.75')).toBe(false);
  });

  it('applies bottom-left position', () => {
    el.setAttribute('data-position', 'bottom-left');
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('-start-0.75')).toBe(true);
    expect(el.classList.contains('-bottom-0.75')).toBe(true);
    expect(el.classList.contains('-top-0.75')).toBe(false);
    expect(el.classList.contains('-end-0.75')).toBe(false);
  });

  it('applies bottom-right position', () => {
    el.setAttribute('data-position', 'bottom-right');
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('-end-0.75')).toBe(true);
    expect(el.classList.contains('-bottom-0.75')).toBe(true);
    expect(el.classList.contains('-top-0.75')).toBe(false);
  });

  it('calls cleanup', () => {
    const { ctx } = mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(ctx.cleanup).toHaveBeenCalled();
  });
});

describe('h-badge-indicator gap ring', () => {
  let host;
  let el;

  beforeEach(() => {
    host = document.createElement('button');
    document.body.appendChild(host);
    el = document.createElement('span');
    host.appendChild(el);
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  // The gap used to be carved out of the host with a clip-path, but WebKit
  // limits a clip-path to the element's own bounds, which also cut away
  // everything the indicator painted outside its host.
  it('never sets a clip-path on the host', () => {
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(host.style.clipPath).toBe('');
  });

  // The ring color is inherited from --badge-ring, which the surface
  // components set next to their own background classes, so it follows the
  // host's state exactly.
  it('draws the gap as a ring reading the inherited --badge-ring', () => {
    mountDirective(badgePlugin, 'h-badge-indicator', el);
    expect(el.classList.contains('shadow-[0_0_0_0.125rem_var(--badge-ring,var(--background))]')).toBe(true);
  });
});
