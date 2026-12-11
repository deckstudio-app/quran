# المصحف المعين (Mushaf Almuin)

Static, offline-capable Quran PWA. No build step: `index.html` + data files.

## Sources and licenses
- Printed mushaf pages (Mushaf-pages reading mode): Madinah Mushaf, King Fahd Complex for the Printing of the Holy Quran, 1441H Hafs edition, official artwork under the Complex's published permission (qurancomplex.gov.sa/mushaf-printing); pages are SHA-256-verified in-app (hafs/manifest.json) and never altered.
- Quran text: Tanzil (tanzil.net), CC BY 3.0, verbatim, unmodified.
- Tafsir al-Muyassar: King Fahd Complex via tanzil.net (non-commercial).
- Word meanings/transliteration: Quran.com word-by-word API.
- Roots/lemmas/POS: Quranic Arabic Corpus 0.4 (GPL), mustafa0x/quran-morphology.
- Athkar: Hisn al-Muslim data from YousefAsalya/Islamic-Pro-azkar-API (MIT).
- Hadith: Forty Hadith an-Nawawi, fawazahmed0/hadith-api (Unlicense).
- Fonts: Amiri Quran, Scheherazade New, Noto Naskh Arabic (all SIL OFL 1.1).
- Recitation: everyayah.com per-ayah audio (13 reciters), streamed; rights remain with reciters.
This app is GPL-3.0 because it ships GPL-derived morphology data.

## Extending
- Themes: add a `[data-theme=name]{...}` block in the CSS and an entry in `THEMES`.
- Duas: add a row to `DUAS` (surah, ayah range, word to start at).
- Athkar: append categories to `adhkar.json` as `[id, title, [[text, count], ...]]`.
- New tafsir/translation: add per-verse arrays to the `t` section of `g*.json`.
- Bump `VERSION` in index.html and `V` in sw.js on each release.
