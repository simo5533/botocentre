# Script de Réorganisation de la Structure
# Crée la nouvelle structure simplifiée

Write-Host "🚀 Réorganisation de la structure du projet..." -ForegroundColor Cyan
Write-Host ""

# Créer les nouveaux dossiers
Write-Host "📁 Création des dossiers..." -ForegroundColor Yellow

# Frontend
New-Item -ItemType Directory -Path "frontend\components" -Force | Out-Null
New-Item -ItemType Directory -Path "frontend\hooks" -Force | Out-Null
New-Item -ItemType Directory -Path "frontend\context" -Force | Out-Null
New-Item -ItemType Directory -Path "frontend\styles" -Force | Out-Null
Write-Host "  ✅ frontend/ créé" -ForegroundColor Green

# Backend
New-Item -ItemType Directory -Path "backend\services" -Force | Out-Null
New-Item -ItemType Directory -Path "backend\middlewares" -Force | Out-Null
New-Item -ItemType Directory -Path "backend\utils" -Force | Out-Null
Write-Host "  ✅ backend/ créé" -ForegroundColor Green

# Database
New-Item -ItemType Directory -Path "database" -Force | Out-Null
Write-Host "  ✅ database/ créé" -ForegroundColor Green

# AI
New-Item -ItemType Directory -Path "ai\rag" -Force | Out-Null
New-Item -ItemType Directory -Path "ai\voice" -Force | Out-Null
New-Item -ItemType Directory -Path "ai\prompts" -Force | Out-Null
Write-Host "  ✅ ai/ créé" -ForegroundColor Green

Write-Host ""
Write-Host "✅ Structure créée avec succès!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 Prochaines étapes:" -ForegroundColor Cyan
Write-Host "  1. Déplacer les fichiers manuellement ou utiliser le script de migration"
Write-Host "  2. Mettre à jour les imports dans tsconfig.json"
Write-Host "  3. Tester que tout fonctionne"
Write-Host ""
Write-Host "💡 Consultez docs/REORGANISATION_STRUCTURE.md pour plus de détails"

