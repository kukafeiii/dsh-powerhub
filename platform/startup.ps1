param(
  [ValidateSet('read','enable','disable')][string]$Action,
  [string]$Target,
  [string]$Arguments = '',
  [string]$Folder = [Environment]::GetFolderPath('Startup')
)
$ErrorActionPreference = 'Stop'
if (-not $Folder -or -not (Test-Path -LiteralPath $Folder -PathType Container)) { throw 'Missing Startup directory' }
$currentName = 'DSH Lifecycle.lnk'
$legacyName = 'DSH Sentinel.lnk'
$currentMarker = 'DSH Lifecycle (dsh-lifecycle)'
$legacyMarker = 'DSH Sentinel (@local/dsh-sentinel)'
$current = Join-Path $Folder $currentName
$legacy = Join-Path $Folder $legacyName
$shell = New-Object -ComObject WScript.Shell
function Get-LinkState([string]$Path) {
  if (-not (Test-Path -LiteralPath $Path)) { return 'absent' }
  $item = Get-Item -LiteralPath $Path -Force
  if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { return 'foreign' }
  try { $link = $shell.CreateShortcut($Path) } catch { return 'foreign' }
  if ($link.TargetPath -ine $Target -or $link.Arguments -cne $Arguments) { return 'foreign' }
  if ($link.Description -ceq $currentMarker) { return 'current' }
  if ($link.Description -ceq $legacyMarker) { return 'legacy' }
  return 'foreign'
}
$currentState = Get-LinkState $current
$legacyState = Get-LinkState $legacy
if ($currentState -eq 'foreign') { 'conflict'; exit 0 }
if ($Action -eq 'enable') {
  if (-not (Test-Path -LiteralPath $Target -PathType Leaf)) { throw 'Missing application' }
  if ($legacyState -eq 'current' -or $legacyState -eq 'legacy') { Remove-Item -LiteralPath $legacy -Force }
  if ($currentState -ne 'current') {
    $shortcut = $shell.CreateShortcut($current)
    $shortcut.TargetPath = $Target
    $shortcut.Arguments = $Arguments
    $shortcut.WorkingDirectory = Split-Path -Parent $Target
    $shortcut.Description = $currentMarker
    $shortcut.Save()
  }
} elseif ($Action -eq 'disable') {
  if ($currentState -eq 'current' -or $currentState -eq 'legacy') { Remove-Item -LiteralPath $current -ErrorAction Stop }
  if ($legacyState -eq 'current' -or $legacyState -eq 'legacy') { Remove-Item -LiteralPath $legacy -ErrorAction Stop }
}
if ((Get-LinkState $current) -ne 'absent' -and (Get-LinkState $current) -ne 'foreign') { 'on' }
elseif ((Get-LinkState $legacy) -ne 'absent' -and (Get-LinkState $legacy) -ne 'foreign') { 'on' }
else { 'off' }