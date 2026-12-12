$ErrorActionPreference = "Continue"
$RepoDir = Split-Path -Parent $PSScriptRoot
$LogFile = Join-Path $PSScriptRoot "hunted_videos.log"
$TempDir = Join-Path $env:TEMP "yt_hunter_subs"

$SummaryDir = @('E:\Youtube Summaries', 'E:\Downloads\Youtube_Summaries', "$env:USERPROFILE\Downloads\Youtube_Summaries") |
    Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $SummaryDir) { $SummaryDir = "E:\Youtube Summaries"; New-Item -ItemType Directory -Path $SummaryDir -Force | Out-Null }

New-Item -ItemType Directory -Path $TempDir -Force | Out-Null
if (-not (Test-Path $LogFile)) { New-Item -ItemType File -Path $LogFile -Force | Out-Null }
$SeenIds = Get-Content -Path $LogFile -Encoding UTF8

$Queries = @(
    "programmatic SEO micro tools case study",
    "free calculator website making money SEO",
    "micro SaaS ideas built in a weekend solo founder",
    "AI wrapper micro tools that actually make money",
    "profitable Chrome extension ideas solo developer",
    "digital products to sell on LemonSqueezy 2026",
    "AI automation agency niches with highest ROI",
    "freelancer and agency pricing calculators tools"
)

foreach ($Q in ($Queries | Get-Random -Count 2)) {
    Write-Host "Searching YouTube for: '$Q'..." -ForegroundColor Cyan
    $RawList = yt-dlp "ytsearch5:$Q" --skip-download --print "%(id)s|%(view_count)s|%(title)s" --no-warnings 2>$null

    foreach ($Entry in $RawList) {
        $Parts = $Entry -split '\|', 3
        if ($Parts.Count -lt 3) { continue }
        $VidId = $Parts[0].Trim()
        $Views = [int64]($Parts[1] -replace '[^\d]', '')
        $Title = $Parts[2].Trim()

        if ($SeenIds -contains $VidId -or $Views -gt 150000 -or $Views -lt 200) { continue }

        $VidUrl = "https://" + "youtu.be/" + $VidId
        Write-Host "  Fetching transcript: $Title ($VidId)" -ForegroundColor Gray
        Remove-Item "$TempDir\*" -Force -ErrorAction SilentlyContinue

        yt-dlp $VidUrl --skip-download --write-auto-sub --write-sub --sub-lang "en.*" --sub-format vtt -o "$TempDir\%(id)s.%(ext)s" --no-warnings 2>$null
        $VttFile = Get-ChildItem -Path $TempDir -Filter "$VidId*.vtt" | Select-Object -First 1
        if (-not $VttFile) { Add-Content -Path $LogFile -Value $VidId; continue }

        $CleanText = (Get-Content -Path $VttFile.FullName -Encoding UTF8 | Where-Object {
            $_ -notmatch '^(WEBVTT|Kind:|Language:|\d{2}:\d{2}|<c>)' -and $_.Trim() -ne ''
        } | ForEach-Object { $_ -replace '<[^>]+>', '' } | Select-Object -Unique) -join ' '

        if ($CleanText.Length -gt 4500) { $CleanText = $CleanText.Substring(0, 4500) }
        if ($CleanText.Length -lt 300) { Add-Content -Path $LogFile -Value $VidId; continue }

        $Prompt = "Summarize this YouTube transcript focusing strictly on buildable calculator, Chrome extension, or micro-tool ideas, target niche, and exact formulas.`nTitle: $Title`nURL: $VidUrl`nTranscript: $CleanText"
        $Summary = ""
        try {
            $Tags = Invoke-RestMethod -Uri "http://localhost:11434/api/tags" -TimeoutSec 2
            $Model = if ($Tags.models.Count -gt 0) { ($Tags.models | Sort-Object size | Select-Object -First 1).name } else { "qwen2.5-coder:7b" }
            $Body = @{ model = $Model; prompt = $Prompt; stream = $false } | ConvertTo-Json -Depth 4
            $Summary = (Invoke-RestMethod -Uri "http://localhost:11434/api/generate" -Method Post -Body $Body -ContentType "application/json" -TimeoutSec 300).response
        } catch {
            try {
                $Body = @{ messages = @(@{ role = "user"; content = $Prompt }); temperature = 0.3 } | ConvertTo-Json -Depth 5
                $Summary = (Invoke-RestMethod -Uri "http://localhost:1234/v1/chat/completions" -Method Post -Body $Body -ContentType "application/json" -TimeoutSec 300).choices[0].message.content
            } catch { Write-Host "Local LLM offline." -ForegroundColor Yellow; return }
        }

        if ($Summary.Length -gt 100) {
            $SafeName = ($Title -replace '[^a-zA-Z0-9]+', '_').Trim('_')
            if ($SafeName.Length -gt 50) { $SafeName = $SafeName.Substring(0, 50) }
            $OutFile = Join-Path $SummaryDir "$($SafeName)_$VidId.md"
            "# $Title`r`n- Source: $VidUrl`r`n`r`n$Summary" | Set-Content -Path $OutFile -Encoding UTF8
            Write-Host "  Saved summary -> $OutFile" -ForegroundColor Green
        }
        Add-Content -Path $LogFile -Value $VidId
        $SeenIds += $VidId
        break
    }
}

