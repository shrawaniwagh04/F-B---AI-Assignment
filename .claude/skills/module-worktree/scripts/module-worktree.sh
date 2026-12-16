#!/usr/bin/env bash
# One git worktree + branch per Dabba module (MOD-01 IAM … MOD-13 FIN).
#
# Usage:
#   module-worktree.sh create <module> [--base <branch>] [--no-install]
#   module-worktree.sh path   <module>
#   module-worktree.sh status <module>
#   module-worktree.sh list
#   module-worktree.sh remove <module> [--force] [--delete-branch]
#
# <module> may be MOD-06, mod-6, 06, 6, ORD or ord.
# Branch:   dabba/mod-06-ord
# Worktree: <parent of repo root>/<repo name>-worktrees/mod-06-ord
# Exit codes: 0 ok, 1 usage, 2 unknown module, 3 project not committed on base,
#             4 worktree dirty (remove without --force), 5 git error.
set -euo pipefail

die() { local code=$1; shift; echo "error: $*" >&2; exit "$code"; }

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/../../../.." && pwd)"           # folder holding CLAUDE.md
PREFIX="$(git -C "$PROJECT_DIR" rev-parse --show-prefix)"        # e.g. "Assignment 1/"
COMMON_DIR="$(cd "$PROJECT_DIR" && cd "$(git rev-parse --git-common-dir)" && pwd)"
MAIN_ROOT="$(dirname "$COMMON_DIR")"                             # the main worktree
WT_BASE="$(dirname "$MAIN_ROOT")/$(basename "$MAIN_ROOT")-worktrees"

# module table: number code slug
MODULES="01 IAM identity-accounts
02 COOK cook-profile-menu
03 SUB discovery-subscription
04 PRM trial-referral
05 CHG subscription-changes
06 ORD daily-orders-capacity
07 BKP cook-unavailability-backup
08 DLV delivery-rider
09 BOX steel-box-tracking
10 CMP service-failures-compensation
11 RAT ratings
12 OPS ops-alerts
13 FIN payments-payouts-reconciliation"

