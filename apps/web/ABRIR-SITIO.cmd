@echo off
cd /d "%~dp0"
start "Servidor MrWuau" /min cmd /c "node servidor-local.cjs"
timeout /t 2 >nul
start "" "http://localhost:5190/index.html"
