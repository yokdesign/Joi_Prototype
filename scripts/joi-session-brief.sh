#!/usr/bin/env bash
# ============================================================
# Joi Session Brief — read-only bootstrap snapshot
# ============================================================
# Usage:
#   bash scripts/joi-session-brief.sh
#
# 目的 / Purpose:
#   解决 The Joi Project 新对话窗口（ChatGPT / Opus / Codex / Cursor）
#   上下文漂移问题：每个新会话开窗后第一动作运行此脚本，
#   即可一屏获取当前 canonical repo 状态、最近活动、关键文件状态，
#   不再依赖旧聊天上下文。
#
# 配套文档 / Companion docs:
#   Docs/CURRENT_CONTEXT.md  — canonical source / roles / redlines / facts
#   Docs/AI_HANDOFF.md       — required reading + working-tree rules
#
# 约束 / Constraints:
#   - **不**修改任何文件
#   - **不**发送任何 POST / WebSocket message / roadshow signal
#   - **不**重启 runtime
#   - **不**触 Walla WEM untracked report 内容（只显示其是否存在）
#   - **不**触 Google Drive mirror
#   - **不**调用 npm install / npm run / git push / git fetch / git pull
#   - **不**输出 secret / token / private key（脚本本身不嵌入任一）
# ============================================================

set -u
LC_ALL=C.UTF-8 || true

# ── Constants ──────────────────────────────────────────────
REPO_DIR="/home/agent/Joi_Prototype"
HEALTH_URL_DEFAULT="http://127.0.0.1:8891/health"
CURL_TIMEOUT_S=2

# ── Helpers ────────────────────────────────────────────────
section() { printf "\n========================================================================\n%s\n========================================================================\n" "$1"; }
sub()     { printf "\n--- %s\n" "$1"; }
note()    { printf "    %s\n" "$1"; }

# ── Repo guard ─────────────────────────────────────────────
section "Joi Session Brief"
note "Time:        $(date -u '+%Y-%m-%d %H:%M:%S UTC') / $(date '+%Y-%m-%d %H:%M:%S %Z')"
note "Host:        $(hostname 2>/dev/null || echo unknown)"
note "User:        $(whoami 2>/dev/null || echo unknown)"
note "Script PWD:  $(pwd)"
note "Companion:   Docs/CURRENT_CONTEXT.md (read this first)"

if [[ ! -d "$REPO_DIR/.git" ]]; then
  printf "\n[FAIL] Expected canonical repo at %s but .git missing. Aborting brief.\n" "$REPO_DIR"
  exit 1
fi

cd "$REPO_DIR"
note "Repo PWD:    $(pwd)"

# Confirm we are the canonical HIMO-KL-JOI checkout, not a clone.
REPO_BASENAME=$(basename "$(git rev-parse --show-toplevel)")
if [[ "$REPO_BASENAME" != "Joi_Prototype" ]]; then
  printf "\n[FAIL] git toplevel basename is '%s', expected 'Joi_Prototype'. Aborting.\n" "$REPO_BASENAME"
  exit 1
fi

# ── §1 Git state ──────────────────────────────────────────
section "§1 Git State"
HEAD_SHORT=$(git rev-parse --short HEAD 2>/dev/null || echo "?")
ORIGIN_SHORT=$(git rev-parse --short origin/main 2>/dev/null || echo "?")
BRANCH=$(git branch --show-current 2>/dev/null || echo "?")
note "Branch:      $BRANCH"
note "HEAD:        $HEAD_SHORT"
note "origin/main: $ORIGIN_SHORT"

if [[ "$HEAD_SHORT" == "$ORIGIN_SHORT" ]]; then
  note "Parity:      OK (HEAD == origin/main)"
else
  AHEAD=$(git rev-list --count origin/main..HEAD 2>/dev/null || echo "?")
  BEHIND=$(git rev-list --count HEAD..origin/main 2>/dev/null || echo "?")
  note "Parity:      DRIFT  ahead=$AHEAD  behind=$BEHIND  (do NOT auto-pull / auto-push; ask Owner)"
fi

sub "git status --short"
STATUS_OUTPUT=$(git status --short 2>/dev/null || true)
if [[ -z "$STATUS_OUTPUT" ]]; then
  note "(clean)"
else
  printf "%s\n" "$STATUS_OUTPUT" | sed 's/^/    /'
fi

