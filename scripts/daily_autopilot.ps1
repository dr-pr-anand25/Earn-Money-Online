$ErrorActionPreference = "Continue"
$RepoDir = Split-Path -Parent $PSScriptRoot
Set-Location $RepoDir

# 1. Sync YouTube summaries via existing auto_maintain.py if present
$PyScript = Join-Path $PSScriptRoot "auto_maintain.py"
if (Test-Path $PyScript) { python $PyScript }

# 2. Ensure Ollama is running, then build 1 new MVP from IDEAS_ROADMAP.md
$OllamaUp = $false
try { Invoke-RestMethod -Uri "http://localhost:11434/api/tags" -TimeoutSec 2 | Out-Null; $OllamaUp = $true } catch {}
if (-not $OllamaUp -and (Get-Command ollama -ErrorAction SilentlyContinue)) {
    Start-Process -FilePath "ollama" -ArgumentList "serve" -WindowStyle Hidden
    Start-Sleep -Seconds 4
}
& (Join-Path $PSScriptRoot "ai_mvp_builder.ps1")

# 3. Rebuild sitemap.xml with all mvp_* folders
$BaseUrl = "https://dr-pr-anand25.github.io/Earn-Money-Online"
$Today = (Get-Date).ToUniversalTime().ToString("yyyy-MM-dd")
$Urls = @("$BaseUrl/")
Get-ChildItem -Path $RepoDir -Directory -Filter "mvp_*" | Sort-Object Name | ForEach-Object {
    $Urls += "$BaseUrl/$($_.Name)/"
}
$XmlLines = @('<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://sitemaps.org">')
foreach ($u in $Urls) { $XmlLines += "  <url><loc>$u</loc><lastmod>$Today</lastmod></url>" }
$XmlLines += '</urlset>'
$XmlLines | Set-Content -Path (Join-Path $RepoDir "sitemap.xml") -Encoding UTF8

& (Join-Path $PSScriptRoot "sync_hub.ps1")

# 4. Commit and push to main
git add .
git commit -m "Daily Autopilot: Sync roadmap, new MVP, and SEO sitemap ($Today)"
git push origin main

