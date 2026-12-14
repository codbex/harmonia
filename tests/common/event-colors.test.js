import { describe, expect, it } from 'vitest';
import { EVENT_COLORS, colorClasses, ringClass } from '../../src/common/event-colors';

describe('event-colors', () => {
  it('returns the filled variant for confirmed / default / unknown status', () => {
    expect(colorClasses('blue', 'confirmed')).toEqual(['bg-blue-600', 'text-white']);
    expect(colorClasses('blue', undefined)).toEqual(['bg-blue-600', 'text-white']);
    expect(colorClasses('blue', 'whatever')).toEqual(['bg-blue-600', 'text-white']);
  });

  it('returns the outlined variant for unconfirmed, with the border in the text color of each theme', () => {
    expect(colorClasses('blue', 'unconfirmed')).toEqual(['border', 'border-current', 'text-blue-700', 'dark:text-blue-400']);
  });

  it('returns the outlined variant plus a dashed border for rejected', () => {
    expect(colorClasses('blue', 'rejected')).toEqual(['border', 'border-current', 'text-blue-700', 'dark:text-blue-400', 'border-dashed']);
    expect(colorClasses('green', 'rejected')).toEqual(['border', 'border-current', 'text-green-700', 'dark:text-green-400', 'border-dashed']);
  });

  it('gives the yellow fill dark text in both themes', () => {
    expect(colorClasses('yellow', 'confirmed')).toEqual(['bg-yellow-300', 'text-yellow-950']);
  });

  it('does not mutate the shared outlined palette when building the rejected variant', () => {
    colorClasses('blue', 'rejected');
    expect(EVENT_COLORS.blue.outlined).toEqual(['border', 'border-current', 'text-blue-700', 'dark:text-blue-400']);
    expect(colorClasses('blue', 'unconfirmed')).not.toContain('border-dashed');
  });

  it('falls back to blue for an unknown color', () => {
    expect(colorClasses('not-a-color', 'confirmed')).toEqual(['bg-blue-600', 'text-white']);
    expect(colorClasses('not-a-color', 'rejected')).toEqual(['border', 'border-current', 'text-blue-700', 'dark:text-blue-400', 'border-dashed']);
    expect(ringClass('not-a-color')).toBe('ring-blue-600/50');
  });
});
