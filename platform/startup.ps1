param(
  [ValidateSet('read','enable','disable')][string]$Action,
  [string]$Target,
  [string]$Arguments = '',
  [string]$Folder = [Environment]::GetFolderPath('Startup')
)
$ErrorActionPreference = 'Stop'
if (-not $Folder -or -not (Test-Path -LiteralPath $Folder -PathType Container)) { throw 'Missing Startup directory' }
$markers = [ordered]@{
  'DSH PowerHub.lnk' = 'DSH PowerHub (dsh-powerhub)'
  'DSH Lifecycle.lnk' = 'DSH Lifecycle (dsh-lifecycle)'
  'DSH Sentinel.lnk' = 'DSH Sentinel (@local/dsh-sentinel)'
}
$currentName = 'DSH PowerHub.lnk'
$current = Join-Path $Folder $currentName
$shell = New-Object -ComObject WScript.Shell
function Get-LinkState([string]$Name) {
  $Path = Join-Path $Folder $Name
  if (-not (Test-Path -LiteralPath $Path)) { return 'absent' }
  $item = Get-Item -LiteralPath $Path -Force
  if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { return 'foreign' }
  try { $link = $shell.CreateShortcut($Path) } catch { return 'foreign' }
  if ($link.TargetPath -ine $Target -or $link.Arguments -cne $Arguments) { return 'foreign' }
  if ($link.Description -ceq $markers[$Name]) { return 'owned' }
  return 'foreign'
}
$currentState = Get-LinkState $currentName
if ($currentState -eq 'foreign') { 'conflict'; exit 0 }
if ($Action -eq 'enable') {
  if (-not (Test-Path -LiteralPath $Target -PathType Leaf)) { throw 'Missing application' }
  if ($currentState -eq 'absent') {
    $shortcut = $shell.CreateShortcut($current)
    $shortcut.TargetPath = $Target
    $shortcut.Arguments = $Arguments
    $shortcut.WorkingDirectory = Split-Path -Parent $Target
    $shortcut.Description = $markers[$currentName]
    $shortcut.Save()
  }
  if ((Get-LinkState $currentName) -ne 'owned') { throw 'Shortcut verification failed' }
}
foreach ($name in $markers.Keys) {
  if ($Action -eq 'read' -or ($Action -eq 'enable' -and $name -eq $currentName)) { continue }
  if ((Get-LinkState $name) -eq 'owned') { Remove-Item -LiteralPath (Join-Path $Folder $name) -ErrorAction Stop }
}
foreach ($name in $markers.Keys) {
  if ((Get-LinkState $name) -eq 'owned') { 'on'; exit 0 }
}
'off'
