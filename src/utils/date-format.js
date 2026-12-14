// Locale-aware date string formatting / parsing, extracted from the calendar
// widget so the date picker, date-time picker and the `x-h-date-format`
// directive can all share one implementation.

import { observeDocumentLanguage, resolveLocale } from './language';

export const dateOrderMap = { Y: 'year', M: 'month', D: 'day' };

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
// The date at the start of an ISO date-time, written with a `T` or a space before the time.
const ISO_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})[T ]/;
// Invisible directional marks (e.g. the U+200F RTL mark some locales add) and
// odd spaces (NBSP / narrow NBSP) must be stripped so regexes match user input.
const BIDI_MARKS = /[\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const ODD_SPACES = /[\u00A0\u202F]/g;
const REGEX_SPECIALS = /[.*+?^${}()|[\]\\]/g;
// How each part of a time is read. A day period is a word of the locale, so it is
// taken as it stands and looked up together with its hour.
const TIME_PARTS = { hour: '(\\d{1,2})', minute: '(\\d{1,2})', second: '(\\d{1,2})', fractionalSecond: '(\\d{1,3})', dayPeriod: '(\\D+?)' };
// The parts a pattern can skip. Each is a word of the locale, matched by the words the formatter writes.
const WORD_PARTS = ['weekday', 'era'];
// Han, Hangul and Kana field names are whole words (年, 월), shown once.
const WHOLE_WORD_NAME = /^[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]+$/u;
const LATIN_TOKENS = { year: 'Y', month: 'M', day: 'D' };

// The letters a placeholder shows for each field, as native date inputs do - the
// initial of the locale's own field name (TT.MM.JJJJ, jj/mm/aaaa), a CJK name
// once (年/月/日), or Latin letters where those would be ambiguous.
function placeholderTokens(locale, parts) {
  const lengths = { year: parts.find((p) => p.type === 'year').value.length === 2 ? 2 : 4, month: 2, day: 2 };
  let names;
  try {
    const displayNames = new Intl.DisplayNames(locale, { type: 'dateTimeField' });
    names = { year: displayNames.of('year'), month: displayNames.of('month'), day: displayNames.of('day') };
  } catch {
    names = undefined;
  }
  const initial = (name) => [...name][0];
  const text = parts.map((p) => p.value).join('');
  const localized =
    names &&
    Object.values(names).every(Boolean) &&
    new Set(Object.values(names).map(initial)).size === 3 &&
    // A CJK name the format already writes (2001年3月5日) would read twice.
    !Object.values(names).some((name) => WHOLE_WORD_NAME.test(name) && text.includes(name));
  const tokens = {};
  for (const field of ['year', 'month', 'day']) {
    if (!localized) tokens[field] = LATIN_TOKENS[field].repeat(lengths[field]);
    else if (WHOLE_WORD_NAME.test(names[field])) tokens[field] = names[field];
    else tokens[field] = initial(names[field]).repeat(lengths[field]);
  }
  return tokens;
}

const isField = (part) => part.type === 'year' || part.type === 'month' || part.type === 'day';

// A text without a locale's invisible marks and with plain spaces, as it is read and as the literals it is read with are written.
const plain = (text) => text.replace(BIDI_MARKS, '').replace(ODD_SPACES, ' ');

// A literal of the format as a pattern. Each space is optional, since people type "18.6.2027" for "18. 6. 2027".
// A literal of spaces alone between two numbers keeps one, or a run of digits would read as a date.
function literalPattern(value, betweenNumbers) {
  const text = plain(value);
  if (betweenNumbers && text && !text.trim()) return '\\s+';
  return text.replace(REGEX_SPECIALS, '\\$&').replace(/ /g, '\\s*');
}

// The locale's separator is the first literal after a field. One before it is a
// prefix (the "#" of tok) or the comma after a weekday.
function separatorOf(parts) {
  return parts.slice(parts.findIndex(isField) + 1).find((p) => p.type === 'literal')?.value ?? '';
}

// A date built from fields is real only when every field survives, where the Date
// constructor rolls 31 February over into March. The fields are set with
// `setFullYear`, since the constructor reads a year below 100 as a year of the 1900s.
function dateFromFields(year, month, day) {
  const d = new Date(2000, 0, 1);
  d.setFullYear(year, month - 1, day);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day ? d : new Date(NaN);
}

function isoDateToParts(value) {
  const iso = ISO_DATE.exec(value);
  return iso ? dateFromFields(parseInt(iso[1]), parseInt(iso[2]), parseInt(iso[3])) : null;
}

/**
 * Reads a value as the `Date` constructor does, except for the day of an ISO date.
 * An ISO `YYYY-MM-DD` date is a local day, without the timezone drift of the constructor.
 * An ISO date or date-time whose day does not exist, `2026-02-31` or `2026-02-31T10:00`,
 * is an invalid date, where the constructor rolls it over into March.
 */
export function dateFromString(value) {
  const day = isoDateToParts(value);
  if (day) return day;
  const lead = ISO_DATE_TIME.exec(value);
  if (lead && isNaN(dateFromFields(parseInt(lead[1]), parseInt(lead[2]), parseInt(lead[3])))) return new Date(NaN);
  return new Date(value);
}

/**
 * Coerce an arbitrary model value into a `Date`. Accepts a `Date`, a timestamp,
 * an ISO `YYYY-MM-DD` string (parsed without timezone drift) or anything the
 * `Date` constructor understands. Returns `undefined` for empty input, and an
 * invalid date for an ISO day that does not exist.
 */
export function toDate(value) {
  if (value === null || value === undefined || value === '') return undefined;
  if (value instanceof Date) return value;
  if (typeof value === 'number') return new Date(value);
  return dateFromString(value);
}

// The date a value stands for, or `undefined` for an empty value and for one that is not a date.
// `seen` is told which of the two it was. It gets the value as text when it is not a date, and `null` otherwise.
// Shared by the `x-h-date-format` directive and the `$dateFormat` magic, which report such a value in their own way.
function readDate(value, seen) {
  const d = toDate(value);
  const unreadable = d !== undefined && isNaN(d);
  seen(unreadable ? String(value) : null);
  return unreadable ? undefined : d;
}

/**
 * Build a reusable date formatter/parser bound to a locale and display options.
 *
 * @param {{
 *   locale?: string,
 *   options?: Intl.DateTimeFormatOptions,
 *   delimiter?: string,        // override the locale's field separator
 *   order?: string,            // field order as a 'Y'/'M'/'D' string, e.g. 'DMY'
 *   rangeSeparator?: string,   // string between start/end in range output (default ' - ')
 * }} [config]
 * @returns {{
 *   format: (date: Date) => string,
 *   parse: (value: string) => Date,              // with the time, when the format shows one
 *   formatRange: (start?: Date, end?: Date) => string|undefined,
 *   parseRange: (value: string) => { start: Date, end?: Date },
 *   rangeSeparator: string,
 *   locale: string|undefined,
 *   formatter: Intl.DateTimeFormat,
 *   placeholder: string|undefined,               // the format as a typing hint, e.g. 'mm/dd/yyyy'
 * }}
 */
export function createDateFormatter(config = {}) {
  const locale = config.locale || undefined;
  const delimiter = config.delimiter;
  const order = config.order;
  const rangeSeparator = config.rangeSeparator !== undefined ? config.rangeSeparator : ' - ';
  const formatter = config.options ? new Intl.DateTimeFormat(locale, config.options) : new Intl.DateTimeFormat(locale);

  // The parser is built by the first `parse` or the first read of `placeholder`.
  // A formatter that only formats, as the directive and `$dateFormat` do, never pays for it.
  let parserBuilt = false;
  let inputParser = null;
  let digitNormalizer = null;
  // Whether the calendar is the Gregorian one. Dates of another calendar are read only as ISO.
  let gregorian = true;
  // The display format as a typing hint (mm/dd/yyyy), set only for a format with a pattern parser.
  let placeholder = undefined;

  const digits = (text) => (digitNormalizer ? digitNormalizer(text) : text);

  // An hour as the formatter writes it, by its number and its day period.
  const hourKey = (hour, period) =>
    `${parseInt(digits(String(hour)))}|${plain(period ?? '')
      .trim()
      .toLowerCase()}`;

  function fieldOrderFromParts(parts) {
    return order ? [...order].map((c) => dateOrderMap[c]) : parts.filter((p) => p.type === 'year' || p.type === 'month' || p.type === 'day').map((p) => p.type);
  }

  function buildInputParser() {
    parserBuilt = true;
    const probe = new Date(2001, 2, 5);
    const parts = formatter.formatToParts(probe);

    // A calendar other than the Gregorian one (Solar Hijri for fa-IR, Buddhist for th-TH) needs a
    // conversion this parser does not do, and the browser reads its dates as Gregorian ones, month first.
    // Such a format gets no pattern, and `parse` reads only an ISO date for it.
    const { calendar: resolvedCalendar, locale: resolvedLocale } = formatter.resolvedOptions();
    if (resolvedCalendar !== 'gregory' && resolvedCalendar !== 'iso8601') {
      inputParser = null;
      digitNormalizer = null;
      gregorian = false;
      return;
    }

    // Build a digit normalizer for locales that use non-ASCII numerals (e.g. Arabic-Indic for ar-SA).
    const nf = new Intl.NumberFormat(resolvedLocale);
    if (nf.format(1) !== '1') {
      const digitMap = {};
      for (let i = 0; i <= 9; i++) digitMap[nf.format(i)] = String(i);
      digitNormalizer = (str) => str.replace(/./gu, (c) => digitMap[c] ?? c);
    }

    const monthPart = parts.find((p) => p.type === 'month');
    const normalizedMonth = monthPart ? (digitNormalizer ? digitNormalizer(monthPart.value) : monthPart.value) : null;
    if (normalizedMonth && !/^\d/.test(normalizedMonth)) {
      inputParser = null;
      return;
    }

    // Only a plain year/month/day format has a hint. A field keeps any text around its digits, such as the 월 of a Korean 3월.
    const hinted = parts.every((p) => p.type === 'year' || p.type === 'month' || p.type === 'day' || p.type === 'literal');
    const tokens = hinted && parts.some((p) => p.type === 'year') ? placeholderTokens(resolvedLocale, parts) : null;
    const hint = (part) => (digitNormalizer ? digitNormalizer(part.value) : part.value).replace(/\d+/, tokens[part.type]);

    if (order === undefined && delimiter === undefined) {
      // Default: the pattern follows every part of the format, so it reads the text `format` writes.
      const isTime = (part) => !!part && part.type in TIME_PARTS;
      // A number, which a separator of spaces alone has to keep apart from the next one.
      const isNumber = (part) => !!part && (isField(part) || (isTime(part) && part.type !== 'dayPeriod'));
      const indexesOf = (test) => parts.flatMap((part, i) => (test(part) ? [i] : []));
      const fieldIndexes = indexesOf(isField);
      const timeIndexes = indexesOf(isTime);
      const first = fieldIndexes[0];
      const last = fieldIndexes[fieldIndexes.length - 1];
      let timeStart = timeIndexes[0];
      let timeEnd = timeIndexes[timeIndexes.length - 1];

      // No pattern without all three fields, with a part that cannot be read, such as a time zone name,
      // or with a time written between the fields of the date. `parse` leaves the text of such a format to the browser.
      const readable = parts.every((part) => isField(part) || isTime(part) || part.type === 'literal' || WORD_PARTS.includes(part.type));
      if (fieldIndexes.length !== 3 || !readable || fieldIndexes.some((i) => i > timeStart && i < timeEnd)) {
        inputParser = null;
        return;
      }

      // The hour a text stands for is looked up among the 24 hours as the formatter writes them.
      // That reads a 12-hour clock, one that counts its hours from 0 (ja-JP) and the locale's own day periods without any clock arithmetic.
      let hours = null;
      if (timeIndexes.length) {
        hours = new Map();
        for (let hour = 0; hour < 24; hour++) {
          const written = formatter.formatToParts(new Date(2001, 2, 5, hour));
          hours.set(hourKey(written.find((p) => p.type === 'hour')?.value, written.find((p) => p.type === 'dayPeriod')?.value), hour);
        }
        // A time without an hour, or with two hours written alike, cannot be read.
        if (hours.size !== 24) {
          inputParser = null;
          return;
        }
        // The time can be left out as a whole, together with the literal that joins it to the date.
        if (first < timeStart) {
          if (parts[timeStart - 1].type === 'literal') timeStart--;
        } else if (parts[timeEnd + 1]?.type === 'literal') timeEnd++;
      }

      // The words a weekday or an era takes, as a group that can be left out. They are matched
      // by name, since a name can hold a digit (the Vietnamese "Thứ 6" for Friday).
      const wordsOf = (type) => {
        const words = new Set();
        for (let day = 0; day < 7; day++) words.add(formatter.formatToParts(new Date(2001, 2, 5 + day)).find((p) => p.type === type).value);
        const patterns = [...words].sort((a, b) => b.length - a.length).map((word) => literalPattern(digits(word)));
        return `(?:${patterns.join('|')})?`;
      };

      let regexStr = '^';
      const fieldOrder = [];
      for (const [i, part] of parts.entries()) {
        const inTime = i >= timeStart && i <= timeEnd;
        if (i === timeStart) regexStr += '(?:';
        if (part.type === 'year') {
          regexStr += '(\\d{2,4})';
          fieldOrder.push('year');
        } else if (part.type === 'month' || part.type === 'day') {
          regexStr += '(\\d{1,2})';
          fieldOrder.push(part.type);
        } else if (isTime(part)) {
          regexStr += TIME_PARTS[part.type];
          fieldOrder.push(part.type);
        } else if (part.type === 'literal') {
          const pattern = literalPattern(part.value, isNumber(parts[i - 1]) && isNumber(parts[i + 1]));
          // People type the fields and their separators, not a locale's prefix or suffix (the bg-BG " г.").
          // Inside the time, which is optional as a whole, every literal is needed.
          if (pattern) regexStr += !inTime && (i < first || i > last) ? `(?:${pattern})?` : pattern;
        } else {
          regexStr += wordsOf(part.type);
        }
        if (i === timeEnd) regexStr += ')?';
      }
      // Without regard to case, so a typed "pm" or "fri" is read.
      inputParser = { regex: new RegExp(regexStr + '$', 'i'), fieldOrder, hours };
      if (tokens) placeholder = parts.map((p) => (p.type === 'literal' ? p.value : hint(p))).join('');
      return;
    }

    // Custom order or delimiter: format() strips locale prefix/suffix, so regex needs only fields + sep.
    const sep = delimiter !== undefined ? delimiter : separatorOf(parts);
    const fieldOrder = fieldOrderFromParts(parts);
    if (fieldOrder.length !== 3 || fieldOrder.some((f) => f === undefined)) {
      inputParser = null;
      return;
    }

    const regexStr = '^' + fieldOrder.map((f) => (f === 'year' ? '(\\d{2,4})' : '(\\d{1,2})')).join(literalPattern(sep, true)) + '$';
    inputParser = { regex: new RegExp(regexStr), fieldOrder };
    if (tokens) placeholder = fieldOrder.map((f) => hint(parts.find((p) => p.type === f))).join(sep);
  }

  function format(d) {
    if (delimiter === undefined && order === undefined) return formatter.format(d);

    const parts = formatter.formatToParts(d);
    const sep = delimiter !== undefined ? delimiter : separatorOf(parts);
    const fieldValues = {};
    for (const p of parts) {
      if (p.type === 'year' || p.type === 'month' || p.type === 'day') fieldValues[p.type] = p.value;
    }
    return fieldOrderFromParts(parts)
      .map((f) => fieldValues[f])
      .join(sep);
  }

  function parse(value) {
    if (!parserBuilt) buildInputParser();
    const text = plain(String(value)).trim();
    // The display format comes before ISO, which a year-day-month format written with
    // hyphens looks like. ISO would read its 2027-05-03, 5 March, as 3 May.
    const match = inputParser && inputParser.regex.exec(digits(text));
    if (match) {
      const fields = {};
      inputParser.fieldOrder.forEach((field, i) => {
        fields[field] = match[i + 1];
      });
      const year = parseInt(fields.year);
      const d = dateFromFields(year < 100 ? 2000 + year : year, parseInt(fields.month), parseInt(fields.day));
      // The format has no time, or the text leaves it out.
      if (fields.hour === undefined) return d;
      const hour = inputParser.hours.get(hourKey(fields.hour, fields.dayPeriod));
      const minute = parseInt(fields.minute ?? 0);
      const second = parseInt(fields.second ?? 0);
      // An hour the formatter never writes, such as 13 PM or one without its day period, is no time.
      if (hour === undefined || minute > 59 || second > 59) return new Date(NaN);
      d.setHours(hour, minute, second, parseInt((fields.fractionalSecond ?? '').padEnd(3, '0')));
      return d;
    }
    const iso = isoDateToParts(text);
    if (iso) return iso;
    // A value in neither the display format nor ISO is refused rather than handed to the browser, which reads
    // a day-first 06/09/2026 month first and a date of another calendar as a Gregorian one.
    if (inputParser || !gregorian) return new Date(NaN);
    // The value as it was given, since the browser would read more of the cleaned text, month first.
    // No value is no date, where the Date constructor reads null as 1 January 1970.
    return new Date(value ?? NaN);
  }

  function formatRange(start, end) {
    if (!start) return undefined;
    return end ? `${format(start)}${rangeSeparator}${format(end)}` : format(start);
  }

  function parseRange(value) {
    const parts = String(value).split(rangeSeparator);
    // A range is two dates. A third one would be dropped without a word, so the whole text is refused.
    if (parts.length > 2) return { start: new Date(NaN), end: undefined };
    const start = parse((parts[0] ?? '').trim());
    const end = parts.length > 1 ? parse((parts[1] ?? '').trim()) : undefined;
    return { start, end };
  }

  return {
    format,
    parse,
    formatRange,
    parseRange,
    rangeSeparator,
    locale,
    formatter,
    get placeholder() {
      if (!parserBuilt) buildInputParser();
      return placeholder;
    },
  };
}

/**
 * Registers the date-format plugin surface:
 *
 * - `x-h-date-format` directive - render a date value (or the element's own
 *   text content) as a locale-aware date string into the element's text
 *   content. Value source: the directive expression (a `Date`, timestamp, ISO
 *   string, or `{ start, end }` when `data-range="true"`); when there is no
 *   expression the element's current text content is used as the source value.
 *   Formatting is configured with `data-locale`, `data-order` (e.g. `DMY`),
 *   `data-delimiter`, `data-range`, `data-range-separator` and `data-options`
 *   (a JSON `Intl.DateTimeFormat` options object). Changing any of these
 *   re-renders. When `data-locale` is absent the locale falls back to the
 *   document's `<html lang>` then the browser locale (see `resolveLocale`).
 * - `$dateFormat` magic - the same formatting engine for use in Alpine
 *   expressions. `$dateFormat(value, config?)` returns a formatted string (or
 *   a formatted range when `value` is a `{ start, end }` object), and
 *   `$dateFormat.with(config?)` returns the full formatter object (with
 *   `format`/`parse`/`formatRange`/`parseRange`) for cases that also need to
 *   parse input back into a `Date`. Both apply the same locale fallback when
 *   `config.locale` is not set.
 *
 * Both show nothing for an empty value and for one that is not a date, and
 * report the second kind with a console warning.
 */
export default function (Alpine) {
  Alpine.directive('h-date-format', (el, { expression, original }, { effect, evaluateLater, cleanup }) => {
    const sourceText = expression ? null : el.textContent.trim();
    const getValue = expression ? evaluateLater(expression) : null;
    let formatter = build();

    // The value last reported as not a date, kept for the single value and for the start and the end of a range.
    // It is reported once, not on every render, and again only after another value was shown in its place.
    const reported = {};

    // The date of a value, or `undefined` for an empty one and for one that is not a date, which is reported.
    const read = (value, name) =>
      readDate(value, (unreadable) => {
        if (unreadable !== null && unreadable !== reported[name]) console.warn(`${original}: ${name} is not a valid date - ${unreadable}`);
        reported[name] = unreadable;
      });

    function build() {
      const config = {};
      config.locale = resolveLocale(el.getAttribute('data-locale'));
      const order = el.getAttribute('data-order');
      if (order) config.order = order;
      if (el.hasAttribute('data-delimiter')) config.delimiter = el.getAttribute('data-delimiter');
      if (el.hasAttribute('data-range-separator')) config.rangeSeparator = el.getAttribute('data-range-separator');
      const options = el.getAttribute('data-options');
      if (options) {
        try {
          config.options = JSON.parse(options);
        } catch {
          console.error('x-h-date-format: data-options must be a valid JSON object');
        }
      }
      return createDateFormatter(config);
    }

    function render(value) {
      let out;
      if (el.getAttribute('data-range') === 'true') {
        const { start, end } = value || {};
        const validStart = read(start, 'start');
        const validEnd = read(end, 'end');
        out = validStart ? (formatter.formatRange(validStart, validEnd) ?? '') : '';
        el.removeAttribute('datetime');
      } else {
        const d = read(value, 'value');
        out = d ? formatter.format(d) : '';
        // Keep a machine-readable value on <time> elements.
        if (el.tagName === 'TIME') {
          if (d) el.setAttribute('datetime', `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
          else el.removeAttribute('datetime');
        }
      }
      el.textContent = out;
    }

    function refresh() {
      if (getValue) getValue((value) => render(value));
      else render(sourceText);
    }

    if (getValue) effect(() => getValue((value) => render(value)));
    else refresh();

    // Re-render when any formatting attribute changes, and when the page switches to a language that changes the locale.
    const rebuild = () => {
      formatter = build();
      refresh();
    };
    const observer = new MutationObserver(rebuild);
    observer.observe(el, {
      attributes: true,
      attributeFilter: ['data-locale', 'data-order', 'data-delimiter', 'data-range', 'data-range-separator', 'data-options'],
    });
    cleanup(
      observeDocumentLanguage(() => {
        if (resolveLocale(el.getAttribute('data-locale')) !== formatter.locale) rebuild();
      })
    );

    cleanup(() => observer.disconnect());
  });

  // The values each element has reported as not a date. One expression can format several values and
  // runs again with every change of the data it reads, so the last value alone would not tell a repeat
  // from a new one. Each value is reported once for its element.
  const reportedByElement = new WeakMap();

  // The document's language, read by the magic so that an expression that formats with it runs again when the page switches language.
  // Made on first use and kept for the page's lifetime, like the i18next plugin's listeners.
  let documentLanguage;
  const readDocumentLanguage = () => {
    if (!documentLanguage) {
      documentLanguage = Alpine.reactive({ tag: document.documentElement.lang });
      observeDocumentLanguage(() => {
        documentLanguage.tag = document.documentElement.lang;
      });
    }
    return documentLanguage.tag;
  };

  Alpine.magic('dateFormat', (el) => {
    const make = (config) => {
      readDocumentLanguage();
      return createDateFormatter({ ...config, locale: resolveLocale(config && config.locale) });
    };

    // The date of a value, or `undefined` for an empty one and for one that is not a date, which is reported.
    const read = (value, name) =>
      readDate(value, (unreadable) => {
        if (unreadable === null) return;
        if (!reportedByElement.has(el)) reportedByElement.set(el, new Set());
        const reported = reportedByElement.get(el);
        const report = `$dateFormat: ${name} is not a valid date - ${unreadable}`;
        if (!reported.has(report)) console.warn(report);
        reported.add(report);
      });

    const fn = (value, config) => {
      const formatter = make(config || {});
      // A `{ start, end }` object formats as a range; anything else is a single date.
      if (value && typeof value === 'object' && !(value instanceof Date) && 'start' in value) {
        const start = read(value.start, 'start');
        const end = read(value.end, 'end');
        return start ? (formatter.formatRange(start, end) ?? '') : '';
      }
      const d = read(value, 'value');
      return d ? formatter.format(d) : '';
    };
    fn.with = (config) => make(config || {});
    return fn;
  });
}
