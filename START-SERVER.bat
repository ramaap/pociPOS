@echo off
title TehPoci Server (Auto-Restart)
cd /d "%~dp0"

echo ==================================================
echo   TEH CAP POCI - AUTO-RESTART SERVER
echo   Tekan CTRL+C atau jalankan STOP-SERVER.bat
echo   untuk mematikan server saat libur.
echo ==================================================

echo running > "%~dp0.server-running"

:loop
if not exist "%~dp0.server-running" (
    echo Server dihentikan oleh STOP-SERVER.bat.
    goto end
)

echo [%date% %time%] Menjalankan Next.js server di port 3000...
call npx next start -H 0.0.0.0

if not exist "%~dp0.server-running" (
    echo Server dihentikan secara bersih.
    goto end
)

echo [%date% %time%] Server berhenti/crash! Restart otomatis dalam 2 detik...
timeout /t 2 /nobreak >nul
goto loop

:end
if exist "%~dp0.server-running" del /f /q "%~dp0.server-running"
pause
