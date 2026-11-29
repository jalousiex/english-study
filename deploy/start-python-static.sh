#!/bin/sh
# 英语冒险岛 · Python 静态单机版（标准库，零依赖，约 20MB）
cd "$(dirname "$0")/app/public" || exit 1
export PORT="${PORT:-8000}"
if ! command -v python3 >/dev/null 2>&1; then
  echo "未检测到 Python3"
  exit 1
fi
echo ""
echo "  英语冒险岛 · Python 静态版  端口 $PORT"
echo "  本机: http://localhost:$PORT"
echo "  注意: 无 /api 与 SSE，多用户排行与实时对战不可用"
echo "  Ctrl+C 停止"
echo ""
exec python3 -m http.server "$PORT" --bind 0.0.0.0
