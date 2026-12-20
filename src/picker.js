import {
  HIJRI_MONTHS,
  GREGORIAN_MONTHS,
  WEEKDAYS,
  HIJRI_MIN_YEAR,
  HIJRI_MAX_YEAR,
  dayNumberToHijri,
  dayNumberToGregorian,
  gregorianToDayNumber,
  hijriToDayNumber,
  hijriMonthLength,
  weekdayOf,
  arabicDigits,
  formatHijri,
  formatGregorian,
  toISODate,
} from './hijri.js';

const SHORT_WEEKDAYS = {
  ar: ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

const LABELS = {
  ar: { prev: 'الشهر السابق', next: 'الشهر التالي', today: 'اليوم', hijri: 'هجري', gregorian: 'ميلادي', calendar: 'نوع التقويم' },
  en: { prev: 'Previous month', next: 'Next month', today: 'Today', hijri: 'Hijri', gregorian: 'Gregorian', calendar: 'Calendar' },
};

const ISO_RE = /^(-?\d{4,})-(\d{2})-(\d{2})$/;

function parseISO(value) {
  const m = ISO_RE.exec(String(value ?? '').trim());
  if (!m) return null;
  try {
    return gregorianToDayNumber(Number(m[1]), Number(m[2]), Number(m[3]));
  } catch {
    return null;
  }
}

function todayDayNumber() {
  const d = new Date();
  return gregorianToDayNumber(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

const STYLE = `
:host {
  --taqweem-accent: light-dark(#0f766e, #2dd4bf);
  --taqweem-accent-contrast: light-dark(#ffffff, #042f2e);
  --taqweem-bg: light-dark(#ffffff, #18181b);
  --taqweem-fg: light-dark(#18181b, #f4f4f5);
  --taqweem-muted: light-dark(#71717a, #a1a1aa);
  --taqweem-border: light-dark(#e4e4e7, #3f3f46);
  --taqweem-hover: light-dark(#f4f4f5, #27272a);
  --taqweem-today: light-dark(#ccfbf1, #134e4a);
  --taqweem-radius: 14px;
  --taqweem-cell: 44px;
  --taqweem-font: inherit;

  color-scheme: light dark;
  display: inline-block;
  font-family: var(--taqweem-font);
  color: var(--taqweem-fg);
}
:host([hidden]) { display: none; }
:host([theme="light"]) { color-scheme: light; }
:host([theme="dark"]) { color-scheme: dark; }

.frame {
  background: var(--taqweem-bg);
  border: 1px solid var(--taqweem-border);
  border-radius: var(--taqweem-radius);
  padding: 14px;
  width: calc(var(--taqweem-cell) * 7 + 28px);
  box-sizing: border-box;
  user-select: none;
}
header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
}
.title {
  flex: 1;
  text-align: center;
  line-height: 1.25;
}
.title strong { display: block; font-size: 1.05em; font-weight: 650; }
.title span { display: block; font-size: .78em; color: var(--taqweem-muted); }

button {
  font: inherit;
  color: inherit;
  background: none;
  border: 0;
  cursor: pointer;
  border-radius: 10px;
}
button:focus-visible {
  outline: 2px solid var(--taqweem-accent);
  outline-offset: 2px;
}
button:disabled { cursor: default; opacity: .35; }

.nav {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
}
.nav:not(:disabled):hover { background: var(--taqweem-hover); }
.nav svg { width: 18px; height: 18px; }
.frame[dir="rtl"] .nav svg { transform: scaleX(-1); }

.weekdays, .row {
  display: grid;
  grid-template-columns: repeat(7, var(--taqweem-cell));
}
.weekdays div {
  text-align: center;
  font-size: .72em;
  color: var(--taqweem-muted);
  padding-bottom: 6px;
}
.grid { display: grid; gap: 2px; }
.grid.slide-next { animation: slide-next .22s ease-out; }
.grid.slide-prev { animation: slide-prev .22s ease-out; }
@keyframes slide-next { from { opacity: 0; transform: translateX(var(--taqweem-slide, 12px)); } }
@keyframes slide-prev { from { opacity: 0; transform: translateX(calc(var(--taqweem-slide, 12px) * -1)); } }
.frame[dir="rtl"] { --taqweem-slide: -12px; }
@media (prefers-reduced-motion: reduce) { .grid { animation: none !important; } }

.day {
  height: var(--taqweem-cell);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  line-height: 1;
  position: relative;
}
.day .main { font-size: .98em; font-variant-numeric: tabular-nums; }
.day .alt { font-size: .62em; color: var(--taqweem-muted); white-space: nowrap; }
.day:not(:disabled):hover { background: var(--taqweem-hover); }
.day.outside .main { color: var(--taqweem-muted); opacity: .55; }
.day.today { background: var(--taqweem-today); }
.day.friday .main { color: var(--taqweem-accent); }
.day[aria-selected="true"] {
  background: var(--taqweem-accent);
  color: var(--taqweem-accent-contrast);
}
.day[aria-selected="true"] .main,
.day[aria-selected="true"] .alt { color: inherit; opacity: 1; }

footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--taqweem-border);
}
.switch {
  display: inline-flex;
  background: var(--taqweem-hover);
  border-radius: 10px;
  padding: 3px;
}
.switch button {
  padding: 5px 12px;
  font-size: .82em;
  border-radius: 8px;
  color: var(--taqweem-muted);
}
.switch button[aria-pressed="true"] {
  background: var(--taqweem-bg);
  color: var(--taqweem-fg);
  box-shadow: 0 1px 2px rgb(0 0 0 / .12);
}
.today-btn {
  padding: 6px 12px;
  font-size: .82em;
  color: var(--taqweem-accent);
  font-weight: 600;
}
.today-btn:hover { background: var(--taqweem-hover); }
.sr-only {
  position: absolute;
  width: 1px; height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
`;

const CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';

export class TaqweemPicker extends HTMLElement {
  static formAssociated = true;
  static observedAttributes = ['value', 'calendar', 'lang', 'digits', 'min', 'max', 'first-day', 'secondary'];

  #internals;
  #root;
  #selected = null; // day number or null
  #focused; // day number that holds the roving tabindex
  #view; // { year, month } in the active calendar
  #slide = '';

  constructor() {
    super();
    this.#internals = this.attachInternals?.();
    this.#root = this.attachShadow({ mode: 'open', delegatesFocus: true });
    const style = document.createElement('style');
    style.textContent = STYLE;
    this.#root.append(style, document.createElement('div'));
    this.#root.addEventListener('click', (e) => this.#onClick(e));
    this.#root.addEventListener('keydown', (e) => this.#onKeyDown(e));
  }

  connectedCallback() {
    this.#selected = parseISO(this.getAttribute('value'));
    this.#focused = this.#clamp(this.#selected ?? todayDayNumber());
    this.#view = this.#monthOf(this.#focused);
    this.#syncForm();
    this.#render();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || !this.isConnected) return;
    if (name === 'value') {
      this.#selected = parseISO(newValue);
      if (this.#selected != null) this.#focused = this.#selected;
      this.#syncForm();
    }
    if (name === 'value' || name === 'calendar' || name === 'min' || name === 'max') {
      this.#focused = this.#clamp(this.#focused);
      this.#view = this.#monthOf(this.#focused);
    }
    this.#render();
  }

  // ---- public API -------------------------------------------------------

  /** Selected date as a Gregorian ISO string (YYYY-MM-DD), or '' when empty. */
  get value() {
    return this.#selected == null ? '' : toISODate(dayNumberToGregorian(this.#selected));
  }
  // Like a native <input>, the attribute is the default value and the property
  // is the current value, so form.reset() can go back to the attribute.
  set value(v) {
    this.#selected = parseISO(v);
    if (this.#selected != null) {
      this.#focused = this.#clamp(this.#selected);
      if (this.#view) this.#view = this.#monthOf(this.#focused);
    }
    this.#syncForm();
    this.#render();
  }

  /** Selected date as Hijri { year, month, day }, or null. */
  get hijri() {
    return this.#selected == null ? null : dayNumberToHijri(this.#selected);
  }
  set hijri(h) {
    if (!h) { this.value = ''; return; }
    this.value = toISODate(dayNumberToGregorian(hijriToDayNumber(h.year, h.month, h.day)));
  }

  /** Selected date as Gregorian { year, month, day }, or null. */
  get gregorian() {
    return this.#selected == null ? null : dayNumberToGregorian(this.#selected);
  }

  get calendar() { return this.getAttribute('calendar') === 'gregorian' ? 'gregorian' : 'hijri'; }
  set calendar(v) { this.setAttribute('calendar', v); }

  get form() { return this.#internals?.form ?? null; }
  get name() { return this.getAttribute('name'); }

  formResetCallback() {
    this.value = this.getAttribute('value');
  }

  formStateRestoreCallback(state) {
    this.value = state;
  }

  /** Show the month that contains a date (ISO string) without selecting it. */
  showDate(iso) {
    const n = parseISO(iso);
    if (n == null) return;
    this.#focused = this.#clamp(n);
    this.#view = this.#monthOf(this.#focused);
    this.#render();
  }

  // ---- internals ----------------------------------------------------------

  get #lang() { return this.getAttribute('lang') === 'en' ? 'en' : 'ar'; }
  get #digits() {
    const d = this.getAttribute('digits');
    if (d === 'latin' || d === 'arabic') return d;
    return this.#lang === 'ar' ? 'arabic' : 'latin';
  }
  get #firstDay() {
    const v = Number(this.getAttribute('first-day'));
    return this.hasAttribute('first-day') && Number.isInteger(v) && v >= 0 && v <= 6 ? v : 0;
  }
  get #showSecondary() { return this.getAttribute('secondary') !== 'off'; }
  get #min() {
    const lo = hijriToDayNumber(HIJRI_MIN_YEAR, 1, 1);
    const n = parseISO(this.getAttribute('min'));
    return n == null ? lo : Math.max(lo, n);
  }
  get #max() {
    const hi = hijriToDayNumber(HIJRI_MAX_YEAR, 12, hijriMonthLength(HIJRI_MAX_YEAR, 12));
    const n = parseISO(this.getAttribute('max'));
    return n == null ? hi : Math.min(hi, n);
  }

  #num(n) { return this.#digits === 'arabic' ? arabicDigits(n) : String(n); }
  #clamp(n) { return Math.min(this.#max, Math.max(this.#min, n)); }

  #monthOf(n) {
    const d = this.calendar === 'hijri' ? dayNumberToHijri(n) : dayNumberToGregorian(n);
    return { year: d.year, month: d.month };
  }

  #monthRange({ year, month }) {
    if (this.calendar === 'hijri') {
      const first = hijriToDayNumber(year, month, 1);
      return { first, length: hijriMonthLength(year, month) };
    }
    const first = gregorianToDayNumber(year, month, 1);
    const next = month === 12 ? gregorianToDayNumber(year + 1, 1, 1) : gregorianToDayNumber(year, month + 1, 1);
    return { first, length: next - first };
  }

  #shiftMonth({ year, month }, delta) {
    const index = year * 12 + (month - 1) + delta;
    return { year: Math.floor(index / 12), month: (index % 12) + 1 };
  }

  #monthTitle({ year, month }) {
    const names = this.calendar === 'hijri' ? HIJRI_MONTHS : GREGORIAN_MONTHS;
    return `${names[this.#lang][month - 1]} ${this.#num(year)}`;
  }

  // The other calendar's months that this month overlaps: "ديسمبر ٢٠٢٦ – يناير ٢٠٢٧"
  #secondaryTitle(first, length) {
    const other = this.calendar === 'hijri' ? dayNumberToGregorian : dayNumberToHijri;
    const names = this.calendar === 'hijri' ? GREGORIAN_MONTHS : HIJRI_MONTHS;
    const a = other(first);
    const b = other(first + length - 1);
    const fmt = (d) => `${names[this.#lang][d.month - 1]} ${this.#num(d.year)}`;
    if (a.year === b.year && a.month === b.month) return fmt(a);
    if (a.year === b.year) return `${names[this.#lang][a.month - 1]} – ${fmt(b)}`;
    return `${fmt(a)} – ${fmt(b)}`;
  }

  #label(n) {
    const lang = this.#lang;
    const digits = this.#digits;
    const h = formatHijri(dayNumberToHijri(n), { lang, digits, weekday: true });
    const g = formatGregorian(dayNumberToGregorian(n), { lang, digits });
    const sep = ' / ';
    return this.calendar === 'hijri' ? `${h}${sep}${g}` : `${g}${sep}${h}`;
  }

  #render() {
    if (!this.#view) return;
    const lang = this.#lang;
    const t = LABELS[lang];
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    const { first, length } = this.#monthRange(this.#view);
    const today = todayDayNumber();
    const min = this.#min;
    const max = this.#max;

    // Grid starts on the configured first weekday and always shows 6 weeks
    // so the picker keeps the same height from month to month.
    const lead = (weekdayOf(first) - this.#firstDay + 7) % 7;
    const start = first - lead;
    if (this.#focused < first || this.#focused >= first + length) {
      this.#focused = this.#clamp(Math.min(Math.max(this.#focused, first), first + length - 1));
    }

    const otherCal = this.calendar === 'hijri' ? dayNumberToGregorian : dayNumberToHijri;
    const otherNames = this.calendar === 'hijri' ? GREGORIAN_MONTHS : HIJRI_MONTHS;
    const thisCal = this.calendar === 'hijri' ? dayNumberToHijri : dayNumberToGregorian;

    let rows = '';
    for (let w = 0; w < 6; w++) {
      rows += '<div class="row" role="row">';
      for (let i = 0; i < 7; i++) {
        const n = start + w * 7 + i;
        const outside = n < first || n >= first + length;
        const disabled = n < min || n > max;
        const d = thisCal(n);
        let alt = '';
        if (this.#showSecondary) {
          const o = otherCal(n);
          alt = o.day === 1 ? otherNames[lang][o.month - 1] : this.#num(o.day);
        }
        const cls = ['day'];
        if (outside) cls.push('outside');
        if (n === today) cls.push('today');
        if (weekdayOf(n) === 5) cls.push('friday');
        rows += `<button type="button" role="gridcell" class="${cls.join(' ')}" data-day="${n}"`
          + ` tabindex="${n === this.#focused ? 0 : -1}"`
          + ` aria-selected="${n === this.#selected}"`
          + (n === today ? ' aria-current="date"' : '')
          + (disabled ? ' disabled' : '')
          + ` aria-label="${this.#label(n)}">`
          + `<span class="main" aria-hidden="true">${this.#num(d.day)}</span>`
          + (alt ? `<span class="alt" aria-hidden="true">${alt}</span>` : '')
          + '</button>';
      }
      rows += '</div>';
    }

    let weekdays = '';
    for (let i = 0; i < 7; i++) {
      const wd = (this.#firstDay + i) % 7;
      weekdays += `<div role="columnheader" aria-label="${WEEKDAYS[lang][wd]}">${SHORT_WEEKDAYS[lang][wd]}</div>`;
    }

    const prevMonth = this.#shiftMonth(this.#view, -1);
    const nextMonth = this.#shiftMonth(this.#view, 1);
    const canPrev = first > min;
    const canNext = first + length - 1 < max;
    const title = this.#monthTitle(this.#view);

    const frame = this.#root.lastElementChild;
    frame.className = 'frame';
    frame.setAttribute('dir', dir);
    frame.setAttribute('lang', lang);
    frame.setAttribute('part', 'frame');
    frame.innerHTML = `
      <header part="header">
        <button type="button" class="nav" data-action="prev" aria-label="${t.prev}: ${this.#monthTitle(prevMonth)}" ${canPrev ? '' : 'disabled'}>${CHEVRON}</button>
        <div class="title" aria-live="polite">
          <strong part="title">${title}</strong>
          ${this.#showSecondary ? `<span part="subtitle">${this.#secondaryTitle(first, length)}</span>` : ''}
        </div>
        <button type="button" class="nav" data-action="next" aria-label="${t.next}: ${this.#monthTitle(nextMonth)}" ${canNext ? '' : 'disabled'}><span style="display:grid;transform:scaleX(-1)">${CHEVRON}</span></button>
      </header>
      <div role="grid" aria-label="${title}">
        <div class="weekdays" role="row">${weekdays}</div>
        <div class="grid ${this.#slide}" part="grid">${rows}</div>
      </div>
      <footer part="footer">
        <div class="switch" role="group" aria-label="${t.calendar}">
          <button type="button" data-action="hijri" aria-pressed="${this.calendar === 'hijri'}">${t.hijri}</button>
          <button type="button" data-action="gregorian" aria-pressed="${this.calendar === 'gregorian'}">${t.gregorian}</button>
        </div>
        <button type="button" class="today-btn" data-action="today" ${today < min || today > max ? 'disabled' : ''}>${t.today}</button>
      </footer>`;
    this.#slide = '';
  }

  #focusDay() {
    this.#root.querySelector(`[data-day="${this.#focused}"]`)?.focus();
  }

  #moveFocus(n, { animate = true } = {}) {
    n = this.#clamp(n);
    const before = this.#view;
    this.#focused = n;
    const after = this.#monthOf(n);
    if (after.year !== before.year || after.month !== before.month) {
      if (animate) {
        this.#slide = after.year * 12 + after.month > before.year * 12 + before.month ? 'slide-next' : 'slide-prev';
      }
      this.#view = after;
      this.#render();
    } else {
      for (const b of this.#root.querySelectorAll('.day')) {
        b.tabIndex = Number(b.dataset.day) === n ? 0 : -1;
      }
    }
    this.#focusDay();
  }

  #select(n) {
    if (n < this.#min || n > this.#max) return;
    this.#selected = n;
    this.#focused = n;
    this.#view = this.#monthOf(n);
    const iso = toISODate(dayNumberToGregorian(n));
    this.#syncForm();
    this.#render();
    this.#focusDay();
    const detail = { value: iso, hijri: dayNumberToHijri(n), gregorian: dayNumberToGregorian(n) };
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new CustomEvent('change', { bubbles: true, detail }));
  }

  #syncForm() {
    if (!this.#internals) return;
    this.#internals.setFormValue(this.value);
    if (this.hasAttribute('required') && this.#selected == null) {
      this.#internals.setValidity({ valueMissing: true }, this.#lang === 'ar' ? 'اختر تاريخاً' : 'Please choose a date');
    } else {
      this.#internals.setValidity({});
    }
  }

  #goMonth(delta) {
    const target = this.#shiftMonth(this.#view, delta);
    const { first, length } = this.#monthRange(target);
    const day = this.calendar === 'hijri' ? dayNumberToHijri(this.#focused).day : dayNumberToGregorian(this.#focused).day;
    this.#moveFocus(first + Math.min(day, length) - 1);
  }

  #onClick(e) {
    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;
    if (btn.dataset.day) {
      this.#select(Number(btn.dataset.day));
      return;
    }
    switch (btn.dataset.action) {
      case 'prev': this.#goMonth(-1); break;
      case 'next': this.#goMonth(1); break;
      case 'today': this.#moveFocus(todayDayNumber()); break;
      case 'hijri':
      case 'gregorian':
        if (this.calendar !== btn.dataset.action) {
          this.setAttribute('calendar', btn.dataset.action);
          this.dispatchEvent(new CustomEvent('calendarchange', { bubbles: true, detail: { calendar: this.calendar } }));
          this.#root.querySelector(`[data-action="${btn.dataset.action}"]`)?.focus();
        }
        break;
    }
  }

  #onKeyDown(e) {
    const btn = e.target.closest?.('.day');
    if (!btn) return;
    const n = this.#focused;
    const rtl = this.#lang === 'ar';
    let next = null;
    switch (e.key) {
      case 'ArrowRight': next = n + (rtl ? -1 : 1); break;
      case 'ArrowLeft': next = n + (rtl ? 1 : -1); break;
      case 'ArrowDown': next = n + 7; break;
      case 'ArrowUp': next = n - 7; break;
      case 'Home': next = n - ((weekdayOf(n) - this.#firstDay + 7) % 7); break;
      case 'End': next = n + (6 - ((weekdayOf(n) - this.#firstDay + 7) % 7)); break;
      case 'PageUp': e.preventDefault(); this.#goMonth(e.shiftKey ? -12 : -1); return;
      case 'PageDown': e.preventDefault(); this.#goMonth(e.shiftKey ? 12 : 1); return;
      case 'Enter':
      case ' ':
        e.preventDefault();
        this.#select(n);
        return;
      default:
        return;
    }
    e.preventDefault();
    this.#moveFocus(next);
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('taqweem-picker')) {
  customElements.define('taqweem-picker', TaqweemPicker);
}
