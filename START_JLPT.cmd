@echo off
cd /d "%~dp0"
echo Starting Nihongo JLPT Learning Path...
powershell -NoProfile -Command "try{if((Invoke-RestMethod 'http://localhost:5174/data/curriculum.json' -TimeoutSec 1).version -ge 2){Start-Process 'http://localhost:5174/#home';exit 0}}catch{};exit 1"
if not errorlevel 1 exit /b 0
start "Nihongo JLPT local server" cmd /k "npm run dev -- --host 127.0.0.1 --port 5174 --strictPort"
powershell -NoProfile -Command "for($i=0;$i -lt 25;$i++){try{if((Invoke-RestMethod 'http://localhost:5174/data/curriculum.json' -TimeoutSec 1).version -ge 2){Start-Process 'http://localhost:5174/#home'; exit 0}}catch{}; Start-Sleep -Milliseconds 400}; Write-Host 'Server did not respond; check the local server window.'; exit 1"
if errorlevel 1 pause
