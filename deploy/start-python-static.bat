@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
title 英语冒险岛 · Python 静态版
cd /d "%~dp0app\public"
if not defined PORT set PORT=8000
set "PYCMD=python"
where python >nul 2>nul || set "PYCMD=py"
where !PYCMD! >nul 2>nul
if errorlevel 1 (
  echo 未检测到 Python，请安装: https://www.python.org/downloads/
  pause
  exit /b 1
)
echo.
echo   ============================================
echo    英语冒险岛 · Python 静态单机版  端口 %PORT%
echo   ============================================
echo    本机打开 : http://localhost:%PORT%
echo    手机/电视 : 用 ipconfig 查本机 IPv4，同一 WiFi 访问
echo               http://你的IPv4:%PORT%
echo   --------------------------------------------
echo    注意: 标准库 http.server 没有 /api 与 SSE，
echo    多用户排行榜和实时对战不可用（前端会自动隐藏在线入口）。
echo    记忆、学堂、6 种玩法、分年级内容都正常。
echo    关闭本窗口 = 停止服务。
echo   ============================================
echo.
!PYCMD! -m http.server %PORT% --bind 0.0.0.0
pause
