# 046 — Calm `Subject · Part N` Display, Preserved Descriptions & Quiet Calendar

- **Date:** 2026-12-12
- **Repositories:** `utils` (`feat/10-hagen-sdk-langgraph`) and `dockstation-frontend` (`feat/12-dockstation-visual-and-browser-polish`)
- **Backup before data update:** `/home/ujjwal/.local/share/dockstation/backups/dockstation_daily_pre_quiet_names_20261212-011411.sql`

## What Changed
1. **Calm Naming + Preserved Descriptions in `dockstation_daily`:**
   - Updated all `36` CE chapters to `<Subject> · Part <n>` (e.g., `Strength of Materials · Part 1`, `Engineering Mechanics · Part 1`, `Strength of Materials · Part 2`) while prepending each original topic title into `syllabus_scope` so zero descriptions are lost.
   - Moved verbose textbook/PYQ citations into `ce_assignments.item_range` and set calm `resource_name` labels (`Lectures`, `Practice`, `Revision`).
   - Updated CE `milestones.title` to `<Subject> · Part <n> · <Mode>`.
2. **Backend Topic Search (`utils/src/hagen/hagen-context.service.ts`):**
   - Updated `resolveChapterByQuery()` and `routeWithLlmFallback()` to also search `syllabusScope` so Hagen still resolves topics like *"elasticity"* or *"mohr's circle"* when display titles use `Part N`.
3. **Quiet UI with Collapsible Details (`dockstation-frontend`):**
   - `HomeView.tsx`: Added a collapsed-by-default `"Chapter description & sources"` disclosure showing `syllabusScope` and per-resource book/PYQ details.
   - `CalendarWorkspaceView.tsx`: Grouped same-day split CE milestones (`-part1` + final segment) into one card, removed raw `CE-XX-L:` / `NC-XXX:` prefixes from card titles, labeled NeetCode pairs cleanly (`NeetCode · 2 problems`), and collapsed the 349-row deadline comparison table behind `"Show deadline details"`.
   - `CeChapterDetailView.tsx`: Always renders `itemRange` descriptions cleanly under **Chapter resources**.

## Verification
- `utils`: `npm run build` and `test/hagen-intents.e2e-spec.ts` (`4/4` passed).
- `dockstation-frontend`: `npm run build && npm run lint` passed (`0` errors).
- Deployed via `dockstation update` (`http://127.0.0.1:43170`).
