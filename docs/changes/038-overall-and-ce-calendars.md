# Pass 038 — Overall Calendar & CE Calendar

## Summary
- Implemented Overall Calendar (`app/calendar/page.tsx`) and CE Calendar (`app/calendar/ce/page.tsx`) backed by `components/calendar/CalendarWorkspaceView.tsx`.
- Built purely around local `Asia/Kolkata` dates, EOD deadlines, and half-day/day study capacity (`capacityUnits`, `usedUnits`, `remainingUnits`) instead of an hourly grid.
- Distinguished `study`, `contingency` (and `consumedContingency`), `protected_revision`, and `unavailable` days alongside CE chapter milestones, approved revisions, and confirmed/tentative social plans (with social records excluded on `/calendar/ce` via `workspace=ce`).
- Added desktop 7-day grid with `Today` / `‹` / `›` week navigation, phone date strip + selected-day agenda, Privacy Mode toggle with stale-response sequence protection, pending revision proposal notice, and Base vs Current deadline comparison (`GET /plans/compare`).
- Updated `lib/api.ts` `PlanCompareResponse` and `WeeklyReviewResponse.overall` types to match verified live backend schemas.

## Verification
- `npm run build && npm run lint` passed with exit code `0`.
