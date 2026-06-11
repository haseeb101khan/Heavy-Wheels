---
name: run-heavywheels
description: Build, launch, drive, and smoke-test the HeavyWheels marketplace — an Express 5 API (backend/, port 5000, MongoDB Atlas) plus a Next.js 16 web app (frontend/, port 3000). Use when asked to run, start, serve, restart, smoke-test, or screenshot HeavyWheels, the backend API, or the frontend.
---

# Run HeavyWheels

Two-service web app: an **Express 5 REST API** (`backend/`, port **5000**, MongoDB Atlas) and a **Next.js 16 web app** (`frontend/`, port **3000**) that calls it. Drive it with the HTTP smoke harness at `.claude/skills/run-heavywheels/driver.mjs` — it asserts both services respond and the auth / phone-gating / SSR paths work.

All paths below are **relative to the repo root**. Commands are PowerShell (Windows) unless noted.

> ⚠️ Stack is deliberately bleeding-edge: **Express 5, Mongoose 9, Next 16, React 19** — APIs differ from older majors. See `AGENTS.md`; read `node_modules/next/dist/docs/` before changing frontend code.

## Prerequisites
- **Node ≥18** (verified on v24.15.0) and npm.
- **`backend/.env`** with at least `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLOUDINARY_*`. The server **`process.exit`s on any missing one** (`backend/src/config/env.js`). Copy `backend/.env.example` → `backend/.env` and fill real values. Needs a reachable MongoDB (Atlas).
- Frontend needs no env for local dev; the API base defaults to `http://localhost:5000/api`.

## Build (clean machine)
Two separate projects — install deps in **both**:
```
npm --prefix backend install
npm --prefix frontend install
```
(Already installed in this workspace — verified: express 5.2.1, mongoose 9.6.1, next 16.2.4, react 19.2.4.)

## Run — agent path (verified this session)

**1. Free port 5000 of any stale instances, then start ONE backend detached with logs** (run from repo root):
```
$b = "$PWD\backend"
$old = (Get-NetTCPConnection -LocalPort 5000 -State Listen -ErrorAction SilentlyContinue).OwningProcess
if ($old) { Stop-Process -Id $old -Force }
Start-Process -FilePath "node" -ArgumentList "src/server.js" -WorkingDirectory $b `
  -RedirectStandardOutput "$b\restart-out.log" -RedirectStandardError "$b\restart-err.log" -WindowStyle Hidden
```
Confirm boot: `Get-Content "$PWD\backend\restart-out.log"` should show `MongoDB connected` and `Running on: http://localhost:5000` (the emoji banner renders as mojibake — see Gotchas).

**2. Start the frontend detached:**
```
$f = "$PWD\frontend"
Start-Process -FilePath "npm.cmd" -ArgumentList "run","dev" -WorkingDirectory $f `
  -RedirectStandardOutput "$f\dev-out.log" -RedirectStandardError "$f\dev-err.log" -WindowStyle Hidden
```

**3. Drive it** (waits on nothing — first frontend hit compiles on demand, give it a few seconds):
```
node .claude/skills/run-heavywheels/driver.mjs
```
Add the public-profile + phone-gating check by passing a real user id:
```
$env:SELLER_ID="6a21d4623e2cf6d01b97846f"; node .claude/skills/run-heavywheels/driver.mjs
```
Expected tail: `ALL PASS: 7 passed, 0 failed` (exit 0). The driver checks `/health`, `/api/vehicles`, the 401 auth guard, optional guest phone-gating, and that `/`, `/vehicles`, `/parts` return rendered HTML.

## Run — human path
Two terminals: `cd backend; npm run dev` (nodemon) and `cd frontend; npm run dev` (Turbopack). Open http://localhost:3000. Useless for automated verification — use the driver above.

## Visual screenshot
The driver verifies **server-rendered HTML**, not pixels (e.g. home page returns ~83 KB HTML, `<title>HeavyWheels Pakistan - Heavy Vehicles, Machinery and Parts</title>`). For an actual image, use the **chrome-devtools MCP** (navigate to http://localhost:3000, then take_screenshot). Headless Edge `--screenshot` did **not** write a file on this machine (see Gotchas).

## Gotchas (battle scars from this session)
- **Stale backends hog :5000.** Old `nodemon` / `node src/server.js` from past sessions pile up and fight for port 5000 → the classic "site not responding." Always free :5000 first (step 1). Inspect: `Get-NetTCPConnection -LocalPort 5000 -State Listen`.
- **The frontend dev server dies silently.** It may be down on :3000 even though it was started earlier; just restart step 2. The driver's frontend checks catch this.
- **Turbopack only — never `--webpack`.** `next dev` uses Turbopack by default in Next 16; do not pass `--webpack`.
- **Auth: access token in the body, only a refresh cookie is set.** `POST /api/auth/register|login` return the access token in `data.accessToken` (send as `Authorization: Bearer …`). The single cookie set is `hw_refresh_token`. A script that leans on the session cookie for authed calls will look **unauthenticated** — use the Bearer token. (`auth.middleware.js` reads `Authorization` or an `hw_access_token` cookie, which login never sets.)
- **`GET /api/users/:id` hides `phone` from guests** — present only with a valid token (optionalAuth). Expected.
- **Boot banner is mojibake on Windows.** `src/server.js` logs emoji/box-drawing that show as `ðŸš›` / `â”€` in the console and redirected logs. Cosmetic; look for `MongoDB connected`.
- **Empty DB is normal.** vehicles/parts may be 0; pages still render empty states. The driver asserts 200 + `<html>`, not item counts.
- **`process.exit()` in throwaway Node scripts → `Assertion failed … UV_HANDLE_CLOSING`** on Windows when a fetch/timer is mid-close. Harmless (prints after output). The driver uses `process.exitCode` instead.
- **dotenv loads `.env` from the CWD** — launch the backend with `backend/` as the working directory (step 1 does) or required vars won't load and the server exits.

## Troubleshooting (symptom → fix)
- **"Website not responding"** → more than one node owns :5000. `Get-NetTCPConnection -LocalPort 5000 -State Listen` shows a zombie/duplicate; kill all and start one (step 1).
- **Driver frontend checks fail / connection refused on :3000** → dev server not running; redo step 2.
- **Backend exits with "MISSING ENVIRONMENT VARIABLES"** → fill `backend/.env` (`MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLOUDINARY_*`).
- **First `GET /` is slow** → Turbopack compiles routes on demand; the first hit to each page takes a few seconds.
