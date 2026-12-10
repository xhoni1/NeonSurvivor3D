@echo off
rem Build + verify NeonSurvivor3D offline (no npm needed). Output: Exports\NeonSurvivor3D.html and Play\PLAY ASCENDANT.html
cd /d "%~dp0"
node tools\check.mjs
if errorlevel 1 exit /b 1
if not exist Play mkdir Play
copy /y Exports\NeonSurvivor3D.html "Play\PLAY ASCENDANT.html" >nul
echo Play\PLAY ASCENDANT.html updated
