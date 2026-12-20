// Hijri (Umm al-Qura) <-> Gregorian conversion on top of the calendar data
// already shipped in every modern JavaScript engine (Intl / ICU).
//
// Dates are handled as plain { year, month, day } objects with 1-based months,
// and internally as "day numbers": whole days since 1970-01-01 (UTC).
// This keeps every calculation free of time zones and daylight saving.

const DAY_MS = 86400000;

export const HIJRI_MONTHS = Object.freeze({
  ar: Object.freeze([
    'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
    'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة',
  ]),
  en: Object.freeze([
    'Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhirah',
    'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhu al-Qadah', 'Dhu al-Hijjah',
  ]),
});

export const GREGORIAN_MONTHS = Object.freeze({
  ar: Object.freeze([
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
  ]),
  en: Object.freeze([
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ]),
});

export const WEEKDAYS = Object.freeze({
  ar: Object.freeze(['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']),
  en: Object.freeze(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']),
});

// Umm al-Qura tables in ICU cover 1300-1600 AH. Outside that range engines fall
// back to an arithmetic calendar, so we refuse rather than return a guess.
export const HIJRI_MIN_YEAR = 1300;
export const HIJRI_MAX_YEAR = 1600;

let formatter;
function hijriFormatter() {
  formatter ??= new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    timeZone: 'UTC',
  });
  return formatter;
}

function isInt(n) {
  return typeof n === 'number' && Number.isInteger(n);
}

/** Day number (days since 1970-01-01) of a Gregorian date. */
export function gregorianToDayNumber(year, month, day) {
  if (!isInt(year) || !isInt(month) || !isInt(day)) {
    throw new TypeError('gregorianToDayNumber expects integer year, month and day');
  }
  const d = new Date(0);
  d.setUTCFullYear(year, month - 1, day); // setUTCFullYear handles years < 100 correctly
  const n = d.getTime() / DAY_MS;
  const back = dayNumberToGregorian(n);
  if (back.year !== year || back.month !== month || back.day !== day) {
    throw new RangeError(`Invalid Gregorian date ${year}-${month}-${day}`);
  }
  return n;
}

/** Gregorian { year, month, day } for a day number. */
export function dayNumberToGregorian(n) {
  const d = new Date(n * DAY_MS);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/** Hijri { year, month, day } for a day number. */
export function dayNumberToHijri(n) {
  if (!isInt(n)) throw new TypeError('dayNumberToHijri expects an integer day number');
  const parts = hijriFormatter().formatToParts(new Date(n * DAY_MS + DAY_MS / 2));
  const out = { year: 0, month: 0, day: 0 };
  for (const p of parts) {
    if (p.type === 'year' || p.type === 'month' || p.type === 'day') out[p.type] = Number(p.value);
  }
  return out;
}

// A rough, monotonic position of a Hijri date on the day axis, used only to
// steer the search in hijriToDayNumber. Mean lunar month: 29.530588 days.
function approxHijriDay(year, month, day) {
  return Math.floor(((year - 1) * 12 + (month - 1)) * 29.530588) + day;
}

const HIJRI_EPOCH = -492148; // 0622-07-19 (Gregorian), 1 Muharram 1 AH by the arithmetic calendar

// Strictly increasing key for comparing two Hijri dates (days are at most 30).
function hijriKey(year, month, day) {
  return ((year - 1) * 12 + (month - 1)) * 30 + day;
}

function firstOfHijriMonth(year, month) {
  let n = HIJRI_EPOCH + approxHijriDay(year, month, 1) - 1;
  for (let i = 0; i < 12; i++) {
    const h = dayNumberToHijri(n);
    const delta = hijriKey(year, month, 1) - hijriKey(h.year, h.month, h.day);
    if (delta === 0) return n;
    n += delta;
  }
  throw new Error(`Could not locate 1/${month}/${year} AH`);
}

function checkHijri(year, month, day) {
  if (!isInt(year) || !isInt(month) || !isInt(day)) {
    throw new TypeError('Hijri year, month and day must be integers');
  }
  if (year < HIJRI_MIN_YEAR || year > HIJRI_MAX_YEAR) {
    throw new RangeError(`Hijri year must be between ${HIJRI_MIN_YEAR} and ${HIJRI_MAX_YEAR}, received ${year}`);
  }
  if (month < 1 || month > 12) throw new RangeError(`Hijri month must be 1-12, received ${month}`);
  if (day < 1 || day > 30) throw new RangeError(`Hijri day must be 1-30, received ${day}`);
}

/** Number of days (29 or 30) in a Hijri month. */
export function hijriMonthLength(year, month) {
  checkHijri(year, month, 1);
  const first = firstOfHijriMonth(year, month);
  return dayNumberToHijri(first + 29).day === 30 ? 30 : 29;
}

/** Day number of a Hijri date. Throws RangeError for dates that do not exist (e.g. 30th of a 29-day month). */
export function hijriToDayNumber(year, month, day) {
  checkHijri(year, month, day);
  const n = firstOfHijriMonth(year, month) + day - 1;
  const h = dayNumberToHijri(n);
  if (h.month !== month) {
    throw new RangeError(`${HIJRI_MONTHS.en[month - 1]} ${year} AH has only 29 days`);
  }
  return n;
}

/** True when the Hijri date exists in the Umm al-Qura calendar. */
export function isValidHijri(year, month, day) {
  try {
    hijriToDayNumber(year, month, day);
    return true;
  } catch {
    return false;
  }
}

function toDayNumber(input) {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) throw new RangeError('Invalid Date');
    // A Date means the calendar day the user sees, so read it in local time.
    return gregorianToDayNumber(input.getFullYear(), input.getMonth() + 1, input.getDate());
  }
  if (typeof input === 'string') {
    const m = /^(-?\d{4,})-(\d{2})-(\d{2})$/.exec(input.trim());
    if (!m) throw new RangeError(`Expected a YYYY-MM-DD string, received "${input}"`);
    return gregorianToDayNumber(Number(m[1]), Number(m[2]), Number(m[3]));
  }
  if (input && typeof input === 'object') {
    return gregorianToDayNumber(input.year, input.month, input.day);
  }
  throw new TypeError('Expected a Date, a YYYY-MM-DD string or { year, month, day }');
}

