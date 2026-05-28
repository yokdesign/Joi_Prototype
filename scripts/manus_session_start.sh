#!/usr/bin/env bash
# ============================================================
# Manus 会话启动脚本 — Joi_Prototype (Manus Sandbox Working Copy)
#
# 重要说明：
#   /home/ubuntu/Joi_Prototype 是 Manus sandbox 工作副本，
#   不是 HIMO-KL-JOI 权威仓库 /home/agent/Joi_Prototype（per DEC-076）。
#   本脚本只执行只读操作（pull、verify、状态展示），
#   不执行任何 git add / git commit / git push。
#
# 用法:
#   bash scripts/manus_session_start.sh
# ============================================================

set -euo pipefail

REPO_DIR="/home/ubuntu/Joi_Prototype"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo " Joi_Prototype — Manus 会话启动同步"
echo " 仓库角色: Manus sandbox working copy"
echo " 权威来源: /home/agent/Joi_Prototype (HIMO-KL-JOI VPS, per DEC-076)"
echo " 时间: $(date '+%Y-%m-%d %H:%M:%S')"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ── 进入仓库 ─────────────────────────────────────────────────

cd "$REPO_DIR" || { echo "[ERROR] 仓库目录不存在，请先克隆"; exit 1; }

# ── 拉取最新代码 ─────────────────────────────────────────────

echo ""
echo "--- 正在从 GitHub 拉取最新状态 ---"
git pull origin main

# ── 当前仓库状态 ─────────────────────────────────────────────

echo ""
echo "--- 当前仓库状态 ---"
echo "最新 commit : $(git log --oneline -1)"
echo "当前分支    : $(git branch --show-current)"
echo ""
echo "git status --short:"
STATUS=$(git status --short)
if [[ -z "$STATUS" ]]; then
    echo "  (clean)"
else
    echo "$STATUS"
    echo ""
    echo "[WARN] Working tree 不干净，Manus 在本次会话中不得执行任何 push 操作，"
    echo "       直到上述变更被妥善处理或通过 After-Action Gate 提交。"
fi

# ── 必读文档检查 ─────────────────────────────────────────────

echo ""
echo "--- 必读文档 ---"
echo "  [必读] Docs/00_SOURCE_OF_TRUTH.md"
echo "  [必读] Docs/AI_HANDOFF.md"
echo "  [必读] Docs/AI_SYNC_WORKFLOW.md"
echo ""
echo "CHANGELOG.md 最新 3 条："
grep "^## \[" CHANGELOG.md | head -3
echo ""
echo "DECISION_LOG.md 最新 3 条："
grep "^## DEC-" DECISION_LOG.md | tail -3

# ── After-Action Gate verify（只读检查，不提交）────────────────

echo ""
echo "--- After-Action Gate verify ---"
bash scripts/joi-after-action-gate.sh verify

# ── Manus 报告目录 ───────────────────────────────────────────

echo ""
echo "--- Docs/Manus_Reports 当前文件 ---"
ls Docs/Manus_Reports/ | grep -v "^README" | sort

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo " 同步完成。Manus 可基于以上状态开始工作。"
echo " 提交报告请使用: bash scripts/manus_push_report.sh <文件路径>"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
