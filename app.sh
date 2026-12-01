#!/usr/bin/env bash
# app.sh — developer helper for the Online SQL Editor.
#
# Wraps the routine tasks: setting up a development machine, starting the dev
# server, running tests, checking what is live and deploying to GitHub Pages.
# Written for bash 3.2 (the macOS default). Run ./app.sh help for usage.
#
# Deployment model: dist/ is a git worktree of the gh-pages branch (linked with
# relative paths). "live deploy" builds into dist/, commits there and pushes
# gh-pages; GitHub Pages then serves that branch. Tags do not deploy anything.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$ROOT"

LIVE_URL="https://ffasbend.github.io/sqlEditor/"
DIST="dist"
PAGES_BRANCH="gh-pages"
MAIN_BRANCH="main"
REMOTE="origin"

# ---------------------------------------------------------------------------
# Output helpers
# ---------------------------------------------------------------------------

# Prints a step message.
info() { printf '\033[1;34m==>\033[0m %s\n' "$*"; }
# Prints a success message.
ok()   { printf '\033[1;32m✓\033[0m %s\n' "$*"; }
# Prints a warning to stderr.
warn() { printf '\033[1;33mWarning:\033[0m %s\n' "$*" >&2; }
# Prints an error to stderr and exits with status 1.
die()  { printf '\033[1;31mError:\033[0m %s\n' "$*" >&2; exit 1; }

# ---------------------------------------------------------------------------
# Checks and shared steps
# ---------------------------------------------------------------------------

# Prints the app version from package.json (the single source of truth).
app_version() { node -p "require('./package.json').version"; }

# Fails unless git >= 2.48 is used (needed for the relative dist/ worktree).
check_git() {
  command -v git >/dev/null || die "git is not installed."
  local v major minor
  v="$(git --version | awk '{print $3}')"
  IFS=. read -r major minor _ <<<"$v"
  if (( major < 2 || (major == 2 && minor < 48) )); then
    die "git >= 2.48 is required (found $v): dist/ is linked with relative paths."
  fi
}

# Fails unless Node satisfies the "engines" range of package.json (Vite 8).
check_node() {
  command -v node >/dev/null || die "Node.js is not installed."
  local v major minor
  v="$(node -p 'process.versions.node')"
  IFS=. read -r major minor _ <<<"$v"
  # Vite 8 needs ^20.19 or >=22.12; ESLint 10 ^20.19, ^22.13 or >=24; Vitest 5 ^22.12,
  # ^24 or >=26. Together: ^22.13, ^24 or >=26 (no 20, 21, 23, 25).
  if (( major < 22 || (major == 22 && minor < 13) || major == 23 || major == 25 )); then
    die "Node $v is not supported: Vite 8, ESLint 10 and Vitest 5 need ^22.13.0, ^24 or >=26."
  fi
  # Odd major versions never become LTS and reach end-of-life after ~8 months.
  if (( major % 2 == 1 )); then
    warn "Node $v is not an LTS release (odd major version). Use an even LTS version, e.g. Node 26."
  fi
}

# Installs dependencies with "npm ci" when node_modules is missing or older
# than package-lock.json (e.g. after a pull that changed dependencies).
ensure_deps() {
  if [[ ! -f node_modules/.package-lock.json ]] || [[ package-lock.json -nt node_modules/.package-lock.json ]]; then
    info "Installing dependencies (npm ci)"
    npm ci
  fi
}

# Returns 0 if dist/ is a working gh-pages worktree of this repository.
dist_is_worktree() {
  [[ -e "$DIST/.git" ]] || return 1
  local top branch
  top="$(git -C "$DIST" rev-parse --show-toplevel 2>/dev/null)" || return 1
  branch="$(git -C "$DIST" branch --show-current 2>/dev/null)" || return 1
  [[ "$(cd "$top" && pwd -P)" == "$ROOT/$DIST" && "$branch" == "$PAGES_BRANCH" ]]
}