sub "Working-tree classification"
NON_WALLA_COUNT=$(printf "%s\n" "$STATUS_OUTPUT" | grep -v '^[[:space:]]*$' | grep -cv 'Walla' || true)
if [[ -z "$STATUS_OUTPUT" ]]; then
  note "Status:      CLEAN — safe to start any WP after Owner kickoff"
elif [[ "$NON_WALLA_COUNT" == "0" ]]; then
  note "Status:      ONLY_WALLA_WEM_UNTRACKED — may continue per Docs/CURRENT_CONTEXT.md §7"
  note "             (do NOT read / git add / modify / delete the Walla WEM report)"
else
  note "Status:      HAS_NON_WALLA_CHANGES — HARD STOP per Docs/CURRENT_CONTEXT.md §7"
  note "             Ask Owner to clarify which WP these changes belong to"
  note "             Do NOT git reset / git checkout / git stash / git clean"
fi

sub "Latest 10 commits"
git log -10 --oneline --no-decorate 2>/dev/null | sed 's/^/    /' || note "(git log failed)"

# ── §2 Package & runtime version ──────────────────────────
section "§2 Package Version"
if [[ -f package.json ]]; then
  PKG_VERSION=$(grep -E '^[[:space:]]*"version"' package.json | head -1 | sed -E 's/.*"version"[[:space:]]*:[[:space:]]*"([^"]+)".*/\1/')
  PKG_NAME=$(grep -E '^[[:space:]]*"name"' package.json | head -1 | sed -E 's/.*"name"[[:space:]]*:[[:space:]]*"([^"]+)".*/\1/')
  note "Package:     ${PKG_NAME:-?} @ ${PKG_VERSION:-?}"
else
  note "Package:     (package.json missing)"
fi
note "Node:        $(node --version 2>/dev/null || echo not-found)"
note "tsx via npx: $(npx --no-install tsx --version 2>/dev/null || echo 'not pre-installed; will be downloaded if invoked')"

# ── §3 WORKING_ON summary ─────────────────────────────────
section "§3 WORKING_ON.md"
if [[ ! -f WORKING_ON.md ]]; then
  note "(WORKING_ON.md missing)"
else
  sub "Active section header"
  awk '/^## 当前活跃 \/ Active/{flag=1;next} /^## /{flag=0} flag' WORKING_ON.md \
    | head -12 \
    | sed 's/^/    /'

  sub "Queued (first 10 lines after section header)"
  awk '/^## 排队中 \/ Queued/{flag=1;next} /^## /{flag=0} flag' WORKING_ON.md \
    | head -12 \
    | sed 's/^/    /'

  sub "Recently Completed (top 3 entries)"
  awk '/^## 最近完成 \/ Recently Completed/{flag=1;next} /^## /{flag=0} flag' WORKING_ON.md \
    | grep -E '^- 20' \
    | head -3 \
    | awk '{
        if (length($0) > 220) {
          print substr($0, 1, 220) "…"
        } else {
          print $0
        }
      }' \
    | sed 's/^/    /'
fi

# ── §4 CHANGELOG summary ──────────────────────────────────
section "§4 CHANGELOG.md"
if [[ ! -f CHANGELOG.md ]]; then
  note "(CHANGELOG.md missing)"
else
  sub "Unreleased section: top entry titles"
  awk '/^## Unreleased/{flag=1;next} /^## /{flag=0} flag' CHANGELOG.md \
    | grep -E '^- ' \
    | head -5 \
    | awk '{
        first=index($0, ".");
        if (first > 0 && first < 200) {
          print substr($0, 1, first)
        } else if (length($0) > 200) {
          print substr($0, 1, 200) "…"
        } else {
          print $0
        }
      }' \
    | sed 's/^/    /'

  sub "Latest release section header"
  grep -E '^## \[' CHANGELOG.md | head -1 | sed 's/^/    /'

  sub "Latest release theme line (if any)"
  awk '/^## \[/{count++; if (count==1) {flag=1; next}} /^## /{flag=0} flag && /^> /' CHANGELOG.md \
    | head -1 \
    | awk '{
        if (length($0) > 220) {
          print substr($0, 1, 220) "…"
        } else {
          print $0
        }
      }' \
    | sed 's/^/    /'
fi

# ── §5 DECISION_LOG latest ────────────────────────────────
section "§5 DECISION_LOG.md"
if [[ ! -f DECISION_LOG.md ]]; then
  note "(DECISION_LOG.md missing)"
