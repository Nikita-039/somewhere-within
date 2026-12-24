@echo off
where node >nul 2>nul || (echo Node.js is missing. Install it from https://nodejs.org and try again. & pause & exit /b 1)
cd /d "%~dp0somewhere-within"
start "" /min powershell -NoProfile -WindowStyle Hidden -Command "Start-Process node -ArgumentList scripts/open.mjs -WindowStyle Hidden"
