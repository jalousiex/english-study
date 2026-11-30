#!/usr/bin/env bash
# 英语冒险岛 · WorkBuddy 托管自动部署脚本
# 由 GitHub Actions（自托管 runner）或 WorkBuddy 定时自动化调用。
# 逻辑：main 有新提交才 pull → 重建 → 同步 deploy/app → 发布 → 校验 → 记录 sha。
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PUBLISH_SCRIPT="${PUBLISH_SCRIPT:-/root/.codebuddy/skills/sites/scripts/publish.js}"
STATE="$ROOT/.github/last-deployed-sha"
LINK_STATE="$ROOT/.github/last-deploy-link.txt"

cd "$ROOT"
git fetch origin main
REMOTE="$(git rev-parse origin/main)"
LAST="$(cat "$STATE" 2>/dev/null || true)"

if [[ "$REMOTE" == "$LAST" ]]; then
  echo "No new main commit ($REMOTE); skip deploy."
  exit 0
fi

echo "Deploying main $REMOTE (previous: ${LAST:-none})"
git pull --ff-only origin main

# pc/ 是唯一源码；产物由脚本重建，禁止手改
python3 pc/build-online.py
cp online/server.js deploy/app/server.js
cp online/content.js deploy/app/content.js
cp online/package.json deploy/app/package.json
cp online/package-lock.json deploy/app/package-lock.json
cp online/public/index.html deploy/app/public/index.html

if [[ ! -f "$PUBLISH_SCRIPT" ]]; then
  echo "发布脚本不存在：$PUBLISH_SCRIPT" >&2
  exit 1
fi
OUTPUT="$(node "$PUBLISH_SCRIPT" --dir "$ROOT/online" --language node)"
echo "$OUTPUT"
SHARE_LINK="$(echo "$OUTPUT" | tail -1 | python3 -c 'import json,sys; print(json.load(sys.stdin).get("shareLink",""))')"

# 线上自检：健康接口 + 无密码登录接口
HEALTH_URL="${SHARE_LINK%/}/api/health"
LOGIN_URL="${SHARE_LINK%/}/api/user/login"
curl -fsS --max-time 30 "$HEALTH_URL" >/dev/null
curl -fsS --max-time 30 -X POST "$LOGIN_URL" \
  -H 'Content-Type: application/json' \
  -d '{"username":"deploy_smoke","nick":"部署检查"}' >/dev/null

echo "$REMOTE" > "$STATE"
echo "$SHARE_LINK" > "$LINK_STATE"
echo "Deployed and verified: $SHARE_LINK"
