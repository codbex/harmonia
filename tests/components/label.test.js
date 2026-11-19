import { beforeEach, describe, expect, it, vi } from 'vitest';
import labelPlugin from '../../src/components/label.js';
import { mountDirective } from '../test-utils.js';

describe('h-label', () => {
  let el;

  beforeEach(() => {
    el = document.createElement('label');
    document.body.appendChild(el);
  });

  it('registers h-label directive', () => {
    const { alpine } = mountDirective(labelPlugin, 'h-label', el);
    expect(alpine._directives['h-label']).toBeDefined();
  });

  it('adds base classes', () => {
    mountDirective(labelPlugin, 'h-label', el);
    expect(el.classList.contains('flex')).toBe(true);
    expect(el.classList.contains('items-center')).toBe(true);
    expect(el.classList.contains('gap-2')).toBe(true);
    expect(el.classList.contains('text-sm')).toBe(true);
    expect(el.classList.contains('font-medium')).toBe(true);
    expect(el.classList.contains('select-none')).toBe(true);
  });

  it('adds disabled state classes', () => {
    mountDirective(labelPlugin, 'h-label', el);
    expect(el.classList.contains('group-data-[disabled=true]:pointer-events-none')).toBe(true);
    expect(el.classList.contains('group-data-[disabled=true]:opacity-disabled')).toBe(true);
    expect(el.classList.contains('peer-disabled:cursor-not-allowed')).toBe(true);
    expect(el.classList.contains('peer-disabled:opacity-disabled')).toBe(true);
  });

  it('sets data-slot="label" without modifier', () => {
    mountDirective(labelPlugin, 'h-label', el);
    expect(el.getAttribute('data-slot')).toBe('label');
  });

  it('sets data-slot="field-label" inside a field element', () => {
    const parent = document.createElement('div');
    parent._h_field = { register: vi.fn(), unregister: vi.fn() };
    parent.appendChild(el);
    document.body.appendChild(parent);
    mountDirective(labelPlugin, 'h-label', el);
    expect(el.getAttribute('data-slot')).toBe('field-label');
  });

  it('adds field-specific classes inside a field element', () => {
    const parent = document.createElement('div');
    parent._h_field = { register: vi.fn(), unregister: vi.fn() };
    parent.appendChild(el);
    document.body.appendChild(parent);
    mountDirective(labelPlugin, 'h-label', el);
    expect(el.classList.contains('group/field-label')).toBe(true);
    expect(el.classList.contains('peer/field-label')).toBe(true);
    expect(el.classList.contains('w-fit')).toBe(true);
    expect(el.classList.contains('leading-snug')).toBe(true);
  });

  it('registers with its field and unregisters on cleanup', () => {
    const parent = document.createElement('div');
    parent._h_field = { register: vi.fn(), unregister: vi.fn() };
    parent.appendChild(el);
    document.body.appendChild(parent);
    const { ctx } = mountDirective(labelPlugin, 'h-label', el);
    expect(parent._h_field.register).toHaveBeenCalledWith('label', el);
    ctx.cleanup.mock.calls[0][0]();
    expect(parent._h_field.unregister).toHaveBeenCalledWith('label', el);
  });

  it('does not set data-slot="field-label" without field modifier', () => {
    const { ctx } = mountDirective(labelPlugin, 'h-label', el);
    expect(el.getAttribute('data-slot')).not.toBe('field-label');
    expect(ctx.cleanup).not.toHaveBeenCalled();
  });

  it('adds the required indicator classes', () => {
    mountDirective(labelPlugin, 'h-label', el);
    expect(el.classList.contains("data-[indicator=start]:before:content-['*'_/_'']")).toBe(true);
    expect(el.classList.contains('data-[indicator=start]:before:text-negative')).toBe(true);
    expect(el.classList.contains('data-[indicator=start]:before:-me-1')).toBe(true);
    expect(el.classList.contains('data-[indicator=start]:[[data-slot=field]:not(:has([required]))_&]:before:hidden')).toBe(true);
    expect(el.classList.contains("data-[indicator=end]:after:content-['*'_/_'']")).toBe(true);
    expect(el.classList.contains('data-[indicator=end]:after:text-negative')).toBe(true);
    expect(el.classList.contains('data-[indicator=end]:after:-ms-1')).toBe(true);
    expect(el.classList.contains('data-[indicator=end]:[[data-slot=field]:not(:has([required]))_&]:after:hidden')).toBe(true);
  });

  it('adds the required indicator classes inside a field element', () => {
    const parent = document.createElement('div');
    parent._h_field = { register: vi.fn(), unregister: vi.fn() };
    parent.appendChild(el);
    document.body.appendChild(parent);
    mountDirective(labelPlugin, 'h-label', el);
    expect(el.classList.contains("data-[indicator=start]:before:content-['*'_/_'']")).toBe(true);
    expect(el.classList.contains("data-[indicator=end]:after:content-['*'_/_'']")).toBe(true);
  });
});
