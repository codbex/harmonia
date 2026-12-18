import { afterEach, describe, expect, it, vi } from 'vitest';
import dateFormatPlugin, { createDateFormatter, toDate } from '../../src/utils/date-format';
import { cleanupMounted, createMockAlpine, createMockContext, mountDirective } from '../test-utils';

// A change of `<html lang>` then reaches only the directives of the test that makes it.
afterEach(cleanupMounted);

const JUN_19 = new Date(2026, 5, 19);

describe('toDate', () => {
  it('parses ISO YYYY-MM-DD without timezone drift', () => {
    const d = toDate('2026-06-19');
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(5);
    expect(d.getDate()).toBe(19);
  });

  it('passes through Date instances and parses timestamps', () => {
    expect(toDate(JUN_19)).toBe(JUN_19);
    expect(toDate(JUN_19.getTime()).getTime()).toBe(JUN_19.getTime());
  });

  it('returns undefined for empty input', () => {
    expect(toDate('')).toBeUndefined();
    expect(toDate(null)).toBeUndefined();
    expect(toDate(undefined)).toBeUndefined();
  });

  it('falls back to the Date constructor for other strings', () => {
    const d = toDate('June 19, 2026');
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(5);
    expect(d.getDate()).toBe(19);
  });

  it('parses a full ISO 8601 date-time string', () => {
    const d = toDate('2026-06-19T14:30:00');
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(5);
    expect(d.getDate()).toBe(19);
    expect(d.getHours()).toBe(14);
    expect(d.getMinutes()).toBe(30);
  });

  it('returns an invalid date for an ISO day that does not exist', () => {
    expect(isNaN(toDate('2026-02-31'))).toBe(true);
  });

  it('returns an invalid date for an ISO date-time whose day does not exist', () => {
    // The Date constructor reads both as 3 March.
    expect(isNaN(toDate('2026-02-31T10:00'))).toBe(true);
    expect(isNaN(toDate('2026-02-31 10:00'))).toBe(true);
    const d = toDate('2026-02-28T10:00');
    expect(d.getDate()).toBe(28);
    expect(d.getHours()).toBe(10);
  });

  it('keeps an ISO year below 100', () => {
    // The Date constructor reads a year below 100 as a year of the 1900s.
    const d = toDate('0026-06-19');
    expect(d.getFullYear()).toBe(26);
    expect(d.getMonth()).toBe(5);
    expect(d.getDate()).toBe(19);
    expect(isNaN(toDate('0026-02-31'))).toBe(true);
  });
});

