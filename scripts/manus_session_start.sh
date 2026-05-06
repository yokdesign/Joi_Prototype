#!/bin/bash
# ============================================================
# Manus 会话启动脚本 — Joi_Prototype
# 每次 Manus 新会话开始时执行此脚本，确保基于最新真相源工作
# ============================================================

REPO_DIR="/home/ubuntu/Joi_Prototype"
TOKEN="${GITHUB_PAT:-}"  # 从环境变量读取，或在调用时传入

echo "=== Joi_Prototype 会话同步启动 ==="
echo "时间: $(date '+%Y-%m-%d %H:%M:%S')"

# 1. 进入仓库目录
cd "$REPO_DIR" || { echo "错误：仓库目录不存在，请先克隆"; exit 1; }

# 2. 拉取最新代码
echo ""
echo "--- 正在从 GitHub 拉取最新状态 ---"
git pull origin main 2>&1

# 3. 显示当前版本状态
echo ""
echo "--- 当前仓库状态 ---"
echo "最新 commit: $(git log --oneline -1)"
echo "当前分支: $(git branch --show-current)"

# 4. 显示必读文档摘要
echo ""
echo "--- 必读文档检查 ---"
echo "[必读] Docs/00_SOURCE_OF_TRUTH.md"
echo "[必读] Docs/AI_HANDOFF.md"
echo "[必读] CHANGELOG.md (最新3条):"
grep "^## \[" CHANGELOG.md | head -3

echo ""
echo "--- Manus 报告目录 ---"
ls Docs/Manus_Reports/ | grep -v README

echo ""
echo "=== 同步完成，可以开始工作 ==="
