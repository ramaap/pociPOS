@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"

echo Menghentikan TehPoci Server ^& Cloudflare Tunnel...
if exist "%~dp0.server-running" del /f /q "%~dp0.server-running"

if exist "%~dp0.server.pid" (
    set /p SERVER_PID=<"%~dp0.server.pid"
    if defined SERVER_PID (
        echo Menutup window Server (PID !SERVER_PID!^)...
        taskkill /PID !SERVER_PID! /T /F >nul 2>&1
    )
    del /f /q "%~dp0.server.pid"
)

if exist "%~dp0.tunnel.pid" (
    set /p TUNNEL_PID=<"%~dp0.tunnel.pid"
    if defined TUNNEL_PID (
        echo Menutup window Tunnel (PID !TUNNEL_PID!^)...
        taskkill /PID !TUNNEL_PID! /T /F >nul 2>&1
    )
    del /f /q "%~dp0.tunnel.pid"
)

for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " ^| findstr "LISTENING"') do (
    taskkill /PID %%a /T /F >nul 2>&1
)

taskkill /IM cloudflared.exe /F >nul 2>&1

echo Server ^& Tunnel berhasil dimatikan dan semua window ditutup.
timeout /t 2 >nul
