$ErrorActionPreference = "Stop"
$RepoDir = Split-Path -Parent $PSScriptRoot
$RoadmapPath = Join-Path $RepoDir "IDEAS_ROADMAP.md"

$Lines = Get-Content -Path $RoadmapPath -Encoding UTF8
$TargetIdx = -1
$IdeaTitle = ""

for ($i = 0; $i -lt $Lines.Count; $i++) {
    if ($Lines[$i] -match '^\s*-\s*\[\s\]\s*(.+)$') {
        $IdeaTitle = $Matches[1].Trim()
        $Lines[$i] = $Lines[$i] -replace '\[\s\]', '[x]'
        $TargetIdx = $i
        break
    }
}

if ($TargetIdx -lt 0) {
    Write-Host "No unchecked (- [ ]) ideas remaining in IDEAS_ROADMAP.md." -ForegroundColor Yellow
    exit 0
}

$MaxNum = (Get-ChildItem -Path $RepoDir -Directory -Filter "mvp_*" | ForEach-Object {
    if ($_.Name -match '^mvp_(\d+)') { [int]$Matches[1] }
} | Measure-Object -Maximum).Maximum
$NextNum = ([int]$MaxNum) + 1
$Slug = ($IdeaTitle.ToLower() -replace '[^a-z0-9]+', '_').Trim('_')
if ($Slug.Length -gt 35) { $Slug = $Slug.Substring(0, 35).TrimEnd('_') }

$FolderName = ("mvp_{0:D2}_{1}" -f $NextNum, $Slug)
$OutFolder = Join-Path $RepoDir $FolderName
New-Item -ItemType Directory -Path $OutFolder -Force | Out-Null

$Model = (Invoke-RestMethod -Uri "http://localhost:11434/api/tags").models[0].name
if (-not $Model) { $Model = "qwen2.5-coder:7b" }

$Prompt = @"
Build a single-file, responsive HTML5 + vanilla JS calculator/tool for: "$IdeaTitle".
Requirements:
- Clean modern CSS inside <style>
- Interactive inputs and instant calculation button
- Prominent green CTA button with id="cta-link" linking to "#"
- Fetch "../monetization_config.json" on load and set id="cta-link" href to cfg.products.mvp_02.checkout_url
- Return ONLY valid HTML starting with <!DOCTYPE html> and no markdown fences.
"@

$Body = @{ model = $Model; prompt = $Prompt; stream = $false } | ConvertTo-Json -Depth 4
Write-Host "Generating $FolderName using local model $Model..." -ForegroundColor Cyan
$Resp = Invoke-RestMethod -Uri "http://localhost:11434/api/generate" -Method Post -Body $Body -ContentType "application/json" -TimeoutSec 240
$Html = ($Resp.response -replace '^```html\s*|\s*```$', '').Trim()

$Html | Set-Content -Path (Join-Path $OutFolder "index.html") -Encoding UTF8
$Lines | Set-Content -Path $RoadmapPath -Encoding UTF8
Write-Host "Created $OutFolder\index.html successfully." -ForegroundColor Green
