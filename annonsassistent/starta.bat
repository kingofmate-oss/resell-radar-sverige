@echo off
chcp 65001 >nul
title Annonsassistent
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js saknas. Installera Node.js 22 eller senare från https://nodejs.org och starta sedan om den här filen.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Installerar det som behövs första gången. Det kan ta några minuter...
  call npm install
  if errorlevel 1 goto fel
)

echo Bygger appen...
call npm run build
if errorlevel 1 goto fel

call npm start
goto slut

:fel
echo.
echo Något gick fel. Läs meddelandet ovan, eller skicka en skärmdump av det här fönstret.
:slut
pause
