# Pass 025 — Reconcile Handoff and Establish Visual Foundation

## Summary
Inspected the actual Stitch exports (`ui design/stitch_dockstation_student_planner_ui/dockstation_design_system.md`, `home_the_week_ahead/code.html`, `home_phone/code.html`) alongside the backend's `screen-to-api-matrix.md`. Captured desktop (`1280x1024`) and phone (`390x844`, `360x800`) reference screenshots, established centralized CSS tokens (`#F4EEFF`, `#DCD6F7`, `#A6B1E1`, `#424874`), local Google fonts (`Instrument Serif` + `DM Sans`), centralized motion config (`lib/motion.ts`), and local SVG field-notebook illustrations.

## Design References & Measurements
- `ui design/stitch_dockstation_student_planner_ui/dockstation_design_system.md`
- `ui design/stitch_dockstation_student_planner_ui/home_the_week_ahead/code.html` (`docs/design/reference/stitch-home-desktop.png`):
  - Sidebar width: `240px` (`w-60`), padding `24px`, wordmark `Dockstation` `26px/32px` Instrument Serif, hairline `1px` `#A6B1E1` dividers, active nav `#DCD6F7` wash, content inset `32px` (`max-w-6xl`), display heading `48px/52px` (`-0.5px`).
- `ui design/stitch_dockstation_student_planner_ui/home_phone/code.html` (`docs/design/reference/stitch-home-phone-390.png`, `stitch-home-phone-360.png`):
  - Mobile top bar `16px` horizontal padding, `44px` menu button, `256px` (`w-64`) slide-over drawer, shallow panoramic soil cutaway (`h-24`), display heading `32px/36px` (`-0.25px`).

## Missing External Artwork Assets
- The `lh3.googleusercontent.com/aida/...` image URLs in the Stitch HTML returned HTML error pages (session-gated) when downloaded with `curl`. Created local engraved SVG replacements matching the field-notebook palette:
  - `public/art/surveyor-theodolite.svg` (`220x170`)
  - `public/art/soil-strata.svg` (`480x120`)

## Dependencies Added
- `framer-motion`: Single motion library for interruptible shell transitions, `layoutId` active indicator, and global `MotionConfig reducedMotion="user"`.
- `lucide-react`: Matching thin-stroke icon family.

## Files Added or Modified
- `app/tokens.css` (added): CSS custom properties for palette, layout dimensions, radii, focus ring, and motion timings.
- `app/globals.css` (modified): Imports `tokens.css` and maps Tailwind v4 `@theme inline` tokens.
- `app/layout.tsx` (modified): Loads `Instrument_Serif` and `DM_Sans` via `next/font/google` and wraps app in `MotionProvider`.
- `components/MotionProvider.tsx` & `lib/motion.ts` (added): Centralized motion timings (`120ms`, `220ms`, `260ms`, `[0.2, 0, 0, 1]`) and `reducedMotion="user"`.
- `public/art/surveyor-theodolite.svg` & `public/art/soil-strata.svg` (added): Local engraved illustrations.
- `docs/design/reference/stitch-home-*.png` (added): Reference screenshots.
- `package.json` & `package-lock.json` (modified): Added `framer-motion` and `lucide-react`.

## Checks & Results
- `npm run build`: Passed (Next.js 16.5.0 Turbopack).
- `npm run lint`: Passed (`eslint`, 0 errors).

## Pending
- Pass 026: Responsive shell, collapsible sidebar, mobile drawer with focus restoration, and motion.
- Pass 027: Real owner auth integration and `GET /ce/home` live read.
- Pass 028: Visual comparison, accessibility/auth verification, and handoff.
