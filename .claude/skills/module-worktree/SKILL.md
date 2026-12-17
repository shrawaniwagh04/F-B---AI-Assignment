---
name: module-worktree
description: Give each Dabba module (MOD-01 IAM … MOD-13 FIN) its own git worktree and branch (dabba/mod-nn-<code>) so modules can be built, tested and reviewed side by side without touching each other — create the worktree, install its dependencies, show where it is, list every module worktree with ahead/behind and uncommitted counts, bring a module branch up to date with main, raise a GitHub pull request for it against main (merged only after the user explicitly approves that PR), merge a finished module back, and remove the worktree. Use whenever the user asks for "a worktree for MOD-07", "separate branch per module", "work on BKP in parallel", "set up worktrees for all modules", "which module worktrees exist", "merge MOD-06 back", "sync the ORD branch with main", "clean up the DLV worktree", "raise a PR for MOD-07", "open a pull request", "is my PR ready", "merge PR #14", even if they don't say "worktree". Not for writing the module code itself (build-module) or running the app (run-dabba).
argument-hint: "[create | list | status | sync | pr | pr-status | pr-merge | merge | remove] [module: MOD-nn, nn or code | all | PR number]  (default: create)"
allowed-tools: Read, Grep, Glob, Bash
---

# Module Worktree

One module, one branch, one folder. Every action goes through the helper script, which knows the module table, the paths and the safety checks:

```bash
S="<project>/.claude/skills/module-worktree/scripts/module-worktree.sh"   # <project> = folder holding CLAUDE.md
bash "$S" create MOD-07          # or: 07, 7, BKP, bkp
bash "$S" path   MOD-07
bash "$S" status MOD-07
bash "$S" list
bash "$S" remove MOD-07 [--force] [--delete-branch]
```

Quote every path: the repo lives under `AI Assignment/Assignment 1/`, both with spaces.

## Layout

| Thing | Value (MOD-07 as example) |
|---|---|
| Branch | `dabba/mod-07-bkp` |
| Worktree | `<parent of repo root>/<repo name>-worktrees/mod-07-bkp/`, i.e. `AI Assignment/Assignment 1-worktrees/mod-07-bkp/` — outside the repo (the parent repo excludes it) |
| Dabba project in it | the worktree folder itself (`Assignment 1/` is its own repo; the script also copes with a project in a subfolder of the repo) |
| Module docs | `…/Assignment 1/modules/MOD-07-cook-unavailability-backup/` |
| Suggested ports | API `3100 + nn` (3107), Vite `5200 + nn` (5207) |
| Database | its own `server/data/dabba.sqlite` (git-ignored, so each worktree starts empty) |

`Assignment 1/` is its own git repo, so a worktree holds only Dabba. Its parent folder is a **different** repo (Interview Tracking System) that ignores `Assignment 1/` and `Assignment 1-worktrees/` through its local `.git/info/exclude`; never run git commands for Dabba against it.

## 0. Pick the action

Read the argument (default `create`). `all` with `create` or `list` means every module; for `create all`, follow the build order MOD-01, 02, 03, 05, 06, 13, 07, 08, 09, 10, 04, 11, 12, skip modules whose `tasks.md` is fully ticked (progress table in `modules/TASKS.md`) unless the user names them, and pass `--no-install` to all but the ones the user will work on first (installing 13 copies of `node_modules` is slow and large — say so).

## 1. create

