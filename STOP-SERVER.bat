@echo off
cd /d "%~dp0"

echo Menghentikan TehPoci Server...
if exist "%~dp0.server-running" del /f /q "%~dp0.server-running"

for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " ^| findstr "LISTENING"') do (
    echo Mematikan proses port 3000 (PID %%a)...
    taskkill /PID %%a /F >nul 2>&1
)

taskkill /FI "WINDOWTITLE eq TehPoci Server (Auto-Restart)*" /T /F >nul 2>&1

echo Server berhasil dimatikan.
timeout /t 2 >nul
