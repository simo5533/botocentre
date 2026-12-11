# Démarre PostgreSQL local (dossier .local-pg) s'il n'est pas déjà lancé.
$root = Split-Path -Parent $PSScriptRoot
$bin = Join-Path $root ".local-pg\pgsql\bin"
$data = Join-Path $root ".local-pg\data"
$log = Join-Path $root ".local-pg\postgres.log"
$pgCtl = Join-Path $bin "pg_ctl.exe"

if (-not (Test-Path $pgCtl)) {
  Write-Error "PostgreSQL local introuvable dans .local-pg. Relancez la mise en place."
  exit 1
}

$env:PATH = "$bin;$env:PATH"
& $pgCtl -D $data -l $log -o "-p 5432" start
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host "PostgreSQL local prêt sur 127.0.0.1:5432 (base student_portal)."