describe('createDateFormatter', () => {
  it('formats with the locale default pattern', () => {
    const f = createDateFormatter({ locale: 'en-US' });
    expect(f.format(JUN_19)).toBe('6/19/2026');
  });

  it('round-trips format/parse', () => {
    const f = createDateFormatter({ locale: 'en-US' });
    const parsed = f.parse(f.format(JUN_19));
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(5);
    expect(parsed.getDate()).toBe(19);
  });

  it('parses ISO regardless of locale', () => {
    const f = createDateFormatter({ locale: 'bg-BG' });
    const d = f.parse('2026-06-19');
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(5);
    expect(d.getDate()).toBe(19);
  });

  it('honours a custom delimiter', () => {
    const f = createDateFormatter({ locale: 'en-US', delimiter: '-' });
    const out = f.format(JUN_19);
    expect(out).toContain('-');
    expect(out).not.toContain('/');
    expect(f.parse(out).getDate()).toBe(19);
  });

  it('honours a custom field order', () => {
    const f = createDateFormatter({ locale: 'en-US', order: 'YMD', delimiter: '-' });
    expect(f.format(JUN_19)).toBe('2026-6-19');
    const d = f.parse('2026-6-19');
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(5);
    expect(d.getDate()).toBe(19);
  });

  it('handles the bg-BG trailing suffix (regression)', () => {
    const f = createDateFormatter({ locale: 'bg-BG' });
    const d = f.parse('18.06.2027 г.');
    expect(d.getFullYear()).toBe(2027);
    expect(d.getMonth()).toBe(5);
    expect(d.getDate()).toBe(18);
  });

  it('does not throw for non-Gregorian calendars (fa-IR)', () => {
    const f = createDateFormatter({ locale: 'fa-IR' });
    expect(() => f.parse('1405/03/29')).not.toThrow();
  });

  it('normalizes Arabic-Indic digits (ar-SA)', () => {
    const f = createDateFormatter({ locale: 'ar-SA' });
    // '19/6/2026' written with Arabic-Indic digits and RTL marks
    const d = f.parse('\u0661\u0669\u200F/\u0666\u200F/\u0662\u0660\u0662\u0666');
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(5);
    expect(d.getDate()).toBe(19);
  });

  it('formats a range with the configured separator', () => {
    const f = createDateFormatter({ locale: 'en-US', rangeSeparator: ' to ' });
    expect(f.formatRange(new Date(2026, 5, 1), new Date(2026, 5, 5))).toBe('6/1/2026 to 6/5/2026');
  });

  it('formats a one-sided range as just the start, and an empty range as undefined', () => {
    const f = createDateFormatter({ locale: 'en-US' });
    expect(f.formatRange(new Date(2026, 5, 1), undefined)).toBe('6/1/2026');
    expect(f.formatRange(undefined, undefined)).toBeUndefined();
  });

  it('parses a range string into start/end dates', () => {
    const f = createDateFormatter({ locale: 'en-US' });
    const { start, end } = f.parseRange('6/1/2026 - 6/5/2026');
    expect(start.getDate()).toBe(1);
    expect(end.getDate()).toBe(5);
  });

  it('refuses a day that does not exist in its month', () => {
    const f = createDateFormatter({ locale: 'en-US' });
    // A rolled-over date must come back invalid, not fall through to the
    // browser's own parsing, which reads 2/31/2026 as 3 March.
    for (const value of ['2/31/2026', '4/31/2026', '2/29/2026', '13/1/2026', '6/0/2026', '2026-02-31']) {
      expect(isNaN(f.parse(value)), value).toBe(true);
    }
    expect(isNaN(f.parseRange('2/31/2026 - 3/5/2026').start)).toBe(true);
    const leap = f.parse('2/29/2024');
    expect(leap.getFullYear()).toBe(2024);
    expect(leap.getMonth()).toBe(1);
    expect(leap.getDate()).toBe(29);
    expect(isNaN(createDateFormatter({ locale: 'de-DE' }).parse('31.02.2026'))).toBe(true);
    expect(isNaN(createDateFormatter({ locale: 'en-US', order: 'DMY', delimiter: '.' }).parse('31.02.2026'))).toBe(true);
  });

  // Year, zero-based month and day of a parsed date, for compact assertions.
  const ymd = (d) => [d.getFullYear(), d.getMonth(), d.getDate()];

  it('refuses a value that does not match the display format', () => {
    // The browser's own parser reads a day-first 06/09/2026 as 9 June, so a
    // value in neither the display format nor ISO must come back invalid.
    const de = createDateFormatter({ locale: 'de-DE' });
    expect(isNaN(de.parse('06/09/2026'))).toBe(true);
    expect(isNaN(de.parseRange('06/09/2026 - 07/09/2026').start)).toBe(true);
    expect(ymd(de.parse('2026-09-06'))).toEqual([2026, 8, 6]);
    const us = createDateFormatter({ locale: 'en-US' });
    for (const value of ['6-9-2026', 'June 9, 2026', '9.6.2026']) {
      expect(isNaN(us.parse(value)), value).toBe(true);
    }
    expect(isNaN(createDateFormatter({ locale: 'en-US', order: 'DMY', delimiter: '.' }).parse('06/09/2026'))).toBe(true);
  });

  it('still hands a format without a pattern parser to the Date constructor', () => {
    const f = createDateFormatter({ locale: 'en-US', options: { year: 'numeric', month: 'long', day: 'numeric' } });
    expect(ymd(f.parse('June 9, 2026'))).toEqual([2026, 5, 9]);
  });

  it('ignores whitespace around the value', () => {
    const f = createDateFormatter({ locale: 'en-US' });
    expect(ymd(f.parse(' 6/9/2026 '))).toEqual([2026, 5, 9]);
    expect(ymd(f.parse(' 2026-06-09 '))).toEqual([2026, 5, 9]);
  });

  it('reads a date typed without the locale prefix or suffix', () => {
    const bg = createDateFormatter({ locale: 'bg-BG' });
    expect(ymd(bg.parse('18.06.2027'))).toEqual([2027, 5, 18]);
    expect(ymd(bg.parse('18.06.2027 г.'))).toEqual([2027, 5, 18]);
    // The browser's parser read this one as 6 July.
    expect(ymd(bg.parse('7.6.1990'))).toEqual([1990, 5, 7]);
    expect(ymd(bg.parse('25.06.1990'))).toEqual([1990, 5, 25]);
    // tok writes a prefix: #2027)#6)#18
    expect(ymd(createDateFormatter({ locale: 'tok' }).parse('2027)#6)#18'))).toEqual([2027, 5, 18]);
  });

  it('reads a date typed without the spaces of its separators', () => {
    const cs = createDateFormatter({ locale: 'cs-CZ' });
    expect(ymd(cs.parse('18. 6. 2027'))).toEqual([2027, 5, 18]);
    expect(ymd(cs.parse('18.6.2027'))).toEqual([2027, 5, 18]);
    expect(ymd(createDateFormatter({ locale: 'ko-KR' }).parse('2027.6.18'))).toEqual([2027, 5, 18]);
  });

  it('reads a date with its locale prefix', () => {
    const tok = createDateFormatter({ locale: 'tok' });
    expect(ymd(tok.parse(tok.format(new Date(2027, 5, 18))))).toEqual([2027, 5, 18]);
  });

  const WEEKDAY = { weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric' };

  it('reads a date with or without its weekday', () => {
    const us = createDateFormatter({ locale: 'en-US', options: WEEKDAY });
    expect(us.format(new Date(2027, 5, 18))).toBe('Fri, 6/18/2027');
    expect(ymd(us.parse('Fri, 6/18/2027'))).toEqual([2027, 5, 18]);
    expect(ymd(us.parse('6/18/2027'))).toEqual([2027, 5, 18]);
    // The weekday is one of the locale's seven names. It is not compared with the date.
    expect(ymd(us.parse('Mon, 6/18/2027'))).toEqual([2027, 5, 18]);
    // The browser's parser read the de-DE text as 3 May.
    const de = createDateFormatter({ locale: 'de-DE', options: WEEKDAY });
    expect(ymd(de.parse(de.format(new Date(2027, 2, 5))))).toEqual([2027, 2, 5]);
    expect(ymd(de.parse('5.3.2027'))).toEqual([2027, 2, 5]);
    for (const value of ['abc 6/18/2027', '6/18/2027 Fri', 'Fri, 2/31/2027', 'Fri, 18.6.2027']) {
      expect(isNaN(us.parse(value)), value).toBe(true);
    }
  });

  it('reads a weekday name that holds a digit', () => {
    // The short Vietnamese weekdays are numbered, as in "Thứ 6" for Friday.
    const vietnamese = createDateFormatter({ locale: 'vi', options: WEEKDAY });
    expect(ymd(vietnamese.parse(vietnamese.format(new Date(2027, 5, 18))))).toEqual([2027, 5, 18]);
    expect(ymd(vietnamese.parse(vietnamese.format(new Date(2027, 5, 20))))).toEqual([2027, 5, 20]);
  });

  it('reads a date with or without its era', () => {
    const f = createDateFormatter({ locale: 'en-US', options: { era: 'short', year: 'numeric', month: 'numeric', day: 'numeric' } });
    expect(f.format(new Date(2027, 5, 18))).toBe('6/18/2027 AD');
    expect(ymd(f.parse('6/18/2027 AD'))).toEqual([2027, 5, 18]);
    expect(ymd(f.parse('6/18/2027'))).toEqual([2027, 5, 18]);
    expect(isNaN(f.parse('6/18/2027 BC'))).toBe(true);
  });

  // Every field of a parsed date down to the second.
  const full = (d) => [d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()];

  it('reads a date with its time', () => {
    const us = createDateFormatter({ locale: 'en-US', options: { dateStyle: 'short', timeStyle: 'short' } });
    expect(full(us.parse(us.format(new Date(2027, 2, 5, 14, 30))))).toEqual([2027, 2, 5, 14, 30, 0]);
    expect(full(us.parse('3/5/27, 2:30 PM'))).toEqual([2027, 2, 5, 14, 30, 0]);
    expect(full(us.parse('3/5/27, 2:30 pm'))).toEqual([2027, 2, 5, 14, 30, 0]);
    expect(full(us.parse('3/5/27, 12:00 AM'))).toEqual([2027, 2, 5, 0, 0, 0]);
    expect(full(us.parse('3/5/27, 12:05 PM'))).toEqual([2027, 2, 5, 12, 5, 0]);
    // The browser's parser read the de-DE text as 3 May.
    const de = createDateFormatter({ locale: 'de-DE', options: { dateStyle: 'short', timeStyle: 'medium' } });
    expect(full(de.parse('05.03.27, 14:30:45'))).toEqual([2027, 2, 5, 14, 30, 45]);
    expect(full(de.parse(de.format(new Date(2027, 2, 5, 0, 5, 9))))).toEqual([2027, 2, 5, 0, 5, 9]);
  });

  it('reads the hours of a 12-hour clock that counts from 0', () => {
    // ja-JP writes five past midnight as 午前0:05 and five past noon as 午後0:05.
    const ja = createDateFormatter({ locale: 'ja-JP', options: { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true } });
    expect(full(ja.parse(ja.format(new Date(2027, 2, 5, 0, 5))))).toEqual([2027, 2, 5, 0, 5, 0]);
    expect(full(ja.parse(ja.format(new Date(2027, 2, 5, 12, 5))))).toEqual([2027, 2, 5, 12, 5, 0]);
    expect(full(ja.parse(ja.format(new Date(2027, 2, 5, 23, 59))))).toEqual([2027, 2, 5, 23, 59, 0]);
  });

  it('reads fractional seconds', () => {
    const f = createDateFormatter({ locale: 'en-US', options: { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 } });
    const parsed = f.parse(f.format(new Date(2027, 2, 5, 14, 30, 45, 120)));
    expect(full(parsed)).toEqual([2027, 2, 5, 14, 30, 45]);
    expect(parsed.getMilliseconds()).toBe(120);
  });

  it('reads the date alone as midnight in a format with a time', () => {
    const us = createDateFormatter({ locale: 'en-US', options: { dateStyle: 'short', timeStyle: 'short' } });
    expect(full(us.parse('3/5/27'))).toEqual([2027, 2, 5, 0, 0, 0]);
    // Vietnamese writes the time before the date.
    const vietnamese = createDateFormatter({ locale: 'vi', options: { ...WEEKDAY, hour: 'numeric', minute: '2-digit' } });
    expect(full(vietnamese.parse(vietnamese.format(new Date(2027, 5, 18, 14, 30))))).toEqual([2027, 5, 18, 14, 30, 0]);
    expect(full(vietnamese.parse('18/6/2027'))).toEqual([2027, 5, 18, 0, 0, 0]);
  });

  it('refuses a time that is not complete or does not exist', () => {
    const us = createDateFormatter({ locale: 'en-US', options: { dateStyle: 'short', timeStyle: 'short' } });
    for (const value of ['3/5/27, 2:30', '3/5/27, 13:00 PM', '3/5/27, 2:75 PM', '3/5/27, 2:30 XM', '2/31/27, 2:30 PM', '3/5/272:30 PM', '3/5/27, PM']) {
      expect(isNaN(us.parse(value)), value).toBe(true);
    }
    const de = createDateFormatter({ locale: 'de-DE', options: { dateStyle: 'short', timeStyle: 'medium' } });
    for (const value of ['05.03.27, 24:30:00', '05.03.27, 14:30:75', '05.03.27, 14:30']) {
      expect(isNaN(de.parse(value)), value).toBe(true);
    }
  });

  it('still hands a format with a time zone name to the Date constructor', () => {
    const f = createDateFormatter({ locale: 'en-US', options: { dateStyle: 'short', timeStyle: 'long' } });
    expect(full(f.parse(f.format(new Date(2027, 5, 18, 14, 30, 45))))).toEqual([2027, 5, 18, 14, 30, 45]);
  });

  it('reads only an ISO date in a calendar other than the Gregorian one', () => {
    // th-TH counts the years of the Buddhist calendar, 543 ahead.
    const th = createDateFormatter({ locale: 'th-TH' });
    expect(th.format(new Date(2027, 2, 5))).toBe('5/3/2570');
    // The browser's parser read this one as 3 May 2570.
    expect(isNaN(th.parse('5/3/2570'))).toBe(true);
    expect(isNaN(th.parseRange('5/3/2570 - 6/3/2570').start)).toBe(true);
    expect(ymd(th.parse('2027-03-05'))).toEqual([2027, 2, 5]);
    // fa-IR uses the Persian calendar. The browser's parser read this one as 28 March 1406.
    const fa = createDateFormatter({ locale: 'fa-IR' });
    expect(isNaN(fa.parse('1406/3/28'))).toBe(true);
    expect(ymd(fa.parse('2027-03-05'))).toEqual([2027, 2, 5]);
  });

  it('reads the display format before ISO', () => {
    // A year-day-month format with hyphens looks like ISO, which reads its 5 March as 3 May.
    const f = createDateFormatter({ locale: 'en-US', order: 'YDM', delimiter: '-' });
    expect(f.format(new Date(2027, 2, 5))).toBe('2027-5-3');
    expect(ymd(f.parse('2027-05-03'))).toEqual([2027, 2, 5]);
    expect(ymd(f.parse(f.format(new Date(2027, 5, 18))))).toEqual([2027, 5, 18]);
  });

  it('reads a custom order without the spaces or the marks of the locale separator', () => {
    const cs = createDateFormatter({ locale: 'cs-CZ', order: 'DMY' });
    expect(ymd(cs.parse('18. 6. 2027'))).toEqual([2027, 5, 18]);
    expect(ymd(cs.parse('18.6.2027'))).toEqual([2027, 5, 18]);
    // An Arabic separator carries a right-to-left mark, which `parse` drops from the text it reads.
    const ar = createDateFormatter({ locale: 'ar-AE', order: 'DMY' });
    expect(ymd(ar.parse(ar.format(new Date(2027, 5, 18))))).toEqual([2027, 5, 18]);
  });

  it('keeps a separator of spaces alone', () => {
    const f = createDateFormatter({ locale: 'en-US', order: 'DMY', delimiter: ' ' });
    expect(ymd(f.parse('18 6 2027'))).toEqual([2027, 5, 18]);
    // Without the spaces it is a run of digits, not a date.
    expect(isNaN(f.parse('1862027'))).toBe(true);
  });

  it('takes the separator of a custom order from between the fields', () => {
    // The first literal of a weekday format is the comma after the weekday.
    expect(createDateFormatter({ locale: 'en-US', order: 'DMY', options: WEEKDAY }).format(new Date(2027, 5, 18))).toBe('18/6/2027');
    // The first literal of tok is its prefix.
    const tok = createDateFormatter({ locale: 'tok', order: 'DMY' });
    expect(ymd(tok.parse(tok.format(new Date(2027, 5, 18))))).toEqual([2027, 5, 18]);
  });

  it('refuses a range with a third date', () => {
    const f = createDateFormatter({ locale: 'en-US' });
    const { start, end } = f.parseRange('6/1/2026 - 6/5/2026 - 6/9/2026');
    expect(isNaN(start)).toBe(true);
    expect(end).toBeUndefined();
  });

  it('returns an invalid date for no value in a format without a pattern', () => {
    // The Date constructor reads null as 1 January 1970.
    const f = createDateFormatter({ locale: 'en-US', options: { dateStyle: 'long' } });
    expect(isNaN(f.parse(null))).toBe(true);
    expect(isNaN(f.parse(undefined))).toBe(true);
    expect(isNaN(f.parse(''))).toBe(true);
  });
});

// The expectations follow the CLDR data of Node 22, the version CI runs.
describe('createDateFormatter placeholder', () => {
  const placeholder = (config) => createDateFormatter(config).placeholder;

  it.each([
    ['en-US', 'mm/dd/yyyy'],
    ['en-GB', 'dd/mm/yyyy'],
    ['de-DE', 'TT.MM.JJJJ'],
    ['fr-FR', 'jj/mm/aaaa'],
    ['ja', '年/月/日'],
    ['ko-KR', '년. 월. 일.'],
  ])('%s uses the initials of its own field names', (locale, expected) => {
    expect(placeholder({ locale })).toBe(expected);
  });

  it.each([
    // The narrow no-break space is the one the display shows.
    ['bg-BG', 'дд.мм.гггг г.'],
    ['lv', 'dd.mm.gggg.'],
    ['hu', 'éééé. hh. nn.'],
  ])('%s keeps its suffix', (locale, expected) => {
    expect(placeholder({ locale })).toBe(expected);
  });

  it('keeps a prefix, with Latin letters where the field names share an initial', () => {
    expect(placeholder({ locale: 'tok' })).toBe('#YYYY)#MM)#DD');
  });

  it('uses Latin letters where a CJK name is already part of the format', () => {
    expect(placeholder({ locale: 'ja', options: { dateStyle: 'long' } })).toBe('YYYY年MM月DD日');
  });

  it('keeps the text a field value carries beside its digits', () => {
    expect(placeholder({ locale: 'ko-KR', options: { dateStyle: 'long' } })).toBe('YYYY년 MM월 DD일');
  });

  it('uses Latin letters where the initials would be ambiguous', () => {
    expect(placeholder({ locale: 'ar-EG' }).replace(/[\u200E\u200F]/g, '')).toBe('DD/MM/YYYY');
  });

  it('follows a custom order and delimiter', () => {
    expect(placeholder({ locale: 'en-US', order: 'DMY', delimiter: '-' })).toBe('dd-mm-yyyy');
  });

  it('shows a 2-digit year with two letters', () => {
    expect(placeholder({ locale: 'en-US', options: { year: '2-digit', month: 'numeric', day: 'numeric' } })).toBe('mm/dd/yy');
  });

  it('is undefined for a format without a typeable pattern', () => {
    expect(placeholder({ locale: 'en-US', options: { year: 'numeric', month: 'long', day: 'numeric' } })).toBeUndefined();
    expect(placeholder({ locale: 'en-US', options: { weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric' } })).toBeUndefined();
    expect(placeholder({ locale: 'fa-IR' })).toBeUndefined();
  });
});

describe('x-h-date-format directive', () => {
  const withValue = (value) => ({ evaluateLater: () => (cb) => cb(value) });

  it('formats an expression value into the element text', () => {
    const el = document.createElement('span');
    el.setAttribute('data-locale', 'en-US');
    mountDirective(dateFormatPlugin, 'h-date-format', el, { expression: 'value' }, withValue('2026-06-19'));
    expect(el.textContent).toBe('6/19/2026');
  });

  it("formats the element's own text content when there is no expression", () => {
    const el = document.createElement('span');
    el.setAttribute('data-locale', 'en-US');
    el.textContent = '2026-06-19';
    mountDirective(dateFormatPlugin, 'h-date-format', el);
    expect(el.textContent).toBe('6/19/2026');
  });

  it('sets a machine-readable datetime attribute on <time> elements', () => {
    const el = document.createElement('time');
    el.setAttribute('data-locale', 'en-US');
    mountDirective(dateFormatPlugin, 'h-date-format', el, { expression: 'value' }, withValue('2026-06-19'));
    expect(el.getAttribute('datetime')).toBe('2026-06-19');
  });

  it('honours data-order and data-delimiter', () => {
    const el = document.createElement('span');
    el.setAttribute('data-locale', 'en-US');
    el.setAttribute('data-order', 'YMD');
    el.setAttribute('data-delimiter', '-');
    mountDirective(dateFormatPlugin, 'h-date-format', el, { expression: 'value' }, withValue('2026-06-19'));
    expect(el.textContent).toBe('2026-6-19');
  });

  it('formats a range when data-range is set', () => {
    const el = document.createElement('span');
    el.setAttribute('data-locale', 'en-US');
    el.setAttribute('data-range', 'true');
    mountDirective(dateFormatPlugin, 'h-date-format', el, { expression: 'value' }, withValue({ start: '2026-06-01', end: '2026-06-05' }));
    expect(el.textContent).toBe('6/1/2026 - 6/5/2026');
  });

  it('renders empty text for an empty or invalid value', () => {
    const el = document.createElement('span');
    el.setAttribute('data-locale', 'en-US');
    mountDirective(dateFormatPlugin, 'h-date-format', el, { expression: 'value' }, withValue(''));
    expect(el.textContent).toBe('');
  });

  it('renders nothing for a day that does not exist', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const value of ['2026-02-31', '2026-02-31T10:00']) {
      const el = document.createElement('time');
      el.setAttribute('data-locale', 'en-US');
      el.textContent = 'before';
      mountDirective(dateFormatPlugin, 'h-date-format', el, { expression: 'value' }, withValue(value));
      expect(el.textContent, value).toBe('');
      expect(el.hasAttribute('datetime'), value).toBe(false);
    }
    warn.mockRestore();
  });

  it('names itself as the page wrote it when data-options is not JSON', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const el = document.createElement('span');
    el.setAttribute('data-locale', 'en-US');
    el.setAttribute('data-options', '{ month: long }');
    mountDirective(dateFormatPlugin, 'h-date-format', el, { expression: 'value', original: 'data-x-h-date-format' }, withValue('2026-06-19'), { prefix: 'data-x-' });
    expect(error).toHaveBeenCalledWith('data-x-h-date-format: data-options must be a valid JSON object');
    error.mockRestore();
  });
});

describe('reporting a value that is not a date', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // MutationObserver callbacks are asynchronous.
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  // Mounts the directive on reactive data, so a new value runs its effect again.
  const mount = (data, attributes = {}) => {
    const el = document.createElement('span');
    el.setAttribute('data-locale', 'en-US');
    for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
    mountDirective(dateFormatPlugin, 'h-date-format', el, { expression: 'value', original: 'x-h-date-format' }, { evaluateLater: () => (cb) => cb(data.value) });
    return el;
  };

  it('reports the value of the directive once, and again only after another value', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const data = createMockAlpine().reactive({ value: '2026-02-31' });
    const el = mount(data);
    expect(warn.mock.calls).toEqual([['x-h-date-format: value is not a valid date - 2026-02-31']]);

    // A formatting attribute that changes renders the same value again.
    el.setAttribute('data-order', 'DMY');
    await flush();
    expect(warn).toHaveBeenCalledTimes(1);

    data.value = 'not a date';
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenLastCalledWith('x-h-date-format: value is not a valid date - not a date');

    // A real date ends the report, so the same value is reported again after it.
    data.value = '2026-06-19';
    expect(el.textContent).toBe('19/6/2026');
    data.value = 'not a date';
    expect(el.textContent).toBe('');
    expect(warn).toHaveBeenCalledTimes(3);
  });

  it('reports nothing for an empty value', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const data = createMockAlpine().reactive({ value: '' });
    const el = mount(data);
    data.value = null;
    data.value = undefined;
    data.value = '2026-06-19';
    expect(el.textContent).toBe('6/19/2026');
    expect(warn).not.toHaveBeenCalled();
  });

  it('reports the start and the end of a range on their own', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const data = createMockAlpine().reactive({ value: { start: '2026-06-01', end: '2026-06-31' } });
    const el = mount(data, { 'data-range': 'true' });
    // The start it can read is still shown.
    expect(el.textContent).toBe('6/1/2026');
    expect(warn.mock.calls).toEqual([['x-h-date-format: end is not a valid date - 2026-06-31']]);

    data.value = { start: '2026-02-31', end: '2026-06-31' };
    expect(el.textContent).toBe('');
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenLastCalledWith('x-h-date-format: start is not a valid date - 2026-02-31');

    data.value = { start: '', end: '' };
    data.value = null;
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('reports each value of an element once from the magic', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const alpine = createMockAlpine();
    dateFormatPlugin(alpine);
    const el = document.createElement('span');
    const dateFormat = alpine._magics.dateFormat(el);
    expect(dateFormat('2026-02-31')).toBe('');
    dateFormat('2026-02-31');
    // Alpine makes the magic anew whenever an expression of the element reads it.
    alpine._magics.dateFormat(el)('2026-02-31');
    expect(warn.mock.calls).toEqual([['$dateFormat: value is not a valid date - 2026-02-31']]);

    // One expression can format several values, so each is reported once, in whatever order they come.
    dateFormat('2026-04-31');
    dateFormat('2026-02-31');
    dateFormat('2026-04-31');
    expect(warn).toHaveBeenCalledTimes(2);

    expect(dateFormat({ start: '2026-06-31', end: '2026-07-32' })).toBe('');
    expect(warn.mock.calls.slice(2)).toEqual([['$dateFormat: start is not a valid date - 2026-06-31'], ['$dateFormat: end is not a valid date - 2026-07-32']]);

    dateFormat('');
    dateFormat(null);
    dateFormat(undefined);
    dateFormat({ start: '', end: null });
    dateFormat('2026-06-19');
    expect(warn).toHaveBeenCalledTimes(4);

    // Another element reports the value for itself.
    alpine._magics.dateFormat(document.createElement('span'))('2026-02-31');
    expect(warn).toHaveBeenCalledTimes(5);
  });
});

