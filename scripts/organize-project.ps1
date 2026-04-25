# Script pour organiser la structure du projet
# Deplace les fichiers obsoletes vers docs/archive/

$root = Get-Location

# Fichiers ADMIN -> docs/archive/admin/
$adminFiles = @(
    "ADMIN_*.md",
    "TEST_ADMIN_*.md",
    "TROUBLESHOOTING_ADMIN.md",
    "QUICK_FIX_ADMIN.md",
    "DIAGNOSE_ADMIN_LOGIN.md",
    "TEST_COOKIE_FLOW.md"
)

# Fichiers CHAT -> docs/archive/chat/
$chatFiles = @(
    "CHAT_PRO_*.md",
    "RAPPORT_OPTIMISATION_CHAT*.md",
    "RESUME_OPTIMISATION_CHAT*.md",
    "GUIDE_TEST_CHAT*.md",
    "RAPPORT_TEST_CHAT*.md",
    "VALIDATION_FINALE_CHAT*.md",
    "VERIFICATION_FINALE_CHAT*.md",
    "TESTS_CHAT*.md"
)

# Fichiers DASHBOARD -> docs/archive/dashboard/
$dashboardFiles = @(
    "DASHBOARD_V2_*.md"
)

# Fichiers PHASE -> docs/archive/phases/
$phaseFiles = @(
    "PHASE_*.md",
    "PHASE1_*.md"
)

# Fichiers FIX -> docs/archive/fixes/
$fixFiles = @(
    "FIX_*.md",
    "*_FIX*.md",
    "QUICK_FIX*.md",
    "PATCH_*.md",
    "LOGIN_FIX*.md",
    "INSTALL_AND_FIX.md",
    "README_FIXES.md"
)

# Fichiers RAPPORT -> docs/archive/reports/
$reportFiles = @(
    "RAPPORT_*.md",
    "RESUME_*.md",
    "SYNTHESE_*.md",
    "ANALYSE_*.md",
    "AUDIT.md",
    "PROGRESS_SUMMARY.md",
    "STATUS_FINAL.md",
    "STATUT_FINAL_*.md",
    "VERIFICATION_*.md",
    "VALIDATION_*.md",
    "INDEX_RAPPORTS.md"
)

# Fichiers GUIDE -> docs/archive/guides/
$guideFiles = @(
    "GUIDE_*.md",
    "QUICK_START*.md",
    "QUICK_CONFIG*.md",
    "SETUP_*.md",
    "CONFIGURATION_*.md",
    "DEMARRAGE_*.md",
    "INSTALL_*.md",
    "NODEJS_*.md",
    "INSTRUCTIONS_*.md",
    "PLAN_*.md",
    "ROBOT_3D_*.md"
)

# Fichiers MISC -> docs/archive/misc/
$miscFiles = @(
    "ACTION_REQUIRED.md",
    "DO_THIS_NOW.md",
    "RUN_AUTO_SETUP.md",
    "START_HERE.md",
    "FINAL_*.md",
    "PROJET_*.md",
    "SOLUTION_*.md",
    "OPTIMISATIONS_*.md",
    "LISTE_*.md",
    "CORRECTION_*.md",
    "DIAGNOSTIC_*.md",
    "PREMIUM_*.md",
    "CONTRIBUTING.md"
)

Write-Host "Organisation de la structure du projet..." -ForegroundColor Cyan

# Fonction pour deplacer les fichiers
function Move-Files {
    param(
        [string[]]$Patterns,
        [string]$Destination
    )
    
    foreach ($pattern in $Patterns) {
        $files = Get-ChildItem -Path $root -Filter $pattern -File -ErrorAction SilentlyContinue
        foreach ($file in $files) {
            $destPath = Join-Path (Join-Path $root "docs\archive\$Destination") $file.Name
            if (Test-Path $file.FullName) {
                Move-Item -Path $file.FullName -Destination $destPath -Force -ErrorAction SilentlyContinue
                Write-Host "  Deplace: $($file.Name) -> archive/$Destination/" -ForegroundColor Green
            }
        }
    }
}

# Deplacer les fichiers
Move-Files -Patterns $adminFiles -Destination "admin"
Move-Files -Patterns $chatFiles -Destination "chat"
Move-Files -Patterns $dashboardFiles -Destination "dashboard"
Move-Files -Patterns $phaseFiles -Destination "phases"
Move-Files -Patterns $fixFiles -Destination "fixes"
Move-Files -Patterns $reportFiles -Destination "reports"
Move-Files -Patterns $guideFiles -Destination "guides"
Move-Files -Patterns $miscFiles -Destination "misc"

Write-Host ""
Write-Host "Organisation terminee!" -ForegroundColor Green
Write-Host "Fichiers deplaces vers docs/archive/" -ForegroundColor Cyan

