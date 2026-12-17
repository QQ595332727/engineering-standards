<#
.SYNOPSIS
  Registers or removes the Windows background auto-sync (non-admin Scheduled Task + per-user Startup launcher) that automatically pulls and syncs Engineering Standards across all AI tools and managed projects.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts/setup-auto-sync.ps1 -WorkspaceRoot "C:\WebsiteSource"
  powershell -ExecutionPolicy Bypass -File scripts/setup-auto-sync.ps1 -Uninstall
#>
param(
  [string]$TaskName = "EngineeringStandardsAutoSync",
  [string]$WorkspaceRoot = "",
  [int]$IntervalMinutes = 30,
  [switch]$UpgradeProjects,
  [switch]$Uninstall
)

$ErrorActionPreference = "Stop"

$stateDir = Join-Path $HOME ".engineering-standards"
$runnerPath = Join-Path $stateDir "run-auto-sync.vbs"
$startupDir = [Environment]::GetFolderPath("Startup")
$startupRunner = Join-Path $startupDir "$TaskName.vbs"

if ($Uninstall) {
  $null = & schtasks.exe /Delete /TN $TaskName /F 2>&1
  if ($LASTEXITCODE -eq 0) {
    Write-Output "Removed scheduled task: $TaskName"
  } else {
    Write-Output "Scheduled task not found: $TaskName"
  }
  if (Test-Path $startupRunner) {
    Remove-Item -Path $startupRunner -Force
    Write-Output "Removed startup launcher: $startupRunner"
  }
  exit 0
}

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$esScript = Join-Path $repoRoot "scripts\es.mjs"
$nodeCmd = (Get-Command node -ErrorAction Stop).Source

$configPath = Join-Path $stateDir "sync-config.json"
if (-not (Test-Path $stateDir)) {
  New-Item -ItemType Directory -Path $stateDir -Force | Out-Null
}

$workspaceRoots = @()
$workspaceFiles = @()
if ($WorkspaceRoot -and (Test-Path $WorkspaceRoot)) {
  $resolvedWs = (Resolve-Path $WorkspaceRoot).Path
  $workspaceRoots = @($resolvedWs)
  $wsAgents = Join-Path $resolvedWs "AGENTS.md"
  if (Test-Path $wsAgents) {
    $workspaceFiles = @($wsAgents)
  }
}

if (-not (Test-Path $configPath)) {
  $cfg = [ordered]@{
    schemaVersion   = 1
    branch          = "main"
    toolFiles       = @(
      "~/.codex/AGENTS.md",
      "~/.gemini/config/GEMINI.md",
      "~/.claude/CLAUDE.md"
    )
    workspaceFiles  = $workspaceFiles
    workspaceRoots  = $workspaceRoots
    upgradeProjects = [bool]$UpgradeProjects
  }
  $jsonText = ($cfg | ConvertTo-Json -Depth 4) + "`n"
  [System.IO.File]::WriteAllText($configPath, $jsonText, (New-Object System.Text.UTF8Encoding($false)))
  Write-Output "Created sync config: $configPath"
} else {
  Write-Output "Kept existing sync config: $configPath"
}

$argLine = "`"$esScript`" auto-sync --pull --allow-offline"
$vbsContent = @"
Set shell = CreateObject("WScript.Shell")
shell.Run """$nodeCmd"" $argLine", 0, True
"@
Set-Content -Path $runnerPath -Value $vbsContent -Encoding ASCII

if ($startupDir -and (Test-Path $startupDir)) {
  Copy-Item -Path $runnerPath -Destination $startupRunner -Force
  Write-Output "Installed per-user logon launcher: $startupRunner"
}

$taskCmd = "wscript.exe `"$runnerPath`""
$output = & schtasks.exe /Create /SC MINUTE /MO $IntervalMinutes /TN $TaskName /TR $taskCmd /F 2>&1
if ($LASTEXITCODE -ne 0) {
  throw "Failed to register scheduled task ($TaskName): $output"
}

Write-Output "Registered scheduled task: $TaskName (every $IntervalMinutes minutes + logon launcher, no admin required, silent)"
