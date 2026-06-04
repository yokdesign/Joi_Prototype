#!/usr/bin/env bash
# ============================================================
# Joi After-Action Gate
# ============================================================
# Usage:
#   bash scripts/joi-after-action-gate.sh verify
#   bash scripts/joi-after-action-gate.sh commit "message" file1 file2 ...
#   bash scripts/joi-after-action-gate.sh snapshot
#   bash scripts/joi-after-action-gate.sh help
# ============================================================

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# ── Helpers ──────────────────────────────────────────────────

fail() { echo -e "${RED}[FAIL]${NC} $1"; exit 1; }
warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
pass() { echo -e "${GREEN}[PASS]${NC} $1"; }
info() { echo -e "       $1"; }

# ── Repo check ───────────────────────────────────────────────

check_repo() {
  local root
  root=$(git rev-parse --show-toplevel 2>/dev/null || true)
  if [[ -z "$root" ]]; then
    fail "Not inside a git repository."
  fi
  local basename
  basename=$(basename "$root")
  if [[ "$basename" != "Joi_Prototype" ]]; then
    fail "Git root is '$root', expected Joi_Prototype."
  fi
  cd "$root"
}

# ── Frozen file check ────────────────────────────────────────

FROZEN_PATTERNS=(
  "Docs/00_SOURCE_OF_TRUTH.md"
  "Docs/01_"
  "Docs/02_"
  "Docs/03_"
  "Docs/04_"
  "Docs/05_"
  "Docs/06_"
  "Docs/07_"
  "Docs/08_"
  "Docs/09_"
  "Docs/10_"
  "Docs/11_"
  "Docs/12_"
  "Docs/13_"
  "Docs/14_"
  "Docs/15_"
  "Docs/16_"
  "Docs/17_"
  "Docs/18_"
  "Docs/19_"
  "Docs/20_"
  "Docs/21_"
  "Docs/22_"
  "Docs/23_"
  "Docs/24_"
  "Docs/25_"
  "Docs/26_"
  "src/types.ts"
  "src/providers/interfaces.ts"
  "src/orchestrator/"
  "src/contracts/"
  "src/routing/"
  "src/duplex/"
  "src/emotion/"
  "src/memory/"
  "src/safety/"
)

# ---- Frozen exception machinery ------------------------------------------------
# Default behavior is unchanged: every frozen-pattern hit FAILS check_frozen_files.
#
# An exception is activated ONLY when the env var JOI_FROZEN_EXCEPTION is set to
# an exact ID (e.g. DEC-052_GAP-08_PATH_A). The corresponding allowlist file
# scripts/gate/frozen-exceptions/${JOI_FROZEN_EXCEPTION}.txt MUST exist and list
# the exact paths permitted to be modified for that exception. Wildcards are NOT
# allowed in the allowlist; each line is treated as a literal path or a comment.
#
# Hard rules:
#  - src/types.ts and src/providers/interfaces.ts (Unity-facing contract) MUST
#    NEVER appear in any allowlist. They are permanently frozen.
#  - Whole-directory bypass (e.g. listing "src/memory/") is NOT permitted.
#  - Any frozen-pattern hit OUTSIDE the allowlist still FAILS the gate.

PERMANENT_FROZEN_PATHS=(
  "src/types.ts"
  "src/providers/interfaces.ts"
)

FORBIDDEN_FILES=(
  ".env"
  ".env."
  "*.log"
  "artifacts/"
  "node_modules/"
  "dist/"
  "coverage/"
)

