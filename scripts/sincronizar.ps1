# Deja C:\dev\crm-321 idéntico a GitHub (main) SIN perder nada.
# Uso (PowerShell, en cualquier carpeta):  powershell -ExecutionPolicy Bypass -File C:\dev\crm-321\scripts\sincronizar.ps1
# Si hay algo sin subir (cambios o commits locales), primero lo sube a una rama de respaldo en GitHub (respaldo-local-FECHA)
# y recién después alinea la carpeta con main. GitHub main es la única fuente: la carpeta local es solo una copia de trabajo.
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

git fetch origin
$rama = (git rev-parse --abbrev-ref HEAD).Trim()
$sucio = git status --porcelain
$sinSubir = (git rev-list --count "origin/main..HEAD").Trim()

if ($sucio -or $sinSubir -ne '0') {
  $respaldo = 'respaldo-local-' + (Get-Date -Format 'yyyyMMdd-HHmm')
  Write-Host "Hay trabajo local sin subir (cambios: $([bool]$sucio), commits: $sinSubir). Respaldo en GitHub: $respaldo"
  git checkout -b $respaldo
  if ($sucio) { git add -A; git commit -m "Respaldo automático de la carpeta local ($respaldo)" }
  git push origin $respaldo
  Write-Host "Respaldo subido. Avisa a Claude para que lo una a main si hace falta."
}

git checkout main
git reset --hard origin/main
Write-Host "Listo: la carpeta local ahora es igual a GitHub main ($(git rev-parse --short HEAD))."
