# Arranque rápido local en Windows para presentación en vivo de GOBERNATIK
# Mantiene intacta la arquitectura Docker Compose (PostgreSQL 18) para despliegues Linux/Bazzite.

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot

Write-Host "1/3 Verificando migraciones y caso demo Financiera Amazónica S.A..." -ForegroundColor Cyan
Push-Location (Join-Path $RepoRoot "backend")
.\.venv\Scripts\python.exe manage.py migrate --noinput
.\.venv\Scripts\python.exe manage.py seed_demo
Pop-Location

Write-Host "2/3 Iniciando API Django en http://127.0.0.1:8000 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$RepoRoot\backend'; .\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000"

Write-Host "3/3 Iniciando Frontend Vite en http://localhost:5173 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$RepoRoot\frontend'; npm run dev"

Write-Host "Listo. Abre http://localhost:5173 en tu navegador." -ForegroundColor Green
