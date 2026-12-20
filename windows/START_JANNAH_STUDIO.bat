@echo off
title JANNAH AI CREATIVE STUDIO — ULTRA (MUSTAFA SAAD @6g.r)
color 0B
echo ========================================================
echo   JANNAH AI CREATIVE STUDIO - ULTRA
echo   JANAT AL-HARITH CO  ^|  07713213240
echo   Developer: MUSTAFA SAAD @6g.r
echo ========================================================
echo.
echo Starting local studio server on http://localhost:3000 ...
start "" /B npm run start
timeout /t 3 /nobreak >nul
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app=http://localhost:3000 --window-size=1440,900
) else (
  start "" http://localhost:3000
)
echo Studio is now running! Keep this window open while using the app.
pause
