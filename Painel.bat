@echo off
chcp 65001 >nul
title Painel da Paroquia Santissima Trindade
cd /d "%~dp0"
set "PATH=%USERPROFILE%\.bun\bin;%PATH%"
call bun scripts/painel.mjs
echo.
pause
