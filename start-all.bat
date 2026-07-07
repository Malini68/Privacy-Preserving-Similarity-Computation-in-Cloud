@echo off
REM Starts crypto (5050), backend (4000), frontend (5173) in separate windows.
REM Ensure MongoDB is running and run install.bat once first.

cd /d "%~dp0"
if not exist "backend\.env" copy "backend\.env.example" "backend\.env"

start "CSS-Privacy Crypto" cmd /k "cd /d %~dp0crypto-service && python app.py"
timeout /t 2 /nobreak >nul
start "CSS-Privacy API" cmd /k "cd /d %~dp0backend && npm start"
timeout /t 2 /nobreak >nul
start "CSS-Privacy UI" cmd /k "cd /d %~dp0frontend && npm run dev"

echo Open http://127.0.0.1:5173  (MongoDB must be on 27017)
pause
