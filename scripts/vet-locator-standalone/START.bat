@echo off
rem ===========================================================================
rem  Vet Locator - start (double-click)
rem  Starts the local server and opens http://localhost:5173 in the default browser.
rem  Keep the window open while using the app; close it (or press Ctrl + C) to stop.
rem ===========================================================================
setlocal
cd /d "%~dp0"
title Vet Locator

where node >nul 2>nul
if errorlevel 1 goto needsetup
if not exist "node_modules\express\package.json" goto needsetup
if not exist ".env" copy /y ".env.example" ".env" >nul

node backend\server.js --open
echo.
echo  The Vet Locator has stopped.
pause
exit /b 0

:needsetup
echo.
echo  The Vet Locator is not set up yet. Please double-click SETUP.bat first.
echo.
pause
exit /b 1
