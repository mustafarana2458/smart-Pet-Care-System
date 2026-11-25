@echo off
rem ===========================================================================
rem  Vet Locator - one-time setup (safe to run again)
rem  1. Checks for Node.js 20.12 or newer; installs Node.js LTS with winget if missing
rem     (Windows asks for administrator permission during the install).
rem  2. Installs the app's packages (npm install).
rem  3. Creates the settings file .env from .env.example (an existing .env is kept).
rem ===========================================================================
setlocal
cd /d "%~dp0"
title Vet Locator - Setup
echo.
echo  Vet Locator setup
echo  =================
echo.

where node >nul 2>nul
if not errorlevel 1 goto checkversion

echo  [1/3] Node.js is not installed. Installing Node.js LTS with winget...
where winget >nul 2>nul
if errorlevel 1 goto nowinget
winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-source-agreements --accept-package-agreements
if errorlevel 1 goto installfailed
rem The new install is not on this window's PATH yet: add the default install folder
set "PATH=%ProgramFiles%\nodejs;%PATH%"
where node >nul 2>nul
if errorlevel 1 goto restartneeded

:checkversion
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>20||(a===20&&b>=12)?0:1)"
if errorlevel 1 goto oldnode
for /f "delims=" %%v in ('node -v') do echo  [1/3] Node.js %%v found.

echo  [2/3] Installing packages (needs internet, about a minute)...
call npm install --omit=dev --no-audit --no-fund --loglevel=error
if errorlevel 1 goto npmfailed

if exist ".env" (
  echo  [3/3] Settings file .env already exists, kept as it is.
) else (
  copy /y ".env.example" ".env" >nul
  echo  [3/3] Created the settings file .env. Add a Google Maps key there if you have one ^(optional^).
)

echo.
echo  Setup complete. Double-click START.bat to open the Vet Locator.
echo.
pause
exit /b 0

:nowinget
echo.
echo  ERROR: winget (Windows Package Manager) was not found, so Node.js cannot be installed automatically.
echo  Fix: install "Node.js LTS" from https://nodejs.org (default options), then run SETUP.bat again.
goto fail

:installfailed
echo.
echo  ERROR: Node.js could not be installed with winget.
echo  Fix: check the internet connection and allow the administrator prompt, or install
echo       "Node.js LTS" from https://nodejs.org, then run SETUP.bat again.
goto fail

:restartneeded
echo.
echo  Node.js was installed. Please close this window and double-click SETUP.bat again
echo  (Windows needs a new window to find the newly installed Node.js).
goto fail

:oldnode
for /f "delims=" %%v in ('node -v') do echo  Node.js %%v is too old: version 20.12 or newer is needed.
echo  Fix: run  winget upgrade OpenJS.NodeJS.LTS  or install the LTS version from https://nodejs.org,
echo       then run SETUP.bat again.
goto fail

:npmfailed
echo.
echo  ERROR: The packages could not be installed.
echo  Fix: check the internet connection and run SETUP.bat again.
goto fail

:fail
echo.
pause
exit /b 1
