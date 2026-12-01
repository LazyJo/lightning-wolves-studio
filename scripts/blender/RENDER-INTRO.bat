@echo off
title Lightning Wolves City - render
cd /d "%~dp0"
set "B="
for /d %%D in ("C:\Program Files\Blender Foundation\Blender*") do if exist "%%D\blender.exe" set "B=%%D\blender.exe"
if not defined B (
  echo Blender was not found. Install Blender 5.3 or newer from blender.org, then double-click this file again.
  pause
  exit /b
)
echo.
echo Rendering Lightning Wolves City: 912 frames (38 s) on your graphics card.
echo You can close this window any time - double-click again and it continues where it stopped.
echo Keep the laptop plugged in.
echo.
"%B%" -b "%~dp0lightning-wolves-city.blend" -P "%~dp0gpu.py" -a
echo.
echo Rendering finished. Making the web video and uploading it...
cd /d "%~dp0.."
node scripts\encode-merch-intro.js "%~dp0frames"
pause
