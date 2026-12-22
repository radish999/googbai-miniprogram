#!/bin/bash
# 不依赖每日发布流程，直接把新练习对话插入课程库，并同步到云端（小程序免发版）。
#
# 用法：
#   bash scripts/insert-conversations.sh              # 自动找出「有内容、缺音频」的所有日期
#   bash scripts/insert-conversations.sh 2026-12-24   # 只处理指定日期（可多个）
#
# 完整链路：内容 Markdown → 校验 → 生成音频 → 上传云存储 → 导出 lessons.js → 部署云函数
# 网站端自动扫描 content/conversations；小程序端下次启动自动拉云端数据，均不需要发版。
set -e

WEB="/Users/sugar/Documents/sugar/daily-english-learn"
MINI="/Users/sugar/Documents/sugar/googbai-miniprogram"
CONTENT="$WEB/content/conversations"
AUDIO="$WEB/public/audio"
CB="${CLOUDBASE_BIN:-/tmp/cloudbase-uploader/node_modules/.bin/cloudbase}"
ENV="exciting-lemming-d3ed9nj3fc0fe9f"
BUCKET="audio"

if [ "$#" -gt 0 ]; then
  dates="$*"
else
  # 自动发现：只看 english-practice-generated-* 的动态课（音频目录固定为 daily-conversation-<date>）
  # 早期精编课用 curated slug（phone-repair 等），不在此列，避免误判为待插入。
  dates=$(for f in "$CONTENT"/english-practice-generated-*.md; do
    [ -f "$f" ] || continue
    d=$(basename "$f" | grep -oE '[0-9]{4}-[0-9]{2}-[0-9]{2}' | tail -1)
    [ -n "$d" ] && [ ! -f "$AUDIO/daily-conversation-$d/dialogue-1.mp3" ] && echo "$d"
  done | sort -u | tr '\n' ' ')
fi

if [ -z "$(echo "$dates" | tr -d ' ')" ]; then
  echo "没有需要插入的新课程。要指定日期：bash scripts/insert-conversations.sh 2026-12-24"
  exit 0
fi

echo "待插入日期：$dates"

# 1. 内容格式校验
echo "[1/5] 校验内容格式..."
(cd "$WEB" && npm run validate:content >/dev/null)

# 2. 生成音频
slugs=""
for d in $dates; do slugs="${slugs:+$slugs,}daily-conversation-$d"; done
echo "[2/5] 生成音频：$slugs"
(cd "$WEB" && SPEECH_ONLY_SLUGS="$slugs" npx tsx scripts/generate-speech-audio.ts >/dev/null)

# 3. 上传对应日期的音频到云存储
echo "[3/5] 上传音频到云存储..."
for d in $dates; do
  dir="$AUDIO/daily-conversation-$d"
  [ -d "$dir" ] || { echo "  跳过 $d（无音频目录）"; continue; }
  find "$dir" -name '*.mp3' | xargs -P 12 -I {} bash -c '
    f="$1"; rel="${f#'"$AUDIO"'/}"
    '"$CB"' storage objects upload "$f" "$rel" -b '"$BUCKET"' -e '"$ENV"' >/dev/null 2>&1 || echo "  FAIL $rel"
  ' _ {}
  echo "  $d 已上传"
done

# 4. 导出小程序课程数据（包内兜底数据同步更新）
echo "[4/5] 导出 data/lessons.js ..."
(cd "$WEB" && npx tsx scripts/export-miniprogram-data.ts)

# 5. 同步云函数（这一步让已发布的小程序拉到新内容，无需重新上传版本）
echo "[5/5] 同步云端课程数据 ..."
bash "$MINI/scripts/sync-cloud-lessons.sh"

echo "完成。网站刷新、小程序下次启动即可看到新内容；两端都无需发版。"