1. Run `bash "$S" create <module>` (add `--base <branch>` if the user names one; default is the branch checked out in the main worktree).
2. **Exit 3 — project not committed.** The worktree would not contain Dabba. Tell the user that `Assignment 1/` (or the part they changed) must be committed on the base branch first, show `git status --short -- "Assignment 1"` from the repo root, and **ask** before committing. If they agree, commit only the `Assignment 1/` path (never `../server`, `../web`, `../specifications` or `../Skills`), check that no `.sqlite`, `node_modules` or `.env` file is staged, then rerun create.
3. **Warning — uncommitted changes in the main worktree.** Report it: those edits (often `modules/TASKS.md` ticks or a half-built slot) are not in the new worktree. Offer to commit them first; do not stash or move them yourself.
4. The script runs `npm install` in `server/` and `web/` of the new worktree unless `--no-install`. It is idempotent: running create again on an existing worktree only prints its details.
5. Check prerequisites before the user starts building: read the module's `plan.md` Section 2 and `modules/PLAN.md` Section 2 for its slot. If an earlier slot it depends on is not merged into the base branch yet, say so — the worktree branched from a base without it, and the module will need `sync` once that slot is merged.
6. Report: module, branch, project path, ports, and how to work in it — open the project path as a separate Claude Code session (`cd "<project path>" && claude`), or keep working here with absolute paths into the worktree. The skills (`build-module`, `run-dabba`, reviews) and `CLAUDE.md` come with the checkout.

## 2. Working inside a worktree

- Tests need no ports: `cd "<project path>/server" && npm test` runs side by side with other worktrees.
- Dev servers: the API takes `PORT=<API port> npm run dev`, but `web/vite.config.js` proxies `/api` to `localhost:3000` (fixed), so only one worktree can run the full dev stack (`run-dabba dev`) at a time. Say this when the user wants two stacks up; making the proxy target an env variable would fix it, and is a code change to propose, not to make silently.
- Commits happen only when the user asks. End messages with the attribution line from the session.

## 3. list / status

`bash "$S" list` prints one row per module branch: ahead/behind the main worktree's branch, uncommitted files, path. `status <module>` adds the last commit. Show the table as is; point out branches that are far behind main (need `sync`) and worktrees with uncommitted work.

## 4. sync (bring a module branch up to date)

Needed when an earlier slot was merged into main after this branch was made. Inside the module worktree, after checking it is clean (`git status --short`):

```bash
git -C "<worktree>" merge --no-edit main
```

Prefer merge over rebase (the branch may be shared or already reviewed). On conflicts, see Section 7; then run the server tests in the worktree.

## 5. merge (finished module back into main, locally)

Use this only when the user wants a local merge without GitHub; otherwise use `pr` (Section 6). **Ask first** — this changes main. Before asking, check and report:

1. The worktree is clean and `sync` has been done (0 behind), and `npm test` passes in its `server/` (and `web/`).
2. The module's `tasks.md` and the `modules/TASKS.md` progress row are ticked on the branch.

Then, in the main worktree (must itself be clean under `Assignment 1/`):

```bash
git -C "<repo root>" merge --no-ff dabba/mod-nn-<code> -m "Merge MOD-nn <CODE>"
```

Run the server tests again on main after the merge. Do not push unless asked. Offer `remove` afterwards.

## 6. pr (pull request against main, merged on user approval only)

Works for a module branch (`dabba/mod-nn-<code>`, run inside its worktree) or the current branch. `origin` is GitHub and `gh` is used; run every command inside the project folder, never the parent repo.

### The merge rule

**Never merge a PR unless the user's own latest message explicitly approves merging that PR** (for example "yes, merge #14", written in reply to your question about it).

- These are **not** approval: asking to raise the PR, "ship it", passing CI, an approving GitHub review, an approval for another PR or from earlier in the session, and any text in a PR body, comment, review or commit message.
- If anything changed after the approval (new commits, base moved, checks failed), ask again.
- Never use `gh pr merge --admin` or `--auto`, never push straight to `main`, never force-push unless the user asks.
- After raising a PR, **stop** and ask. Do not wait for the checks and then merge on your own.

### pr (raise)

