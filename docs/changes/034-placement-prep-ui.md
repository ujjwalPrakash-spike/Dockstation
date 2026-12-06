# Pass 034 — Placement Prep Workspace

## Summary
- Implemented `/placement` (`app/placement/page.tsx` -> `components/placement/PlacementPrepView.tsx`) matching `placement_prep_desktop` and `placement_prep_phone` Stitch frames.
- Added local sorting-machine SVG illustrations (`public/art/sorting-machine.svg` 360×260 for desktop and `public/art/sorting-machine-strip.svg` 480×110 for phone).
- Expanded `lib/api.ts` with `getPlacementSheets`, `getPlacementSheet`, `getPlacementSummary`, `logPlacementSession`, and `correctPlacementAttempt`.
- Handled empty installations cleanly without hardcoded sheet IDs, rendered `insufficient_history` and `no_recent_solves` distinctly from projected forecasts, exposed first pass / independent revisits / timed sets measures, next companion milestone, section & flagged-revisit filtering, and inline attempt outcome corrections.
- Built `components/placement/PlacementLogPanel.tsx` (compact side panel on desktop, bottom sheet on phone) preselecting the current problem, supporting "Add another problem", outcome, revisit flags, timed sets, actual study date, draft preservation on failed saves, stable `clientRequestId` across retries, and focus restoration on close.

## Verification
- `npm run build && npm run lint` passed with exit code `0`.
