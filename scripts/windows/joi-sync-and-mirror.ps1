<#
.SYNOPSIS
  Joi Canonical Repository — Windows Local Sync and Google Drive Mirror Update.

.DESCRIPTION
  Pulls latest from GitHub, verifies clean state, and mirrors Docs, root governance
  files, Cursor rules, and provider source/tests to Google Drive.

.PARAMETER Repo
  Path to the local canonical Joi repository clone.
  Default: K:\JOI\JoiPrototype_canonical

.PARAMETER Mirror
  Path to the Google Drive mirror directory.
  Default: L:\My Drive\JOI_Canonical_Docs_Mirror

.PARAMETER ExpectedCommit
  Optional. If provided, verifies the latest commit message contains this string.

.EXAMPLE
  .\joi-sync-and-mirror.ps1
  .\joi-sync-and-mirror.ps1 -ExpectedCommit "feat(providers): add OpenRouter"
  .\joi-sync-and-mirror.ps1 -Repo "D:\Projects\Joi" -Mirror "D:\Mirror"
#>

param(
    [string]$Repo = "K:\JOI\JoiPrototype_canonical",
    [string]$Mirror = "L:\My Drive\JOI_Canonical_Docs_Mirror",
    [string]$ExpectedCommit = ""
)

$ErrorActionPreference = "Stop"

function Write-Pass { param([string]$msg) Write-Host "[PASS] $msg" -ForegroundColor Green }
function Write-Fail { param([string]$msg) Write-Host "[FAIL] $msg" -ForegroundColor Red; exit 1 }
function Write-Info { param([string]$msg) Write-Host "       $msg" }

# ── 1. Navigate to repo ──────────────────────────────────────

if (-not (Test-Path $Repo)) {
    Write-Fail "Repository path not found: $Repo"
}
Set-Location $Repo
Write-Info "Repo: $Repo"

# ── 2. Pull latest ───────────────────────────────────────────

Write-Info "Pulling latest from origin main..."
git pull --ff-only origin main
if ($LASTEXITCODE -ne 0) { Write-Fail "git pull failed." }
Write-Pass "Pull succeeded."

# ── 3. Show latest commits ───────────────────────────────────

Write-Info "Latest commits:"
git log --oneline --decorate -5

# ── 4. Verify clean working tree ─────────────────────────────

$status = git status --short
if ($status) {
    Write-Host $status
    Write-Fail "Working tree is not clean. Resolve before mirroring."
}
Write-Pass "Working tree is clean."

# ── 5. Verify expected commit (optional) ─────────────────────

if ($ExpectedCommit -ne "") {
    $latest = git log --oneline -1
    if ($latest -notmatch [regex]::Escape($ExpectedCommit)) {
        Write-Fail "Expected commit containing '$ExpectedCommit' but got: $latest"
    }
    Write-Pass "Expected commit verified: $latest"
}

# ── 6. Create mirror directories ─────────────────────────────

$mirrorDirs = @(
    "$Mirror\Docs",
    "$Mirror\Root",
    "$Mirror\Root\.cursor\rules",
    "$Mirror\Root\scripts",
    "$Mirror\Root\scripts\windows",
    "$Mirror\Source\src\providers",
    "$Mirror\Source\tests\providers",
    "$Mirror\Metadata"
)

foreach ($dir in $mirrorDirs) {
    if (-not (Test-Path $dir)) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
    }
}
Write-Pass "Mirror directories ready."

# ── 7. Copy files ────────────────────────────────────────────

# Docs
$docsCount = 0
Get-ChildItem -Path "$Repo\Docs\*" -File | ForEach-Object {
    Copy-Item $_.FullName -Destination "$Mirror\Docs\" -Force
    $docsCount++
}
Get-ChildItem -Path "$Repo\Docs\*" -Directory | ForEach-Object {
    Copy-Item $_.FullName -Destination "$Mirror\Docs\" -Recurse -Force
}
Write-Info "Docs files copied: $docsCount"

