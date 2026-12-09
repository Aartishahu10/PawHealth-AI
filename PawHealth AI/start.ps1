# Launch PawHealth AI Backend + Frontend in separate PowerShell windows
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; .\.venv\Scripts\python.exe run.py"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\frontend'; npm.cmd run dev"

Write-Host "PawHealth AI Backend (http://127.0.0.1:5000) and Frontend (http://localhost:5173) starting..."
