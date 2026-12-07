# 043 — Browser Verification, Product Fixes & Multi-Viewport Visual Polish

- **Date:** 2026-12-07
- **Repository:** `dockstation-frontend` (branch `feat/12-dockstation-visual-and-browser-polish`)
- **Backend under test:** `utils` (`feat/10-hagen-sdk-langgraph`, `PORT=3006`, `POSTGRES_DB=dockstation_test`, live `@google/genai` `gemini-3.5-flash-lite`)

## 1. Browser Verification of Hagen (`/hagen` + `/calendar` + `/ce/chapters`)
Executed headless Chromium CDP verification at desktop (`1440×900`) and phone (`390×844`) widths:
- Signed in via `/hagen` (`Unlock Dockstation`) and asked **"How was my week?"** → verified `2026-11-30 to 2026-12-06` and track breakdown rendered without `deterministic-policy`.
- Asked **"What happens if I skip Friday?"** → verified read-only impact forecast rendered and `/calendar` remained `Current v2`.
- Asked **"Can I keep Friday free?"** → verified `Compare schedule options` rendered, approved `"Keep 2026-12-11 free and shift affected work"`, and confirmed `/calendar` updated once to `Current v3` with Friday marked `Unavailable`.
- Logged `"Finished Shear Strength of Soils yesterday. The sheet took longer than expected."`, navigated away to `/ce/chapters`, returned to `/hagen`, and clicked **Undo completion** → verified `Completion undone.`.
- Verified `390×844` phone viewport had zero horizontal overflow and primary **Ask Hagen** button remained within viewport bounds.

## 2. Product Fixes
1. **Eliminated hardcoded demo-date defaults (`lib/format.ts`, `SocialLifeView.tsx`, `SocialInteractionPanel.tsx`, `CalendarWorkspaceView.tsx`, `HomeView.tsx`, `CeOverviewView.tsx`, `CeChaptersRevisionView.tsx`, `CeChapterDetailView.tsx`):**
   - Added `getTodayKolkataIso()` (`Asia/Kolkata`) and `getMondayOfWeekIso(isoDate)` in `lib/format.ts` and replaced hardcoded `"2026-12-07"`, `"2026-12-10"`, and `"2026-12-13"` initializers and **Today** buttons.
2. **Distinguished no base plan, empty schedule, and failed requests (`CalendarWorkspaceView.tsx`, `CeOverviewView.tsx`, `CeChaptersRevisionView.tsx`, `CeChapterDetailView.tsx`, `SocialLifeView.tsx`):**
   - Replaced silent `.catch(() => null | [])` handlers on secondary reads with `Promise.allSettled` / section error banners + per-section **Retry** buttons while keeping loaded sections usable.
   - Separated `"No base plan yet"` (`!calendar.planVersionId`) from `"Nothing scheduled"` (`days.length === 0`) and `"Couldn't load"` (`error`).
3. **Fixed fast person-switch race & Privacy Mode consistency (`SocialLifeView.tsx`):**
   - Moved person-detail fetching to an effect with cancellation cleanup (`cancelled = true`), cleared stale `selectedDetail` on switch, keyed `<SocialPersonJournal>` by `selectedDetail.person.id`, and verified in browser with a 900ms delayed `Rhea` response racing against `Isha`.
4. **Clarified self-rated confidence vs. exam readiness (`lib/format.ts`, `HomeView.tsx`, `CeChapterDetailView.tsx`):**
   - Replaced `"Exam-ready (5/5)"` / `"Manual confidence"` with `"My confidence · X/5"` (`My confidence (self-rating)`), keeping evidence-based readiness separate.

## 3. Visual Fidelity & Multi-Viewport Audit (`390px`, `768px`, `1440px`)
| Route | Reference Screen | Mismatch Found | Correction | Verification |
|---|---|---|---|---|
| `/ce` | `ce_prep_desktop` / `ce_prep_phone` | Full 5-level readiness ladder displaced current chapter; missing engineering artwork and primary **Log progress** CTA | Added selected exam + single readiness evidence hero with `surveyor-theodolite.svg`, Current Chapter spotlight with **Log progress**, and collapsed 5-level ladder behind disclosure toggle | Passed (`1440`, `768`, `390` zero overflow) |
| `/calendar`, `/calendar/ce` | `calendar_desktop` / `ce_calendar_desktop` | Due-date deadlines looked identical to movable scheduled blocks | Added `Due deadline` (`border-primary`) vs `Scheduled (movable)` distinction on desktop grid and phone agenda | Passed (`1440`, `768`, `390` zero overflow) |
| `/hagen` | `hagen_plan_review_desktop` / `ask_hagen_proposal_phone` | Chat input sat above `HagenPlanReview` recommendation & primary approval CTA | Moved `HagenPlanReview` above the `Ask Hagen` input & run history | Passed (`1440`, `768`, `390` zero overflow) |
| `/`, `/ce/chapters`, `/placement`, `/social` | `home_*`, `chapters_revision_*`, `placement_prep_*`, `social_life_*` | Verified layout, artwork, and responsive wrapping across viewports | Verified zero horizontal overflow and captured `pass4-*.png` screenshots | Passed (`1440`, `768`, `390`) |

## 4. Verification Summary
- `npm run build && npm run lint` — passed (`0` errors, `0` warnings).
- `verify_hagen_browser.mjs` — `PASS 1 BROWSER VERIFICATION SUCCEEDED`.
- `verify_acceptance_walkthrough.mjs` — `PASS 4 ACCEPTANCE WALKTHROUGH SUCCEEDED` (all 7 routes across `1440px`, `768px`, `390px`, fast person-switch race test, two-session Phone + Laptop sync from `v2` → `v3`).
- **Unverified:** Physical mobile device hardware testing (verified via Chromium `390×844` device emulation) and an explicit clock-override run on a non-demo Wednesday across a month boundary in the browser (date helpers use `Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" })` + `Date.UTC` arithmetic).
