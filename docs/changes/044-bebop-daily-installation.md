# 044 — Bebop Daily-Use Installation

- **Date:** 2026-12-07
- **Host:** `Bebop` (Ubuntu 24.04 GNOME)
- **Installed Revisions:**
  - Backend (`utils`): `e59a7ad` (`feat/10-hagen-sdk-langgraph`)
  - Frontend (`dockstation-frontend`): `2c6d422` (`feat/12-dockstation-visual-and-browser-polish`)

## Installed Paths & Ports
- **Frontend URL:** `http://127.0.0.1:43170` (bound to `127.0.0.1:43170`)
- **Backend URL:** `http://127.0.0.1:43171` (bound to `*:43171`)
- **Daily PostgreSQL:** `127.0.0.1:43172` (Compose project `dockstation-daily`, container `dockstation-daily-postgres`, persistent volume `dockstation_daily_pgdata`)
- **Runtime directory:** `~/.local/share/dockstation/`
  - `compose.yml`
  - `releases/e59a7ad_2c6d422/{backend,frontend}`
  - `current-backend` / `current-frontend` symlinks
  - `backups/`
- **Owner-only environment file:** `~/.config/dockstation/env` (`chmod 600`, excluded from Git)
- **Systemd user units (`~/.config/systemd/user/`):** `dockstation.target` (enabled at login), `dockstation-db.service`, `dockstation-backend.service`, `dockstation-frontend.service`
- **CLI launcher:** `~/.local/bin/dockstation` (`open`, `status`, `start`, `stop`, `restart`, `logs`, `update`)
- **Icon & Desktop Entries:**
  - `~/.local/share/icons/hicolor/scalable/apps/dockstation.svg` (`#424874` tile, `#F4EEFF` compass, `#A6B1E1` arc)
  - `~/.local/share/applications/dockstation.desktop` (`Terminal=false`, validated with `desktop-file-validate`)
  - `~/Desktop/Dockstation.desktop` (`metadata::trusted: true`, `Study Desk.desktop` untouched)

## Database Preservation
- Audited existing `dockstation` and `dockstation_test` databases on `127.0.0.1:5432`; both held demo fixture records only.
- Initialized `dockstation_daily` on `127.0.0.1:43172` with Drizzle migrations and copied existing `owner_credentials` from `dockstation` without overwriting or exposing the password.

## Backup & Restore Commands
```bash
# Backup dockstation_daily
set -a; source ~/.config/dockstation/env; set +a
docker exec dockstation-daily-postgres pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" > ~/.local/share/dockstation/backups/dockstation_daily_$(date +%Y%m%d-%H%M%S).sql

# Restore into dockstation_daily
docker exec -i dockstation-daily-postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" < ~/.local/share/dockstation/backups/<backup-file>.sql
```

## Verification Results
- `bash -lc 'command -v dockstation'` → `/home/ujjwal/.local/bin/dockstation`
- `systemctl --user is-enabled dockstation.target` → `enabled` (`dockstation-db`, `dockstation-backend`, `dockstation-frontend` all `active`)
- `ss -tln` → `127.0.0.1:43170`, `127.0.0.1:43172`, `*:43171` listening; dev ports `3000`, `3001`, `5432`, `8080` unaffected
- `dockstation restart` + disposable PostgreSQL row test → `Survived restart: true`
- `GET http://127.0.0.1:43170/` → `200`, `GET http://127.0.0.1:43170/api/auth/me` → `401`
- `desktop-file-validate` on both `.desktop` files → passed with 0 hints; `gio info ~/Desktop/Dockstation.desktop` → `metadata::trusted: true`
- **Distinction:** Service restart (`dockstation restart`) and `systemctl --user is-enabled dockstation.target` were verified directly; an actual OS reboot/GUI login cycle was not performed.
