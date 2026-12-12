$ErrorActionPreference = "Continue"
$RepoDir = Split-Path -Parent $PSScriptRoot
$RoadmapPath = Join-Path $RepoDir "IDEAS_ROADMAP.md"
$LogFile = Join-Path $PSScriptRoot "hunted_papers.log"

if (-not (Test-Path $LogFile)) { New-Item -ItemType File -Path $LogFile -Force | Out-Null }
$SeenPapers = Get-Content -Path $LogFile -Encoding UTF8
$ExistingRoadmap = Get-Content -Path $RoadmapPath -Raw -Encoding UTF8

$Topics = @(
    "options+pricing+volatility",
    "portfolio+risk+kelly+criterion",
    "LLM+token+cost+optimization",
    "metabolic+rate+calorie+deficit",
    "inventory+EOQ+supply+chain+cost",
    "customer+churn+survival+LTV"
)

$ChosenTopic = $Topics | Get-Random -Count 1
$ApiUrl = "http://" + "export.arxiv.org" + "/api/query?search_query=all:" + $ChosenTopic + "&sortBy=submittedDate&sortOrder=descending&max_results=5"

Write-Host "Searching arXiv API for formula-driven tools ($ChosenTopic)..." -ForegroundColor Cyan
$Feed = Invoke-RestMethod -Uri $ApiUrl -TimeoutSec 30

$Added = 0
foreach ($Entry in $Feed.feed.entry) {
    $PaperId = ($Entry.id -split '/')[-1]
    if ($SeenPapers -contains $PaperId) { continue }

    $Title = ($Entry.title -replace '\s+', ' ').Trim()
    $Abstract = ($Entry.summary -replace '\s+', ' ').Trim()

    $Prompt = "Turn this research paper into a practical 1-page HTML/JS web calculator idea if applicable. Output ONLY one line formatted as: - [ ] Calculator Name (based on paper concept). If purely theoretical, output NONE.`nTitle: $Title`nAbstract: $Abstract"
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
        } catch { Write-Host "Local LLM offline." -ForegroundColor Yellow; return }
    }

    $Reply -split "`r?`n" | ForEach-Object {
        $Line = $_.Trim()
        if ($Line -match '^-\s*\[\s\]\s*(.+)$') {
            $Idea = $Matches[1].Trim()
            if ($Idea.Length -gt 8 -and ($ExistingRoadmap -notmatch [regex]::Escape($Idea))) {
                Add-Content -Path $RoadmapPath -Value "- [ ] $Idea" -Encoding UTF8
                $ExistingRoadmap += "`n$Idea"
                Write-Host "  Queued research-backed tool: $Idea" -ForegroundColor Green
                $Added++
            }
        }
    }

    Add-Content -Path $LogFile -Value $PaperId -Encoding UTF8
    if ($Added -ge 1) { break }
}