# Makes sure dist/ is a gh-pages worktree with relative links. A dist/ folder
# that is not a worktree only holds build output and is replaced.
ensure_dist_worktree() {
  check_git
  if dist_is_worktree; then
    return 0
  fi
  if [[ -e "$DIST/.git" ]]; then
    die "$DIST/ is linked to git but not as the $PAGES_BRANCH worktree of this repo. Fix it by hand (see CLAUDE.md, \"Git repository\")."
  fi
  info "Setting up $DIST/ as a $PAGES_BRANCH worktree (relative paths)"
  rm -rf "$DIST"
  git worktree prune
  git config worktree.useRelativePaths true
  git fetch -q "$REMOTE" "$PAGES_BRANCH"
  if ! git show-ref -q --verify "refs/heads/$PAGES_BRANCH"; then
    git branch -q --track "$PAGES_BRANCH" "$REMOTE/$PAGES_BRANCH"
  fi
  git worktree add -q --relative-paths "$DIST" "$PAGES_BRANCH"
  ok "$DIST/ is now the $PAGES_BRANCH worktree"
}

# Runs the linter, the type check, the unit tests and a production build.
run_tests_and_build() {
  info "Linting (ESLint)"
  npm run lint
  info "Type check (vue-tsc)"
  npm run typecheck
  info "Running unit tests"
  npm test
  info "Building"
  npm run build
  [[ -f "$DIST/index.html" ]] || die "Build did not produce $DIST/index.html."
}

# Lists the commits of the local main branch that are not yet on the remote (newest
# first) and prints how many there are; call after "git fetch". Returns the count in
# the global UNPUSHED_COUNT.
show_unpushed_commits() {
  UNPUSHED_COUNT="$(git rev-list --count "$REMOTE/$MAIN_BRANCH..$MAIN_BRANCH")"
  echo
  if (( UNPUSHED_COUNT == 0 )); then
    echo "No commits to push: $MAIN_BRANCH is the same as $REMOTE/$MAIN_BRANCH."
    return 0
  fi
  echo "Commits not yet pushed to $REMOTE ($UNPUSHED_COUNT, newest first):"
  git log --no-decorate --format='  %h %s' "$REMOTE/$MAIN_BRANCH..$MAIN_BRANCH"
}

# Asks a yes/no question; returns 0 for yes. Default is no.
confirm() {
  local answer
  read -r -p "$1 [y/N] " answer
  [[ "$answer" == "y" || "$answer" == "Y" ]]
}

# ---------------------------------------------------------------------------
# devel commands
# ---------------------------------------------------------------------------

# devel setup — prepares a fresh clone / new machine.
devel_setup() {
  check_git
  check_node
  info "Installing dependencies (npm ci)"
  npm ci
  ensure_dist_worktree
  run_tests_and_build
  ok "Development machine ready. Start with: ./app.sh devel start"
}

# devel start — installs missing dependencies and starts the Vite dev server.
devel_start() {
  check_node
  ensure_deps
  info "Starting the dev server (Ctrl+C to stop)"
  exec npm run dev
}

# Prints the PIDs of Vite servers (dev or preview) started from this project.
# Matches node processes running vite whose working directory is $ROOT, so
# Vite servers of other projects are left alone.
project_vite_pids() {
  local pid cwd
  for pid in $(pgrep -f 'node .*vite' 2>/dev/null || true); do
    cwd="$(lsof -a -p "$pid" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p')"
    [[ "$cwd" == "$ROOT" ]] && echo "$pid"
  done
  return 0
}

# Prints the TCP ports a process listens on (space separated).
listen_ports() {
  lsof -a -p "$1" -iTCP -sTCP:LISTEN -Fn 2>/dev/null | sed -n 's/^n.*://p' | sort -u | paste -sd ' ' -
}

