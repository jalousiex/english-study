@echo off
chcp 65001 >nul
title 英语冒险岛 · 本地服务
cd /d "%~dp0app"
if not defined PORT set PORT=3000
where node >nul 2>nul
if errorlevel 1 (
  echo 未检测到 Node.js，请先安装 Node.js LTS: https://nodejs.org
  echo 若已安装请重新打开本窗口。
  pause
  exit /b 1
)
echo.
echo   ============================================
echo    英语冒险岛 · 本地服务  端口 %PORT%
echo   ============================================
echo    本机打开 : http://localhost:%PORT%
echo    手机 / 电视 / 别的电脑（需同一 WiFi）:
node -e "const o=require('os');Object.values(o.networkInterfaces()).flat().filter(x=>x&&x.family==='IPv4'&&!x.internal).forEach(x=>console.log('    http://'+x.address+':'+process.env.PORT))"
echo   --------------------------------------------
echo    首次运行若弹出防火墙提示，请勾选「专用网络」并允许。
echo    数据文件 : %~dp0app\data\db.json   （复制它即完成备份）
echo    关闭本窗口 = 停止服务，Ctrl+C 也可停止。
echo   ============================================
echo.
node server.js
echo.
echo   服务已停止。按任意键关闭窗口...
pause >nul
