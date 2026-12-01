#!/usr/bin/env bash
# 英语冒险岛 · WorkBuddy 托管部署 / 状态脚本
# 由 WorkBuddy 定时任务、技能动作（/english-quest 发布|状态）或人工调用。
# 逻辑：main 有新提交才 pull → 重建 → 同步 deploy/app → 发布 → 校验 → 记录 sha 与链接。
# 用法：
#   bash scripts/deploy-workbuddy.sh          # 部署（幂等：无新提交跳过）
#   bash scripts/deploy-workbuddy.sh status   # 只输出状态，不发布
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PUBLISH_SCRIPT="${PUBLISH_SCRIPT:-/root/.codebuddy/skills/sites/scripts/publish.js}"
STATE="$ROOT/.github/last-deployed-sha"
LINK_STATE="$ROOT/.github/last-deploy-link.txt"

cd "$ROOT"
git fetch origin main
REMOTE="$(git rev-parse origin/main)"
LAST="$(cat "$STATE" 2>/dev/null || true)"
LINK="$(cat "$LINK_STATE" 2>/dev/null || true)"

# 分享链接形如 https://<host>/?sharecode=XXX；拼接口路径时需把 sharecode 作为 query 保留
api_url() { # $1=分享链接 $2=路径(如 /api/health)
  local base="$1" path="$2"
  local origin query
  origin="${base%%\?*}"; query="${base#*\?}"
  [[ "$query" == "$base" ]] && query=""
  origin="${origin%/}"
  if [[ -n "$query" ]]; then echo "$origin$path?$query"; else echo "$origin$path"; fi
}

print_status() {
  echo "main_head=$REMOTE"
  echo "deployed_sha=${LAST:-none}"
  echo "deploy_link=${LINK:-none}"
  if [[ -n "$LINK" ]]; then
    if curl -fsS --max-time 20 "$(api_url "$LINK" /api/health)" >/dev/null 2>&1; then
      echo "live_health=ok"
    else
      echo "live_health=fail"
    fi
  else
    echo "live_health=unknown"
  fi
  if [[ -z "$LAST" ]]; then echo "pending=first_deploy"
  elif [[ "$REMOTE" == "$LAST" ]]; then echo "pending=none"
  else echo "pending=$(git rev-list --count "$LAST..$REMOTE") commit(s)"; fi
}

if [[ "${1:-}" == "status" ]]; then
  print_status
  exit 0
fi

if [[ "$REMOTE" == "$LAST" ]]; then
  echo "No new main commit ($REMOTE); skip deploy."
  print_status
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

# 部署戳：写入发布目录，随应用一起发布；前端从 /api/health 读到后显示在角落。
# 用当天日期 + main 短 sha，让 AB 域名切换时一眼看出当前跑的是哪天哪个版本。
DEPLOY_DATE="$(date '+%Y-%m-%d %H:%M')"
python3 - "$ROOT/online/deploy-info.json" "$DEPLOY_DATE" "$REMOTE" <<'PYI'
import json, sys
path, deployed_at, sha = sys.argv[1], sys.argv[2], sys.argv[3]
with open(path, "w", encoding="utf-8") as f:
    json.dump({"deployedAt": deployed_at, "sha": sha[:12]}, f, ensure_ascii=False)
PYI

OUTPUT="$(node "$PUBLISH_SCRIPT" --dir "$ROOT/online" --language node)"
echo "$OUTPUT"
SHARE_LINK="$(echo "$OUTPUT" | tail -1 | python3 -c 'import json,sys; print(json.load(sys.stdin).get("shareLink",""))')"

# 线上自检：健康接口 + 无密码登录接口
curl -fsS --max-time 30 "$(api_url "$SHARE_LINK" /api/health)" >/dev/null
curl -fsS --max-time 30 -X POST "$(api_url "$SHARE_LINK" /api/user/login)" \
  -H 'Content-Type: application/json' \
  -d '{"username":"deploy_smoke","nick":"部署检查"}' >/dev/null

echo "$REMOTE" > "$STATE"
echo "$SHARE_LINK" > "$LINK_STATE"

# AB 域名版本记录：每次发布追加一行（域名 | 部署时间 | sha），便于多账号/多域名对照。
# 该文件 gitignore，只记录本沙箱可见的发布历史；旧沙箱域名失效后仍保留历史行。
DOMAIN="${SHARE_LINK%%\?*}"
echo "${DOMAIN#https://} | ${DEPLOY_DATE} | ${REMOTE:0:12}" >> "$ROOT/.github/deploy-history.log"

echo "Deployed and verified: $SHARE_LINK"
print_status
