# Campus Crush Themes Lab — Integration Guide

## Lab-Only vs Production Pack

- **Production Theme Pack** (copy to real app):
  - `theme-collection/` (source `manifest.json` + `<id>/theme.json` + assets)
  - `src/themes/` (`ThemeProvider.tsx`, `useTheme.ts`, `types.ts`, `generated/`)
  - `public/themes/` (hashed production assets)

- **Lab-Only (`TEMP FROM MOCKUP`)** — **DO NOT** include in the production app:
  - `src/lab/` (`GalleryPage.tsx`, `PhoneCard.tsx`, `gallery.css`, `ThemePicker/`, `effects/`)
  - `public/lab-temp/` (cropped hero strips `<id>-hero.webp` and `reference-mockup.png` from `theme-collection/reference/premium-theme-collection.png`)
  - `scripts/crop-reference.mjs`

All `public/lab-temp/*-hero.webp` files are temporary previews cropped from the reference mockup and must be replaced with real final WebP art in `theme-collection/<id>/` before production release.
