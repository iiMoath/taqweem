import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  toHijri,
  toGregorian,
  hijriMonthLength,
  hijriToDayNumber,
  dayNumberToHijri,
  gregorianToDayNumber,
  dayNumberToGregorian,
  isValidHijri,
  addHijriMonths,
  hijriDiffDays,
  formatHijri,
  formatGregorian,
  arabicDigits,
  weekdayOf,
  toISODate,
  HIJRI_MIN_YEAR,
  HIJRI_MAX_YEAR,
} from '../src/hijri.js';

// Start of month dates published in the Umm al-Qura calendar.
const KNOWN = [
  ['1446-01-01', '2024-07-07'],
  ['1447-01-01', '2025-06-26'],
  ['1447-09-01', '2026-02-18'],
  ['1447-10-01', '2026-03-20'],
  ['1445-12-10', '2024-06-16'],
  ['1318-01-01', '1900-04-30'],
];

test('known Umm al-Qura dates convert both ways', () => {
  for (const [h, g] of KNOWN) {
    const [hy, hm, hd] = h.split('-').map(Number);
    const [gy, gm, gd] = g.split('-').map(Number);
    assert.deepEqual(toGregorian(hy, hm, hd), { year: gy, month: gm, day: gd }, h);
    assert.deepEqual(toHijri(g), { year: hy, month: hm, day: hd }, g);
  }
});

test('every day from 1300 to 1600 AH round-trips', () => {
  const start = hijriToDayNumber(HIJRI_MIN_YEAR, 1, 1);
  const end = hijriToDayNumber(HIJRI_MAX_YEAR, 12, 1);
  for (let n = start; n <= end; n++) {
    const h = dayNumberToHijri(n);
    if (hijriToDayNumber(h.year, h.month, h.day) !== n) {
      assert.fail(`day ${n} (${h.year}-${h.month}-${h.day}) does not round-trip`);
    }
  }
});

test('month lengths are 29 or 30 and years are 354 or 355 days', () => {
  for (let y = HIJRI_MIN_YEAR; y < HIJRI_MAX_YEAR; y++) {
    let total = 0;
    for (let m = 1; m <= 12; m++) {
      const len = hijriMonthLength(y, m);
      assert.ok(len === 29 || len === 30, `${y}/${m} has ${len} days`);
      total += len;
    }
    assert.ok(total === 354 || total === 355, `${y} has ${total} days`);
    assert.equal(hijriToDayNumber(y + 1, 1, 1) - hijriToDayNumber(y, 1, 1), total);
  }
});

test('toHijri accepts Date, ISO string and object', () => {
  assert.deepEqual(toHijri(new Date(2026, 11, 21)), { year: 1448, month: 7, day: 12 });
  assert.deepEqual(toHijri('2026-12-21'), { year: 1448, month: 7, day: 12 });
  assert.deepEqual(toHijri({ year: 2026, month: 12, day: 21 }), { year: 1448, month: 7, day: 12 });
  assert.deepEqual(toGregorian({ year: 1448, month: 7, day: 12 }), { year: 2026, month: 12, day: 21 });
});

test('invalid input is rejected', () => {
  assert.throws(() => toHijri('21/12/2026'), RangeError);
  assert.throws(() => toHijri('2026-02-30'), RangeError);
  assert.throws(() => toHijri(new Date('nope')), RangeError);
  assert.throws(() => toHijri(42), TypeError);
  assert.throws(() => toGregorian(1447, 13, 1), RangeError);
  assert.throws(() => toGregorian(1447, 1, 31), RangeError);
  assert.throws(() => toGregorian(1200, 1, 1), RangeError);
  assert.throws(() => toGregorian(1447.5, 1, 1), TypeError);
  assert.throws(() => toHijri('1800-01-01'), RangeError);
});

test('30th of a 29-day month does not exist', () => {
  let found = false;
  for (let m = 1; m <= 12 && !found; m++) {
    if (hijriMonthLength(1447, m) === 29) {
      found = true;
      assert.equal(isValidHijri(1447, m, 30), false);
      assert.equal(isValidHijri(1447, m, 29), true);
      assert.throws(() => toGregorian(1447, m, 30), /only 29 days/);
    }
  }
  assert.ok(found);
});

test('addHijriMonths clamps the day and crosses years', () => {
  assert.deepEqual(addHijriMonths({ year: 1447, month: 12, day: 5 }, 1), { year: 1448, month: 1, day: 5 });
  assert.deepEqual(addHijriMonths({ year: 1448, month: 1, day: 5 }, -1), { year: 1447, month: 12, day: 5 });
  assert.deepEqual(addHijriMonths({ year: 1447, month: 3, day: 10 }, 24), { year: 1449, month: 3, day: 10 });
  const r = addHijriMonths({ year: 1447, month: 8, day: 30 }, 1);
  assert.equal(r.day, Math.min(30, hijriMonthLength(1447, 9)));
});

test('hijriDiffDays', () => {
  assert.equal(hijriDiffDays({ year: 1447, month: 9, day: 1 }, { year: 1447, month: 10, day: 1 }), 30);
  assert.equal(hijriDiffDays({ year: 1447, month: 10, day: 1 }, { year: 1447, month: 9, day: 1 }), -30);
});

test('formatting', () => {
  const h = { year: 1448, month: 7, day: 12 };
  assert.equal(formatHijri(h), '١٢ رجب ١٤٤٨ هـ');
  assert.equal(formatHijri(h, { weekday: true }), 'الإثنين، ١٢ رجب ١٤٤٨ هـ');
  assert.equal(formatHijri(h, { lang: 'en' }), '12 Rajab 1448 AH');
  assert.equal(formatHijri(h, { digits: 'latin', era: false }), '12 رجب 1448');
  assert.equal(formatGregorian('2026-12-21'), '٢١ ديسمبر ٢٠٢٦');
  assert.equal(formatGregorian('2026-12-21', { lang: 'en', weekday: true, era: true }), 'Monday, 21 December 2026 CE');
  assert.equal(arabicDigits(2026), '٢٠٢٦');
});

test('day number helpers', () => {
  assert.equal(gregorianToDayNumber(1970, 1, 1), 0);
  assert.deepEqual(dayNumberToGregorian(-1), { year: 1969, month: 12, day: 31 });
  assert.equal(weekdayOf(0), 4); // Thursday
  assert.equal(weekdayOf(gregorianToDayNumber(2026, 12, 21)), 1); // Monday
  assert.equal(weekdayOf(-1), 3);
  assert.equal(toISODate({ year: 2026, month: 2, day: 3 }), '2026-02-03');
  assert.equal(toISODate({ year: 99, month: 1, day: 1 }), '0099-01-01');
  assert.throws(() => gregorianToDayNumber(2025, 2, 29), RangeError);
});
