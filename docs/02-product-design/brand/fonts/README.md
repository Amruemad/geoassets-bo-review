# Fonts (self-hosted, D-017)

Put the IBM Plex Sans Arabic WOFF2 files here (SIL Open Font License 1.1; they cover Arabic and Latin):

- `IBMPlexSansArabic-Regular.woff2` (400)
- `IBMPlexSansArabic-SemiBold.woff2` (600)
- `IBMPlexSansArabic-Bold.woff2` (700)

The wireframes and the brand board already point here with `@font-face`. Until the files are added they fall back to Noto Sans Arabic, Segoe UI or Tahoma, so the pages still open by double-click with no network. In the built app the same files are served from `/fonts/`.