describe('$dateFormat magic', () => {
  // Register the plugin on a bare mock and read the magic instance from it, as Alpine does for an element.
  const setup = () => {
    const alpine = createMockAlpine();
    dateFormatPlugin(alpine);
    return alpine._magics.dateFormat(document.createElement('span'));
  };

  it('formats a single date value into a string', () => {
    const dateFormat = setup();
    expect(dateFormat('2026-06-19', { locale: 'en-US' })).toBe('6/19/2026');
  });

  it('honours locale, order and delimiter config', () => {
    const dateFormat = setup();
    expect(dateFormat('2026-06-19', { locale: 'en-US', order: 'DMY', delimiter: '/' })).toBe('19/6/2026');
  });

  it('honours Intl options config', () => {
    const dateFormat = setup();
    expect(dateFormat('2026-06-19', { locale: 'en-US', options: { dateStyle: 'long' } })).toBe('June 19, 2026');
  });

  it('returns an empty string for empty or invalid input', () => {
    const dateFormat = setup();
    expect(dateFormat('')).toBe('');
    expect(dateFormat(null)).toBe('');
    expect(dateFormat(undefined)).toBe('');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(dateFormat('not a date')).toBe('');
    warn.mockRestore();
  });

  it('formats a { start, end } range object', () => {
    const dateFormat = setup();
    expect(dateFormat({ start: '2026-06-01', end: '2026-06-05' }, { locale: 'en-US' })).toBe('6/1/2026 - 6/5/2026');
  });

  it('formats a start-only range as a single date', () => {
    const dateFormat = setup();
    expect(dateFormat({ start: '2026-06-01' }, { locale: 'en-US' })).toBe('6/1/2026');
  });

  it('.with(config) returns a reusable formatter object', () => {
    const dateFormat = setup();
    const formatter = dateFormat.with({ locale: 'en-US' });
    expect(typeof formatter.format).toBe('function');
    expect(typeof formatter.parse).toBe('function');
    expect(formatter.format(JUN_19)).toBe('6/19/2026');
  });

  it('.with(config) round-trips format -> parse back to the same date', () => {
    const dateFormat = setup();
    const formatter = dateFormat.with({ locale: 'en-US', order: 'DMY', delimiter: '/' });
    const parsed = formatter.parse('19/06/2026');
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(5);
    expect(parsed.getDate()).toBe(19);
  });
});

