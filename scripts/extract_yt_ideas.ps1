$ErrorActionPreference = "Stop"
$RepoDir = Split-Path -Parent $PSScriptRoot
$RoadmapPath = Join-Path $RepoDir "IDEAS_ROADMAP.md"
$LogPath = Join-Path $PSScriptRoot "processed_summaries.log"

$SummaryDir = @('E:\Youtube Summaries', 'E:\Downloads\Youtube_Summaries', "$env:USERPROFILE\Downloads\Youtube_Summaries") |
    Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $SummaryDir) {
    Write-Host "Youtube_Summaries folder not found; skipping extraction." -ForegroundColor Yellow
    exit 0
}

if (-not (Test-Path $LogPath)) { New-Item -ItemType File -Path $LogPath -Force | Out-Null }
$Processed = Get-Content -Path $LogPath -Encoding UTF8
$ExistingRoadmap = Get-Content -Path $RoadmapPath -Raw -Encoding UTF8

$NewFiles = Get-ChildItem -Path $SummaryDir -File | Where-Object {
    $_.Extension -in @('.md', '.txt') -and ($Processed -notcontains $_.Name)
}

if ($NewFiles.Count -eq 0) {
    Write-Host "No new YouTube summaries to process in $SummaryDir." -ForegroundColor Gray
    exit 0
}

$NewIdeas = @()
foreach ($File in $NewFiles) {
    $Content = (Get-Content -Path $File.FullName -Raw -Encoding UTF8)
    if ($Content.Length -gt 3500) { $Content = $Content.Substring(0, 3500) }

    $Prompt = @"
Read this YouTube video summary and extract AT MOST 2 concrete, buildable single-page web calculator, estimator, or micro-tool ideas that a solo developer can host on static HTML/JS.
Rules:
- Strictly reject motivational fluff, action steps ("Day 1..."), crypto/gambling, or vague advice.
- Output ONLY lines formatted exactly as: - [ ] Tool Name (e.g. - [ ] Airbnb Cleaning Fee & Profit Calculator)
- If the summary contains no buildable calculator/tool idea, output: NONE

Summary:
$Content
"@

    $Reply = ""
    try {
        $Tags = Invoke-RestMethod -Uri "http://localhost:11434/api/tags" -TimeoutSec 2
        $Model = if ($Tags.models.Count -gt 0) { ($Tags.models | Sort-Object size | Select-Object -First 1).name } else { "qwen2.5-coder:7b" }
        $Body = @{ model = $Model; prompt = $Prompt; stream = $false } | ConvertTo-Json -Depth 4
        $Reply = (Invoke-RestMethod -Uri "http://localhost:11434/api/generate" -Method Post -Body $Body -ContentType "application/json" -TimeoutSec 300).response
    } catch {
        try {
            $Body = @{ messages = @(@{ role = "user"; content = $Prompt }); temperature = 0.2 } | ConvertTo-Json -Depth 5
            $Reply = (Invoke-RestMethod -Uri "http://localhost:1234/v1/chat/completions" -Method Post -Body $Body -ContentType "application/json" -TimeoutSec 300).choices[0].message.content
        } catch {
            Write-Host "Local LLM offline; will retry $($File.Name) later." -ForegroundColor Yellow
            break
        }
    }

    $Reply -split "`r?`n" | ForEach-Object {
        $Line = $_.Trim()
        if ($Line -match '^-\s*\[\s\]\s*(.+)$') {
            $CleanTitle = $Matches[1].Trim()
            if ($CleanTitle.Length -gt 8 -and $CleanTitle -notmatch '^Day\s+\d+' -and ($ExistingRoadmap -notmatch [regex]::Escape($CleanTitle))) {
                $NewIdeas += "- [ ] $CleanTitle"
                $ExistingRoadmap += "`n$CleanTitle"
            }
        }
    }

    Add-Content -Path $LogPath -Value $File.Name -Encoding UTF8
    Write-Host "Scanned summary: $($File.Name)" -ForegroundColor Cyan
}

if ($NewIdeas.Count -gt 0) {
    Add-Content -Path $RoadmapPath -Value ($NewIdeas -join "`r`n") -Encoding UTF8
    Write-Host "Added $($NewIdeas.Count) vetted calculator idea(s) to IDEAS_ROADMAP.md!" -ForegroundColor Green
} else {
    Write-Host "Scanned $($NewFiles.Count) file(s); no new calculator ideas found." -ForegroundColor Gray
}

