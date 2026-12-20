# Taqweem · تقويم

[![CI](https://github.com/iiMoath/taqweem/actions/workflows/ci.yml/badge.svg)](https://github.com/iiMoath/taqweem/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A Hijri (Umm al-Qura) and Gregorian date picker, built as a standard web component, plus the small conversion library behind it. No dependencies, no build step.

**[Live demo](https://iimoath.github.io/taqweem/)**

![Taqweem date picker in Arabic (light) and English (dark)](docs/screenshot.png)

Every cell shows both dates, so users who think in Hijri and users who think in Gregorian read the same calendar. The value you get back is always a plain ISO date (`2026-12-21`) that any database or API understands.

## Why another date picker

Most Hijri pickers either ship their own lookup tables (large, and wrong once the tables end), compute the calendar arithmetically (off by a day or two from the official Saudi calendar), or depend on a framework. Taqweem uses the Umm al-Qura data that already ships inside every modern browser and Node.js through `Intl`, so it is small and matches the official calendar from 1300 to 1600 AH. The test suite checks every one of those 106,000+ days in both directions.

## Install

```html
<script type="module" src="https://cdn.jsdelivr.net/gh/iiMoath/taqweem@main/src/picker.js"></script>
```

or

```bash
npm install github:iiMoath/taqweem
```

```js
import 'taqweem/picker';                       // registers <taqweem-picker>
import { toHijri, toGregorian } from 'taqweem'; // conversion only
```

## The picker

```html
<form>
  <taqweem-picker name="birthday" calendar="hijri" lang="ar" required></taqweem-picker>
  <button>Save</button>
</form>
```

It behaves like a native form control: the value is submitted with the form under `name`, `required` blocks submission while empty, and `form.reset()` restores the initial value.

### Attributes

| Attribute | Values | Default |
| --- | --- | --- |
| `value` | Gregorian ISO date, `YYYY-MM-DD` | empty |
| `calendar` | `hijri`, `gregorian` | `hijri` |
| `lang` | `ar`, `en` | `ar` |
| `digits` | `arabic` (٠١٢), `latin` (012) | `arabic` for `ar`, `latin` for `en` |
| `first-day` | `0` (Sunday) to `6` (Saturday) | `0` |
| `min`, `max` | Gregorian ISO dates | 1300 to 1600 AH |
| `secondary` | `off` hides the second calendar in each cell | shown |
| `theme` | `light`, `dark` | follows the system |
| `name`, `required` | as on any form field | |

### Properties and events

```js
const picker = document.querySelector('taqweem-picker');

picker.value;            // "2026-12-21"
picker.hijri;            // { year: 1448, month: 7, day: 12 }
picker.gregorian;        // { year: 2026, month: 12, day: 21 }
picker.hijri = { year: 1447, month: 9, day: 1 }; // selects 18 Feb 2026
picker.showDate('2027-03-01');                   // jump without selecting

picker.addEventListener('change', (e) => {
  e.detail.value;  // "2026-12-21"
  e.detail.hijri;  // { year: 1448, month: 7, day: 12 }
});
picker.addEventListener('calendarchange', (e) => e.detail.calendar);
```

### Keyboard

| Key | Action |
| --- | --- |
| Arrows | Move by day or week (right and left follow reading direction) |
| Home / End | First / last day of the week |
| PageUp / PageDown | Previous / next month (with Shift: year) |
| Enter / Space | Select |

The grid uses `role="grid"`, a roving tab stop and full spoken labels such as "الإثنين، ١٢ رجب ١٤٤٨ هـ / ٢١ ديسمبر ٢٠٢٦".

### Styling

Everything is driven by CSS custom properties, and the main pieces are exposed as `::part()`s (`frame`, `header`, `title`, `subtitle`, `grid`, `footer`).

```css
taqweem-picker {
  --taqweem-accent: #b45309;
  --taqweem-accent-contrast: #fff;
  --taqweem-today: #fef3c7;
  --taqweem-radius: 20px;
  --taqweem-cell: 40px;
  --taqweem-font: "IBM Plex Sans Arabic", sans-serif;
}
```

Other variables: `--taqweem-bg`, `--taqweem-fg`, `--taqweem-muted`, `--taqweem-border`, `--taqweem-hover`.

## The library

Works in browsers and Node.js 18+.

```js
import {
  toHijri, toGregorian, hijriMonthLength, isValidHijri,
  addHijriMonths, hijriDiffDays, formatHijri, formatGregorian,
} from 'taqweem';

toHijri('2026-12-21');            // { year: 1448, month: 7, day: 12 }
toHijri(new Date());              // today, in the user's time zone
toGregorian(1447, 9, 1);          // { year: 2026, month: 2, day: 18 }
hijriMonthLength(1447, 9);        // 30
isValidHijri(1447, 8, 30);        // false when Shaban has 29 days
addHijriMonths({ year: 1447, month: 12, day: 5 }, 1); // { year: 1448, month: 1, day: 5 }

formatHijri({ year: 1448, month: 7, day: 12 }, { weekday: true });
// "الإثنين، ١٢ رجب ١٤٤٨ هـ"
formatHijri({ year: 1448, month: 7, day: 12 }, { lang: 'en' });
// "12 Rajab 1448 AH"
```

Invalid dates throw a `RangeError` instead of silently rolling over, and dates outside 1300–1600 AH are refused rather than guessed.

Full signatures are in [`src/index.d.ts`](src/index.d.ts) and [`src/picker.d.ts`](src/picker.d.ts).

## Browser support

Any browser with custom elements, shadow DOM and the `islamic-umalqura` calendar in `Intl`: current Chrome, Edge, Firefox and Safari. The default colors use `light-dark()`; on older browsers set the color variables yourself.

## Development

```bash
npm test               # unit tests (Node.js)
npm run test:browser   # component tests in headless Chrome
npm start              # then open http://localhost:8000/demo/
```

## عربي

تقويم عنصر ويب لاختيار التاريخ يعرض الهجري (أم القرى) والميلادي معاً في كل خانة، مع مكتبة تحويل صغيرة. لا يحتاج أي مكتبات، ويعمل مع أي إطار عمل أو HTML عادي، ويدعم العربية والإنجليزية والوضع الداكن ولوحة المفاتيح وقارئات الشاشة. القيمة التي يرجعها تاريخ ميلادي بصيغة ISO، والتاريخ الهجري متاح من الخاصية `hijri`.

## License

[MIT](LICENSE)
