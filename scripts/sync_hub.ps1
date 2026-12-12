$RepoDir = Split-Path -Parent $PSScriptRoot
$IndexPath = Join-Path $RepoDir "index.html"
if (Test-Path $IndexPath) {
    Copy-Item -Path $IndexPath -Destination "$IndexPath.bak" -Force
}

$Cards = @()
Get-ChildItem -Path $RepoDir -Directory -Filter "mvp_*" | Sort-Object Name | ForEach-Object {
    $FolderName = $_.Name
    $Title = ($FolderName -replace '^mvp_\d+_', '' -replace '_', ' ').ToUpper()
    $Cards += @"
    <a class="card" href="./$FolderName/">
      <span class="badge">FREE TOOL</span>
      <h3>$Title</h3>
      <p>Launch interactive calculator &rarr;</p>
    </a>
"@
}

$Html = @"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Free AI, SaaS &amp; Business ROI Calculators</title>
  <meta name="description" content="Free instant calculators for AI automation ROI, SaaS churn, home gym planning, freelance rates, and e-commerce margins." />
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 960px; margin: 40px auto; padding: 0 20px; background: #f8fafc; color: #0f172a; }
    header { text-align: center; margin-bottom: 36px; }
    h1 { font-size: 2rem; margin-bottom: 8px; }
    p.sub { color: #475569; font-size: 1.05rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 18px; }
    .card { display: block; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; text-decoration: none; color: inherit; transition: transform 0.15s, box-shadow 0.15s; }
    .card:hover { transform: translateY(-3px); box-shadow: 0 10px 20px rgba(0,0,0,0.06); border-color: #16a34a; }
    .badge { display: inline-block; font-size: 0.72rem; font-weight: 700; background: #dcfce7; color: #166534; padding: 3px 8px; border-radius: 99px; margin-bottom: 10px; }
    .card h3 { margin: 0 0 8px 0; font-size: 1.05rem; line-height: 1.4; }
    .card p { margin: 0; color: #16a34a; font-weight: 600; font-size: 0.9rem; }
  </style>
</head>
<body>
  <header>
    <h1>Free Business, AI &amp; Fitness Calculators</h1>
    <p class="sub">Instant, no-signup tools to calculate ROI, margins, and growth metrics.</p>
  </header>
  <main class="grid">
$($Cards -join "`n")
  </main>
  <footer style="margin-top:48px;padding-top:20px;border-top:1px solid #e2e8f0;text-align:center;font-size:0.9rem;color:#64748b;">
    <a href="./terms.html" style="color:#475569;margin:0 10px;">Terms</a> |
    <a href="./privacy.html" style="color:#475569;margin:0 10px;">Privacy Policy</a> |
    <a href="./refund.html" style="color:#475569;margin:0 10px;">Refund Policy</a> |
    <a href="./contact.html" style="color:#475569;margin:0 10px;">Contact</a>
  </footer>
</body>
</html>
"@

$Html | Set-Content -Path $IndexPath -Encoding UTF8
Write-Host "Updated homepage hub ($IndexPath) with $($Cards.Count) live tools." -ForegroundColor Green

