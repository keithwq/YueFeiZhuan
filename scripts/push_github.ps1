param([switch]$CommitDirty)
$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  《岳飞传》 GitHub 一键同步推仓工具" -ForegroundColor Cyan
Write-Host "  目录: $RepoRoot" -ForegroundColor DarkCyan
Write-Host "========================================" -ForegroundColor Cyan

$branch = (git rev-parse --abbrev-ref HEAD 2>$null).Trim()
if (-not $branch) { $branch = "main" }
$aheadCount = [int]((git rev-list --count "origin/$branch..HEAD" 2>$null).Trim())
$dirty = git status --porcelain

if ($aheadCount -gt 0) {
  Write-Host "[1/2] 检测到 $aheadCount 个已完成本地提交待推送:" -ForegroundColor Green
  git log "origin/$branch..HEAD" --oneline
  if ($dirty) {
    Write-Host "      (注: 工作区另有未提交的并行施工文件，已自动隔离保护，本次仅推送已提交版本)" -ForegroundColor DarkYellow
  }
} elseif ($dirty) {
  Write-Host "[1/2] 当前无待推送提交，检测到以下未提交改动:" -ForegroundColor Yellow
  git status -s
  $ans = Read-Host "是否将上述改动全部暂存提交并推送到 GitHub？(输入 Y 确认，直接回车取消以保护施工现场)"
  if ($ans -match "^[Yy]$") {
    git add -A
    $ts = Get-Date -Format "yyyy-MM-dd HH:mm"
    git commit -m "chore(sync): 同步本地更新 ($ts)"
    if ($LASTEXITCODE -ne 0) {
      Write-Host "[错误] 本地提交失败，请检查上方输出。" -ForegroundColor Red
      exit 1
    }
  } else {
    Write-Host "已取消自动提交，保护当前工作区。" -ForegroundColor Cyan
    exit 0
  }
} else {
  Write-Host "[1/2] 本地与 origin/$branch 已完全同步，无需重复推送。" -ForegroundColor Green
  git status -sb
  git log -n 1 --oneline
  exit 0
}

Write-Host "[2/2] 正在推送分支 [$branch] 至 GitHub (origin)..." -ForegroundColor Yellow
git push origin $branch
if ($LASTEXITCODE -ne 0) {
  $px = (Get-ItemProperty "HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings" -ErrorAction SilentlyContinue).ProxyServer
  if ($px -match "^([^:]+):(\d+)$") {
    $t = New-Object Net.Sockets.TcpClient
    $canProxy = $false
    try {
      $ar = $t.BeginConnect($Matches[1], [int]$Matches[2], $null, $null)
      if ($ar.AsyncWaitHandle.WaitOne(400) -and $t.Connected) { $canProxy = $true }
    } catch {} finally { $t.Close() }
    if ($canProxy) {
      Write-Host "直连受阻，正在通过本地代理 ($px) 自动重试推送..." -ForegroundColor Yellow
      $proxyUri = "http://" + $px
      git -c "http.proxy=$proxyUri" -c "https.proxy=$proxyUri" push origin $branch
    }
  }
}

if ($LASTEXITCODE -eq 0) {
  Write-Host ""
  Write-Host "[完成] 已成功推送到 GitHub 远程仓库 (origin/$branch)！" -ForegroundColor Green
  git status -sb
  git log -n 1 --oneline
  exit 0
} else {
  Write-Host ""
  Write-Host "[失败] GitHub 推送未成功，请确认 Clash Verge / iKuuu 代理或 GitHub 登录状态后重试。" -ForegroundColor Red
  exit 1
}
