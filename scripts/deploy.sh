#!/usr/bin/env bash
# 英语冒险岛 · 托管部署 / 状态脚本
# 由会话指令或人工调用。
# 发布闸门（R17 落实 AGENTS.md「tag 闸门」）：
#   - 发布目标 = origin/main 可达的最新 v* tag 的 sha（无 tag 时回退 main head 并告警）；
#   - 校验 tag↔sha 一致（tag 指向的提交必须是 origin/main 的祖先）后才发布；
#   - 线上自检失败 → 自动回滚重新发布上一个已部署 sha，并把回滚写入历史。
# 脚本本身幂等：目标 sha 与上次相同则跳过。
# 逻辑：解析发布目标 → checkout 目标 sha → 编译题库与产物 → 同步 deploy/app → 发布 →
#       校验（失败回滚）→ 记录 sha/tag 与链接。
# 用法：
#   bash scripts/deploy.sh          # 部署（幂等：目标未变跳过）
#   bash scripts/deploy.sh status   # 只输出状态，不发布
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PUBLISH_SCRIPT="${PUBLISH_SCRIPT:-/root/.codebuddy/skills/sites/scripts/publish.js}"
STATE="$ROOT/.github/last-deployed-sha"
LINK_STATE="$ROOT/.github/last-deploy-link.txt"
HISTORY="$ROOT/.github/deploy-history.log"

cd "$ROOT"
# 网络重试：国内代理/直连偶发 429/502，fetch 失败会让整个部署 early-exit（set -e）
# 踩坑留痕（2026-12-06 v1.0.5）：本地与远程同名 tag 指向不同对象时，`git fetch --tags`
# 会报 "would clobber existing tag" 并返回非 0，被这里当成网络故障白重试 8 次后放弃部署。
# 实际是本地 tag 陈旧，不是网络问题——先清掉本地同名 tag 再拉即可，不该重试。
i=0
until git fetch origin main --tags 2>/tmp/eq-fetch.err; do
  i=$((i+1))
  if grep -q 'would clobber existing tag' /tmp/eq-fetch.err 2>/dev/null; then
    STALE="$(sed -n 's/.*!\s*\[rejected\]\s*\(\S*\)\s*->.*/\1/p' /tmp/eq-fetch.err | head -1)"
    if [[ -n "$STALE" ]] && git tag -d "$STALE" >/dev/null 2>&1; then
      echo "本地 tag $STALE 与远程冲突（远程为准），已删除本地副本后重试。" >&2
      continue
    fi
  fi
  if [[ $i -ge 8 ]]; then echo "git fetch 连续失败 $i 次，放弃部署。" >&2; cat /tmp/eq-fetch.err >&2; exit 1; fi
  sleep 10
done
REMOTE="$(git rev-parse origin/main)"
LAST="$(cat "$STATE" 2>/dev/null || true)"
LINK="$(cat "$LINK_STATE" 2>/dev/null || true)"

# ---- 发布目标解析（R17）：最新 v* tag 的 sha，否则回退 main head ----
TAG="$(git describe --tags --match 'v*' --abbrev=0 origin/main 2>/dev/null || true)"
if [[ -n "$TAG" ]]; then
  TARGET_SHA="$(git rev-parse "${TAG}^{commit}")"
  # tag↔sha 一致性：tag 必须指向 origin/main 历史内的提交，防止发布了游离/伪造 tag
  if ! git merge-base --is-ancestor "$TARGET_SHA" origin/main; then
    echo "错误：tag $TAG 指向的提交不在 origin/main 历史内，拒绝发布。" >&2
    exit 1
  fi
else
  TARGET_SHA="$REMOTE"
  echo "::warning::origin/main 上没有 v* tag，回退按 main head 发布（建议先打 tag 再发布）。"
fi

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
  echo "release_tag=${TAG:-none}"
  echo "target_sha=$TARGET_SHA"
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
  elif [[ "$TARGET_SHA" == "$LAST" ]]; then echo "pending=none"
  else echo "pending=$(git rev-list --count "$LAST..$TARGET_SHA") commit(s)"; fi
}

