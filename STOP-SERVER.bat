@echo off
cd /d "%~dp0"

echo Menghentikan TehPoci Server & Cloudflare Tunnel...
if exist "%~dp0.server-running" del /f /q "%~dp0.server-running"

for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " ^| findstr "LISTENING"') do (
    echo Mematikan server port 3000 (PID %%a)...
    taskkill /PID %%a /F >nul 2>&1
)

taskkill /IM cloudflared.exe /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq TehPoci Server (Auto-Restart)*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq POCI Cloudflare Tunnel*" /T /F >nul 2>&1

echo Server & Tunnel berhasil dimatikan.
timeout /t 2 >nul
