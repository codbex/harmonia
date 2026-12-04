import { describe, expect, it } from 'vitest';
import { dayPeriods, formatDuration, formatTimeDisplay, getSelectedTime, getSystemTime, localeUses12Hour, partsToValue24 } from '../../src/common/time';

describe('formatDuration', () => {
  it('formats seconds as m:ss', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(5)).toBe('0:05');
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(600)).toBe('10:00');
  });

  it('formats an hour or more as h:mm:ss', () => {
    expect(formatDuration(3600)).toBe('1:00:00');
    expect(formatDuration(3661)).toBe('1:01:01');
  });

  it('floors fractional seconds', () => {
    expect(formatDuration(65.9)).toBe('1:05');
  });

  it('returns 0:00 for NaN, negative or non-finite input', () => {
    expect(formatDuration(NaN)).toBe('0:00');
    expect(formatDuration(-5)).toBe('0:00');
    expect(formatDuration(Infinity)).toBe('0:00');
    expect(formatDuration(undefined)).toBe('0:00');
  });
});

describe('localeUses12Hour', () => {
  it('follows the hour cycle of the locale', () => {
    expect(localeUses12Hour('en-US')).toBe(true);
    expect(localeUses12Hour('bg-BG')).toBe(false);
  });

  it('follows an hour cycle set in the tag', () => {
    expect(localeUses12Hour('en-US-u-hc-h23')).toBe(false);
  });
});

describe('dayPeriods', () => {
  it('takes the words of the locale, written after the hour', () => {
    expect(dayPeriods('en-US')).toEqual({ am: 'AM', pm: 'PM', first: false });
    expect(dayPeriods('bg-BG')).toEqual({ am: 'am', pm: 'pm', first: false });
  });

  it('marks a locale that writes the day period before the hour', () => {
    expect(dayPeriods('ja-JP')).toEqual({ am: '午前', pm: '午後', first: true });
  });
});

describe('getSelectedTime', () => {
  it('parses 24-hour HH:mm', () => {
    expect(getSelectedTime('14:30', false)).toEqual({ hour: '14', minute: '30', second: null, period: null });
  });

  it('parses HH:mm:ss', () => {
    expect(getSelectedTime('09:05:45', false)).toEqual({ hour: '09', minute: '05', second: '45', period: null });
  });

  it('converts to 12-hour with a day period', () => {
    expect(getSelectedTime('14:30', true)).toEqual({ hour: '02', minute: '30', second: null, period: 'pm' });
    expect(getSelectedTime('00:15', true)).toEqual({ hour: '12', minute: '15', second: null, period: 'am' });
    expect(getSelectedTime('12:00', true)).toEqual({ hour: '12', minute: '00', second: null, period: 'pm' });
  });

  it('returns nulls for an empty value', () => {
    expect(getSelectedTime('', false)).toEqual({ hour: null, minute: null, second: null, period: null });
    expect(getSelectedTime(null, false)).toEqual({ hour: null, minute: null, second: null, period: null });
  });
});

describe('partsToValue24', () => {
  it('joins 24-hour parts', () => {
    expect(partsToValue24({ hour: '14', minute: '30', second: null, period: null }, { is12Hour: false })).toBe('14:30');
  });

  it('includes seconds when enabled', () => {
    expect(partsToValue24({ hour: '09', minute: '05', second: '45', period: null }, { is12Hour: false, seconds: true })).toBe('09:05:45');
  });

  it('converts 12-hour with a day period to 24-hour', () => {
    expect(partsToValue24({ hour: '02', minute: '30', period: 'pm' }, { is12Hour: true })).toBe('14:30');
    expect(partsToValue24({ hour: '12', minute: '00', period: 'am' }, { is12Hour: true })).toBe('00:00');
    expect(partsToValue24({ hour: '12', minute: '00', period: 'pm' }, { is12Hour: true })).toBe('12:00');
  });
});

describe('formatTimeDisplay', () => {
  it('returns the 24-hour value unchanged in 24-hour mode', () => {
    expect(formatTimeDisplay('14:30', { is12Hour: false })).toBe('14:30');
  });

  it('formats as 12-hour with the day period of the locale', () => {
    expect(formatTimeDisplay('14:30', { is12Hour: true, periods: dayPeriods('en-US') })).toBe('02:30 PM');
    expect(formatTimeDisplay('09:15', { is12Hour: true, periods: dayPeriods('bg-BG') })).toBe('09:15 am');
  });

  it('writes the day period before the time where the locale does', () => {
    expect(formatTimeDisplay('14:30', { is12Hour: true, periods: dayPeriods('ja-JP') })).toBe('午後 02:30');
  });

  it('includes seconds when enabled', () => {
    expect(formatTimeDisplay('14:30:05', { is12Hour: true, seconds: true, periods: dayPeriods('en-US') })).toBe('02:30:05 PM');
    expect(formatTimeDisplay('14:30:05', { is12Hour: true, seconds: true, periods: dayPeriods('ja-JP') })).toBe('午後 02:30:05');
  });

  it('returns an empty string for an empty value', () => {
    expect(formatTimeDisplay('', { is12Hour: true })).toBe('');
  });
});

describe('getSystemTime', () => {
  it('returns a 24-hour HH:mm string', () => {
    expect(getSystemTime()).toMatch(/^\d{2}:\d{2}$/);
  });

  it('includes seconds when requested', () => {
    expect(getSystemTime({ seconds: true })).toMatch(/^\d{2}:\d{2}:\d{2}$/);
  });
});
