import { describe, expect, it } from 'vitest';
import { rejectContentDirectives } from '../../src/common/content';
import { createMockAlpine } from '../test-utils.js';

describe('rejectContentDirectives', () => {
  const host = (attribute) => {
    const el = document.createElement('div');
    if (attribute) el.setAttribute(attribute, 'name');
    return el;
  };

  it.each(['x-text', 'x-html', 'x-h-translate', 'x-h-date-format', 'x-h-include'])('throws for %s on the element', (attribute) => {
    expect(() => rejectContentDirectives(createMockAlpine(), host(attribute), 'x-h-tooltip')).toThrow(`x-h-tooltip cannot be used on an element with ${attribute}, place ${attribute} on an element inside it`);
  });

  it('throws for a directive with a modifier, and names it as written', () => {
    expect(() => rejectContentDirectives(createMockAlpine(), host('x-h-date-format.relative'), 'x-h-tooltip')).toThrow(
      'x-h-tooltip cannot be used on an element with x-h-date-format.relative, place x-h-date-format.relative on an element inside it'
    );
  });

  it('ends with the advice it is given in place of the element inside', () => {
    expect(() => rejectContentDirectives(createMockAlpine(), host('x-text'), 'x-h-select-option', 'give the label as its expression')).toThrow(
      /^x-h-select-option cannot be used on an element with x-text, give the label as its expression$/
    );
  });

  it('follows the prefix Alpine is set to', () => {
    const Alpine = { prefixed: (name) => `data-x-${name}` };
    expect(() => rejectContentDirectives(Alpine, host('data-x-text'), 'data-x-h-tooltip')).toThrow('data-x-h-tooltip cannot be used on an element with data-x-text');
    expect(() => rejectContentDirectives(Alpine, host('x-text'), 'data-x-h-tooltip')).not.toThrow();
  });

  it('accepts an element without such a directive', () => {
    expect(() => rejectContentDirectives(createMockAlpine(), host(), 'x-h-tooltip')).not.toThrow();
    expect(() => rejectContentDirectives(createMockAlpine(), host('x-show'), 'x-h-tooltip')).not.toThrow();
    // A directive whose name only starts like one of them.
    expect(() => rejectContentDirectives(createMockAlpine(), host('x-textarea'), 'x-h-tooltip')).not.toThrow();
  });

  it('accepts the directive on an element inside', () => {
    const el = host();
    el.appendChild(host('x-text'));
    expect(() => rejectContentDirectives(createMockAlpine(), el, 'x-h-tooltip')).not.toThrow();
  });
});
