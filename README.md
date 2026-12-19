# Campus Crush Themes Lab

An isolated visual lab for exploring the ten supplied premium palettes and a neutral default. This repository is not the Campus Crush application and contains no app integration.

## Requirements and dependencies

Node.js 22.12+ (Node 24 recommended) and npm. React/React DOM render the preview, Vite provides dev/build, Tailwind CSS styles it, TypeScript is strict, Vitest and Testing Library cover interactions, ESLint checks source, and Prettier formats it. `sharp` is used by the palette sampler and raster optimizer; `ajv` validates each theme against the JSON Schema. The small TypeScript ESLint parser/plugin, React Hooks rules, and globals package let ESLint lint TSX and browser globals.

## Layout and workflow

- `theme-collection/` is the source of truth: `manifest.json`, `theme.schema.json`, `palette-samples.json`, the supplied `reference/` image, and each theme's `theme.json` plus `hero.svg`, `wallpaper.svg`, and `frame.svg` placeholders.
- `scripts/sample-palette.mjs` samples the center pixels of the four palette circles above each premium mockup card at native image coordinates. Run `npm run sample-palette` to refresh the sample log and JSON after replacing the reference.
- `scripts/validate.mjs` checks schema, IDs, tiers, palette count, all tokens, assets and WebP budgets. `npm run contrast` checks WCAG AA (4.5:1) for body text against backgrounds/surfaces and CTA text against CTA backgrounds.
- `npm run generate` creates committed `src/themes/generated/themes.css`, a generated manifest copy, and content-hashed files under `public/themes/<id>/`. Use `npm run generate:check` in CI to catch stale generated output.
- `src/themes/` contains the provider, hook, types, effects, and generated CSS. `src/lab/` contains the picker and interactive preview.
- `npm run optimize-images` converts source PNG/JPEG images to WebP and enforces 150 KB hero / 200 KB wallpaper budgets. Existing SVG placeholders are retained; replace the source file and update `assets` in `theme.json` when real images arrive.

Each SVG placeholder visibly says `PLACEHOLDER`. The default theme includes the requested `REPLACE with real app colours in clone stage` note. Palette hex values come from `theme-collection/palette-samples.json`; the neutral default has no matching card in the supplied reference.

## Commands

`npm run dev`, `npm run validate`, `npm run contrast`, `npm run generate`, `npm run generate:check`, `npm run optimize-images`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm audit`.

The task referenced `project.md` sections 2, 4, 5, 6, and 7, but no `project.md` was present in the provided project folder or its parent search area. This layout follows the paths, identifiers, and requirements provided directly in the task.

## Exclusive App Icons (Web/PWA Note)

Web/PWA apps cannot dynamically swap the home-screen app icon at runtime. When wrapping Campus Crush as a native app (e.g. Capacitor), alternate icons can be implemented using `UIApplication.setAlternateIconName` on iOS and `activity-alias` on Android.
