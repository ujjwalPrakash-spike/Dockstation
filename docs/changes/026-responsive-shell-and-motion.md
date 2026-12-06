# Pass 026 — Build the Shell and Motion

## Summary
Built the responsive field-notebook shell (`AppShell`, `SignedOutShell`, `WorkspacePlaceholder`) and navigation structure (`lib/navigation.ts`), matching the approved desktop (`240px` collapsible sidebar, `32px` content inset, top utility strip) and phone (`44px` menu trigger, `256px` slide-over drawer with backdrop, `Escape` close, and focus restoration) compositions with interruptible Framer Motion transitions and `lucide-react` icons.

## Files Added
- `lib/navigation.ts` (added): Single source of truth for workspace routes (`/`, `/ce`, `/placement`, `/social`, `/calendar`, `/hagen`).
- `components/shell/AppShell.tsx` (added): Collapsible desktop sidebar (`240px`), `layoutId="desktop-nav-active"` active indicator, one-time artwork entrance, mobile top bar + `256px` slide-over drawer with focus restoration, and utility header.
- `components/shell/SignedOutShell.tsx` (added): Calm field-notebook signed-out layout with `Dockstation` wordmark and surveyor's theodolite illustration.
- `components/shell/WorkspacePlaceholder.tsx` & `app/{ce,placement,social,calendar,hagen}/page.tsx` (added): Honest placeholder workspace routes scheduled for Phases 8–10.

## Checks & Results
- `npm run build`: Passed (9/9 static pages).
- `npm run lint`: Passed (`eslint`, 0 errors).

## Pending
- Pass 027: Same-origin API proxy, real password-only auth flow (`POST /auth/login`, `GET /auth/me`, `POST /auth/logout`), and live `GET /ce/home` read.
- Pass 028: Visual comparison screenshots, keyboard/focus/reduced-motion/auth verification, and handoff.
