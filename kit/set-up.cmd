@echo off
rem Puts this copy of the site online in your own Firebase project. Double-click it, then follow the window.
if not exist "%~dp0tools\set-up.ps1" goto inzip
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\set-up.ps1" & echo. & pause & exit /b
:inzip
echo This file is still inside the zip, or it was moved away from the other files of the kit.
echo Right-click the zip file, choose "Extract All", and double-click set-up.cmd in the NEW folder.
echo.
pause