describe('locale fallback to <html lang>', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('lang');
  });

  const magic = () => {
    const alpine = createMockAlpine();
    dateFormatPlugin(alpine);
    return alpine._magics.dateFormat(document.createElement('span'));
  };

  const withValue = (value) => ({ evaluateLater: () => (cb) => cb(value) });

  it('directive uses <html lang> when data-locale is absent', () => {
    document.documentElement.setAttribute('lang', 'en-GB');
    const el = document.createElement('span');
    mountDirective(dateFormatPlugin, 'h-date-format', el, { expression: 'value' }, withValue('2026-06-19'));
    expect(el.textContent).toBe('19/06/2026');
  });

  it('directive prefers an explicit data-locale over <html lang>', () => {
    document.documentElement.setAttribute('lang', 'en-GB');
    const el = document.createElement('span');
    el.setAttribute('data-locale', 'en-US');
    mountDirective(dateFormatPlugin, 'h-date-format', el, { expression: 'value' }, withValue('2026-06-19'));
    expect(el.textContent).toBe('6/19/2026');
  });

  it('directive skips a malformed data-locale for <html lang>', () => {
    // `en_US` makes `Intl.DateTimeFormat` throw, which would stop Alpine from starting the rest of the page.
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    document.documentElement.setAttribute('lang', 'en-GB');
    const el = document.createElement('span');
    el.setAttribute('data-locale', 'en_US');
    expect(() => mountDirective(dateFormatPlugin, 'h-date-format', el, { expression: 'value' }, withValue('2026-06-19'))).not.toThrow();
    expect(el.textContent).toBe('19/06/2026');
    expect(magic()('2026-06-19', { locale: 'en_US' })).toBe('19/06/2026');
    warn.mockRestore();
  });

  it('directive still formats with no data-locale and no <html lang> (engine default)', () => {
    const el = document.createElement('span');
    expect(() => mountDirective(dateFormatPlugin, 'h-date-format', el, { expression: 'value' }, withValue('2026-06-19'))).not.toThrow();
    expect(el.textContent).not.toBe('');
  });

  it('$dateFormat uses <html lang> when no config locale is given', () => {
    document.documentElement.setAttribute('lang', 'en-GB');
    expect(magic()('2026-06-19')).toBe('19/06/2026');
  });

  it('$dateFormat prefers an explicit config locale over <html lang>', () => {
    document.documentElement.setAttribute('lang', 'en-GB');
    expect(magic()('2026-06-19', { locale: 'en-US' })).toBe('6/19/2026');
  });

  it('$dateFormat.with picks up <html lang>', () => {
    document.documentElement.setAttribute('lang', 'en-GB');
    const formatter = magic().with();
    expect(formatter.format(JUN_19)).toBe('19/06/2026');
  });
});

