// Whether the locale's 12-hour clock counts the hours from 0 to 11 instead of 1 to 12.
function countsFrom0(locale) {
  return new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true }).resolvedOptions().hourCycle === 'h11';
}

// The answers below are kept per locale. Every time picker asks for them when it starts, each one costs
// several `Intl.DateTimeFormat` objects, and a page can hold many pickers of one locale, such as a table column of times.
const periodsByLocale = new Map();
const uses12HourByLocale = new Map();

/**
 * The locale's words for the two day periods, as its own 12-hour clock writes
 * them (`AM`/`PM` in en-US, `午前`/`午後` in ja-JP), `first` when the
 * locale writes the day period before the hour, and `h11` when its 12-hour
 * clock counts the hours from 0 to 11 (`午前 00:05` in ja-JP).
 * Every caller of one locale gets the same object, which is frozen for that reason.
 */
export function dayPeriods(locale) {
  let periods = periodsByLocale.get(locale);
  if (!periods) {
    const format = new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true });
    const parts = (hour) => format.formatToParts(new Date(2000, 0, 1, hour));
    const word = (hour) => parts(hour).find((part) => part.type === 'dayPeriod').value;
    const types = parts(10).map((part) => part.type);
    // Engines on the rule before ECMA-402 2024 (Chrome and Edge before 124) count every locale with a 24-hour clock from 0.
    // Such an engine says so for en-GB too, which counts from 1, so its answer is not taken.
    const h11 = countsFrom0(locale) && !countsFrom0('en-GB');
    periods = Object.freeze({ am: word(10), pm: word(14), first: types.indexOf('dayPeriod') < types.indexOf('hour'), h11 });
    periodsByLocale.set(locale, periods);
  }
  return periods;
}

// Zero-pad a number to two digits (e.g. 5 -> "05").
export function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`;
}

// Convert a "HH:MM" string to minutes since midnight, and back.
export function timeToMins(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export function minsToTime(mins) {
  return `${pad2(Math.floor(mins / 60))}:${pad2(mins % 60)}`;
}

/**
 * Format a number of seconds as an elapsed-time clock: "m:ss" (e.g. "1:05"),
 * or "h:mm:ss" once it reaches an hour. Returns "0:00" for NaN/negative/empty
 * input (native `audio.duration` is NaN until metadata loads).
 */
export function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${m}:${pad2(s)}`;
}

/**
 * Parse a 24-hour "HH:mm" / "HH:mm:ss" string into its parts. When
 * `convertTo12` is true the hour is converted to 12-hour form, 1-12 or with
 * `h11` 0-11, and a `period` (`am` or `pm`) is produced. Returns null parts
 * for an empty input.
 */
export function getSelectedTime(rawTime, convertTo12, h11 = false) {
  let hour = null;
  let minute = null;
  let second = null;
  let period = null;
  if (rawTime && rawTime.length > 0) {
    const timeParts = rawTime.split(':');
    const h24 = parseInt(timeParts[0], 10);
    minute = timeParts[1];
    if (timeParts.length === 3) {
      second = timeParts[2];
    }
    if (convertTo12) {
      period = h24 >= 12 ? 'pm' : 'am';
      const h12 = h11 ? h24 % 12 : h24 % 12 || 12;
      hour = h12 < 10 ? `0${h12}` : h12.toString();
    } else {
      hour = h24 < 10 ? `0${h24}` : h24.toString();
    }
  }
  return { hour, minute, second, period };
}

/**
 * Convert selected time parts back to a 24-hour "HH:mm" / "HH:mm:ss" string.
 * The hour is interpreted as 12-hour (with `parts.period`) when `is12Hour`, counted from 1 or from 0 alike.
 * Assumes the required parts are present.
 */
export function partsToValue24(parts, { is12Hour = false, seconds = false } = {}) {
  let h24;
  if (is12Hour) {
    const h12 = parseInt(parts.hour, 10);
    if (parts.period === 'am') {
      h24 = h12 === 12 ? 0 : h12;
    } else {
      h24 = h12 === 12 ? 12 : h12 + 12;
    }
  } else {
    h24 = parseInt(parts.hour, 10);
  }
  const h24Str = h24 < 10 ? `0${h24}` : h24.toString();
  return seconds ? `${h24Str}:${parts.minute}:${parts.second}` : `${h24Str}:${parts.minute}`;
}

// Whether the value is a 24-hour time, "HH:mm" or "HH:mm:ss". The hour may be written with one digit.
export function isTime(value) {
  const match = /^(\d{1,2}):[0-5]\d(:[0-5]\d)?$/.exec(value);
  return !!match && Number(match[1]) < 24;
}

/**
 * Format a 24-hour value for display, with seconds when `seconds` is set and
 * without them otherwise, on a 24-hour clock or as 12-hour with the day period
 * from `periods` (see `dayPeriods`) on the side the locale writes it.
 * Returns an empty string for an empty value.
 */
export function formatTimeDisplay(value24h, { is12Hour = false, seconds = false, periods } = {}) {
  if (!value24h) return '';
  const { hour, minute, second, period } = getSelectedTime(value24h, is12Hour, is12Hour && periods.h11);
  const time = seconds ? `${hour}:${minute}:${second ?? '00'}` : `${hour}:${minute}`;
  if (!is12Hour) return time;
  return periods.first ? `${periods[period]} ${time}` : `${time} ${periods[period]}`;
}

/**
 * The 24-hour value of a text that `formatTimeDisplay` wrote on a 12-hour
 * clock with these `periods`, or `undefined` for any other text.
 * A browser that restores the fields of a page after a reload writes that text
 * back into the input, where it would otherwise be read as a 24-hour value.
 */
export function parseTimeDisplay(text, periods) {
  for (const period of ['am', 'pm']) {
    const word = periods[period];
    let time;
    if (periods.first && text.startsWith(`${word} `)) time = text.slice(word.length + 1);
    else if (!periods.first && text.endsWith(` ${word}`)) time = text.slice(0, -word.length - 1);
    if (time && /^\d\d:\d\d(:\d\d)?$/.test(time)) {
      const [hour, minute, second] = time.split(':');
      return partsToValue24({ hour, minute, second, period }, { is12Hour: true, seconds: second !== undefined });
    }
  }
}

// Whether the locale writes the time with a 12-hour clock (hour cycle h11 or h12).
export function localeUses12Hour(locale) {
  let uses12Hour = uses12HourByLocale.get(locale);
  if (uses12Hour === undefined) {
    uses12Hour = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hour12 === true;
    uses12HourByLocale.set(locale, uses12Hour);
  }
  return uses12Hour;
}

/**
 * Current wall-clock time as a 24-hour "HH:mm" / "HH:mm:ss" string.
 */
export function getSystemTime({ seconds = false } = {}) {
  const d = new Date();
  return seconds ? `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}` : `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
