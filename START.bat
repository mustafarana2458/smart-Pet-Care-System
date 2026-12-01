@echo off
rem ===========================================================================
rem  Smart Pet Care System - start the app (double-click this file)
rem
rem  Checks that setup was done and MongoDB is running (starts it if needed),
rem  then starts the website, the API and the AI model service together and
rem  opens http://localhost:5173 in the browser when it is ready.
rem  Close this window (or press Ctrl + C) to stop everything.
rem ===========================================================================
setlocal EnableExtensions
title Smart Pet Care System
cd /d "%~dp0"
chcp 65001 >nul

where node >nul 2>&1
if errorlevel 1 goto :nosetup

echo.
echo  Smart Pet Care System - starting...
echo.
node scripts\start-check.mjs
if errorlevel 1 goto :failed

rem Make sure the Admin Panel account exists (password from backend\.env, see README)
call npm run -s seed:admin --prefix backend >nul 2>&1
if errorlevel 1 echo   ! The admin account could not be prepared. Run "npm run seed:admin --prefix backend" to see why.
echo.
node scripts\print-logins.mjs

rem Opens the browser as soon as the website answers (runs in the background)
start "" /b node scripts\open-when-ready.mjs

echo.
echo  The browser opens by itself when the app is ready (http://localhost:5173).
echo  Keep this window open while using the app. Close it to stop the app.
echo.
call npm run dev
goto :eof

:nosetup
echo.
echo  Node.js was not found. Double-click SETUP.bat first.
echo.
pause
exit /b 1

:failed
pause
exit /b 1
