import { afterEach, describe, expect, it } from 'vitest';
import dateFormatPlugin, { createDateFormatter, toDate } from '../../src/utils/date-format';
import { createMockAlpine, mountDirective } from '../test-utils';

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
});

describe('$dateFormat magic', () => {
  // Register the plugin on a bare mock and read the magic instance from it.
  const setup = () => {
    const alpine = createMockAlpine();
    dateFormatPlugin(alpine);
    return alpine._magics.dateFormat();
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
    expect(dateFormat('not a date')).toBe('');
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
    return alpine._magics.dateFormat();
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