# Root governance files
$rootFiles = @("README.md", "CHANGELOG.md", "DECISION_LOG.md", "package.json", ".env.example", ".gitattributes", ".editorconfig")
$rootCopied = 0
foreach ($f in $rootFiles) {
    $src = Join-Path $Repo $f
    if (Test-Path $src) {
        Copy-Item $src -Destination "$Mirror\Root\" -Force
        $rootCopied++
    }
}
Write-Info "Root files copied: $rootCopied"

# Cursor rules
$cursorRules = Get-ChildItem -Path "$Repo\.cursor\rules\*.mdc" -ErrorAction SilentlyContinue
$rulesCopied = 0
foreach ($rule in $cursorRules) {
    Copy-Item $rule.FullName -Destination "$Mirror\Root\.cursor\rules\" -Force
    $rulesCopied++
}
Write-Info "Cursor rules copied: $rulesCopied"

# Workflow scripts (governance, mirror, Manus sync)
$scriptWhitelist = @(
    "joi-after-action-gate.sh",
    "manus_push_report.sh",
    "manus_session_start.sh",
    "preflight.sh",
    "deploy-local.sh",
    "run-demo.sh",
    "run-pilot.sh"
)
$scriptsCopied = 0
foreach ($name in $scriptWhitelist) {
    $src = Join-Path $Repo "scripts\$name"
    if (Test-Path $src) {
        Copy-Item $src -Destination "$Mirror\Root\scripts\" -Force
        $scriptsCopied++
    }
}
# Windows mirror script (copy this script itself so recipients can see the source)
$winScripts = Get-ChildItem -Path "$Repo\scripts\windows\*.ps1" -ErrorAction SilentlyContinue
foreach ($f in $winScripts) {
    Copy-Item $f.FullName -Destination "$Mirror\Root\scripts\windows\" -Force
    $scriptsCopied++
}
Write-Info "Scripts copied: $scriptsCopied"

# Provider source
$providerSrc = Get-ChildItem -Path "$Repo\src\providers\*.ts" -ErrorAction SilentlyContinue
$srcCopied = 0
foreach ($f in $providerSrc) {
    Copy-Item $f.FullName -Destination "$Mirror\Source\src\providers\" -Force
    $srcCopied++
}
Write-Info "Provider source files copied: $srcCopied"

# Provider tests
$providerTests = Get-ChildItem -Path "$Repo\tests\providers\*.ts" -ErrorAction SilentlyContinue
$testsCopied = 0
foreach ($f in $providerTests) {
    Copy-Item $f.FullName -Destination "$Mirror\Source\tests\providers\" -Force
    $testsCopied++
}
Write-Info "Provider test files copied: $testsCopied"

Write-Pass "All files mirrored."

# ── 8. Safety: never copy these ──────────────────────────────

$forbidden = @(".env", "node_modules", "dist", "coverage", "artifacts", "logs")
foreach ($f in $forbidden) {
    $check = Join-Path $Mirror $f
    if (Test-Path $check) {
        Write-Fail "FORBIDDEN: $f found in mirror directory! Remove it immediately."
    }
}
Write-Pass "No forbidden files in mirror."

# ── 9. Generate metadata ─────────────────────────────────────

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$metaFile = "$Mirror\Metadata\joi_mirror_status_$timestamp.txt"
$latestCommit = git log --oneline -1

$metaContent = @"
# Joi Mirror Status
Generated at: $(Get-Date -Format "o")
Local repo path: $Repo
Mirror path: $Mirror
Latest commit: $latestCommit
Git status: clean
Docs count: $docsCount
Root files copied: $rootCopied
Cursor rules copied: $rulesCopied
Scripts copied: $scriptsCopied
Provider source files copied: $srcCopied
Provider test files copied: $testsCopied
Safety confirmation: No .env, node_modules, dist, coverage, artifacts, or logs in mirror.
"@

Set-Content -Path $metaFile -Value $metaContent -Encoding UTF8
Write-Pass "Metadata written to: $metaFile"

# ── Done ─────────────────────────────────────────────────────

Write-Host ""
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
Write-Pass "MIRROR SYNC COMPLETE"
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
