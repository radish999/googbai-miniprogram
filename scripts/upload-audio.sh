#!/bin/bash
# 把网站生成的音频上传到微信云开发云存储（PostgreSQL 模式）
# 前提：已用 cloudbase CLI 登录（cloudbase login --flow device）
set -e

CB="${CLOUDBASE_BIN:-/tmp/cloudbase-uploader/node_modules/.bin/cloudbase}"
ENV="exciting-lemming-d3ed9nj3fc0fe9f"
SRC="/Users/sugar/Documents/sugar/daily-english-learn/public/audio"
BUCKET="audio"

"$CB" storage buckets list -e "$ENV" 2>/dev/null | grep -q "audio" || {
  echo "创建 audio bucket 与公开读策略..."
  "$CB" db execute -e "$ENV" --sql "INSERT INTO storage.buckets (id, name, public, file_size_limit) VALUES ('audio', 'audio', true, 10485760) ON CONFLICT (id) DO NOTHING;"
  "$CB" db execute -e "$ENV" --sql "CREATE POLICY audio_public_read ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'audio');" 2>/dev/null || true
}

echo "上传音频到 $BUCKET/ ..."
find "$SRC" -name '*.mp3' | xargs -P 12 -I {} bash -c '
  f="$1"; rel="${f#'"$SRC"'/}"
  '"$CB"' storage objects upload "$f" "$rel" -b '"$BUCKET"' -e '"$ENV"' >/dev/null 2>&1 || echo "FAIL $rel"
' _ {}
echo "完成。"
