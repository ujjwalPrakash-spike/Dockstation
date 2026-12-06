# Pass 027 — Owner Auth Integration & First Backend Read

## Summary
- Added a same-origin Next.js Route Handler proxy at `app/api/[...path]/route.ts` forwarding browser requests to `DOCKSTATION_API_URL` (default `http://127.0.0.1:3000`).
- Preserved `Set-Cookie`, `Cookie`, `Cache-Control: no-store`, exact HTTP status codes, and added `403` cross-origin protection for mutating requests plus `503` structured errors when the backend is unreachable.
- Implemented typed API client (`lib/api.ts`) covering `GET /auth/me`, `POST /auth/login`, `POST /auth/logout`, and `GET /ce/home`.
- Added `AuthProvider` (`components/auth/AuthProvider.tsx`), `AuthGate` (`components/auth/AuthGate.tsx`), and `SignInView` (`components/auth/SignInView.tsx`) supporting pending, invalid-password (`401`), rate-limited (`429`), backend-unavailable (`503`), expired-session, and signed-out states without leaking private UI before authentication.
- Added `HomeView` (`components/home/HomeView.tsx`) displaying live `GET /ce/home` data (today's date in `Asia/Kolkata`, current CE chapter, approved target date, revision due status, or deliberate empty state) inside `AppShell`.
- Wrapped `app/layout.tsx` with `AuthProvider`, wired `app/page.tsx` to `<AuthGate><HomeView /></AuthGate>`, and protected `/ce`, `/placement`, `/social`, `/calendar`, and `/hagen` via `ProtectedWorkspacePage`.

## Environment & Development URLs
- Backend (`utils`): `http://127.0.0.1:3000`
- Frontend (`dockstation-frontend`): `http://127.0.0.1:3001` (`npm run dev -- -p 3001`)
- Configuration: `.env.example` defines server-only `DOCKSTATION_API_URL=http://127.0.0.1:3000` (no `NEXT_PUBLIC_*` secrets).

## Verification
- `npm run build && npm run lint` passed with exit code 0.