# devel stop — stops the dev / preview servers of this project.
devel_stop() {
  local pids pid i
  pids="$(project_vite_pids)"
  if [[ -z "$pids" ]]; then
    ok "No dev server of this project is running."
    return 0
  fi
  for pid in $pids; do
    info "Stopping Vite server (PID $pid, port $(listen_ports "$pid"))"
    kill "$pid" 2>/dev/null || true
  done
  # Give the servers up to 5 s to shut down cleanly, then force them.
  for i in 1 2 3 4 5 6 7 8 9 10; do
    pids="$(project_vite_pids)"
    [[ -z "$pids" ]] && break
    sleep 0.5
  done
  for pid in $pids; do
    warn "PID $pid did not stop, killing it."
    kill -9 "$pid" 2>/dev/null || true
  done
  ok "Dev server stopped."
}

# devel test — runs the linter, the type check, the unit tests and a production build.
devel_test() {
  check_node
  ensure_deps
  run_tests_and_build
  ok "Lint, type check, tests and build OK"
}

# devel preview — builds and serves the production build locally.
devel_preview() {
  check_node
  ensure_deps
  info "Building"
  npm run build
  info "Serving the production build (Ctrl+C to stop)"
  exec npm run preview
}

# ---------------------------------------------------------------------------
# live commands
# ---------------------------------------------------------------------------

# live status — compares the local state with GitHub and the live site.
live_status() {
  check_git
  info "Fetching from $REMOTE"
  git fetch -q --tags "$REMOTE"

  local version ahead behind last_tag deployed live_html pages_html
  version="$(app_version)"
  ahead="$(git rev-list --count "$REMOTE/$MAIN_BRANCH..$MAIN_BRANCH")"
  behind="$(git rev-list --count "$MAIN_BRANCH..$REMOTE/$MAIN_BRANCH")"
  last_tag="$(git describe --tags --abbrev=0 "$MAIN_BRANCH" 2>/dev/null || echo none)"
  deployed="$(git log -1 --format='%s (%cs)' "$REMOTE/$PAGES_BRANCH")"

  echo
  printf '%-30s %s\n' "Local version (package.json):" "$version"
  printf '%-30s %s\n' "Latest tag on $MAIN_BRANCH:" "$last_tag"
  printf '%-30s %s\n' "$MAIN_BRANCH vs $REMOTE/$MAIN_BRANCH:" "$ahead ahead, $behind behind"
  printf '%-30s %s\n' "Last deploy ($PAGES_BRANCH):" "$deployed"

  live_html="$(curl -fsSL "$LIVE_URL" 2>/dev/null || true)"
  pages_html="$(git show "$REMOTE/$PAGES_BRANCH:index.html" 2>/dev/null || true)"
  if [[ -z "$live_html" ]]; then
    warn "Could not load $LIVE_URL"
  elif [[ "$live_html" == "$pages_html" ]]; then
    printf '%-30s %s\n' "Live site:" "serves the last deploy ✓"
  else
    printf '%-30s %s\n' "Live site:" "differs from $PAGES_BRANCH (GitHub Pages may still be updating)"
  fi
  echo
}

