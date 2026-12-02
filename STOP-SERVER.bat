@echo off
cd /d "%~dp0"

echo Menghentikan TehPoci Server & Cloudflare Tunnel...
if exist "%~dp0.server-running" del /f /q "%~dp0.server-running"

for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " ^| findstr "LISTENING"') do (
    echo Mematikan server port 3000 (PID %%a)...
    taskkill /PID %%a /F >nul 2>&1
)

powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'next start|next-server|START-SERVER\.bat|START_KASIR_POCI\.bat' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1

taskkill /IM cloudflared.exe /F >nul 2>&1

echo Server & Tunnel berhasil dimatikan.
timeout /t 2 >nul
