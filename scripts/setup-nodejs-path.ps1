# Script PowerShell pour ajouter Node.js au PATH (session actuelle)
# Note: Pour modifier le PATH de manière permanente, un redémarrage est généralement nécessaire

Write-Host "🔍 Recherche de Node.js..." -ForegroundColor Cyan

# Chemins communs où Node.js peut être installé
$possiblePaths = @(
    "$env:ProgramFiles\nodejs",
    "${env:ProgramFiles(x86)}\nodejs",
    "$env:LOCALAPPDATA\Programs\nodejs",
    "$env:APPDATA\npm"
)

$nodejsPath = $null

# Chercher node.exe
foreach ($path in $possiblePaths) {
    if (Test-Path "$path\node.exe") {
        $nodejsPath = $path
        Write-Host "✅ Node.js trouvé à : $nodejsPath" -ForegroundColor Green
        break
    }
}

if (-not $nodejsPath) {
    Write-Host "❌ Node.js non trouvé dans les emplacements standards." -ForegroundColor Red
    Write-Host "💡 Assurez-vous que Node.js est installé." -ForegroundColor Yellow
    exit 1
}

# Ajouter au PATH de la session actuelle
if ($env:PATH -notlike "*$nodejsPath*") {
    Write-Host "➕ Ajout de Node.js au PATH de la session actuelle..." -ForegroundColor Yellow
    $env:PATH = "$nodejsPath;$env:PATH"
    Write-Host "✅ Node.js ajouté au PATH (session actuelle uniquement)" -ForegroundColor Green
} else {
    Write-Host "✅ Node.js est déjà dans le PATH" -ForegroundColor Green
}

# Vérifier que node fonctionne
try {
    $nodeVersion = & node --version 2>&1
    $npmVersion = & npm --version 2>&1
    
    Write-Host ""
    Write-Host "✅ Node.js fonctionne !" -ForegroundColor Green
    Write-Host "   Node version: $nodeVersion" -ForegroundColor Cyan
    Write-Host "   npm version: $npmVersion" -ForegroundColor Cyan
    Write-Host ""
    
    return $true
} catch {
    Write-Host "❌ Erreur: Node.js est dans le PATH mais ne fonctionne pas" -ForegroundColor Red
    Write-Host "💡 Essayez de redémarrer VS Code ou votre ordinateur" -ForegroundColor Yellow
    return $false
}

