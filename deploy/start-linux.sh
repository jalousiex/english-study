#!/bin/sh
# 英语冒险岛 · 本地一键启动（前台运行，Ctrl+C 停止）
set -e
cd "$(dirname "$0")/app"
export PORT="${PORT:-3000}"
if ! command -v node >/dev/null 2>&1; then
  echo "未检测到 Node.js。Ubuntu/Debian: sudo apt install -y nodejs"
  echo "或者安装 Bun 后执行: bun server.js （内存更省，约 40MB）"
  exit 1
fi
echo ""
echo "  英语冒险岛 · 端口 $PORT"
echo "  本机   : http://localhost:$PORT"
node -e "const o=require('os');Object.values(o.networkInterfaces()).flat().filter(x=>x&&x.family==='IPv4'&&!x.internal).forEach(x=>console.log('  局域网 : http://'+x.address+':'+process.env.PORT))"
echo "  数据   : $(pwd)/data/db.json"
echo "  Ctrl+C 停止服务"
echo ""
exec node server.js
