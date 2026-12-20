@echo off
chcp 65001 >nul
title JANNAH ULTRA - Windows Environment Check & MP4 Converter
color 0B
echo ================================================================
echo   JANNAH AI CREATIVE STUDIO - ULTRA
echo   Developer: MUSTAFA SAAD @6g.r
echo   Company:   JANAT AL-HARITH CO | Baghdad | 07713213240
echo ================================================================
echo.

echo [1/3] Checking Node.js...
where node >nul 2>&1
if %errorlevel% neq 0 (
  echo [!] Node.js not found. Please install Node.js 20+ from https://nodejs.org
) else (
  for /f "tokens=*" %%v in ('node -v') do echo [OK] Node.js %%v
)

echo [2/3] Checking FFmpeg (for WebM to MP4 conversion)...
where ffmpeg >nul 2>&1
if %errorlevel% neq 0 (
  echo [!] FFmpeg not found. Install via: winget install Gyan.FFmpeg
  echo     Then drag any .webm video onto this script to convert to HD .mp4!
  pause
  exit /b 1
) else (
  echo [OK] FFmpeg detected!
)

if "%~1"=="" (
  echo.
  echo [3/3] Converting all .webm videos in current folder to HD .mp4...
  for %%f in (*.webm) do (
    echo Converting "%%f" -^> "%%~nf.mp4"...
    ffmpeg -y -i "%%f" -c:v libx264 -preset fast -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k "%%~nf.mp4"
  )
) else (
  echo [3/3] Converting "%~1" to "%~dpn1.mp4"...
  ffmpeg -y -i "%~1" -c:v libx264 -preset fast -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k "%~dpn1.mp4"
)

echo.
echo [DONE] Conversion complete!
pause
