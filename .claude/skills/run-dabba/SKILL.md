---
name: run-dabba
description: Run the Dabba project locally — install dependencies, migrate and seed the SQLite database, start the Express API (:3000) and the React + Vite web app (:5173) in dev mode, or build the web app and serve everything from one server process, run the tests, check the API is healthy, and stop what was started. Use whenever the user asks to "run the project", "start the app", "start the server", "spin up Dabba", "open the customer/cook/rider/ops app", "run in dev mode", "run the production build", "reset the database", "seed data", "run the tests", "is the server up", or "stop the server", even if they don't say "run-dabba". Not for building modules (build-module) or reviewing code.
argument-hint: "[dev | prod | test | seed | reset | stop | status]  (default: dev)"
allowed-tools: Read, Grep, Glob, Bash
---

# Run Dabba

Start the Dabba project on this machine and confirm it works. Everything is relative to the project root (the folder holding `CLAUDE.md`, `server/` and `web/`). The parent repo has its own `server/` and `web/` folders for a **different project**. Never `cd ..` into them.

## 0. Pick the mode

Read the argument (default `dev`):

| Mode | What it does |
|---|---|
| `dev` | API with auto-restart on :3000 + Vite on :5173 (proxies `/api` to :3000). Best for working on code. |
| `prod` | `vite build` into `web/dist`, then one `npm start` process on :3000 that serves both the API and the web app. |
| `test` | Server tests, then web tests. Starts nothing. |
| `seed` | Writes the dev data set into `server/data/dabba.sqlite`; keeps existing data. |
| `reset` | Deletes the dev database and seeds it again from scratch. **Ask first**: this destroys local data. |
| `stop` | Stops only the processes this skill started in this session. |
| `status` | Reports what is listening on :3000 / :5173 and calls the health endpoint. |

## 1. Preflight (every mode except `stop` / `status`)

Run these checks in one command and fix what fails before starting anything:

```bash
node -v                                   # needs >= 22.5 (node:sqlite)
test -d server/node_modules || echo "server: needs npm install"
test -d web/node_modules    || echo "web: needs npm install"
lsof -nP -iTCP:3000 -sTCP:LISTEN; lsof -nP -iTCP:5173 -sTCP:LISTEN
```

- Node older than 22.5: stop and tell the user. Do not try to install Node.
- Missing `node_modules`: run `npm install` in that folder (`cd server && npm install`, `cd web && npm install`).
- A port already in use: check whether it is a Dabba process (`ps -p <pid> -o command=`). If it is Dabba and healthy, reuse it and say so. If it is something else, **do not kill it**. Either ask the user, or start the API on another port with `PORT=3001` (in dev mode the Vite proxy points at :3000, so tell the user that dev mode needs :3000 free).

## 2. Database

Migrations run on their own when the server starts (`bootstrap`). Seed only when it is needed:

- `server/data/dabba.sqlite` missing, or mode is `seed`: `cd server && npm run seed`.
- Mode is `reset`: ask first, then `cd server && npm run seed:reset`.
- Use `npm run migrate` on its own only when the user asks to apply migrations without starting the server.

## 3. Start

Start long-running processes with the Bash tool's `run_in_background: true` (no `&`, no `nohup`). Note the task id of each one: `stop` needs them.

**dev**
1. Background: `cd server && npm run dev` → API on http://localhost:3000
2. Background: `cd web && npm run dev` → web on http://localhost:5173

**prod**
1. Foreground: `cd web && npm run build` (a failed build stops the run; show the error).
2. Background: `cd server && npm start` → everything on http://localhost:3000

Options the user may ask for (set them as environment variables before the command):
- `DABBA_JOBS=off`: no 60-second scheduler (quieter logs, and no jobs touch the data).
- `PORT=<n>`: different API port.
- `DABBA_DB=<path>`: different database file (for example a scratch copy).

## 4. Check it works

Wait for start-up with a short polling loop rather than a fixed sleep:

```bash
for i in $(seq 1 30); do curl -sf http://localhost:3000/api/v1/health && break; sleep 1; done
```

- The health check must return `{"ok":true,"time":"…"}`. If it never does, read the background task's output, report the error, and stop the processes you started.
- In dev mode also check `curl -sfo /dev/null -w '%{http_code}' http://localhost:5173/` returns `200`, and `curl -sf http://localhost:5173/api/v1/health` (confirms the proxy works).
- Scan the server output for errors or stack traces even when health passes.

## 5. Report

Keep it short:

```
Dabba is running (dev)
  Web   http://localhost:5173  → /customer  /cook  /rider  /ops
  API   http://localhost:3000/api/v1   (health: ok)
  DB    server/data/dabba.sqlite  (seeded: yes/no)
  Jobs  on | off
Stop with: /run-dabba stop
```

In prod mode, the web links use :3000. Mention any warning seen in the logs. If the seed has no users yet (the seed only writes settings until IAM-T-16 is built), say that there is no login data yet, and do not make up any.

## 6. Tests (`test` mode)

```bash
cd server && npm test
cd web && npm test
```

To run a single file: `cd server && node --test test/core/jobs.test.js`. Report the pass and fail counts, and show each failing test's name and assertion message as they were printed. Do not fix failures unless the user asks.

## 7. Stop

Stop only the background tasks or PIDs this skill started in this session, by task id or PID. Never `pkill node`, never kill by port, and never stop a process you did not start. If you did not start anything and something is still listening, report its PID and command, and ask the user before stopping it.
