#Requires -Version 7
<#
.SYNOPSIS
  Builds the Vue app with the target environment's API URLs and deploys it to an Azure Static Web App.

.EXAMPLE
  .\tools\deploy.ps1 -ResourceGroup rg-sir-prod -SwaName swa-sir-prod `
      -ApiUrl https://app-sirservice-prod.azurewebsites.net `
      -ParcelUrl https://app-municodelocator-prod.azurewebsites.net -Tag v1.0.0.1

.NOTES
  The URLs are passed in, not read from .env.production, so a build can't silently point at the
  wrong environment (Vite gives environment variables priority over .env files).
  Needs: Azure CLI signed in, Node/npm. The deployment token is fetched with az, never stored.
#>
param(
    [Parameter(Mandatory)] [string] $ResourceGroup,
    [Parameter(Mandatory)] [string] $SwaName,
    [Parameter(Mandatory)] [string] $ApiUrl,       # SirService
    [Parameter(Mandatory)] [string] $ParcelUrl,    # MunicodeLocator
    [string] $CoverageText,                        # optional: overrides VITE_COVERAGE_TEXT
    [string] $Tag,
    [switch] $SkipGitChecks
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root
function Step($m) { Write-Host "`n== $m" -ForegroundColor Cyan }

if (-not $SkipGitChecks) {
    Step 'Checking git'
    git fetch origin --quiet
    if ((git rev-parse --abbrev-ref HEAD) -ne 'main') { throw 'Not on main. Run: git checkout main; git pull' }
    if (git status --porcelain) { throw 'Uncommitted changes. Commit or stash them first.' }
    if ((git rev-parse HEAD) -ne (git rev-parse origin/main)) { throw 'Local main differs from origin/main. Run: git pull' }
}

Step 'Checking Azure'
if (-not (az account show --query name -o tsv 2>$null)) { throw 'Not signed in. Run: az login' }
$token = az staticwebapp secrets list -g $ResourceGroup -n $SwaName --query properties.apiKey -o tsv
if (-not $token) { throw "Static Web App '$SwaName' not found, or no access to its deployment token." }
$siteHost = az staticwebapp show -g $ResourceGroup -n $SwaName --query defaultHostname -o tsv

Step 'Building'
$env:VITE_API_BASE_URL = $ApiUrl.TrimEnd('/')
$env:VITE_PARCEL_URL   = $ParcelUrl.TrimEnd('/')
if ($CoverageText) { $env:VITE_COVERAGE_TEXT = $CoverageText }
# Version shown on the login page and footer: the release tag, else the commit
$env:VITE_APP_VERSION = if ($Tag) { $Tag } else { git rev-parse --short HEAD }
Write-Host "Version: $env:VITE_APP_VERSION"
Write-Host "API:    $env:VITE_API_BASE_URL"
Write-Host "Parcel: $env:VITE_PARCEL_URL"
npm ci
# vite build defaults to mode 'production'. Don't pass '-- --mode production':
# PowerShell drops the '--' and Vite then reads 'production' as the project folder.
npm run build
if ($LASTEXITCODE) { throw 'Build failed.' }
if (-not (Test-Path dist/staticwebapp.config.json)) { throw 'dist/staticwebapp.config.json missing (public/ should hold it).' }

Step "Deploying to $SwaName"
npx --yes @azure/static-web-apps-cli deploy ./dist --env production --deployment-token $token
if ($LASTEXITCODE) { throw 'SWA deploy failed.' }

Step 'Health check'
$r = Invoke-WebRequest "https://$siteHost/login" -SkipHttpErrorCheck -TimeoutSec 30
if ($r.StatusCode -ne 200) { throw "https://$siteHost/login answered $($r.StatusCode) (expected 200 via the SPA fallback)." }
Write-Host 'HTTP 200 on /login — SPA fallback works'

if ($Tag -and -not $SkipGitChecks) {
    Step "Tagging $Tag"
    if (git tag --list $Tag) { Write-Host "Tag $Tag exists already — not moved." }
    else { git tag -a $Tag -m "Deployed to $SwaName"; git push origin $Tag }
}
Write-Host "`nDone: https://$siteHost" -ForegroundColor Green
