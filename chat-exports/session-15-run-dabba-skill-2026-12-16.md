# Session 15 — Project run skill

**About:** Created the `run-dabba` skill and used it to start Dabba in dev mode (API :3000, Vite :5173).

| | |
|---|---|
| Date (IST) | 2026-12-16 22:23 → 2026-12-16 22:25 (0h 01m) |
| Session ID | `b565458f-5822-40e3-8346-0272a32ff334` |
| Git branch | main |
| User messages | 2 |
| Tool calls | 10 (Bash 8, Write 1, Skill 1) |

<details><summary>Files written or edited (1)</summary>

- `.claude/skills/run-dabba/SKILL.md`

</details>

> Exported from the Claude Code transcript. Tool results are cut to 25 lines; Claude's hidden reasoning, system reminders and loaded skill instructions are left out.

---

### 👤 User · 22:23

want to create an skill to run to project

**🤖 Claude:**

I'll check how the project is laid out and where the existing project skills live.

🔧 **Bash** — Inspect project layout, package scripts and existing skills

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1"; ls -a; ls -a .claude .claude/skills 2>/dev/null; ls ../.claude/skills 2>/dev/null; cat server/package.json web/package.json; ls server server/seed web; cat web/vite.config.* 2>/dev/null; grep -rn "listen\|PORT\|dist" server/src/*.js 2>/dev/null | head -20
```

<details><summary>Result</summary>

```
.
..
.claude
.gitignore
CLAUDE.md
modules
requirement.md
server
web
.claude:
.
..
skills

