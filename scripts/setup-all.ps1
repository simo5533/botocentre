# Script principal - Lance setup-nodejs-path puis auto-setup

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host ""
Write-Host "🚀 Configuration Automatique Complète" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Exécuter le script d'installation automatique
& "$scriptDir\auto-setup.ps1"

