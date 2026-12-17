# Session 18 — Per-module git worktree skill

**About:** Created the `module-worktree` skill and helper script: one git branch and worktree per module.

| | |
|---|---|
| Date (IST) | 2026-12-16 23:30 → 2026-12-16 23:32 (0h 02m) |
| Session ID | `a9f2cd99-aa1b-4d97-8b18-10aafde1fe37` |
| Git branch | main |
| User messages | 1 |
| Tool calls | 8 (Bash 6, Write 2) |

<details><summary>Files written or edited (2)</summary>

- `.claude/skills/module-worktree/SKILL.md`
- `.claude/skills/module-worktree/scripts/module-worktree.sh`

</details>

> Exported from the Claude Code transcript. Tool results are cut to 25 lines; Claude's hidden reasoning, system reminders and loaded skill instructions are left out.

---

### 👤 User · 23:30

for each module i want to have diffrent git work tree create an skill for it

🔧 **Bash** — Inspect repo, worktrees and existing skills

```bash
cd "/Users/coditas/Desktop/AI Assignment" && git rev-parse --show-toplevel && git status --short | head -20 && git worktree list && git branch -a && ls -a "Assignment 1" "Assignment 1/.claude" "Assignment 1/.claude/skills" 2>&1 | head -50; ls Skills 2>&1 | head
```

<details><summary>Result</summary>

```
/Users/coditas/Desktop/AI Assignment
?? "Assignment 1/"
?? Skills/
/Users/coditas/Desktop/AI Assignment  001c27e [main]
* main
  remotes/origin/HEAD -> origin/main
  remotes/origin/main
Assignment 1:
.
..
.claude
.gitignore
CLAUDE.md
modules
requirement.md
server
web

Assignment 1/.claude:
.
..
skills

Assignment 1/.claude/skills:
.
… (cut; 36 lines in full)
```

</details>

🔧 **Bash** — Read existing skill format and module list

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && ls .claude/skills/run-dabba .claude/skills/build-module && head -40 .claude/skills/run-dabba/SKILL.md && ls modules && cat .gitignore && sed -n 1,60p modules/TASKS.md
```

<details><summary>Result</summary>

```
.claude/skills/build-module:
SKILL.md
references

.claude/skills/run-dabba:
SKILL.md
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
… (cut; 129 lines in full)
```

</details>

🔧 **Bash** — Check ports, env and build-module skill header

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && cat web/vite.config.* && cat server/package.json | head -30 && grep -n "PORT\|DABBA_DB" -r server/src/*.js server/src/core/db.js | head; sed -n 1,30p .claude/skills/build-module/SKILL.md
```

<details><summary>Result</summary>

```
// One React + Vite build with route areas /customer, /cook, /rider, /ops (DESIGN.md Section 1).
// The rider area is a PWA: its service worker is registered only from /rider (scope /rider/).
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      injectRegister: false, // registered by src/rider/pwa.js only
      registerType: 'autoUpdate',
      scope: '/rider/',
      manifest: {
        name: 'Dabba Rider',
        short_name: 'Dabba Rider',
        description: 'Today’s delivery run, works offline',
        start_url: '/rider/',
        scope: '/rider/',
        display: 'standalone',
        background_color: '#fffbeb',
        theme_color: '#b45309',
        icons: [{ src: '/dabba-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
… (cut; 94 lines in full)
```

</details>

