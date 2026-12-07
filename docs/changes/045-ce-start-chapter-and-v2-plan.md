# 045 — Start Chapter Flow, Chapter Resources & Approved Plan v2 on Bebop

- **Date:** 2026-12-07
- **Repository:** `dockstation-frontend` (branch `feat/12-dockstation-visual-and-browser-polish`, commit `4fa3675`)
- **Installed Stack:** `63d4ab1` (backend) / `4fa3675` (frontend) via `dockstation update` (`http://127.0.0.1:43170`)

## What Changed
1. **Zero-Log Home & CE Prep (`lib/api.ts`, `HomeView.tsx`, `CeOverviewView.tsx`)**
   - Added `approvedStartDate`, `isUpNext`, and `hasStarted` support.
   - When zero progress is logged, Home and CE Prep display **Lectures · Not started**, **Practice · Not started**, **Confidence · Unrated**, and one **Start chapter** button (without auto-recording progress on page load). Once started, the primary action switches to **Log progress**.
   - Shows **Up next · Starts `<date>`** when the next uncompleted chapter starts in the future.
2. **Chapter Resources & Bookmark Formatting (`CeChapterDetailView.tsx`, `CeChaptersRevisionView.tsx`, `HomeView.tsx`)**
   - Renamed section heading to **Chapter resources** and suppressed synthetic `0/1`, `Q1`, and `L1` labels on whole-chapter (`targetCount <= 1`) assignments unless an explicit bookmark is saved.
3. **Approved Schedule `v2` in `dockstation_daily`**
   - Pre-change backup: `/home/ujjwal/.local/share/dockstation/backups/dockstation_daily_20261207-191246.sql` (and `dockstation_daily_pre_frontloaded_20261207-175121.sql`).
   - Applied approved `plan_versions` **`v2`**: `CE-01` (*Elasticity and principal stresses*) starts **2026-12-07** and finishes **2026-12-14**; `CE-04` (*Engineering Mechanics*) runs **2026-12-15**–**2026-12-28** before beams (`CE-02`), preserving front-loaded workload, Sunday `contingency`, and `NC-001`..`NC-125`.

## Verification (`http://127.0.0.1:43170`, headless Chromium)
- `npm run build && npm run lint` — passed.
- **Home (`/`):** Verified **Strength of Materials** → **Elasticity and principal stresses** → **Start chapter**, deadline **Mon, 14 Dec**, **Not started**, **Unrated**, zero `Q1`/`L1`/`0/1`, and zero progress after page reload.
- **CE Prep (`/ce` & chapter detail):** Verified **Start chapter** and **Chapter resources** without synthetic `Q1`/`L1`/`0/1`.
- **Calendar (`/calendar`):** Verified `Current v2`, `CE-01-L` on `Mon, 7 Dec`, `NC-001`, and Sunday `Buffer / contingency`.