.claude/skills:
.
..
build-module
code-quality-review
performance-review
spec-conformance-review
ui-review
ux-review
{
  "name": "dabba-server",
… (cut; 134 lines in full)
```

</details>

🔧 **Bash** — Read skill format, config, seed and health route

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1"; head -15 .claude/skills/build-module/SKILL.md; cat server/src/config.js; sed -n 1,80p server/seed/index.js; grep -rn "health" server/src --include=*.js | grep -v test | head -5; grep -rln "phone\|password\|otp" server/seed | head; node -v
```

<details><summary>Result</summary>

```
---
name: build-module
description: Build one Dabba module (MOD-01 IAM … MOD-13 FIN), or a range of its tasks, from its spec.md, design.md, plan.md, tasks.md and test-cases.md — migration, settings, repo, service, routes, jobs, screens and the module's tests — following the shared design in modules/DESIGN.md and the build slots in modules/PLAN.md, then tick the boxes in tasks.md and the progress table in modules/TASKS.md. Use whenever the user asks to "build MOD-05", "implement CHG", "start slot 4", "do ORD-T-03 to T-06", "write the code for the cook module", "next module", "continue the build", or any request to turn a Dabba module's documents into code, even if they don't say "build-module". Not for reviewing code (spec-conformance-review, code-quality-review) or editing the spec documents themselves.
argument-hint: "[module: MOD-nn or code, optionally task range e.g. CHG-T-01..T-08]"
allowed-tools: Read, Grep, Glob, Bash, Edit, Write
---

# Build Module

Turn one Dabba module's documents into working, tested code. The documents are already written and agreed: your job is to build exactly what they say — no more, no less — in the house style the core code already set. When the documents and your instincts disagree, the documents win; when two documents disagree, stop and say so.

Work through the tasks yourself, one at a time, in order. Do not hand tasks to subagents.

## 1. Fix the scope

// Runtime configuration from environment variables, with development defaults.

import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SERVER_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const config = {
  port: Number(process.env.PORT ?? 3000),
  dbPath: process.env.DABBA_DB ?? path.join(SERVER_ROOT, 'data', 'dabba.sqlite'),
… (cut; 70 lines in full)
```

</details>

🔧 **Write** `.claude/skills/run-dabba/SKILL.md` (104 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/.claude/skills/run-dabba/SKILL.md (file state is current in your context — no need to Read it back)
```

</details>

**🤖 Claude:**

Next I'll confirm the health route path the skill relies on.

🔧 **Bash** — Confirm API prefix where health route is mounted

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1"; grep -n "api/v1\|app.use" server/src/app.js | head
```

<details><summary>Result</summary>

```
1:// Express app: JSON API under /api/v1 and, when built, the web app (DESIGN.md Section 1).
27:  app.use('/api/v1', api);
31:    app.use(express.static(webDist, { index: false }));
36:  app.use(notFoundHandler);
37:  app.use(errorMapper);
```

</details>

**🤖 Claude:**

I created a `run-dabba` skill for starting and checking the project: [.claude/skills/run-dabba/SKILL.md](.claude/skills/run-dabba/SKILL.md). Claude Code has already picked it up. I haven't actually run it yet, so the start-up steps are untested; the health check address is right, because the health route is mounted under `/api/v1`.

You can type `/run-dabba [mode]`, or just say "run the project" or "start the app". The default mode is `dev`.

| Mode | What it does |
|---|---|
| `dev` | Starts the API on port 3000 (restarts on code changes) and Vite on port 5173 |
| `prod` | Builds `web/dist`, then runs one `npm start` process on port 3000 that serves both the API and the web app |
| `test` | Runs the server tests, then the web tests, and reports passes and failures without fixing anything |
| `seed` / `reset` | Seeds the dev database; `reset` asks you first because it deletes the existing data |
| `status` / `stop` | Shows what is running; `stop` stops only the processes the skill started |

Before starting anything, the skill:
- checks that Node is 22.5 or newer;
- runs `npm install` if `node_modules` is missing;
- checks whether ports 3000 and 5173 are free and never stops another program that is using them;
- seeds the database only if it doesn't exist yet.

After starting, it polls `/api/v1/health` until the server answers, and in dev mode it also checks that Vite forwards `/api` requests to the API. It then shows the links for the `/customer`, `/cook`, `/rider` and `/ops` apps.

There are no login accounts yet: the seed only writes settings until IAM-T-16 is built. The skill reports this rather than making up users.

Want me to run `/run-dabba` now to start dev mode and test it?

---

### 👤 User · 22:24

yes run it in dev mode

🔧 **Skill** `run-dabba` dev

<details><summary>Result</summary>

```
Launching skill: run-dabba
```

</details>

_(skill instructions loaded)_

🔧 **Bash** — Preflight: Node version, deps, ports, database

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1"; node -v; test -d server/node_modules || echo "server: needs npm install"; test -d web/node_modules || echo "web: needs npm install"; lsof -nP -iTCP:3000 -sTCP:LISTEN; lsof -nP -iTCP:5173 -sTCP:LISTEN; ls -la server/data/
```

<details><summary>Result</summary>

```
v24.15.0
total 0
drwxr-xr-x@  2 shrawaniwagh  staff   64 Dec 16 22:11 .
drwxr-xr-x@ 10 shrawaniwagh  staff  320 Dec 16 22:11 ..
```

</details>

**🤖 Claude:**

Preflight passed (Node 24, deps installed, ports free). The database doesn't exist yet, so I'll seed it.

🔧 **Bash** — Seed the dev database

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && npm run seed
```

<details><summary>Result</summary>

```
> dabba-server@0.1.0 seed
> node seed/index.js

migrated 000_core.sql
seed settings: 1 default(s) written
```

</details>

🔧 **Bash** — Start the API in dev mode

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && npm run dev
```

🔧 **Bash** — Start the Vite web dev server

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web" && npm run dev
```

<details><summary>Result</summary>

```
Command running in background with ID: b6f2awrve. Output is being written to: /private/tmp/claude-501/-Users-coditas-Desktop-AI-Assignment-Assignment-1/b565458f-5822-40e3-8346-0272a32ff334/tasks/b6f2awrve.output. You will be notified when it completes — do not poll that file or sleep while waiting. Read the file only if the user asks for progress, or if you need a line it prints before you can go on, such as a server's ready line or port.
Session cwd remains /Users/coditas/Desktop/AI Assignment/Assignment 1/server; directory changes made by the backgrounded command do not apply to subsequent commands.
```

</details>

<details><summary>Result</summary>

```
Command running in background with ID: bq2mm2rp5. Output is being written to: /private/tmp/claude-501/-Users-coditas-Desktop-AI-Assignment-Assignment-1/b565458f-5822-40e3-8346-0272a32ff334/tasks/bq2mm2rp5.output. You will be notified when it completes — do not poll that file or sleep while waiting. Read the file only if the user asks for progress, or if you need a line it prints before you can go on, such as a server's ready line or port.
Session cwd remains /Users/coditas/Desktop/AI Assignment/Assignment 1/server; directory changes made by the backgrounded command do not apply to subsequent commands.
```

</details>

🔧 **Bash** — Health-check API, web, proxy and read logs

```bash
for i in $(seq 1 30); do curl -sf http://localhost:3000/api/v1/health && break; sleep 1; done; echo; for i in $(seq 1 30); do c=$(curl -so /dev/null -w '%{http_code}' http://localhost:5173/); [ "$c" = 200 ] && break; sleep 1; done; echo "web: $c"; curl -sf http://localhost:5173/api/v1/health; echo; T=/private/tmp/claude-501/-Users-coditas-Desktop-AI-Assignment-Assignment-1/b565458f-5822-40e3-8346-0272a32ff334/tasks; echo "--- api log"; cat $T/b6f2awrve.output; echo "--- web log"; cat $T/bq2mm2rp5.output
```

<details><summary>Result</summary>

```
{"ok":true,"time":"2026-12-16T16:55:10.181Z"}
web: 200
{"ok":true,"time":"2026-12-16T16:55:10.723Z"}
--- api log

> dabba-server@0.1.0 dev
> node --watch src/server.js

Dabba API on http://localhost:3000/api/v1 (db: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/data/dabba.sqlite)
--- web log

> dabba-web@0.1.0 dev
> vite

  VITE v7.3.8  ready in 300 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

</details>

**🤖 Claude:**

Dabba is running in dev mode, and the health checks and logs show no errors.

```
Dabba is running (dev)
  Web   http://localhost:5173  → /customer  /cook  /rider  /ops
  API   http://localhost:3000/api/v1   (health: ok)
  DB    server/data/dabba.sqlite  (seeded: yes, new)
  Jobs  on
Stop with: /run-dabba stop
```

- **Database:** it didn't exist yet, so I seeded it. That created the core tables and wrote 1 default setting.
- **Checks:** the API's health check returns `ok`, the web page at `/` returns 200, and API calls made through the Vite web server on port 5173 reach the API on port 3000.
- **No login accounts yet:** the seed only writes settings until IAM-T-16 (the step that seeds users) is built, so there's nothing to sign in with.

Both servers will keep running in the background until you say `/run-dabba stop`.