🔧 **Write** `.claude/skills/module-worktree/scripts/module-worktree.sh` (180 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/.claude/skills/module-worktree/scripts/module-worktree.sh (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `.claude/skills/module-worktree/SKILL.md` (104 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/.claude/skills/module-worktree/SKILL.md (file state is current in your context — no need to Read it back)
```

</details>

**🤖 Claude:**

Now testing it: against the real repo (should stop with exit 3), then end-to-end on a throwaway copy.

🔧 **Bash** — Test script against the real repo

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && chmod +x .claude/skills/module-worktree/scripts/module-worktree.sh && S=.claude/skills/module-worktree/scripts/module-worktree.sh
bash $S create ord; echo "exit=$?"; bash $S path bkp; bash $S status 13; bash $S list; bash $S create xyz; echo "exit=$?"
```

<details><summary>Result</summary>

```
error: 'Assignment 1/' is not committed on branch 'main', so a worktree would not contain the Dabba project. Commit it on 'main' first.
exit=3
/Users/coditas/Desktop/AI Assignment-worktrees/mod-07-bkp/Assignment 1
module:   MOD-13 FIN (payments-payouts-reconciliation)
branch:   dabba/mod-13-fin
worktree: /Users/coditas/Desktop/AI Assignment-worktrees/mod-13-fin
project:  /Users/coditas/Desktop/AI Assignment-worktrees/mod-13-fin/Assignment 1
docs:     /Users/coditas/Desktop/AI Assignment-worktrees/mod-13-fin/Assignment 1/modules/MOD-13-payments-payouts-reconciliation
ports:    API 3113, Vite 5213 (suggested)
state:    no worktree
MODULE         BRANCH                   AHEAD    BEHIND   DIRTY  PATH
(no module branches yet)
error: unknown module 'xyz' (use MOD-01…MOD-13 or IAM, COOK, SUB, PRM, CHG, ORD, BKP, DLV, BOX, CMP, RAT, OPS, FIN)
exit=2
```

</details>

🔧 **Bash** — End-to-end test in a throwaway repo copy

```bash
SP=/private/tmp/claude-501/s/365703505824/scratchpad/wt-test; rm -rf "$SP"; mkdir -p "$SP/AI Repo"; cd "$SP/AI Repo" && git init -q -b main && mkdir "Assignment 1" && cd "Assignment 1" && rsync -a --exclude node_modules --exclude 'server/data' --exclude 'web/dist' "/Users/coditas/Desktop/AI Assignment/Assignment 1/" . && cd .. && git add "Assignment 1" && git -c user.name=t -c user.email=t@t commit -qm base && S="$SP/AI Repo/Assignment 1/.claude/skills/module-worktree/scripts/module-worktree.sh"
bash "$S" create MOD-06 --no-install; echo "exit=$?"
echo x > "$SP/AI Repo/Assignment 1/newfile"; bash "$S" create 7 --no-install | head -2
WT="$SP/AI Repo-worktrees/mod-06-ord"; echo y > "$WT/Assignment 1/z"; git -C "$WT" -c user.name=t -c user.email=t@t commit -qam w 2>/dev/null; git -C "$WT" add -A && git -C "$WT" -c user.name=t -c user.email=t@t commit -qm w
bash "$S" list; bash "$S" status ord | tail -3
echo d > "$WT/Assignment 1/dirty"; bash "$S" remove ord; echo "exit=$?"; rm "$WT/Assignment 1/dirty"; bash "$S" remove ord --delete-branch; echo "exit=$?"; bash "$S" remove bkp --delete-branch; echo "exit=$?"; git -C "$SP/AI Repo" worktree list; git -C "$SP/AI Repo" branch
```

<details><summary>Result</summary>

```
Preparing worktree (new branch 'dabba/mod-06-ord')
created: /private/tmp/claude-501/s/365703505824/scratchpad/wt-test/AI Repo-worktrees/mod-06-ord (branch dabba/mod-06-ord from main)
module:   MOD-06 ORD (daily-orders-capacity)
branch:   dabba/mod-06-ord
worktree: /private/tmp/claude-501/s/365703505824/scratchpad/wt-test/AI Repo-worktrees/mod-06-ord
project:  /private/tmp/claude-501/s/365703505824/scratchpad/wt-test/AI Repo-worktrees/mod-06-ord/Assignment 1
docs:     /private/tmp/claude-501/s/365703505824/scratchpad/wt-test/AI Repo-worktrees/mod-06-ord/Assignment 1/modules/MOD-06-daily-orders-capacity
ports:    API 3106, Vite 5206 (suggested)
exit=0
Preparing worktree (new branch 'dabba/mod-07-bkp')
created: /private/tmp/claude-501/s/365703505824/scratchpad/wt-test/AI Repo-worktrees/mod-07-bkp (branch dabba/mod-07-bkp from main)
warning: 1 uncommitted change(s) under 'Assignment 1/' in the main worktree are NOT in the new worktree
On branch dabba/mod-06-ord
Untracked files:
  (use "git add <file>..." to include in what will be committed)
	Assignment 1/z

nothing added to commit but untracked files present (use "git add" to track)
MODULE         BRANCH                   AHEAD    BEHIND   DIRTY  PATH
MOD-06 ORD     dabba/mod-06-ord         1        0        0      /private/tmp/claude-501/s/365703505824/scratchpad/wt-test/AI Repo-worktrees/mod-06-ord
MOD-07 BKP     dabba/mod-07-bkp         0        0        0      /private/tmp/claude-501/s/365703505824/scratchpad/wt-test/AI Repo-worktrees/mod-07-bkp
vs main: 1 ahead, 0 behind
dirty:    0 file(s)
last:     0cb686e w (2 seconds ago)
?? "Assignment 1/dirty"
… (cut; 40 lines in full)
```

</details>

🔧 **Bash** — Delete the throwaway test repo

```bash
rm -rf /private/tmp/claude-501/s/365703505824/scratchpad/wt-test
```

<details><summary>Result</summary>

```
(Bash completed with no output)
```

</details>

**🤖 Claude:**

I've added a `module-worktree` skill that gives each module its own branch and worktree folder. It works in a test copy of the repo, but it can't create any worktrees in your real repo yet, because the Dabba project (`Assignment 1/`) has never been committed to git.

**Files:**
- [SKILL.md](.claude/skills/module-worktree/SKILL.md): the instructions Claude follows.
- [module-worktree.sh](.claude/skills/module-worktree/scripts/module-worktree.sh): a script that does the git work.

**What you get for each module (MOD-07 as the example):**
- **Branch:** `dabba/mod-07-bkp`
- **Folder:** `/Users/coditas/Desktop/AI Assignment-worktrees/mod-07-bkp/`. It sits next to the repo, not inside it, so it never shows up as a new file in git.
- **Database:** each folder has its own.
- **Ports:** each module gets its own suggested API and web ports (3107 and 5207 for MOD-07).

**What you can ask for:**
- **create:** makes the worktree and runs `npm install`. You can name the module as `MOD-07`, `7` or `BKP`, or say `all`.
- **list** and **status:** show which modules are ahead of or behind main and which have uncommitted changes.
- **sync:** brings a module's branch up to date with main.
- **merge:** asks you first, checks the module's tests pass, then merges it into main.
- **remove:** refuses to delete a folder with uncommitted work, and only deletes the branch if it has already been merged.
- The skill also says how to handle the files every module edits, such as the module registry, settings, migration numbers and `TASKS.md`, which will clash when branches are merged.

**How I tested it:** in a throwaway copy of the repo I checked creating, listing, status, the refusal on uncommitted work, and the refusal to delete an unmerged branch. On your real repo it stops with an explanation instead of creating empty folders.

**Two things you should know:**
- **Nothing is committed yet.** A new worktree is built from what's committed on `main`, so right now it would contain no Dabba code. To fix this, commit only the `Assignment 1/` folder (no database files or `node_modules`) and nothing from the other project in the parent folder.
- **Only one module can run the full app at a time.** The web app always sends API calls to port 3000. Tests in different worktrees can run side by side without trouble. If you want two modules' apps running together, I can make that port a setting.

Should I commit the `Assignment 1/` folder to `main` now so the skill can start creating module worktrees?
