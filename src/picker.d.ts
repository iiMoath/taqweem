import type { SimpleDate } from './index.js';

export interface TaqweemChangeDetail {
  /** Gregorian ISO date, YYYY-MM-DD */
  value: string;
  hijri: SimpleDate;
  gregorian: SimpleDate;
}

export declare class TaqweemPicker extends HTMLElement {
  static formAssociated: true;
  /** Selected date as Gregorian ISO (YYYY-MM-DD), or '' */
  value: string;
  /** Selected date in Hijri, or null. Setting it selects that date. */
  hijri: SimpleDate | null;
  readonly gregorian: SimpleDate | null;
  calendar: 'hijri' | 'gregorian';
  readonly form: HTMLFormElement | null;
  readonly name: string | null;
  /** Show the month containing this ISO date without selecting it. */
  showDate(iso: string): void;
}

declare global {
  interface HTMLElementTagNameMap {
    'taqweem-picker': TaqweemPicker;
  }
  interface HTMLElementEventMap {
    calendarchange: CustomEvent<{ calendar: 'hijri' | 'gregorian' }>;
  }
}
