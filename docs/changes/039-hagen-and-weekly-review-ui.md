# Pass 039 — Hagen Briefing, Weekly Review, and Plan Review

## Summary
- Implemented `/hagen` (`app/hagen/page.tsx` wrapped in `<Suspense>` for `useSearchParams` -> `components/hagen/HagenBriefingView.tsx` and `components/hagen/HagenPlanReview.tsx`).
- Added local engraved planner's desk SVG `public/art/planners-desk.svg` (320×190).
- Expanded `lib/api.ts` with typed `HagenRunRecord`, `HagenOptionSummary`, `HagenProposalDetail`, `HagenRunStatusResponse`, `createHagenRun`, `getHagenRun`, `cancelHagenRun`, and `resumeHagenRun`.
- **Weekly Review & Briefing**: renders CE, Placement, and Social verdicts, `calculatedAt`, `cached` vs fresh indicator, `deterministic_only` resilience, milestone drift, protected target & revision runway, usable slack days, overdue/late vs deliberately postponed counts, and `nextDecision`, with Privacy Mode stale-response sequence protection.
- **Ask Hagen & Recoverable Runs**: retains one `clientRequestId` across retries of the same prompt, persists `activeRunId` in `?runId=...` and `localStorage` to recover pending runs across navigation and refresh, polls `GET /hagen/runs/:id` honoring server `nextRetryAt`, supports `Cancel run` and `Resume run` (`paused_credential`), and renders `alreadyFree`, `needsClarification`, `retry_wait`, `failed`, and `completed` outcomes distinctly with plain-text model output.
- **Plan Review**: compares returned backend options (never manufacturing extra options), shows `datesFreed`, `movedMilestones`, `bufferDaysConsumed`, `remainingBufferDays`, and `protectedConflicts`, offers `"Keep current plan"`, approves with a stable `idempotencyKey`, handles `409` stale proposals with `"Request fresh preview"`, and refreshes Weekly Review and calendar state after approval.

## Verification
- `npm run build && npm run lint` passed with exit code `0`.
