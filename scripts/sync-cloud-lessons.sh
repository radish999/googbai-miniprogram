#!/bin/bash
# 把本地 data/lessons.js 同步到 getLessons 云函数并重新部署。
# 这一步只改云端，小程序不需要重新上传/发布版本。
# 前提：已用 cloudbase CLI 登录（cloudbase login --flow device）
set -e

MINI="$(cd "$(dirname "$0")/.." && pwd)"
CB="${CLOUDBASE_BIN:-/tmp/cloudbase-uploader/node_modules/.bin/cloudbase}"
ENV="exciting-lemming-d3ed9nj3fc0fe9f"
FN_DIR="$MINI/cloudfunctions/getLessons"

cp "$MINI/data/lessons.js" "$FN_DIR/lessons-data.js"
echo "已同步数据到云函数（$(wc -c < "$FN_DIR/lessons-data.js") bytes）"

echo "部署 getLessons ..."
"$CB" fn deploy getLessons --dir "$FN_DIR" --force --cwd "$MINI" -e "$ENV" 2>&1 | tail -6

echo "校验云端版本 ..."
"$CB" fn invoke getLessons -d '{"action":"meta"}' --cwd "$MINI" -e "$ENV" --json 2>&1 \
  | grep -oE '"RetMsg": "\{[^}]*\}"' | head -1

echo "完成。小程序下次启动会自动拉到新数据（无需发版）。"
