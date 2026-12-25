@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Run the Playwright tests

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js is not installed. Get the LTS version from https://nodejs.org
  goto fail
)

if exist "node_modules\@playwright\test" goto browser
echo Installing the project. This happens only the first time...
call npm ci
if errorlevel 1 (
  echo [ERROR] The installation failed. Check your internet connection and try again.
  goto fail
)

:browser
call npx playwright install chromium
if errorlevel 1 (
  echo [ERROR] The test browser could not be downloaded.
  goto fail
)

echo.
echo Running the tests...
call npx playwright test %*
set "RC=%ERRORLEVEL%"
echo.
if "%RC%"=="0" (echo [PASSED] All tests passed.) else (echo [FAILED] Some tests failed. The report shows why.)
echo Opening the report. Press Ctrl+C here when you are done with it.
call npx playwright show-report
exit /b %RC%

:fail
pause
exit /b 1
