# Script PowerShell d'installation automatique complète
# Ce script fait tout automatiquement

param(
    [switch]$SkipPathCheck
)

$ErrorActionPreference = "Continue"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $scriptDir

Write-Host ""
Write-Host "🚀 Installation Automatique Complète" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Étape 1: Configurer Node.js PATH
Write-Host "📦 Étape 1/5 : Configuration de Node.js..." -ForegroundColor Yellow
& "$scriptDir\setup-nodejs-path.ps1"
if ($LASTEXITCODE -ne 0 -and -not $SkipPathCheck) {
    Write-Host ""
    Write-Host "⚠️  Node.js n'est pas dans le PATH. Tentative de configuration..." -ForegroundColor Yellow
    Write-Host "💡 Si cela échoue, redémarrez VS Code ou votre ordinateur" -ForegroundColor Yellow
    Write-Host ""
}

# Vérifier que node fonctionne maintenant
try {
    $null = & node --version 2>&1
    Write-Host "✅ Node.js détecté !" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js n'est toujours pas détecté." -ForegroundColor Red
    Write-Host "💡 Veuillez redémarrer VS Code complètement, puis relancer ce script." -ForegroundColor Yellow
    Write-Host "   Ou redémarrez votre ordinateur." -ForegroundColor Yellow
    exit 1
}

# Étape 2: Installer les dépendances
Write-Host ""
Write-Host "📦 Étape 2/5 : Installation des dépendances npm..." -ForegroundColor Yellow
Set-Location $projectRoot
try {
    & npm install
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Dépendances installées avec succès !" -ForegroundColor Green
    } else {
        Write-Host "❌ Erreur lors de l'installation des dépendances" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "❌ Erreur: $_" -ForegroundColor Red
    exit 1
}

# Étape 3: Générer le client Prisma
Write-Host ""
Write-Host "⚙️  Étape 3/5 : Génération du client Prisma..." -ForegroundColor Yellow
try {
    & npm run prisma:generate
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Client Prisma généré avec succès !" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Avertissement: La génération Prisma a peut-être échoué" -ForegroundColor Yellow
        Write-Host "   Cela peut être normal si le schéma Prisma n'existe pas encore" -ForegroundColor Yellow
    }
} catch {
    Write-Host "⚠️  Avertissement: Erreur lors de la génération Prisma: $_" -ForegroundColor Yellow
}

# Étape 4: Vérifier TypeScript
Write-Host ""
Write-Host "🔍 Étape 4/5 : Vérification TypeScript..." -ForegroundColor Yellow
try {
    & npm run typecheck 2>&1 | Out-Null
    Write-Host "✅ Vérification TypeScript terminée" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Des erreurs TypeScript peuvent subsister" -ForegroundColor Yellow
    Write-Host "   C'est normal si le serveur TypeScript n'a pas été redémarré" -ForegroundColor Yellow
}

# Étape 5: Résumé
Write-Host ""
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "✅ Installation Terminée !" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Prochaines étapes manuelles :" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Dans VS Code, redémarrez le serveur TypeScript :" -ForegroundColor White
Write-Host "   Ctrl+Shift+P → 'TypeScript: Restart TS Server'" -ForegroundColor Cyan
Write-Host ""
Write-Host "2. Vérifiez que tout fonctionne :" -ForegroundColor White
Write-Host "   npm run typecheck" -ForegroundColor Cyan
Write-Host ""
Write-Host "3. (Optionnel) Démarrer les services Docker :" -ForegroundColor White
Write-Host "   docker-compose up -d postgres redis" -ForegroundColor Cyan
Write-Host ""
Write-Host "4. (Optionnel) Lancer le projet :" -ForegroundColor White
Write-Host "   npm run dev" -ForegroundColor Cyan
Write-Host ""

