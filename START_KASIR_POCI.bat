@echo off
if "%~1"=="--tunnel" goto tunnel_loop

title ES TEH POCI - SERVER & TUNNEL LAUNCHER
cd /d "%~dp0"

echo ========================================================
echo    MENJALANKAN SERVER KASIR ^& CLOUDFLARE TUNNEL
echo    (Mode Auto-Restart Aktif)
echo ========================================================
echo.

echo running > "%~dp0.server-running"

echo [1/2] Menjalankan Server POS (Port 3000, Auto-Restart)...
powershell -NoProfile -Command "$p = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', '\"%~dp0START-SERVER.bat\"' -PassThru; Set-Content -Path '%~dp0.server.pid' -Value $p.Id -NoNewline"

timeout /t 2 /nobreak >nul

echo [2/2] Menjalankan Cloudflare Tunnel (kasir.ya-kasir-tehpoci.my.id, Auto-Restart)...
powershell -NoProfile -Command "$p = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', '\"%~f0\" --tunnel' -PassThru; Set-Content -Path '%~dp0.tunnel.pid' -Value $p.Id -NoNewline"

echo.
echo ========================================================
echo   SEMUA SISTEM SUDAH BERJALAN DENGAN AUTO-RESTART!
echo.
echo   Tablet Kasir dapat membuka:
echo   https://kasir.ya-kasir-tehpoci.my.id
echo.
echo   Untuk mematikan saat libur, klik STOP-SERVER.bat
echo ========================================================
timeout /t 3 >nul
exit /b

:tunnel_loop
title POCI Cloudflare Tunnel (Auto-Restart)
cd /d "%~dp0"
:t_retry
if not exist "%~dp0.server-running" goto t_end
echo [%date% %time%] Menjalankan Cloudflare Tunnel (tehpoci-pos)...
call cloudflared tunnel --config "%USERPROFILE%\.cloudflared\config.yml" run tehpoci-pos
if not exist "%~dp0.server-running" goto t_end
echo [%date% %time%] Tunnel terputus! Restart otomatis dalam 3 detik...
timeout /t 3 /nobreak >nul
goto t_retry
:t_end
exit /b
