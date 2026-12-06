# Pass 030 — Build the Real Home Page ("The Week Ahead")

## Summary
- Built the full authenticated Home view in `components/home/HomeView.tsx` matching Stitch desktop (`home_the_week_ahead/code.html`) and phone (`home_phone/code.html`) layouts.
- Added `public/art/chapter-plate.svg` (280×210 geotechnical strata & Mohr-Coulomb survey plate) for the desktop CE hero composition.
- Added `lib/format.ts` (deterministic `YYYY-MM-DD` date formatting, confidence labels, HTTP URL extraction) and `lib/useFocusRevalidation.ts` (silent window `focus` + `visibilitychange` revalidation for cross-device sync).
- Expanded `lib/api.ts` with typed endpoints for CE chapters/details/readiness/sessions/revisions, Hagen proposals, Weekly Review, Social Home, Calendar, and Plan Compare.
- Implemented independent section states (loading, error, empty) for CE Hero, Placement summary, Social Life summary, and the 7-day Week Ahead strip, plus a live Privacy toggle (`?privacy=true|false`) and phone-only `Chapter details` disclosure.
- Distinguished chapter-level lecture/workbook progress from overall CE readiness level progress (`Initial Syllabus`), and wired a truthful primary action (opening a resource URL if present, otherwise `/ce/chapters/:id#assignments`).

## Verification
- `npm run build && npm run lint` passed with exit code 0.
