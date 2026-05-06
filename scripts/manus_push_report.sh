#!/bin/bash
# ============================================================
# Manus 报告推送脚本 — Joi_Prototype
# 用法: ./scripts/manus_push_report.sh <报告文件路径> [提交说明]
# 示例: ./scripts/manus_push_report.sh /home/ubuntu/Joi_PPR_Analysis_Report.md
# ============================================================

REPO_DIR="/home/ubuntu/Joi_Prototype"
REPORTS_DIR="$REPO_DIR/Docs/Manus_Reports"
SOURCE_FILE="$1"
COMMIT_MSG="${2:-docs(manus): update report $(basename $SOURCE_FILE)}"

if [ -z "$SOURCE_FILE" ]; then
    echo "用法: $0 <报告文件路径> [提交说明]"
    exit 1
fi

if [ ! -f "$SOURCE_FILE" ]; then
    echo "错误：文件不存在: $SOURCE_FILE"
    exit 1
fi

FILENAME=$(basename "$SOURCE_FILE")

echo "=== 推送 Manus 报告到 GitHub ==="
echo "文件: $FILENAME"

# 复制到报告目录
cp "$SOURCE_FILE" "$REPORTS_DIR/$FILENAME"
echo "已复制到: $REPORTS_DIR/$FILENAME"

# 提交并推送
cd "$REPO_DIR"
git add "Docs/Manus_Reports/$FILENAME"
git commit -m "$COMMIT_MSG"
git push origin main 2>&1

echo "=== 推送完成 ==="
echo "GitHub: https://github.com/yokdesign/Joi_Prototype/blob/main/Docs/Manus_Reports/$FILENAME"
