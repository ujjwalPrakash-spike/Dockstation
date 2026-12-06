# Pass 028 — Foundation Verification & Visual Review

## Summary
- Verified the same-origin proxy, owner authentication flow, live `GET /ce/home` backend read, responsive desktop and phone layouts, keyboard focus return, reduced-motion behavior, and backend-unavailable handling against a live NestJS backend (`PORT=3005`, `POSTGRES_DB=dockstation_test`) and Next.js production server (`127.0.0.1:3001`).
- Caught and fixed a same-origin proxy bug in `app/api/[...path]/route.ts` where `req.nextUrl.origin` did not match the browser's `Origin` header (`http://127.0.0.1:3001`) under `next start`; updated the check to validate `origin` against both `${proto}://${host}` and `req.nextUrl.origin` while still rejecting cross-origin mutations with `403`.
- Added repeatable proxy/auth contract tests in `tests/proxy.test.mjs`.
- Captured verification screenshots under `docs/design/verification/`:
  - `sign-in-desktop.png` (`1280x1024`)
  - `home-desktop-1280.png` (`1280x1024`)
  - `home-phone-390.png` (`390x844`)
  - `drawer-phone-390.png` (`390x844`)
  - `home-phone-360.png` (`360x800`)

## Verification Results
- `node --test tests/proxy.test.mjs`: 2/2 passed (cross-origin `POST /api/auth/login` -> `403` + `no-store`; unauthenticated `GET /api/auth/me` -> `401` + `no-store`).
- Live headless Chromium CDP verification (`1280x1024`, `390x844`, `360x800`):
  - Unauthenticated visit shows Sign-In only; no private sidebar or CE Home content rendered; zero horizontal overflow.
  - Wrong password shows `401` (`Incorrect password`); repeated attempts trigger `429` (`Too many sign-in attempts. Wait a minute and try again.`).
  - Valid password signs in (`200`), stores `dockstation_session` as `HttpOnly` (not readable from `document.cookie`), persists across page reload, and renders `GET /ce/home` live fresh-installation state.
  - Mobile drawer opens at `390px` and returns focus to `Open navigation drawer` on `Escape`.
  - `prefers-reduced-motion: reduce` and `360x800` render cleanly with zero horizontal overflow.
  - `Sign out` clears session and returns to Sign-In.
  - With backend stopped, `GET /api/auth/me` returns `503` (`BACKEND_UNAVAILABLE`, `Cache-Control: no-store`).
- `npm run build && npm run lint`: passed with exit code 0.
