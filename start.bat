@echo off
title Drankbonnen Server
echo.
echo  ================================================
echo   Drankbonnen — Bancontact Pro server
echo  ================================================
echo.

:: Check of Node.js beschikbaar is
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo  FOUT: Node.js niet gevonden.
    echo  Download via https://nodejs.org
    pause
    exit /b 1
)

:: Installeer express als node_modules nog niet bestaat
if not exist "node_modules" (
    echo  Packages installeren...
    npm install
    echo.
)

:: Start de server en open de browser
echo  Server starten op http://localhost:3001
echo  Druk Ctrl+C om te stoppen.
echo.
start "" "http://localhost:3001"
node server.js
pause