# live deploy [--dry-run] [--yes] — tests, builds, tags, pushes and deploys.
live_deploy() {
  local dry_run=0 assume_yes=0 arg
  for arg in "$@"; do
    case "$arg" in
      --dry-run) dry_run=1 ;;
      --yes|-y)  assume_yes=1 ;;
      *) die "Unknown option for live deploy: $arg" ;;
    esac
  done

  check_git
  check_node

  # The deploy must come from a clean, up-to-date main branch.
  [[ "$(git branch --show-current)" == "$MAIN_BRANCH" ]] || die "Switch to the $MAIN_BRANCH branch first."
  [[ -z "$(git status --porcelain)" ]] || die "There are uncommitted changes in the project. Commit them first."

  info "Fetching from $REMOTE"
  git fetch -q --tags "$REMOTE"
  git merge-base --is-ancestor "$REMOTE/$MAIN_BRANCH" "$MAIN_BRANCH" \
    || die "Local $MAIN_BRANCH is behind or diverged from $REMOTE/$MAIN_BRANCH. Pull first."

  local version tag head
  version="$(app_version)"
  tag="v$version"
  head="$(git rev-parse HEAD)"
  if git rev-parse -q --verify "refs/tags/$tag" >/dev/null; then
    [[ "$(git rev-list -n 1 "$tag")" == "$head" ]] \
      || die "Tag $tag already exists on another commit. Bump the version in package.json first."
  fi

  ensure_deps
  ensure_dist_worktree

  # dist/ only holds build output: discard it, then bring gh-pages up to date.
  git -C "$DIST" reset -q --hard
  git -C "$DIST" clean -q -fd
  git -C "$DIST" merge -q --ff-only "$REMOTE/$PAGES_BRANCH" \
    || die "$PAGES_BRANCH has diverged from $REMOTE/$PAGES_BRANCH. Fix it by hand."

  run_tests_and_build

  local has_changes=1
  if [[ -z "$(git -C "$DIST" status --porcelain)" ]]; then
    has_changes=0
  fi

  show_unpushed_commits

  echo
  echo "About to:"
  echo "  1. tag $MAIN_BRANCH ($(git rev-parse --short HEAD)) as $tag (if not tagged yet)"
  echo "  2. push $MAIN_BRANCH and $tag to $REMOTE"
  if (( has_changes )); then
    echo "  3. commit the build in $DIST/ as \"Deploy build $tag\" and push $PAGES_BRANCH"
  else
    echo "  3. (nothing to deploy: the build is identical to the current $PAGES_BRANCH)"
  fi
  echo

  if (( dry_run )); then
    ok "Dry run: nothing was tagged, committed or pushed."
    return 0
  fi
  local question="Deploy $tag?"
  (( UNPUSHED_COUNT > 0 )) && question="Push these $UNPUSHED_COUNT commits and deploy $tag?"
  if (( ! assume_yes )) && ! confirm "$question"; then
    die "Cancelled. Nothing was pushed."
  fi

  if ! git rev-parse -q --verify "refs/tags/$tag" >/dev/null; then
    git tag -a "$tag" -m "$tag"
    ok "Tagged $tag"
  fi
  info "Pushing $MAIN_BRANCH and $tag"
  git push -q "$REMOTE" "$MAIN_BRANCH" "refs/tags/$tag"

  if (( has_changes )); then
    info "Deploying to $PAGES_BRANCH"
    git -C "$DIST" add -A
    git -C "$DIST" commit -q -m "Deploy build $tag"
    git -C "$DIST" push -q "$REMOTE" "$PAGES_BRANCH"
    ok "Deployed $tag. GitHub Pages updates in 1-2 minutes: $LIVE_URL"
    echo "  Check it with: ./app.sh live status"
  else
    ok "Pushed $MAIN_BRANCH and $tag; the live site was already up to date."
  fi
}

# ---------------------------------------------------------------------------
# Command line
# ---------------------------------------------------------------------------

# Prints the usage text.
usage() {
  cat <<EOF
Usage: ./app.sh <area> <command> [options]

  devel setup      New machine / fresh clone: npm ci, dist/ worktree, tests, build
  devel start      Start the dev server (installs dependencies if needed)
  devel stop       Stop the dev / preview server(s) of this project
  devel test       Run the linter, type check, unit tests and a production build
  devel preview    Build and serve the production build locally

  live status      Compare local version, GitHub and the live site
  live deploy      Test, build, tag v<version>, push main + tag, deploy to GitHub Pages
                     --dry-run   do everything except tag, commit and push
                     --yes       do not ask for confirmation

Live site: $LIVE_URL
EOF
}

main() {
  local area="${1:-help}" cmd="${2:-}"
  shift $(( $# > 2 ? 2 : $# ))
  case "$area $cmd" in
    "devel setup")   devel_setup ;;
    "devel start")   devel_start ;;
    "devel stop")    devel_stop ;;
    "devel test")    devel_test ;;
    "devel preview") devel_preview ;;
    "live status")   live_status ;;
    "live deploy")   live_deploy "$@" ;;
    "help "*|"-h "*|"--help "*) usage ;;
    *) usage; exit 1 ;;
  esac
}

main "$@"
