export interface SimpleDate {
  year: number;
  /** 1-12 */
  month: number;
  day: number;
}

export type DateInput = Date | string | SimpleDate;
export type Lang = 'ar' | 'en';

export interface FormatOptions {
  lang?: Lang;
  digits?: 'arabic' | 'latin';
  weekday?: boolean;
  era?: boolean;
}

export declare const HIJRI_MONTHS: Readonly<Record<Lang, readonly string[]>>;
export declare const GREGORIAN_MONTHS: Readonly<Record<Lang, readonly string[]>>;
export declare const WEEKDAYS: Readonly<Record<Lang, readonly string[]>>;
export declare const HIJRI_MIN_YEAR: 1300;
export declare const HIJRI_MAX_YEAR: 1600;

export declare function toHijri(input?: DateInput): SimpleDate;
export declare function toGregorian(year: number, month: number, day: number): SimpleDate;
export declare function toGregorian(date: SimpleDate): SimpleDate;
export declare function hijriMonthLength(year: number, month: number): 29 | 30;
export declare function isValidHijri(year: number, month: number, day: number): boolean;
export declare function addHijriMonths(date: SimpleDate, months: number): SimpleDate;
export declare function hijriDiffDays(a: SimpleDate, b: SimpleDate): number;
export declare function formatHijri(date: SimpleDate, options?: FormatOptions): string;
export declare function formatGregorian(date: DateInput, options?: FormatOptions): string;
export declare function arabicDigits(value: number | string): string;
export declare function toISODate(date: SimpleDate): string;

/** Days since 1970-01-01. */
export declare function gregorianToDayNumber(year: number, month: number, day: number): number;
export declare function dayNumberToGregorian(n: number): SimpleDate;
export declare function hijriToDayNumber(year: number, month: number, day: number): number;
export declare function dayNumberToHijri(n: number): SimpleDate;
/** 0 = Sunday ... 6 = Saturday */
export declare function weekdayOf(n: number): number;
