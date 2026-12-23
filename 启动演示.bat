@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 菜比比 · 演示服务器

powershell -NoProfile -Command "try{(Invoke-WebRequest 'http://127.0.0.1:4173' -UseBasicParsing -TimeoutSec 2).StatusCode | Out-Null; exit 0}catch{exit 1}"
if %errorlevel%==0 (
  echo 服务已在运行，直接打开浏览器...
  start "" "http://127.0.0.1:4173"
  timeout /t 2 >nul
  exit
)

echo 正在启动菜比比演示服务...
start "" "http://127.0.0.1:4173"
node node_modules\vite\bin\vite.js --host 127.0.0.1 --port 4173 --strictPort
echo.
echo 服务已停止，按任意键关闭窗口。
pause >nul
