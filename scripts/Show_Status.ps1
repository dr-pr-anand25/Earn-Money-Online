$RepoDir = Split-Path -Parent $PSScriptRoot
$RoadmapPath = Join-Path $RepoDir "IDEAS_ROADMAP.md"
$ConfigPath = Join-Path $RepoDir "monetization_config.json"

# 1. Scan built MVP folders
$BuiltFolders = Get-ChildItem -Path $RepoDir -Directory -Filter "mvp_*" | Sort-Object Name

# 2. Parse IDEAS_ROADMAP.md for Implemented [x] vs Pending [ ] ideas
$Lines = Get-Content -Path $RoadmapPath -Encoding UTF8
$Report = @()
$Idx = 0

foreach ($Line in $Lines) {
    if ($Line -match '^\s*-\s*\[(x|X|\s)\]\s*(.+)$') {
        $Idx++
        $IsDone = ($Matches[1] -match 'x|X')
        $Title = $Matches[2].Trim()
        $Status = if ($IsDone) { "IMPLEMENTED (LIVE)" } else { "PENDING (TO BUILD)" }
        $MatchedFolder = ($BuiltFolders | Where-Object { $_.Name -match ("^mvp_{0:D2}_" -f $Idx) } | Select-Object -First 1).Name
        if (-not $MatchedFolder -and $IsDone) { $MatchedFolder = "Built (Check mvp_*)" }
        if (-not $MatchedFolder) { $MatchedFolder = "-" }

        $Report += [PSCustomObject]@{
            No          = $Idx
            Status      = $Status
            Idea_Name   = $Title
            Live_Folder = $MatchedFolder
            Revenue_USD = "$0.00 (Link LemonSqueezy API)"
        }
    }
}

# 3. Optional: Fetch real revenue per product if lemonsqueezy_api_key is in monetization_config.json
if (Test-Path $ConfigPath) {
    $Cfg = Get-Content $ConfigPath -Raw | ConvertFrom-Json
    if ($Cfg.lemonsqueezy_api_key) {
        try {
            $Headers = @{ Authorization = "Bearer $($Cfg.lemonsqueezy_api_key)"; Accept = "application/vnd.api+json" }
            $Products = (Invoke-RestMethod -Uri "https://lemonsqueezy.com" -Headers $Headers).data
            Write-Host "`n--- LIVE LEMONSQUEEZY PRODUCT REVENUE ---" -ForegroundColor Cyan
            foreach ($p in $Products) {
                $Rev = [math]::Round($p.attributes.price / 100, 2)
                Write-Host "$($p.attributes.name) | Price: `$$Rev" -ForegroundColor Green
            }
        } catch {
            Write-Host "Could not fetch LemonSqueezy API stats (check API key)." -ForegroundColor Yellow
        }
    }
}

$DoneCount = ($Report | Where-Object { $_.Status -like "IMPLEMENTED*" }).Count
$PendingCount = ($Report | Where-Object { $_.Status -like "PENDING*" }).Count

Clear-Host
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  EARN-MONEY-ONLINE: IDEA & REVENUE CONTROL PANEL" -ForegroundColor White
Write-Host "  Total Ideas: $($Report.Count) | Live: $DoneCount | Pending: $PendingCount" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan

$Report | Format-Table -AutoSize
$Report | Out-GridView -Title "Earn-Money-Online: Generated, Implemented & Pending Ideas"
