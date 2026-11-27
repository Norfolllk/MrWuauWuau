# Respaldo de la base de datos (PowerShell).
# Uso: ./scripts/security/backup-db.ps1 -OutDir backups
param(
  [string]$OutDir = "backups"
)
$ErrorActionPreference = "Stop"
if (-not $env:DB_HOST) { Write-Error "DB_HOST no definido. Configura .env o variables de entorno." }
New-Item -ItemType Directory -Path $OutDir -Force | Out-Null
$archivo = Join-Path $OutDir ("golosinas-" + (Get-Date -Format "yyyyMMdd-HHmmss") + ".sql")
$env:PGPASSWORD = $env:DB_PASSWORD
& pg_dump -h $env:DB_HOST -p ($env:DB_PORT ?? "5432") -U ($env:DB_USER ?? "golosinas") -d ($env:DB_NAME ?? "golosinas") -F p -f $archivo
Write-Output "Respaldo creado: $archivo"
