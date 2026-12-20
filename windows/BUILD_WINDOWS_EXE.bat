@echo off
chcp 65001 >nul
title JANNAH ULTRA - Windows EXE Builder
color 0A
echo ================================================================
echo   BUILD WINDOWS INSTALLER (.EXE)
echo   JANNAH AI CREATIVE STUDIO - ULTRA
echo   Developer: MUSTAFA SAAD @6g.r
echo ================================================================
echo.

where node >nul 2>&1
if %errorlevel% neq 0 (
  echo [ERROR] Please install Node.js 20+ from https://nodejs.org first.
  pause
  exit /b 1
)

echo [1/4] Installing project dependencies...
call npm install
if %errorlevel% neq 0 (
  echo [ERROR] npm install failed.
  pause
  exit /b 1
)

echo [2/4] Building production web bundle (dist/)...
call npm run build
if %errorlevel% neq 0 (
  echo [ERROR] Build failed.
  pause
  exit /b 1
)

echo [3/4] Installing Electron Builder tools...
call npm install --no-save electron electron-builder
if %errorlevel% neq 0 (
  echo [ERROR] Electron install failed.
  pause
  exit /b 1
)

echo [4/4] Packaging Windows NSIS + Portable EXE...
call npx electron-builder --config windows/electron-builder.json --win
echo.
echo [DONE] Look inside the "release" folder for your .exe installer!
pause