# 线上自检：健康接口 + 登录接口。成功 0 / 失败非 0。
# - 网关首次发布后有预热窗口（短时 404），失败重试避免误判健康版本并触发回滚；
# - R2 起新账号登录须带 4/6 位数字密码（need_pass），自检载荷补 pass。
live_check() { # $1=分享链接
  local link="$1" attempt=0
  while :; do
    if curl -fsS --max-time 30 "$(api_url "$link" /api/health)" >/dev/null && \
       curl -fsS --max-time 30 -X POST "$(api_url "$link" /api/user/login)" \
         -H 'Content-Type: application/json' \
         -d '{"username":"deploy_smoke","nick":"部署检查","pass":"1234"}' >/dev/null; then
      return 0
    fi
    attempt=$((attempt+1))
    if [[ $attempt -ge 5 ]]; then return 1; fi
    sleep 4
  done
}

# 在指定 sha 上重建产物并发布，输出分享链接；失败/链接为空返回非 0。
# 用临时 worktree 构建，绝不 checkout 主工作区——否则会把本脚本自身还原成旧版本，
# 导致本次刚修的 deploy.sh 下次运行时又变回旧代码（曾为此反复失败、被迫打新 tag 绕过）。
build_and_publish() { # $1=目标 sha  $2=写入 deploy-info 的 tag 标签（回滚时留空，避免显示失败版本的 tag）
  local sha="$1" deploy_tag="${2:-}"
  local work_dir
  work_dir="$(mktemp -d "${TMPDIR:-/tmp}/eq-deploy.XXXXXX")"
  git worktree add --detach "$work_dir" "$sha" >&2 || {
    echo "创建临时 worktree 失败（$sha）。" >&2; rm -rf "$work_dir"; return 1;
  }
  # 无论成功失败都清理 worktree 注册与目录；注意：发布目录必须是稳定的 $ROOT/online，
  # 不能是临时目录——否则服务 cwd 指向被删的临时目录，deploy-info 读不到、data 写入丢失。
  trap 'git worktree remove --force "$work_dir" 2>/dev/null || true; rm -rf "$work_dir"' RETURN

  # pc/ 是唯一源码；产物由脚本重建，禁止手改。在临时 worktree 内构建。
  ( cd "$work_dir" && python3 pc/build-online.py ) >&2
  mkdir -p "$work_dir/deploy/app/public"
  cp "$work_dir/online/server.js" "$work_dir/deploy/app/server.js"
  cp "$work_dir/online/content.js" "$work_dir/deploy/app/content.js"
  cp "$work_dir/online/package.json" "$work_dir/deploy/app/package.json"
  cp "$work_dir/online/package-lock.json" "$work_dir/deploy/app/package-lock.json"
  cp "$work_dir/online/public/index.html" "$work_dir/deploy/app/public/index.html"

  # 把构建产物同步回主工作区稳定的 online/（发布与服务 cwd 都在这里）。
  # data/ 是运行时用户数据（积分/对战），必须保留，绝不覆盖。
  mkdir -p "$ROOT/online/core" "$ROOT/online/public"
  cp "$work_dir/online/server.js" "$ROOT/online/server.js"
  cp "$work_dir/online/content.js" "$ROOT/online/content.js"
  cp "$work_dir/online/package.json" "$ROOT/online/package.json"
  cp "$work_dir/online/package-lock.json" "$ROOT/online/package-lock.json"
  cp "$work_dir/online/core/battle.js" "$ROOT/online/core/battle.js"
  cp "$work_dir/online/core/rules.js" "$ROOT/online/core/rules.js"
  # public/ 下可能含 voice/ 子目录（616 个预生成语音，PR #25 引入）。
  # cp 不带 -r 遇到目录会报 "omitting directory" 并在 set -e 下中断部署。
  # 先整体替换 public/，再从构建产物复制，确保语音与 manifest 一起同步、不留旧文件。
  rm -rf "$ROOT/online/public"
  mkdir -p "$ROOT/online/public"
  cp -r "$work_dir/online/public/." "$ROOT/online/public/"

  if [[ ! -f "$PUBLISH_SCRIPT" ]]; then
    echo "发布脚本不存在：$PUBLISH_SCRIPT" >&2
    return 1
  fi

  # 部署戳：写入稳定的发布目录，随应用一起发布；前端从 /api/health 读到后显示在角落。
  local deploy_date
  deploy_date="$(date '+%Y-%m-%d %H:%M')"
  EQ_TAG="$deploy_tag" python3 - "$ROOT/online/deploy-info.json" "$deploy_date" "$sha" <<'PYI'
import json, os, sys
path, deployed_at, sha = sys.argv[1], sys.argv[2], sys.argv[3]
with open(path, "w", encoding="utf-8") as f:
    json.dump({"deployedAt": deployed_at, "sha": sha[:12], "tag": os.environ.get("EQ_TAG", "")}, f, ensure_ascii=False)
PYI

  local output share_link
  # 本项目零 npm 依赖（online/ 只有 server.js + 内置模块），显式跳过依赖安装，
  # 避免未装 npm 的机器发布失败；publish.js 收到空 install-cmd 会直接跳过。
  output="$(node "$PUBLISH_SCRIPT" --dir "$ROOT/online" --language node --install-cmd "")"
  echo "$output" >&2
  share_link="$(echo "$output" | tail -1 | python3 -c 'import json,sys; print(json.load(sys.stdin).get("shareLink",""))')"
  [[ -n "$share_link" ]] || { echo "发布脚本未返回 shareLink" >&2; return 1; }
  echo "$share_link"
}