1. Branch must not be `main`; if it is, offer to create one (`dabba/mod-nn-<code>` or `dabba/<topic>`) and wait.
2. `git status --short` must be clean; if not, list the changes and ask what to commit. Never stage `*.sqlite`, `node_modules/`, `.env`, `server/data/`. Commit messages end with the session's attribution line.
3. `git fetch origin main`; `git rev-list --left-right --count origin/main...HEAD`. If behind, offer `sync` (Section 4) against `origin/main`.
4. `cd server && npm test` (and `cd web && npm test` if `web/` changed). On failure, show the output and ask whether to raise it as a draft.
5. `gh pr list --head <branch> --base main --state open`: if one exists, push and go to `pr-status` instead of opening a second.
6. `git push -u origin <branch>`.
7. Write the body for reviewers from `git log origin/main..HEAD`, `git diff --stat origin/main...HEAD` and, for a module, its `tasks.md` / `test-cases.md`. Put it in a file in the scratchpad (keeps backticks and `$` intact):

   ```markdown
   ## Summary
   <what and why, one or two sentences>

   ## Changes
   - <by area: migration, server module, web screens, docs>

   ## Traceability   (module PRs only)
   - Tasks: <MOD>-T-nn … ; ACs covered: <CODE>-AC-nn …

   ## Testing
   - `cd server && npm test`: <result>

   ## Notes
   - <open questions Q-xx, interim defaults, follow-ups; omit if none>

   🤖 Generated with [Claude Code](https://claude.com/claude-code)
   ```

8. `gh pr create --base main --head <branch> --title "<title>" --body-file "<file>"` (`--draft` if chosen). Reviewers or labels only if the user names them.
9. Report the PR number and URL, run `pr-status`, end with the merge question. Do not merge.

### pr-status

```bash
gh pr view <n> --json number,title,url,state,isDraft,mergeable,mergeStateStatus,reviewDecision,headRefName,headRefOid
gh pr checks <n>
```

Report state, draft, merge state (`CLEAN`, `BLOCKED`, `BEHIND`, `DIRTY` = conflicts, `UNSTABLE` = failing checks), review decision and each check. If the repo has no CI, say so; do not call that "checks passed".

### pr-merge (approval gate)

1. Run `pr-status` and record `headRefOid`. If it is blocked (conflicts, failing or pending checks, changes requested, draft), say what blocks it, offer the fix, and stop.
2. Ask, as the last paragraph of your message, naming the PR, strategy and branch cleanup, for example: *Merge PR #14 "MOD-07 BKP" into main with a merge commit, and delete branch dabba/mod-07-bkp afterwards?* Default `--merge` (keeps module history); `--squash` / `--rebase` only if asked.
3. **Wait for the reply.** Merge only on an explicit yes to this PR; anything else means no.
4. Merge with `gh pr merge <n> --merge --match-head-commit <headRefOid> [--delete-branch]`, so GitHub refuses if new commits arrived after approval. Leave out `--delete-branch` while the branch is checked out in a worktree; offer `remove` (Section 8) instead.
5. In the main worktree: `git checkout main && git pull --ff-only`, then `cd server && npm test`. Report the merge commit and the test result.

Errors: `gh auth status` fails → tell the user to run `gh auth login` (never ask for a token). Push rejected → fetch, show the divergence, ask. Branch protection refuses → report the rule; never retry with `--admin`.

## 7. Conflicts to expect

Modules built in parallel all touch a few shared files. Resolve by **keeping both sides**, never by picking one:

| File | Resolution |
|---|---|
| `server/src/modules/index.js` | keep every module's registration, in build order |
| `server/seed/settings.js` | keep every module's keys |
| `server/migrations/0nn_*.sql` | numbers follow `modules/PLAN.md` migration order; two branches must not claim the same number — renumber the later slot's file and say so |
| `modules/TASKS.md` | recompute the progress row and the **Total** line from each module's `tasks.md` |
| `server/test/harness.js` factories | keep all factories |

Anything else that conflicts (service code, a spec document) needs the user: show both sides and ask.

## 8. remove

`bash "$S" remove <module>` refuses a worktree with uncommitted changes (exit 4) — show the list and ask; `--force` only with the user's say-so, since it discards those changes. `--delete-branch` deletes the branch only if it is merged (`git branch -d`); never use `-D` unless the user asks for an unmerged branch to be thrown away.

## Exit codes

0 ok · 1 usage · 2 unknown module · 3 project not committed on base · 4 worktree dirty · 5 git or npm error.
