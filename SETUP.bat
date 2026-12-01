@echo off
rem ===========================================================================
rem  Smart Pet Care System - one-time setup (double-click this file)
rem
rem  1. Checks for Node.js, Python 3.13 and MongoDB. Anything missing can be
rem     installed with winget (Windows asks before installing each one).
rem  2. Runs "npm run setup": installs packages, creates the .env files
rem     (existing .env files are never overwritten), sets up the AI model
rem     service, downloads the AI models and loads the content into MongoDB.
rem  3. Creates the demo account with sample pets.
rem
rem  Safe to run again at any time.
rem ===========================================================================
setlocal EnableExtensions
title Smart Pet Care System - Setup
cd /d "%~dp0"
chcp 65001 >nul

echo.
echo  Smart Pet Care System - Setup
echo  ======================
echo.

set "HAS_WINGET=0"
where winget >nul 2>&1 && set "HAS_WINGET=1"

rem --- Node.js -----------------------------------------------------------------
where node >nul 2>&1
if errorlevel 1 call :install "Node.js LTS" OpenJS.NodeJS.LTS "https://nodejs.org/en/download"
where node >nul 2>&1
if errorlevel 1 goto :nonode
for /f "delims=" %%V in ('node -v') do echo   Found Node.js %%V

rem --- Python 3.13 (for AI breed detection) ------------------------------------
py -3.13 --version >nul 2>&1
if errorlevel 1 call :install "Python 3.13" Python.Python.3.13 "https://www.python.org/downloads/"
py -3.13 --version >nul 2>&1
if errorlevel 1 (
  echo   Python 3.13 is still missing: AI breed detection will not be set up.
) else (
  for /f "delims=" %%V in ('py -3.13 --version') do echo   Found %%V
)

rem --- MongoDB -----------------------------------------------------------------
sc query MongoDB >nul 2>&1
if errorlevel 1 call :install "MongoDB Community Server" MongoDB.Server "https://www.mongodb.com/try/download/community"
sc query MongoDB >nul 2>&1
if errorlevel 1 (
  echo   MongoDB is still missing: the app needs it to store accounts and pets.
) else (
  echo   Found the MongoDB service
)

rem --- Project setup -----------------------------------------------------------
echo.
echo  Installing the project. The first time this takes 5 to 20 minutes.
echo.
call npm run setup
if errorlevel 1 goto :setupfailed

echo.
echo  Creating the demo account...
call npm run seed:demo
if errorlevel 1 goto :setupfailed

echo.
echo  ===========================================================================
echo   Setup complete.
echo   Now double-click START.bat to run Smart Pet Care System.
echo   Demo login:  demo@smartpetcare.test   /   Demo@1234
echo  ===========================================================================
echo.
pause
exit /b 0

:setupfailed
echo.
echo  Setup did not finish. Read the messages above, fix the item mentioned,
echo  then double-click SETUP.bat again.
echo.
pause
exit /b 1

:nonode
echo.
echo  Node.js is required. Install it from https://nodejs.org/en/download
echo  (LTS version), then double-click SETUP.bat again.
echo.
pause
exit /b 1

rem ---------------------------------------------------------------------------
rem  :install "Name" WingetId "Download link"
rem  Offers to install a missing program with winget, then reloads PATH so the
rem  new program can be used in this same window.
rem ---------------------------------------------------------------------------
:install
echo.
echo   %~1 is not installed.
if "%HAS_WINGET%"=="0" goto :install_manual
choice /c YN /m "  Install %~1 now"
if errorlevel 2 goto :install_manual
winget install --id %~2 --exact --silent --accept-package-agreements --accept-source-agreements
if errorlevel 1 goto :install_manual
call :refreshpath
goto :eof

:install_manual
echo   Download it from %~3 then run SETUP.bat again.
goto :eof

:refreshpath
for /f "usebackq delims=" %%P in (`powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')"`) do set "PATH=%%P"
goto :eof
