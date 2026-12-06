# Pass 029 — Phase 7 Review with Populated Demo Data

## Summary
- Verified the `dockstation-frontend` repository (`origin: https://github.com/ujjwalPrakash-spike/Dockstation`), created `feat/08-home-ce-prep` from Phase 7 tip `344df99`, and preserved `ui design/` untouched.
- Seeded isolated PostgreSQL test database `dockstation_test` using `POSTGRES_DB=dockstation_test npx ts-node -r tsconfig-paths/register scripts/generate-demo-week.ts` in `utils` (keeping personal `dockstation` database untouched).
- Started NestJS (`PORT=3005`, `POSTGRES_DB=dockstation_test`) and Next.js (`127.0.0.1:3001`, `DOCKSTATION_API_URL=http://127.0.0.1:3005`) and captured real populated API payloads via `/api/*`:
  - `GET /api/ce/home`: `currentChapter` (`CE-GEO-04`, `"Shear Strength of Soils"`, `"Geotechnical Engineering"`, `approvedDeadline: "2026-12-13"`, `nextAction: "Soil Workbook: Q18"`, `manualConfidence: 4`) and 5 readiness levels (`syllabus_completion` at `50%`, others `insufficient_evidence` with `progressPercent: 0 | null`).
  - `GET /api/ce/chapters` and `GET /api/ce/chapters/:id`: verified `assignments` (`lectures` `4/4`, `workbook` `17/25`, `nextSequentialItem: "Q18"`, `flaggedItems: ["Q16"]`), `revisions`, `sessions`, `syllabusScope`, `sourceReference`, and `isVerifiedCurriculum`.
  - `GET /api/weekly-review?privacy=false`: verified `ce`, `placement` (`uniqueSolvedCount: 10`, `totalProblems: 50`, `estimatedFinishDate: "2027-01-04"`, `forecastStatus: "projected"`, `nextMilestone`), `social` (`openPromisesCount: 1`, `confirmedPlans`), and `overall`.
  - `GET /api/social/home?privacy=false` and `GET /api/calendar?from=2026-12-07&to=2026-12-13&privacy=false`: verified `pinnedPerson`, `nextConfirmedPlan`, and date-based `days[]` agenda.
- Confirmed `AuthGate` / `HomeView` session-expiry vs backend-unavailable separation: `401` (`ApiError.code === "unauthorized"`) triggers `markExpired()` and unmounts private UI back to `SignInView`; `503` preserves the authenticated shell and shows an inline retryable error.
- Reviewed Phase 7 screenshots against Stitch references (`home_the_week_ahead/code.html` and `home_phone/code.html`): phone uses a shallow horizontal soil-strata crop (`soil-strata.svg`), while desktop Home in Pass 030 will add the larger chapter plate illustration beside the active chapter.
- Confirmed `GET /placement/summary?sheetId=<uuid>` requires a UUID `sheetId` (returning `400` for non-UUID values); `GET /weekly-review` provides the primary placement summary directly without requiring sheet discovery.

## Verification Results
- `node --test tests/proxy.test.mjs`: `2/2` passed against live NestJS (`:3005`) + Next.js (`:3001`).
- Populated API contract inspection via `http://127.0.0.1:3001/api/*`: `POST /api/auth/login` (`200`), `GET /api/ce/home` (`200`), `GET /api/ce/chapters` (`200`), `GET /api/ce/chapters/:id` (`200`), `GET /api/ce/readiness` (`200`), `GET /api/social/home` (`200`), `GET /api/weekly-review` (`200`), `GET /api/calendar` (`200`).