# Sets NN CODE SLUG NAME BRANCH WT API_PORT WEB_PORT
resolve() {
  local arg; arg="$(echo "${1:-}" | tr '[:lower:]' '[:upper:]')"
  arg="${arg#MOD-}"; arg="${arg#MOD}"
  [ -n "$arg" ] || die 1 "missing <module>"
  if [[ "$arg" =~ ^[0-9]+$ ]]; then arg="$(printf '%02d' "$((10#$arg))")"; fi
  local line
  line="$(echo "$MODULES" | awk -v a="$arg" '$1==a || $2==a {print; exit}')"
  [ -n "$line" ] || die 2 "unknown module '$1' (use MOD-01…MOD-13 or IAM, COOK, SUB, PRM, CHG, ORD, BKP, DLV, BOX, CMP, RAT, OPS, FIN)"
  read -r NN CODE SLUG <<<"$line"
  local lc; lc="$(echo "$CODE" | tr '[:upper:]' '[:lower:]')"
  NAME="mod-$NN-$lc"
  BRANCH="dabba/$NAME"
  WT="$WT_BASE/$NAME"
  API_PORT=$((3100 + 10#$NN))
  WEB_PORT=$((5200 + 10#$NN))
}

g() { git -C "$MAIN_ROOT" "$@"; }
branch_exists() { g show-ref --verify --quiet "refs/heads/$1"; }
wt_registered() { g worktree list --porcelain | grep -qxF "worktree $1"; }
dirty_count() { git -C "$1" status --porcelain 2>/dev/null | wc -l | tr -d ' '; }

cmd_create() {
  local base="" install=1
  while [ $# -gt 0 ]; do
    case "$1" in
      --base) base="${2:-}"; shift 2 ;;
      --no-install) install=0; shift ;;
      *) die 1 "unknown option $1" ;;
    esac
  done
  [ -n "$base" ] || base="$(g symbolic-ref --short HEAD)"

  if ! g cat-file -e "$base:${PREFIX}CLAUDE.md" 2>/dev/null; then
    die 3 "'${PREFIX}' is not committed on branch '$base', so a worktree would not contain the Dabba project. Commit it on '$base' first."
  fi

  if wt_registered "$WT"; then
    echo "exists: $WT (branch $BRANCH)"
  else
    mkdir -p "$WT_BASE"
    if branch_exists "$BRANCH"; then
      g worktree add "$WT" "$BRANCH" >/dev/null || die 5 "git worktree add failed"
    else
      g worktree add -b "$BRANCH" "$WT" "$base" >/dev/null || die 5 "git worktree add failed"
    fi
    echo "created: $WT (branch $BRANCH from $base)"
  fi

  local pending; pending="$(g status --porcelain -- "${PREFIX:-.}" | wc -l | tr -d ' ')"
  if [ "$pending" != "0" ]; then
    echo "warning: $pending uncommitted change(s) under '${PREFIX}' in the main worktree are NOT in the new worktree"
  fi

  if [ "$install" = 1 ]; then
    for part in server web; do
      local dir="$WT/${PREFIX}$part"
      if [ -f "$dir/package.json" ] && [ ! -d "$dir/node_modules" ]; then
        echo "npm install: ${PREFIX}$part"
        (cd "$dir" && npm install --no-audit --no-fund --loglevel=error) || die 5 "npm install failed in $dir"
      fi
    done
  fi
  print_info
}

project_path() { if [ -n "$PREFIX" ]; then echo "$WT/${PREFIX%/}"; else echo "$WT"; fi; }

print_info() {
  echo "module:   MOD-$NN $CODE ($SLUG)"
  echo "branch:   $BRANCH"
  echo "worktree: $WT"
  echo "project:  $(project_path)"
  echo "docs:     $WT/${PREFIX}modules/MOD-$NN-$SLUG"
  echo "ports:    API $API_PORT, Vite $WEB_PORT (suggested)"
}

cmd_status() {
  print_info
  if ! wt_registered "$WT"; then echo "state:    no worktree"; return; fi
  local base; base="$(g symbolic-ref --short HEAD)"
  local counts; counts="$(g rev-list --left-right --count "$base...$BRANCH" 2>/dev/null || echo "? ?")"
  echo "vs $base: $(echo "$counts" | awk '{print $2" ahead, "$1" behind"}')"
  echo "dirty:    $(dirty_count "$WT") file(s)"
  echo "last:     $(git -C "$WT" log -1 --format='%h %s (%cr)')"
}

cmd_list() {
  local base; base="$(g symbolic-ref --short HEAD)"
  printf '%-14s %-24s %-8s %-8s %-6s %s\n' MODULE BRANCH AHEAD BEHIND DIRTY PATH
  local found=0
  while read -r nn code slug; do
    resolve "$nn"
    branch_exists "$BRANCH" || continue
    found=1
    local counts ahead behind dirty="-" path="(no worktree)"
    counts="$(g rev-list --left-right --count "$base...$BRANCH")"
    behind="$(echo "$counts" | awk '{print $1}')"; ahead="$(echo "$counts" | awk '{print $2}')"
    if wt_registered "$WT"; then dirty="$(dirty_count "$WT")"; path="$WT"; fi
    printf '%-14s %-24s %-8s %-8s %-6s %s\n' "MOD-$NN $CODE" "$BRANCH" "$ahead" "$behind" "$dirty" "$path"
  done <<<"$MODULES"
  [ "$found" = 1 ] || echo "(no module branches yet)"
}

cmd_remove() {
  local force=0 delbranch=0
  while [ $# -gt 0 ]; do
    case "$1" in
      --force) force=1; shift ;;
      --delete-branch) delbranch=1; shift ;;
      *) die 1 "unknown option $1" ;;
    esac
  done
  if wt_registered "$WT"; then
    local d; d="$(dirty_count "$WT")"
    # node_modules / data are ignored, so they do not count as dirty
    if [ "$d" != "0" ] && [ "$force" = 0 ]; then
      git -C "$WT" status --short >&2
      die 4 "$WT has $d uncommitted change(s); commit them or pass --force"
    fi
    if [ "$force" = 1 ]; then g worktree remove --force "$WT"; else g worktree remove "$WT"; fi
    echo "removed worktree: $WT"
  else
    echo "no worktree at $WT"
  fi
  if [ "$delbranch" = 1 ] && branch_exists "$BRANCH"; then
    # -d refuses an unmerged branch; that is intended
    g branch -d "$BRANCH" || die 5 "branch $BRANCH is not merged; not deleted"
  fi
}

action="${1:-}"; shift || true
case "$action" in
  create) resolve "${1:-}"; shift || true; cmd_create "$@" ;;
  path)   resolve "${1:-}"; project_path ;;
  status) resolve "${1:-}"; cmd_status ;;
  list)   cmd_list ;;
  remove) resolve "${1:-}"; shift || true; cmd_remove "$@" ;;
  *) sed -n '2,15p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
