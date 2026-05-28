#!/usr/bin/env bash
# ============================================================
# Manus 报告推送脚本 — Joi_Prototype (Manus Sandbox Working Copy)
#
# 重要说明：
#   /home/ubuntu/Joi_Prototype 是 Manus sandbox 工作副本，
#   不是 HIMO-KL-JOI 权威仓库 /home/agent/Joi_Prototype（per DEC-076）。
#   所有 push 必须经过 joi-after-action-gate.sh，
#   不允许绕过 Gate 直接执行 git add / git commit / git push。
#
# 用法:
#   bash scripts/manus_push_report.sh <报告文件路径>
#
# 示例:
#   bash scripts/manus_push_report.sh /home/ubuntu/Joi_PPR_Analysis_Report_v2.md
# ============================================================

set -euo pipefail

REPO_DIR="/home/ubuntu/Joi_Prototype"
REPORTS_DIR="$REPO_DIR/Docs/Manus_Reports"
SOURCE_FILE="${1:-}"

# ── 参数检查 ─────────────────────────────────────────────────

if [[ -z "$SOURCE_FILE" ]]; then
    echo "[ERROR] 用法: bash scripts/manus_push_report.sh <报告文件路径>"
    exit 1
fi

if [[ ! -f "$SOURCE_FILE" ]]; then
    echo "[ERROR] 文件不存在: $SOURCE_FILE"
    exit 1
fi

FILENAME=$(basename "$SOURCE_FILE")
REPORT_PATH="Docs/Manus_Reports/$FILENAME"
COMMIT_MSG="docs(manus): add or update ${FILENAME%.md}"

# ── 仓库检查 ─────────────────────────────────────────────────

cd "$REPO_DIR" || { echo "[ERROR] 无法进入仓库目录: $REPO_DIR"; exit 1; }

echo "=== Manus 报告推送 ==="
echo "文件: $FILENAME"
echo "目标: $REPORT_PATH"
echo "仓库: $REPO_DIR (Manus sandbox working copy)"
echo ""

# ── 检查 git status：禁止在脏树上操作 ────────────────────────

DIRTY=$(git status --short)
if [[ -n "$DIRTY" ]]; then
    echo "[ERROR] git status --short 显示存在未授权变更，拒绝继续："
    echo "$DIRTY"
    echo ""
    echo "[ERROR] 请先处理上述变更后再运行本脚本。"
    exit 1
fi

echo "[PASS] Working tree is clean."
echo ""

# ── 复制报告到 Manus_Reports 目录 ────────────────────────────

cp "$SOURCE_FILE" "$REPORTS_DIR/$FILENAME"
echo "[INFO] 已复制到: $REPORTS_DIR/$FILENAME"
echo ""

# ── 通过 After-Action Gate 提交（单文件显式列出）─────────────
# 不允许使用 git add . 或目录级 add。
# Gate 内部会依次执行：verify（含 frozen check、secret scan、build、test）
# → git add <单文件> → git commit → git push → snapshot。

echo "[INFO] 调用 joi-after-action-gate.sh commit ..."
echo ""

bash scripts/joi-after-action-gate.sh commit \
    "$COMMIT_MSG" \
    "$REPORT_PATH"

echo ""
echo "=== 推送完成 ==="
echo "GitHub: https://github.com/yokdesign/Joi_Prototype/blob/main/$REPORT_PATH"
