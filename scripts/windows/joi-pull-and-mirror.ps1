<#
.SYNOPSIS
  Joi Canonical Repository — One-command Pull and Google Drive Mirror Sync.

.DESCRIPTION
  Runs on the Windows local clone. Performs a fast-forward pull from origin/main,
  verifies the working tree is clean and HEAD matches origin/main, then invokes
  joi-sync-and-mirror.ps1 to refresh the Google Drive mirror, and finally validates
  the mirror by reading the newest joi_mirror_status_*.txt and checking that key
  mirrored files are present.

.PARAMETER Repo
  Path to the local canonical Joi repository clone.
  Default: K:\JOI\JoiPrototype_canonical

.PARAMETER Mirror
  Path to the Google Drive mirror directory.
  Default: L:\My Drive\JOI_Canonical_Docs_Mirror

.EXAMPLE
  .\joi-pull-and-mirror.ps1
  .\joi-pull-and-mirror.ps1 -Repo "D:\Projects\Joi" -Mirror "D:\Mirror"
#>

param(
    [string]$Repo = "K:\JOI\JoiPrototype_canonical",
    [string]$Mirror = "L:\My Drive\JOI_Canonical_Docs_Mirror"
)

$ErrorActionPreference = "Stop"

function Write-Pass { param([string]$msg) Write-Host "[PASS] $msg" -ForegroundColor Green }
function Write-Fail { param([string]$msg) Write-Host "[FAIL] $msg" -ForegroundColor Red; exit 1 }
function Write-Info { param([string]$msg) Write-Host "       $msg" }
function Write-Section {
    param([string]$title)
    Write-Host ""
    Write-Host "--- $title ---" -ForegroundColor Cyan
}

# ── 1. Navigate to repo ──────────────────────────────────────

Write-Section "1. Repository"

if (-not (Test-Path $Repo)) {
    Write-Fail "Repository path not found: $Repo"
}
Set-Location $Repo
Write-Info "Repo: $Repo"

# ── 2. Fetch and fast-forward pull ───────────────────────────

Write-Section "2. Pull from origin/main"

Write-Info "Fetching origin..."
git fetch origin
if ($LASTEXITCODE -ne 0) { Write-Fail "git fetch failed." }

Write-Info "Fast-forward pulling origin/main..."
git pull --ff-only origin main
if ($LASTEXITCODE -ne 0) { Write-Fail "git pull --ff-only failed. Local branch has diverged or is dirty." }
Write-Pass "Pull succeeded (fast-forward)."

# ── 3. Verify working tree clean ─────────────────────────────

Write-Section "3. Working tree state"

$status = git status --short
if ($status) {
    Write-Host $status
    Write-Fail "Working tree is not clean. Resolve before mirroring."
}
Write-Pass "Working tree is clean."

# ── 4. Verify HEAD matches origin/main ───────────────────────

Write-Section "4. HEAD vs origin/main"

$localHead  = (git rev-parse HEAD).Trim()
$remoteHead = (git rev-parse origin/main).Trim()

if ($localHead -ne $remoteHead) {
    Write-Info "Local HEAD:    $localHead"
    Write-Info "origin/main:   $remoteHead"
    Write-Fail "HEAD does not match origin/main."
}
Write-Pass "HEAD matches origin/main: $localHead"
Write-Info "Latest: $(git log --oneline -1)"

# ── 5. Invoke mirror sync ────────────────────────────────────

Write-Section "5. Invoke joi-sync-and-mirror.ps1"

$mirrorScript = Join-Path $Repo "scripts\windows\joi-sync-and-mirror.ps1"
if (-not (Test-Path $mirrorScript)) {
    Write-Fail "Mirror script not found: $mirrorScript"
}
Write-Info "Executing: $mirrorScript"
& $mirrorScript -Repo $Repo -Mirror $Mirror
if ($LASTEXITCODE -ne 0) { Write-Fail "joi-sync-and-mirror.ps1 exited with error." }
Write-Pass "Mirror sync script completed."

# ── 6. Read newest mirror status file ────────────────────────

Write-Section "6. Mirror status validation"

$metaDir = Join-Path $Mirror "Metadata"
if (-not (Test-Path $metaDir)) {
    Write-Fail "Mirror metadata directory not found: $metaDir"
}

$latestMeta = Get-ChildItem -Path $metaDir -Filter "joi_mirror_status_*.txt" -File |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1

if (-not $latestMeta) {
    Write-Fail "No joi_mirror_status_*.txt found in: $metaDir"
}
Write-Info "Latest metadata: $($latestMeta.FullName)"

$metaContent = Get-Content $latestMeta.FullName -Raw

# Verify metadata reports the same commit as current HEAD
$shortHead = $localHead.Substring(0, 7)
if ($metaContent -notmatch [regex]::Escape($shortHead)) {
    Write-Host $metaContent
    Write-Fail "Metadata does not reference current HEAD ($shortHead)."
}
Write-Pass "Metadata references current HEAD: $shortHead"

if ($metaContent -notmatch "Git status: clean") {
    Write-Host $metaContent
    Write-Fail "Metadata does not report a clean git status."
}
Write-Pass "Metadata reports git status: clean."

# ── 7. Verify key mirrored files exist ───────────────────────

Write-Section "7. Key mirrored files"

$requiredFiles = @(
    "Docs\27_Phase2_P0_Baseline_Measurement_Report.md",
    "Docs\AI_SYNC_WORKFLOW.md",
    "Root\scripts\joi-after-action-gate.sh",
    "Root\scripts\manus_push_report.sh",
    "Root\scripts\manus_session_start.sh",
    "Root\scripts\windows\joi-sync-and-mirror.ps1"
)

$requiredDirs = @(
    "Docs\Manus_Reports"
)

$missing = @()

foreach ($rel in $requiredFiles) {
    $full = Join-Path $Mirror $rel
    if (Test-Path $full -PathType Leaf) {
        Write-Info "  + $rel"
    } else {
        Write-Host "  - $rel" -ForegroundColor Red
        $missing += $rel
    }
}

foreach ($rel in $requiredDirs) {
    $full = Join-Path $Mirror $rel
    if (Test-Path $full -PathType Container) {
        Write-Info "  + $rel (dir)"
    } else {
        Write-Host "  - $rel (dir)" -ForegroundColor Red
        $missing += $rel
    }
}

if ($missing.Count -gt 0) {
    Write-Host ""
    Write-Fail "Missing mirror entries: $($missing.Count). See above."
}
Write-Pass "All required mirrored files present."

# ── 8. Safety: forbidden entries must not exist ──────────────

Write-Section "8. Forbidden entries check"

$forbidden = @(".env", "node_modules", "dist", "coverage", "artifacts", "logs")
foreach ($f in $forbidden) {
    $check = Join-Path $Mirror $f
    if (Test-Path $check) {
        Write-Fail "FORBIDDEN: $f found in mirror directory. Remove immediately."
    }
}
Write-Pass "No forbidden entries in mirror."

# ── Done ─────────────────────────────────────────────────────

Write-Host ""
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
Write-Pass "PULL AND MIRROR SYNC COMPLETE"
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
Write-Info "HEAD:            $localHead"
Write-Info "Mirror metadata: $($latestMeta.Name)"
