@echo off
title Smart Finance Tracker

echo ===============================================
echo   Smart Finance Tracker - Starting Servers
echo ===============================================
echo.

REM Start Backend
echo [1/2] Starting Backend (port 5000)...
start "Backend - Smart Finance Tracker" cmd /k "cd /d "%~dp0backend" && echo Installing backend deps... && npm install --silent && echo. && echo Starting backend server... && npm run dev"

REM Wait a moment before starting frontend
timeout /t 3 /nobreak > nul

REM Start Frontend
echo [2/2] Starting Frontend (port 5173)...
start "Frontend - Smart Finance Tracker" cmd /k "cd /d "%~dp0frontend" && echo Installing frontend deps... && npm install --silent && echo. && echo Starting frontend dev server... && npm run dev"

REM Wait for servers to boot
echo.
echo Waiting for servers to start...
timeout /t 6 /nobreak > nul

REM Open browser
echo Opening browser...
start "" "http://localhost:5173"

echo.
echo ===============================================
echo   Both servers are starting in separate windows
echo   Backend  : http://localhost:5000/api/health
echo   Frontend : http://localhost:5173
echo ===============================================
echo.
echo You can close this window. The server windows
echo must stay open while using the app.
echo.
pause