if [[ "${1:-}" == "status" ]]; then
  print_status
  exit 0
fi

if [[ "$TARGET_SHA" == "$LAST" ]]; then
  echo "Target ${TAG:-main head} already deployed ($TARGET_SHA); skip deploy."
  print_status
  exit 0
fi

echo "Deploying ${TAG:-main head} $TARGET_SHA (previous: ${LAST:-none})"

NEW_LINK="$(build_and_publish "$TARGET_SHA" "${TAG:-}")" || {
  echo "构建/发布失败，未切流（线上仍是 ${LAST:-旧版本}）。" >&2
  exit 1
}

# ---- 线上自检 + 失败自动回滚（R17）----
if live_check "$NEW_LINK"; then
  echo "$TARGET_SHA" > "$STATE"
  echo "$NEW_LINK" > "$LINK_STATE"
  LAST="$TARGET_SHA"; LINK="$NEW_LINK"   # 刷新状态后再 print_status
  DEPLOY_DATE="$(date '+%Y-%m-%d %H:%M')"
  DOMAIN="${NEW_LINK%%\?*}"
  echo "${DOMAIN#https://} | ${DEPLOY_DATE} | ${TARGET_SHA:0:12} | ${TAG:-main} | ok" >> "$HISTORY"
  echo "Deployed and verified: $NEW_LINK"
  print_status
  exit 0
fi

echo "线上自检失败：新版本 $TARGET_SHA 未通过，开始回滚。" >&2
if [[ -z "$LAST" ]]; then
  echo "无上一个已部署 sha，无法自动回滚；请人工介入。" >&2
  exit 1
fi

ROLLBACK_LINK="$(build_and_publish "$LAST" "")" || {
  echo "回滚构建/发布失败；线上指向坏版本，请立即人工处理。" >&2
  echo "ROLLBACK-FAILED | $(date '+%Y-%m-%d %H:%M') | target=${TARGET_SHA:0:12} | ${TAG:-main}" >> "$HISTORY"
  exit 1
}

if ! live_check "$ROLLBACK_LINK"; then
  echo "回滚后自检仍失败；线上指向坏版本，请立即人工处理。" >&2
  echo "ROLLBACK-FAILED | $(date '+%Y-%m-%d %H:%M') | target=${TARGET_SHA:0:12} | ${TAG:-main}" >> "$HISTORY"
  exit 1
fi

# 回滚成功：状态保持为上一个 sha（坏版本不写 STATE），链接更新为回滚后的地址
echo "$ROLLBACK_LINK" > "$LINK_STATE"
LINK="$ROLLBACK_LINK"
echo "ROLLBACK-OK | $(date '+%Y-%m-%d %H:%M') | target=${TARGET_SHA:0:12} | ${TAG:-main} | rolled_back_to=${LAST:0:12}" >> "$HISTORY"
echo "已回滚到上一个版本 $LAST：$ROLLBACK_LINK" >&2
exit 1
