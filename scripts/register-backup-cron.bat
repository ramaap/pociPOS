@echo off
REM Script Pendaftaran Cron Task Scheduler Windows untuk Backup Database Teh Poci
REM Menjalankan backup otomatis setiap hari pukul 21:00 WIB malam

cd /d "%~dp0.."
echo =======================================================
echo  PENDAFTARAN CRON BACKUP DATABASE TEH CAP POCI
echo  Jadwal: Setiap Hari (Pukul 21:00 Malam)
echo =======================================================
echo.

schtasks /create /tn "TehPoci_DB_Backup" /tr "cmd /c cd /d \"%cd%\" && npm run backup-db" /sc daily /mo 1 /st 21:00 /f

if %ERRORLEVEL% EQU 0 (
    echo.
    echo [BERHASIL] Jadwal cron backup database berhasil didaftarkan di Windows Task Scheduler!
    echo Next Run: Setiap hari pukul 21:00:00
) else (
    echo.
    echo [PERINGATAN] Gagal mendaftarkan task scheduler secara otomatis. Jalankan sebagai Administrator jika diperlukan.
)

echo.
pause