describe('a later change of <html lang>', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('lang');
  });

  // MutationObserver callbacks are asynchronous.
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
  const withValue = (value) => ({ evaluateLater: () => (cb) => cb(value) });

  it('formats the directive again in the new language, until it is cleaned up', async () => {
    document.documentElement.setAttribute('lang', 'en-US');
    const el = document.createElement('span');
    const { ctx } = mountDirective(dateFormatPlugin, 'h-date-format', el, { expression: 'value' }, withValue('2026-06-19'));
    expect(el.textContent).toBe('6/19/2026');
    document.documentElement.setAttribute('lang', 'en-GB');
    await flush();
    expect(el.textContent).toBe('19/06/2026');
    ctx.cleanup.mock.calls.forEach(([fn]) => fn());
    document.documentElement.setAttribute('lang', 'en-US');
    await flush();
    expect(el.textContent).toBe('19/06/2026');
  });

  it('keeps the directive data-locale, without formatting again', async () => {
    document.documentElement.setAttribute('lang', 'en-US');
    const el = document.createElement('span');
    el.setAttribute('data-locale', 'en-US');
    let reads = 0;
    mountDirective(dateFormatPlugin, 'h-date-format', el, { expression: 'value' }, { evaluateLater: () => (cb) => cb((reads++, '2026-06-19')) });
    const readsAtStart = reads;
    document.documentElement.setAttribute('lang', 'en-GB');
    await flush();
    expect(el.textContent).toBe('6/19/2026');
    expect(reads).toBe(readsAtStart);
  });

  it('runs an expression that uses the magic again', async () => {
    document.documentElement.setAttribute('lang', 'en-US');
    const alpine = createMockAlpine();
    dateFormatPlugin(alpine);
    const { effect } = createMockContext(alpine);
    const el = document.createElement('span');
    let shown;
    let explicit;
    effect(() => {
      shown = alpine._magics.dateFormat(el)('2026-06-19');
    });
    effect(() => {
      explicit = alpine._magics.dateFormat(el)('2026-06-19', { locale: 'en-US' });
    });
    expect(shown).toBe('6/19/2026');
    document.documentElement.setAttribute('lang', 'en-GB');
    await flush();
    expect(shown).toBe('19/06/2026');
    expect(explicit).toBe('6/19/2026');
  });
});
