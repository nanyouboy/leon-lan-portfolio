@echo off
cd /d "%~dp0"
powershell -NoProfile -WindowStyle Hidden -Command "try { Invoke-WebRequest -Uri 'http://127.0.0.1:4173/' -UseBasicParsing -TimeoutSec 1 | Out-Null } catch { Start-Process -FilePath 'node' -ArgumentList 'server.js' -WorkingDirectory '%~dp0' -WindowStyle Hidden }"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:4173/"
