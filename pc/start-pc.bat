@echo off
chcp 65001 >nul
title English Quest - PC Debug Server
cd /d "%~dp0"
set "PORT=8080"
echo ==================================================
echo    English Quest / 英语冒险岛 - PC 调试版
echo ==================================================
echo.
echo  游戏地址: http://localhost:%PORT%/index.html
echo  按 F2 打开调试面板，按 F12 打开 DevTools
echo  本版：小学 1-6 年级内容 / 语法与句型玩法 / 艾宾浩斯记忆 / 单词学堂
echo  控制台: EQ.grade(3) / EQ.mem() / EQ.travel(1440) / EQ.learn() / EQ.net() / CONTENT
echo  注意：多用户排行与实时对战需要在线版后端（online/server.js），本机为离线调试版。
echo  竖屏手机点顶栏角落的旋转按钮即可横着铺满；上级 index.html 可传手机离线打开。
echo.

where py >nul 2>nul
if %errorlevel%==0 (
  echo [启动方式] Python Launcher: py -m http.server %PORT%
  start "EQ Server" /min cmd /c "py -m http.server %PORT%"
  goto OPEN
)
where python >nul 2>nul
if %errorlevel%==0 (
  echo [启动方式] Python: python -m http.server %PORT%
  start "EQ Server" /min cmd /c "python -m http.server %PORT%"
  goto OPEN
)
where node >nul 2>nul
if %errorlevel%==0 (
  echo [启动方式] Node.js: node server.js
  start "EQ Server" /min cmd /c "node server.js"
  goto OPEN
)

echo [提示] 未检测到 Python / Node.js，改用 file:// 直接打开。
echo        游戏可玩、F12 可调试；但麦克风语音跟读需要 http://localhost。
echo        建议安装 Python 或 Node.js 后重新运行本脚本。
start "" "index.html"
pause
goto :EOF

:OPEN
timeout /t 1 >nul
start "" "http://localhost:%PORT%/index.html"
echo.
echo  服务器已在最小化的 "EQ Server" 窗口中运行。
echo  调试结束后关闭那个窗口即可停止服务。
echo.
pause
