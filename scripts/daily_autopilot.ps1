$ErrorActionPreference = "Continue"
$RepoDir = Split-Path -Parent $PSScriptRoot
Set-Location $RepoDir

# 1. Start Ollama silently if not already listening
$OllamaUp = $false
try { Invoke-RestMethod -Uri "http://localhost:11434/api/tags" -TimeoutSec 2 | Out-Null; $OllamaUp = $true } catch {}
if (-not $OllamaUp -and (Get-Command ollama -ErrorAction SilentlyContinue)) {
    Start-Process -FilePath "ollama" -ArgumentList "serve" -WindowStyle Hidden
    Start-Sleep -Seconds 5
}

# 2. Hunt new YouTube videos & arXiv papers -> extract vetted calculator ideas
& (Join-Path $PSScriptRoot "auto_yt_hunter.ps1")
& (Join-Path $PSScriptRoot "auto_paper_hunter.ps1")
& (Join-Path $PSScriptRoot "extract_yt_ideas.ps1")

# 3. Build 1 new MVP from IDEAS_ROADMAP.md, update index.html & sitemap.xml
& (Join-Path $PSScriptRoot "ai_mvp_builder.ps1")
& (Join-Path $PSScriptRoot "sync_hub.ps1")

$BaseUrl = "https://github.io"
$Today = (Get-Date).ToUniversalTime().ToString("yyyy-MM-dd")
$Urls = @("$BaseUrl/")
Get-ChildItem -Path $RepoDir -Directory -Filter "mvp_*" | Sort-Object Name | ForEach-Object { $Urls += "$BaseUrl/$($_.Name)/" }
$XmlLines = @('<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://sitemaps.org">')
foreach ($u in $Urls) { $XmlLines += "  <url><loc>$u</loc><lastmod>$Today</lastmod></url>" }
$XmlLines += '</urlset>'
$XmlLines | Set-Content -Path (Join-Path $RepoDir "sitemap.xml") -Encoding UTF8

# 4. Commit and push all updates to GitHub Pages
git add .
git commit -m "Daily Autopilot: Hunt ideas, build MVP, and sync hub ($Today)"
git push origin main

