@echo off
rem Updates this copy of the site from a newer kit (or goes back to a backup), keeps your own settings and name.
if not exist "%~dp0tools\update.ps1" goto inzip
cd /d "%~dp0"
rem One line on purpose: this file itself is replaced while it runs.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\update.ps1" "%~1" & echo. & pause & exit /b
:inzip
echo This file is still inside the zip, or it was moved away from the other files of the kit.
echo Double-click update.cmd in the folder you set your site up from.
echo.
pause
