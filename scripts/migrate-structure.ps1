# Script de Migration - Réorganisation Complète
# Déplace les fichiers vers la nouvelle structure

Write-Host "🚀 Migration de la structure du projet..." -ForegroundColor Cyan
Write-Host ""

$ErrorActionPreference = "Stop"

try {
    # 1. Frontend - Components
    Write-Host "📦 Migration frontend/components..." -ForegroundColor Yellow
    if (Test-Path "components") {
        Move-Item -Path "components" -Destination "frontend\components" -Force
        Write-Host "  ✅ components/ → frontend/components/" -ForegroundColor Green
    }

    # 2. Frontend - Hooks
    Write-Host "📦 Migration frontend/hooks..." -ForegroundColor Yellow
    if (Test-Path "hooks") {
        Move-Item -Path "hooks" -Destination "frontend\hooks" -Force
        Write-Host "  ✅ hooks/ → frontend/hooks/" -ForegroundColor Green
    }

    # 3. Frontend - Context
    Write-Host "📦 Migration frontend/context..." -ForegroundColor Yellow
    if (Test-Path "context") {
        Move-Item -Path "context" -Destination "frontend\context" -Force
        Write-Host "  ✅ context/ → frontend/context/" -ForegroundColor Green
    }

    # 4. Frontend - Styles
    Write-Host "📦 Migration frontend/styles..." -ForegroundColor Yellow
    if (Test-Path "styles") {
        Move-Item -Path "styles" -Destination "frontend\styles" -Force
        Write-Host "  ✅ styles/ → frontend/styles/" -ForegroundColor Green
    }

    # 5. Database - Prisma
    Write-Host "📦 Migration database/prisma..." -ForegroundColor Yellow
    if (Test-Path "prisma") {
        Move-Item -Path "prisma" -Destination "database\prisma" -Force
        Write-Host "  ✅ prisma/ → database/prisma/" -ForegroundColor Green
    }

    # 6. Database - db.ts
    Write-Host "📦 Migration database/db.ts..." -ForegroundColor Yellow
    if (Test-Path "lib\db.ts") {
        Copy-Item -Path "lib\db.ts" -Destination "database\db.ts" -Force
        Write-Host "  ✅ lib/db.ts → database/db.ts (copie)" -ForegroundColor Green
    }

    # 7. Backend - Services (créer le dossier et déplacer les fichiers services)
    Write-Host "📦 Migration backend/services..." -ForegroundColor Yellow
    $serviceFiles = @(
        "lib\admin\*.ts",
        "lib\services\*.ts"
    )
    foreach ($pattern in $serviceFiles) {
        if (Test-Path $pattern) {
            Get-ChildItem -Path $pattern | ForEach-Object {
                Copy-Item -Path $_.FullName -Destination "backend\services\" -Force
            }
        }
    }
    Write-Host "  ✅ Services copiés vers backend/services/" -ForegroundColor Green

    # 8. Backend - Utils
    Write-Host "📦 Migration backend/utils..." -ForegroundColor Yellow
    $utilsFiles = @(
        "lib\api-response.ts",
        "lib\errors.ts",
        "lib\validations.ts",
        "lib\utils.ts",
        "lib\sanitize.ts",
        "lib\api\*.ts"
    )
    foreach ($file in $utilsFiles) {
        if (Test-Path $file) {
            if ($file -like "*.ts") {
                Copy-Item -Path $file -Destination "backend\utils\" -Force
            } else {
                Get-ChildItem -Path $file | ForEach-Object {
                    Copy-Item -Path $_.FullName -Destination "backend\utils\" -Force
                }
            }
        }
    }
    Write-Host "  ✅ Utils copiés vers backend/utils/" -ForegroundColor Green

    # 9. AI - RAG
    Write-Host "📦 Migration ai/rag..." -ForegroundColor Yellow
    if (Test-Path "lib\rag") {
        Move-Item -Path "lib\rag" -Destination "ai\rag" -Force
        Write-Host "  ✅ lib/rag/ → ai/rag/" -ForegroundColor Green
    }

    # 10. AI - Voice
    Write-Host "📦 Migration ai/voice..." -ForegroundColor Yellow
    if (Test-Path "lib\voice") {
        Move-Item -Path "lib\voice" -Destination "ai\voice" -Force
        Write-Host "  ✅ lib/voice/ → ai/voice/" -ForegroundColor Green
    }

    # 11. AI - OpenAI
    Write-Host "📦 Migration ai/openai.ts..." -ForegroundColor Yellow
    if (Test-Path "lib\openai.ts") {
        Copy-Item -Path "lib\openai.ts" -Destination "ai\openai.ts" -Force
        Write-Host "  ✅ lib/openai.ts → ai/openai.ts (copie)" -ForegroundColor Green
    }

    # 12. AI - Assistant files
    Write-Host "📦 Migration ai/assistant..." -ForegroundColor Yellow
    New-Item -ItemType Directory -Path "ai\assistant" -Force | Out-Null
    $aiFiles = @(
        "lib\ai-assistant-enhanced.ts",
        "lib\ai-assistant.ts",
        "lib\ai-tools.ts",
        "lib\conversation-memory.ts"
    )
    foreach ($file in $aiFiles) {
        if (Test-Path $file) {
            Copy-Item -Path $file -Destination "ai\assistant\" -Force
        }
    }
    Write-Host "  ✅ Fichiers assistant copiés vers ai/assistant/" -ForegroundColor Green

    Write-Host ""
    Write-Host "✅ Migration terminée avec succès!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📝 Prochaines étapes:" -ForegroundColor Cyan
    Write-Host "  1. Mettre à jour tsconfig.json avec les nouveaux alias"
    Write-Host "  2. Mettre à jour les imports dans les fichiers"
    Write-Host "  3. Tester que tout fonctionne"
    Write-Host ""
    Write-Host "⚠️  Note: Les fichiers dans lib/ sont copiés, pas déplacés"
    Write-Host "    pour éviter de casser les imports existants pendant la transition"

} catch {
    Write-Host ""
    Write-Host "❌ Erreur lors de la migration: $_" -ForegroundColor Red
    exit 1
}

