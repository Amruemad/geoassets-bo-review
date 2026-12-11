# Fonts (self-hosted, D-017)

IBM Plex Sans Arabic, SIL Open Font License 1.1 (`LICENSE`), from npm `@fontsource/ibm-plex-sans-arabic` 5.3.1, added 2026-12-11 with BO approval (Q-060). Each weight is split into an Arabic and a Latin subset, joined with `unicode-range` in `@font-face`:

- 400 `IBMPlexSansArabic-Regular-arabic.woff2` + `-latin.woff2`
- 600 `IBMPlexSansArabic-SemiBold-arabic.woff2` + `-latin.woff2`
- 700 `IBMPlexSansArabic-Bold-arabic.woff2` + `-latin.woff2`

The wireframes and the brand board already point here with `@font-face`. Until the files are added they fall back to Noto Sans Arabic, Segoe UI or Tahoma, so the pages still open by double-click with no network. In the built app the same files are served from `/fonts/`.
