@echo off
title AFAN&Aboard Server
cd /d "%~dp0"
echo Starting AFAN&Aboard CRM, Portal, Mini App & Telegram Bot on http://localhost:5000 ...
start "AFAN&Aboard" /min cmd /c "npm start"
timeout /t 2 >nul
start "" "http://localhost:5000"
echo Done! Server is running minimized in the background.

