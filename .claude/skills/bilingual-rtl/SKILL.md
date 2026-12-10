---
name: bilingual-rtl
description: GeoAssets rules for Arabic (RTL, default) and English (LTR). Covers translation files, layout mirroring, mixed-direction text, numbers and dates, fonts, the status and role vocabulary, and an RTL review checklist. Use when writing user-facing text, designing or building any screen, or testing language and layout.
---

# GeoAssets — Arabic / English and RTL

Decisions: D-015 (interface and category names are bilingual; asset names are stored as entered), D-025 (digits), D-026 (Hijri and Gregorian dates). The brief requires Arabic and English, phone and desktop, use in Saudi Arabia.

## Language and direction

- **Arabic is the default language.** English is a toggle that is always visible, and the choice is remembered for each user.
- Set `<html lang="ar" dir="rtl">` or `<html lang="en" dir="ltr">` at the root. Never mirror individual components with hacks.
- CSS uses **logical properties only**: `margin-inline-start`, `padding-inline-end`, `inset-inline-start`, `text-align: start`. Do not use `left` or `right` in layout CSS. A review rejects them.
- Mirror an icon only when it points somewhere: back/next arrows, chevrons, "send". Do not mirror logos, check marks, map pins or media controls.
- Map: the map itself never mirrors. Its controls (zoom, layers, locate) move to the start side of the screen in RTL.

## Text

- All user-facing text lives in `ar.json` and `en.json` with **identical keys**. Never hard-code user-facing text. Add a test that fails when a key is missing in either file.
- Category names are stored as `name_ar` and `name_en`; both are required (D-015). Asset names are stored exactly as entered, in one field.
- User-entered or mixed-direction text, such as asset names and notes, is wrapped in `<bdi>` or given `dir="auto"`, so that an English name inside an Arabic sentence doesn't scramble the punctuation.
- Values that are always LTR are shown in an LTR isolate even on Arabic screens: asset numbers (`GA-000123`), coordinates, email addresses, usernames.
- Write short, plain Arabic in a professional register (Modern Standard Arabic). Never put machine translation in the product without review. The BA owns `glossary.md`.

## Numbers and dates

- **Display (D-025):** the Arabic interface shows **Arabic-Indic digits (٠–٩)** everywhere: counts, dates, asset numbers, coordinates. The English interface uses Western digits.
- **Data (D-025):** the database, the API, CSV and Excel files and URLs always use **Western digits**. Convert only when displaying.
- **Input:** every field accepts both digit forms and the Arabic decimal separator `٫`, and normalizes them to Western digits before validating, saving or searching. Use one shared `normalizeDigits()` function.
- **Dates (D-026):** show **Hijri (Umm al-Qura) and Gregorian together**, e.g. `١ رجب ١٤٤٨ هـ — ١٠ ديسمبر ٢٠٢٦`, or `1 Rajab 1448 AH — 10 December 2026` in English. Store a Gregorian timestamp; compute Hijri only for display. In tight table cells show the Gregorian date with the Hijri date in a tooltip; the Designer decides which cells.
- Format with `Intl` only, never by hand:
  - Always pass `timeZone: 'Asia/Riyadh'`, and use `en-GB` for English dates so they read `1 Rajab 1448 AH — 10 December 2026` (D-032). Date filters use Riyadh days, not UTC days.
  - `new Intl.NumberFormat('ar-SA-u-nu-arab')` / `'en-GB'`
  - `new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-arab', {dateStyle:'long'})` for Hijri
  - `new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-arab', {dateStyle:'long'})` for Gregorian
  
  These were verified in headless Chromium on 2026-12-10 (`tools/qa/smoke_playwright.py`).
- Date pickers and filters use the Gregorian calendar, with the Hijri date shown next to the selected value.

## Fonts

- Use one family that covers both Arabic and Latin with an open licence, self-hosted, because the app runs on the BO's own machine (D-017). Examples: IBM Plex Sans Arabic or Noto Sans Arabic. The Designer picks it in `design-system.md`.
- Arabic needs a slightly larger size and line height than Latin text of the same visual size. Never letter-space Arabic, because it breaks the joining between letters.

## Shared vocabulary (seed for `glossary.md`)

| Key | Arabic | English |
|---|---|---|
| status.good | بحالة جيدة | Good condition |
| status.needs_maintenance | يحتاج إلى صيانة | Needs maintenance |
| status.out_of_service | خارج الخدمة | Out of service |
| role.admin | مدير النظام | System Administrator |
| role.data_entry | مستخدم إدخال البيانات | Data Entry user |
| role.viewer | مستخدم الاستعراض | Viewer |
| asset | أصل | Asset |
| category | تصنيف | Category |
| district | حي | District |
| municipality | بلدية | Municipality |

District and municipality names come from the map service; when the English name is missing, show the Arabic name (D-064). The status and role terms come from the brief. "District" and "municipality" are a first proposal. The BA confirms them, because the BO's map server may use different terms.

## Search

Normalize Arabic before matching, so that a search finds names whatever spelling the user typed: treat أ, إ and آ as ا; ة as ه; ى as ي; strip tashkeel (short-vowel marks); and convert Arabic-Indic digits to Western, so that `GA-٠٠٠١٢٣` finds `GA-000123`. Do this in one function used by both search and the CSV import.

## RTL review checklist (Designer, Developer, QA)

Check every screen in **Arabic at 375 px**, **Arabic at desktop width** and **English at desktop width**:
- [ ] Reading order and alignment start from the right in Arabic.
- [ ] Navigation, form labels, table columns and breadcrumbs are mirrored.
- [ ] Back/next arrows are mirrored; other icons are not.
- [ ] Mixed-direction names and notes display correctly, and punctuation is in the right place.
- [ ] In Arabic, every number shows Arabic-Indic digits; in English, Western digits.
- [ ] Dates show both Hijri and Gregorian.
- [ ] Asset numbers and coordinates are LTR-isolated and readable.
- [ ] Fields accept Arabic-Indic digits typed on an Arabic keyboard.
- [ ] No text is hard-coded or missing a translation (no raw keys such as `asset.save` on screen).
- [ ] Error, empty and loading states are translated too.
- [ ] Text doesn't overflow or get truncated, especially English text, which can be longer than the Arabic.
- [ ] Map controls sit on the correct side and the map isn't mirrored.
- [ ] The Excel template and the CSV import accept Arabic text (D-018). Excel 2016 only shows Arabic in a CSV correctly when the file is **UTF-8 with a BOM**. Export with a BOM, and accept files both with and without one on import.
