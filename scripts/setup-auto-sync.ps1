<#
.SYNOPSIS
  Registers or removes the Windows Scheduled Task that automatically pulls and syncs Engineering Standards across all AI tools and managed projects.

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

if ($Uninstall) {
  $existing = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
  if ($existing) {
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
    Write-Output "Removed scheduled task: $TaskName"
  } else {
    Write-Output "Scheduled task not found: $TaskName"
  }
  exit 0
}

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$esScript = Join-Path $repoRoot "scripts\es.mjs"
$nodeCmd = (Get-Command node -ErrorAction Stop).Source

$stateDir = Join-Path $HOME ".engineering-standards"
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

$runnerPath = Join-Path $stateDir "run-auto-sync.vbs"
$argLine = "`"$esScript`" auto-sync --pull --allow-offline"
$vbsContent = @"
Set shell = CreateObject("WScript.Shell")
shell.Run """$nodeCmd"" $argLine", 0, True
"@
Set-Content -Path $runnerPath -Value $vbsContent -Encoding ASCII

$action = New-ScheduledTaskAction -Execute "wscript.exe" -Argument "`"$runnerPath`"" -WorkingDirectory $repoRoot
$triggerLogon = New-ScheduledTaskTrigger -AtLogOn
$triggerPeriodic = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes $IntervalMinutes) -RepetitionDuration (New-TimeSpan -Days 3650)
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 5) -MultipleInstances IgnoreNew

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger @($triggerLogon, $triggerPeriodic) -Settings $settings -Description "Automatically pulls and syncs Engineering Standards across AI tools and managed repositories." -Force | Out-Null

Write-Output "Registered scheduled task: $TaskName (AtLogOn + every $IntervalMinutes minutes, silent)"
