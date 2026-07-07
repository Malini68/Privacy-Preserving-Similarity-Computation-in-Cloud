@echo off
cd /d "%~dp0crypto-service"
echo === pip install crypto-service ===
python -m pip install -r requirements.txt
cd /d "%~dp0backend"
echo === npm install backend ===
call npm install
cd /d "%~dp0frontend"
echo === npm install frontend ===
call npm install
echo Done.
pause