/**
 * Convert a Gregorian date to Hijri (Umm al-Qura).
 * @param {Date | string | {year:number, month:number, day:number}} [input] defaults to today
 */
export function toHijri(input = new Date()) {
  const h = dayNumberToHijri(toDayNumber(input));
  if (h.year < HIJRI_MIN_YEAR || h.year > HIJRI_MAX_YEAR) {
    throw new RangeError(`Date is outside the Umm al-Qura range (${HIJRI_MIN_YEAR}-${HIJRI_MAX_YEAR} AH)`);
  }
  return h;
}

/** Convert a Hijri (Umm al-Qura) date to Gregorian { year, month, day }. */
export function toGregorian(year, month, day) {
  if (year && typeof year === 'object') ({ year, month, day } = year);
  return dayNumberToGregorian(hijriToDayNumber(year, month, day));
}

/** Add whole Hijri months, clamping the day to the target month's length (30 Shaban + 1 month → 29 or 30 Ramadan). */
export function addHijriMonths(date, months) {
  if (!isInt(months)) throw new TypeError('months must be an integer');
  const index = date.year * 12 + (date.month - 1) + months;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  const day = Math.min(date.day, hijriMonthLength(year, month));
  return { year, month, day };
}

/** Whole days from date a to date b (both Hijri). Negative when b is earlier. */
export function hijriDiffDays(a, b) {
  return hijriToDayNumber(b.year, b.month, b.day) - hijriToDayNumber(a.year, a.month, a.day);
}

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Write a number with Arabic-Indic digits. */
export function arabicDigits(value) {
  return String(value).replace(/[0-9]/g, (d) => ARABIC_DIGITS[d]);
}

/**
 * Format a Hijri date.
 * formatHijri({ year: 1448, month: 7, day: 12 })                     → "١٢ رجب ١٤٤٨ هـ"
 * formatHijri({ year: 1448, month: 7, day: 12 }, { lang: 'en' })     → "12 Rajab 1448 AH"
 * @param {{year:number, month:number, day:number}} date
 * @param {{lang?: 'ar'|'en', digits?: 'arabic'|'latin', weekday?: boolean, era?: boolean}} [options]
 */
export function formatHijri(date, options = {}) {
  const lang = options.lang === 'en' ? 'en' : 'ar';
  const digits = options.digits ?? (lang === 'ar' ? 'arabic' : 'latin');
  const num = (n) => (digits === 'arabic' ? arabicDigits(n) : String(n));
  const n = hijriToDayNumber(date.year, date.month, date.day);
  let text = `${num(date.day)} ${HIJRI_MONTHS[lang][date.month - 1]} ${num(date.year)}`;
  if (options.era !== false) text += lang === 'ar' ? ' هـ' : ' AH';
  if (options.weekday) {
    const wd = WEEKDAYS[lang][weekdayOf(n)];
    text = lang === 'ar' ? `${wd}، ${text}` : `${wd}, ${text}`;
  }
  return text;
}

/** Format a Gregorian date in the same style as formatHijri. */
export function formatGregorian(date, options = {}) {
  const lang = options.lang === 'en' ? 'en' : 'ar';
  const digits = options.digits ?? (lang === 'ar' ? 'arabic' : 'latin');
  const num = (n) => (digits === 'arabic' ? arabicDigits(n) : String(n));
  const n = toDayNumber(date);
  const g = dayNumberToGregorian(n);
  let text = `${num(g.day)} ${GREGORIAN_MONTHS[lang][g.month - 1]} ${num(g.year)}`;
  if (options.era) text += lang === 'ar' ? ' م' : ' CE';
  if (options.weekday) {
    const wd = WEEKDAYS[lang][weekdayOf(n)];
    text = lang === 'ar' ? `${wd}، ${text}` : `${wd}, ${text}`;
  }
  return text;
}

/** Weekday of a day number: 0 = Sunday ... 6 = Saturday. */
export function weekdayOf(n) {
  return (((n + 4) % 7) + 7) % 7; // 1970-01-01 was a Thursday
}

/** ISO YYYY-MM-DD for a Gregorian { year, month, day }. */
export function toISODate(g) {
  const y = g.year < 0 ? '-' + String(-g.year).padStart(4, '0') : String(g.year).padStart(4, '0');
  return `${y}-${String(g.month).padStart(2, '0')}-${String(g.day).padStart(2, '0')}`;
}