check_frozen_files() {
  local dirty
  dirty=$(git status --short)
  if [[ -z "$dirty" ]]; then
    pass "Working tree is clean."
    return 0
  fi

  # DEC-052 Phase 1: support an explicit, audited frozen exception.
  # When JOI_FROZEN_EXCEPTION=<ID> is set, load the matching allowlist file
  # from scripts/gate/frozen-exceptions/<ID>.txt. Each line in that file is
  # an exact path that is permitted to be modified during this gate run.
  # The exception is intentionally narrow:
  #   - paths must be exact (no glob, no prefix matches a whole frozen dir);
  #   - src/types.ts and src/providers/interfaces.ts MAY NOT appear in any
  #     allowlist (Unity-facing contract is absolutely frozen);
  #   - paths outside the FROZEN_PATTERNS set don't need allowlisting at all.
  local -a frozen_exception_paths=()
  local exception_id="${JOI_FROZEN_EXCEPTION:-}"
  if [[ -n "$exception_id" ]]; then
    local exception_file
    exception_file="$(dirname "$0")/gate/frozen-exceptions/${exception_id}.txt"
    if [[ ! -f "$exception_file" ]]; then
      fail "JOI_FROZEN_EXCEPTION=${exception_id} but allowlist not found: ${exception_file}"
    fi
    while IFS= read -r line; do
      # Skip blank lines and comments.
      [[ -z "$line" || "$line" =~ ^[[:space:]]*# ]] && continue
      # Trim leading/trailing whitespace.
      line="${line#"${line%%[![:space:]]*}"}"
      line="${line%"${line##*[![:space:]]}"}"
      # Reject any allowlist entry that targets the absolute frozen contract.
      if [[ "$line" == "src/types.ts" || "$line" == "src/providers/interfaces.ts" ]]; then
        fail "Exception ${exception_id} attempts to allowlist absolute-frozen path: $line"
      fi
      frozen_exception_paths+=("$line")
    done < "$exception_file"
    info "Frozen exception active: ${exception_id}"
    if [[ ${#frozen_exception_paths[@]} -gt 0 ]]; then
      info "  Allowed frozen paths (${#frozen_exception_paths[@]}):"
      for p in "${frozen_exception_paths[@]}"; do
        info "    - $p"
      done
    fi
  fi

  local found_frozen=0
  while IFS= read -r line; do
    local status_code="${line:0:2}"
    local file="${line:3}"
    # Untracked new files ("??") are not modifications of frozen content.
    # Frozen protection covers modifying/deleting/renaming existing canonical docs
    # and source files, not creating new ones (which is authorized per-task).
    if [[ "$status_code" == "??" ]]; then
      continue
    fi
    for pattern in "${FROZEN_PATTERNS[@]}"; do
      if [[ "$file" == *"$pattern"* ]]; then
        # Check exception allowlist (exact path match only).
        local allowed=0
        for allowed_path in "${frozen_exception_paths[@]}"; do
          if [[ "$file" == "$allowed_path" ]]; then
            allowed=1
            break
          fi
        done
        if [[ $allowed -eq 1 ]]; then
          info "Frozen exception bypass (${exception_id}): $file"
        else
          warn "Frozen file modified: $file"
          found_frozen=1
        fi
      fi
    done
  done <<< "$dirty"

  if [[ $found_frozen -eq 1 ]]; then
    if [[ -n "$exception_id" ]]; then
      fail "Frozen files modified outside exception ${exception_id}. Stop and report."
    else
      fail "Frozen files detected in working tree. Stop and report."
    fi
  fi
  return 0
}

check_forbidden_files() {
  local dirty
  dirty=$(git status --short)
  if [[ -z "$dirty" ]]; then
    return 0
  fi

  local found_forbidden=0
  while IFS= read -r line; do
    local file="${line:3}"
    for pattern in "${FORBIDDEN_FILES[@]}"; do
      case "$file" in
        .env|.env.*) warn "Forbidden file: $file"; found_forbidden=1 ;;
        *.log) warn "Forbidden file: $file"; found_forbidden=1 ;;
        artifacts/*) warn "Forbidden file: $file"; found_forbidden=1 ;;
        node_modules/*) warn "Forbidden file: $file"; found_forbidden=1 ;;
        dist/*) warn "Forbidden file: $file"; found_forbidden=1 ;;
        coverage/*) warn "Forbidden file: $file"; found_forbidden=1 ;;
      esac
    done
  done <<< "$dirty"

  if [[ $found_forbidden -eq 1 ]]; then
    fail "Forbidden files detected. Do not commit these."
  fi
  return 0
}

# ── Secret scan ──────────────────────────────────────────────

check_secrets() {
  local hits
  hits=$(grep -RInE 'sk-[A-Za-z0-9_-]{20,}|OPENROUTER_API_KEY=.+[A-Za-z0-9_-]{10,}|TTS_API_KEY=.+[A-Za-z0-9_-]{10,}|LLM_API_KEY=.+[A-Za-z0-9_-]{10,}' \
    .env.example src tests .cursor scripts package.json 2>/dev/null || true)

  # Filter out known safe patterns:
  # - test placeholders
  # - empty values followed by comments (KEY=   # comment)
  # - the grep pattern line in this script itself
  local real_hits
  real_hits=$(echo "$hits" \
    | grep -v 'test-key-not-real\|sk-test-not-real\|test-not-real\|placeholder' \
    | grep -v 'KEY=\s*#' \
    | grep -v 'KEY=\s*$' \
    | grep -v "grep -RInE" \
    | grep -v '^$' || true)

  if [[ -n "$real_hits" ]]; then
    warn "Potential secrets found:"
    echo "$real_hits"
    fail "Secret scan failed. Review the above matches."
  fi
  pass "No real secrets detected."
}

# ── Docs whitespace-only diff diagnostic ─────────────────────

check_docs_whitespace_only() {
  # Scan tracked Markdown files under Docs/ that are modified.
  # If the diff ignoring all whitespace is empty, the change is cosmetic only —
  # a strong signal that an editor auto-formatter silently touched a canonical doc.
  local modified_docs
  modified_docs=$(git diff --name-only -- 'Docs/*.md' 'Docs/**/*.md' 2>/dev/null || true)

  if [[ -z "$modified_docs" ]]; then
    return 0
  fi

  local suspect_files=()
  while IFS= read -r file; do
    [[ -z "$file" ]] && continue
    # Compare normal diff vs diff ignoring all whitespace
    local normal_diff whitespace_ignored_diff
    normal_diff=$(git diff --shortstat -- "$file" 2>/dev/null || true)
    whitespace_ignored_diff=$(git diff --ignore-all-space --ignore-blank-lines --shortstat -- "$file" 2>/dev/null || true)

    if [[ -n "$normal_diff" && -z "$whitespace_ignored_diff" ]]; then
      suspect_files+=("$file")
    fi
  done <<< "$modified_docs"

  if [[ ${#suspect_files[@]} -gt 0 ]]; then
    warn "Whitespace-only changes detected in canonical Docs/:"
    for f in "${suspect_files[@]}"; do
      echo "  - $f"
    done
    warn "These diffs contain no semantic changes. Likely cause:"
    warn "  * An editor auto-formatted the file on open/save"
    warn "  * A whitespace-trim or final-newline setting is active"
    warn "If this was not intended, restore with:"
    for f in "${suspect_files[@]}"; do
      echo "    git checkout -- '$f'"
    done
    fail "Whitespace-only Docs changes must not be committed."
  fi
  return 0
}

# ── Build & Test ─────────────────────────────────────────────

run_build() {
  info "Running npm run build..."
  if npm run build > /dev/null 2>&1; then
    pass "Build succeeded (tsc zero errors)."
  else
    fail "Build failed."
  fi
}

run_tests() {
  info "Running npm run test:unit..."
  local output
  output=$(npm run test:unit 2>&1)
  if echo "$output" | grep -q "Tests.*passed"; then
    local summary
    summary=$(echo "$output" | grep "Tests" | tail -1)
    pass "Tests: $summary"
  else
    echo "$output" | tail -20
    fail "Tests failed."
  fi
}

run_bilingual_docs_warning() {
  if [[ -f scripts/check-bilingual-doc-format.mjs ]]; then
    info "Running bilingual docs format check (warning-only)..."
    if npm run -s docs:check-bilingual; then
      pass "Bilingual docs format report completed."
    else
      warn "Bilingual docs format report returned warnings or failed; continuing because this guard is report-first."
    fi
  fi
}


# ── Verify ───────────────────────────────────────────────────

do_verify() {
  check_repo
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo " Joi After-Action Gate — VERIFY"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo
  info "Branch: $(git branch --show-current)"
  info "Latest: $(git log --oneline -1)"
  echo
  info "Git status:"
  git status --short || true
  echo

  check_frozen_files
  check_forbidden_files
  check_docs_whitespace_only
  check_secrets
  run_bilingual_docs_warning
  run_build
  run_tests

  echo
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  pass "ALL CHECKS PASSED"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
}

# ── Snapshot ─────────────────────────────────────────────────

do_snapshot() {
  check_repo
  local snap="/tmp/joi_truth_snapshot_$(date +%Y%m%d_%H%M%S).txt"

  {
    echo "# Joi Truth Snapshot"
    echo "Generated at: $(date -Is)"
    echo
    echo "## Git Identity"
    echo "Root: $(git rev-parse --show-toplevel)"
    echo "Branch: $(git branch --show-current)"
    echo "Commits:"
    git log --oneline --decorate -8
    echo
    echo "## Git Status"
    git status --short || echo "(clean)"
    echo
    echo "## Remote"
    git remote -v
    echo
    echo "## Disk"
    df -h /
    echo
    echo "## Build"
    npm run build 2>&1
    echo
    echo "## Unit Tests"
    npm run test:unit 2>&1 | tail -10
  } > "$snap" 2>&1

  pass "Snapshot saved to: $snap"
  echo "  $(head -2 "$snap" | tail -1)"
}

# ── Commit ───────────────────────────────────────────────────

COMMIT_FORBIDDEN_ARGS=(
  "."
  ".env"
  "node_modules"
  "dist"
  "coverage"
  "artifacts"
  "logs"
)

do_commit() {
  local msg="$1"
  shift
  local files=("$@")

  if [[ -z "$msg" ]]; then
    fail "Commit message is required."
  fi
  if [[ ${#files[@]} -eq 0 ]]; then
    fail "At least one explicit file is required."
  fi

  # Check forbidden args
  for f in "${files[@]}"; do
    # Allowlist takes precedence over denylist
    case "$f" in
      .env.example) continue ;;
      .cursor/rules/*.mdc) continue ;;
    esac

    for forbidden in "${COMMIT_FORBIDDEN_ARGS[@]}"; do
      if [[ "$f" == "$forbidden" || "$f" == "$forbidden"/* ]]; then
        fail "Forbidden file in commit list: '$f'"
      fi
    done

    # Additional deny patterns
    case "$f" in
      .env|.env.*) fail "Forbidden file in commit list: '$f'" ;;
      *.log) fail "Forbidden file in commit list: '$f'" ;;
    esac
  done

  # Run verify first
  do_verify
  echo

  # Stage explicit files
  info "Staging files:"
  for f in "${files[@]}"; do
    if [[ -e "$f" ]] || git ls-files --error-unmatch "$f" > /dev/null 2>&1; then
      echo "  + $f"
    else
      fail "File does not exist and is not tracked: $f"
    fi
  done

  for file in "${files[@]}"; do
    case "$file" in
      .cursor/rules/*.mdc)
        git add -f -- "$file"
        ;;
      *)
        git add -- "$file"
        ;;
    esac
  done
  echo
  info "Staged status:"
  git status --short
  echo

  # Commit
  git commit -m "$msg"
  pass "Committed: $msg"
  echo

  # Push
  info "Pushing to origin main..."
  git push origin main
  pass "Pushed."
  echo

  # Post-push verification
  info "Latest commits:"
  git log --oneline --decorate -5
  echo
  info "Working tree:"
  git status --short || echo "(clean)"
  echo

  # Generate snapshot
  do_snapshot
}

# ── Help ─────────────────────────────────────────────────────

do_help() {
  cat << 'EOF'
Joi After-Action Gate
=====================

Usage:
  bash scripts/joi-after-action-gate.sh verify
    Run all checks (frozen files, forbidden files, secrets, build, tests).
    Does not modify anything.

  bash scripts/joi-after-action-gate.sh commit "message" file1 file2 ...
    Run verify, then stage explicit files, commit, push, and generate snapshot.
    NEVER pass "." as a file argument.

  bash scripts/joi-after-action-gate.sh snapshot
    Generate a truth snapshot to /tmp without committing.

  bash scripts/joi-after-action-gate.sh help
    Show this help.

Examples:
  bash scripts/joi-after-action-gate.sh verify
  bash scripts/joi-after-action-gate.sh commit "feat(tts): add real provider" src/providers/realTts.ts tests/providers/realTts.test.ts CHANGELOG.md
  bash scripts/joi-after-action-gate.sh snapshot
EOF
}

# ── Main ─────────────────────────────────────────────────────

case "${1:-help}" in
  verify)   do_verify ;;
  commit)   shift; do_commit "${1:-}" "${@:2}" ;;
  snapshot) do_snapshot ;;
  help|*)   do_help ;;
esac