else
  sub "Latest 5 DEC headings"
  grep -E '^## DEC-' DECISION_LOG.md | tail -5 | sed 's/^/    /'
fi

# ── §6 DOC_MANIFEST counts ────────────────────────────────
section "§6 Docs/DOC_MANIFEST.json"
MANIFEST_PATH="Docs/DOC_MANIFEST.json"
if [[ ! -f "$MANIFEST_PATH" ]]; then
  note "(DOC_MANIFEST.json missing)"
elif command -v python3 >/dev/null 2>&1; then
  python3 - "$MANIFEST_PATH" <<'PY' 2>/dev/null | sed 's/^/    /' || note "(python3 parse failed)"
import json, sys
p = sys.argv[1]
try:
    with open(p, "r", encoding="utf-8") as f:
        d = json.load(f)
except Exception as e:
    print(f"parse_error: {e}")
    sys.exit(1)
keys = ["required_reading", "core_docs", "operational_docs", "historical_docs"]
for k in keys:
    v = d.get(k, [])
    print(f"{k:20s} = {len(v):3d}")
print("parse                = ok")
PY
else
  note "(python3 not found; falling back to grep counts — approximate)"
  for KEY in required_reading core_docs operational_docs historical_docs; do
    COUNT=$(grep -c "\"path\"" "$MANIFEST_PATH" 2>/dev/null || echo "?")
    note "$KEY  (file-level path count via grep): $COUNT"
    break
  done
fi

# ── §7 Runtime health (optional) ──────────────────────────
section "§7 Runtime Health Probe (optional)"
HEALTH_URL="${JOI_HEALTH_URL:-$HEALTH_URL_DEFAULT}"
if command -v curl >/dev/null 2>&1; then
  note "Probe URL:   $HEALTH_URL"
  HEALTH_RAW=$(curl -fsS --max-time "$CURL_TIMEOUT_S" "$HEALTH_URL" 2>/dev/null || echo "")
  if [[ -n "$HEALTH_RAW" ]]; then
    if [[ "$HEALTH_RAW" == *'"ok":true'* ]]; then
      note "Result:      UP — body matched \"ok\":true"
      note "Body:        ${HEALTH_RAW:0:160}"
    else
      note "Result:      RESPONSE_NOT_OK — body did not contain \"ok\":true"
      note "Body:        ${HEALTH_RAW:0:160}"
    fi
  else
    note "Result:      UNREACHABLE — runtime not listening on $HEALTH_URL within ${CURL_TIMEOUT_S}s"
    note "             (this is informational only; many sessions do not need runtime up)"
  fi
else
  note "(curl not found; runtime probe skipped)"
fi

# ── §8 Walla WEM untracked report ─────────────────────────
section "§8 Walla WEM Untracked Report Status"
WALLA_HITS=$(printf "%s\n" "$STATUS_OUTPUT" | grep -c 'Walla' || true)
if [[ "$WALLA_HITS" -gt 0 ]]; then
  note "Status:      PRESENT in working tree as untracked"
  note "Count:       $WALLA_HITS entries matched"
  note "Action:      DO NOT git add / read / modify / delete"
  note "Reference:   Docs/CURRENT_CONTEXT.md §3 redline #2"
else
  note "Status:      ABSENT from current working tree"
fi

# ── §9 Next steps ─────────────────────────────────────────
section "§9 Next Steps"
note "1. Read Docs/CURRENT_CONTEXT.md in full (§1 canonical source / §2 roles / §3 redlines / §5 facts / §6 kickoff protocol / §7 working-tree rules)"
note "2. Read Docs/AI_HANDOFF.md (project stage + Required Reading list)"
note "3. Scan WORKING_ON.md Active / Queued / Recently Completed top 3"
note "4. Scan CHANGELOG.md Unreleased + latest release header"
note "5. Scan DECISION_LOG.md latest 5 DEC titles"
note "6. Ask Owner for kickoff using the template in Docs/CURRENT_CONTEXT.md §6"
note ""
note "DO NOT: auto-commit / auto-push / auto-pull / restart runtime / emit roadshow signal"
note "DO NOT: read or touch Walla WEM untracked report content"
note "DO NOT: directly edit Google Drive mirror"
note "DO NOT: assume stale ChatGPT context is still valid — always re-verify against this brief"

section "Joi Session Brief — END"
exit 0
