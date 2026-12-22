param([string]$From = '')
# "Update my copy": puts the files of a newer kit into this copy, keeps what is yours, makes a dated backup first, then
# uploads. Start it with update.cmd (double-click), or drop the new kit's zip file onto update.cmd.
# GOING BACK is the same thing: give it a folder from "backups" instead of a new kit.
# What is yours and is always kept: app\config.js (your project's settings), .firebaserc (which project this folder
# uploads to), site-name.txt (your site's name), the folders firebase-tool and backups. Your lessons, accounts and gardens
# are in your online database, not in these files: an update never touches them.
# (Plain ASCII on purpose: Windows PowerShell 5.1 reads a script without a BOM in the old code page.)
$ErrorActionPreference = 'Continue'
. (Join-Path $PSScriptRoot 'common.ps1')
if (-not (Test-Folder)) { return }
Set-Location -LiteralPath $Root

# Never taken from a kit, never put in a backup's place: yours, or made by the tools.
$Yours = @('.firebaserc', 'site-name.txt')
$Aside = @('firebase-tool', 'backups', '.firebase', 'firebase-debug.log', 'app.new', 'app.old')
$Conf = Join-Path $Root 'app\config.js'

function Get-KitDate([string]$dir) {
  $p = Join-Path $dir 'tools\kit-date.txt'
  if (Test-Path -LiteralPath $p) { return ([IO.File]::ReadAllText($p)).Trim() }
  return 'unknown date'
}
# Renames a folder; tries again for a few seconds, because a virus scanner or OneDrive may hold it for a moment.
function Rename-Folder([string]$from, [string]$to) {
  for ($i = 0; ; $i++) { try { [IO.Directory]::Move($from, $to); return } catch { if ($i -ge 5) { throw }; Start-Sleep -Seconds 1 } }
}
function Copy-Into([string]$from, [string]$to) {
  # everything in the folder $from over what is in $to
  if (-not (Test-Path -LiteralPath $to)) { New-Item -ItemType Directory -Path $to -ErrorAction Stop | Out-Null }
  foreach ($x in Get-ChildItem -LiteralPath $from -Force) { Copy-Item -LiteralPath $x.FullName -Destination $to -Recurse -Force -ErrorAction Stop }
}

Say 'This updates your copy of the site to a newer kit, and keeps your own settings and your site''s name.'
Say 'Your lessons, accounts and gardens are kept in your online database: an update never touches them.'
if (-not (Get-ProjectId)) {
  Warn 'This folder has not been put online yet. If your site is already online, close this window and double-click update.cmd in'
  Warn 'the folder you set it up from (your current copy), not in the new kit.'
  if (-not (Ask-YesNo 'Go on with THIS folder anyway?')) { Say 'Nothing was changed.'; return }
}

# ---------------------------------------------------------------------------------------------------------------
Title 'Step 1 of 5: find the new kit'
$temp = Join-Path $env:TEMP ('site-kit-update-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
if (-not $From) {
  Say 'Drag the new kit''s zip file (or its extracted folder) into this window, then press Enter.'
  Say '(To go back to how it was before an update: drag one of the dated folders from "backups" instead.)'
  $From = [string](Read-Host 'The new kit')
}
$From = $From.Trim(); if ($From -match "^& '(.*)'$") { $From = $Matches[1] }
$From = $From.Trim('"').Trim()
if (-not $From -or -not (Test-Path -LiteralPath $From)) { Bad 'That file or folder was not found. Nothing was changed.'; return }
$src = (Resolve-Path -LiteralPath $From).ProviderPath
if (-not (Get-Item -LiteralPath $src).PSIsContainer) {
  if ([IO.Path]::GetExtension($src).ToLower() -ne '.zip') { Bad 'Please give the kit''s .zip file, or its extracted folder. Nothing was changed.'; return }
  Say 'Extracting it...'
  $unz = Join-Path $temp 'kit'
  New-Item -ItemType Directory -Force -Path $unz | Out-Null
  try { Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::ExtractToDirectory($src, $unz) }
  catch { Bad ('It could not be extracted. The download may have stopped half-way: download it again. (' + $_.Exception.InnerException.Message + ')'); Say 'Nothing was changed.'; return }
  $src = $unz
}
# The kit's own folder (it may sit one or two folders down). More than one: we cannot know which is meant.
$kits = @()
foreach ($d in @(Get-Item -LiteralPath $src) + @(Get-ChildItem -LiteralPath $src -Directory -Recurse -Depth 1 -ErrorAction SilentlyContinue)) {
  $all = $true
  foreach ($f in 'app\index.html', 'app\js\main.js', 'app\js\brand.js', 'database.rules.json', 'firebase.json', 'tools\common.ps1', 'tools\set-up.ps1', 'tools\preload.ps1') { if (-not (Test-Path -LiteralPath (Join-Path $d.FullName $f))) { $all = $false; break } }
  if ($all) { $kits += $d.FullName.TrimEnd('\'); if ($d.FullName.TrimEnd('\') -eq $src.TrimEnd('\')) { break } }
}
if ($kits.Count -eq 0) { Bad 'This does not look like a whole kit of the site. Nothing was changed.'; return }
if ($kits.Count -gt 1) { Bad 'There is more than one copy of the site in that folder. Drag the one you mean. Nothing was changed.'; return }
$kit = $kits[0]
if ($kit -eq $Root.TrimEnd('\')) { Bad 'That is this same folder. Give the NEW kit. Nothing was changed.'; return }
Good ('Found it: a kit of ' + (Get-KitDate $kit) + '. (Your copy now: ' + (Get-KitDate $Root) + '.)')
if (-not (Ask-YesNo 'Put it into your copy?')) { Say 'Nothing was changed.'; return }

# ---------------------------------------------------------------------------------------------------------------
Title 'Step 2 of 5: a backup of this copy'
$backup = Join-Path $Root ('backups\before-update-' + (Get-Date -Format 'yyyy-MM-dd-HHmmss'))
Say ('Copying this copy''s files into ' + $backup)
try {
  New-Item -ItemType Directory -Force -Path $backup -ErrorAction Stop | Out-Null
  foreach ($x in Get-ChildItem -LiteralPath $Root -Force) {
    if ($Aside -contains $x.Name) { continue }
    Copy-Item -LiteralPath $x.FullName -Destination $backup -Recurse -Force -ErrorAction Stop
  }
} catch { Bad ('The backup could not be made: ' + $_.Exception.Message); Bad 'Nothing was changed. (Is the disk full?)'; return }
Good 'Backup made.'

# ---------------------------------------------------------------------------------------------------------------
Title 'Step 3 of 5: put in the new files, keep yours'
$new = Join-Path $Root 'app.new'; $gone = Join-Path $Root 'app.old'; $here = Join-Path $Root 'app'
try {
  foreach ($d in $new, $gone) { if (Test-Path -LiteralPath $d) { Remove-Item -LiteralPath $d -Recurse -Force -ErrorAction Stop } }
  # The files beside the site, and the tools (this script is one of them, and is running: it is already read).
  foreach ($x in Get-ChildItem -LiteralPath $kit -Force) {
    if ($x.Name -eq 'app' -or $Yours -contains $x.Name -or $Aside -contains $x.Name) { continue }
    if ($x.PSIsContainer) { Copy-Into $x.FullName (Join-Path $Root $x.Name) } else { Copy-Item -LiteralPath $x.FullName -Destination (Join-Path $Root $x.Name) -Force -ErrorAction Stop }
  }
  # The whole site is made ready beside the old one, with your settings and your name in it, and only then takes its place.
  Copy-Item -LiteralPath (Join-Path $kit 'app') -Destination $new -Recurse -Force -ErrorAction Stop
  if (Test-Path -LiteralPath $Conf) { Copy-Item -LiteralPath $Conf -Destination (Join-Path $new 'config.js') -Force -ErrorAction Stop }
  . (Join-Path $Root 'tools\common.ps1')      # (the new kit's own: it knows where the name stands in the new files)
  $name = Get-SiteName
  if ($name) {
    $missed = Set-SiteName $new $name
    if ($missed.Count) { Warn ('Your site''s name could not be put in: ' + ($missed -join ', ') + '. The site still works.') }
  }
  Rename-Folder $here $gone
  Rename-Folder $new $here
} catch {
  Bad ('Something went wrong while copying: ' + $_.Exception.Message)
  Warn 'Putting your old files back from the backup...'
  try {
    if (-not (Test-Path -LiteralPath $here)) { if (Test-Path -LiteralPath $gone) { Rename-Folder $gone $here } }
    Copy-Into $backup $Root
    Remove-Item -LiteralPath $new -Recurse -Force -ErrorAction SilentlyContinue
    Bad 'Your copy was put back as it was. Nothing was uploaded: your site online has not changed.'
    Say 'Most often another program has one of the files open. Close other windows (or restart the computer), then run update.cmd again.'
  } catch {
    Bad ('That did not work either: ' + $_.Exception.Message)
    Bad ('Your site online has not changed. A whole copy of your files is in: ' + $backup)
  }
  return
}
Remove-Item -LiteralPath $gone -Recurse -Force -ErrorAction SilentlyContinue
if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction SilentlyContinue }
Good 'The new files are in. Your own settings (app\config.js, .firebaserc) and your site''s name are kept.'

# ---------------------------------------------------------------------------------------------------------------
Title 'Step 4 of 5: check the files'
$project = Get-ProjectId
if (-not $project -or -not (Test-Path -LiteralPath $Conf) -or [IO.File]::ReadAllText($Conf) -match 'firebaseConfig\s*=\s*null') {
  Warn 'This copy has not been set up yet (no project chosen, or no settings in app\config.js).'
  Warn 'The new files are in place. Run set-up.cmd to put it online.'
  return
}
$fb = Find-Firebase
if (-not $fb) { return }
if (-not (Prepare-Files $fb)) { return }

# ---------------------------------------------------------------------------------------------------------------
Title 'Step 5 of 5: upload'
Say ('The new site and its database rules go to your project "' + $project + '".')
Say 'Do this between halaqahs, not during one. Phones fetch the new version the next time the site is opened, and show it'
Say 'from the opening after that.'
if (-not (Ask-YesNo 'Upload now?')) { Say 'Nothing was uploaded. Run set-up.cmd when you are ready: it uploads this copy.'; return }
if (-not (Upload-Site $fb $project)) {
  Say 'Very often the Firebase tool only needs you to sign in again.'
  if (-not (Ask-YesNo 'Sign in again in your browser and try once more?')) { Say 'Run set-up.cmd when you are ready: it signs in and uploads this copy.'; return }
  if ((Invoke-Firebase $fb @('login', '--reauth')) -ne 0 -or -not (Upload-Site $fb $project)) { Say 'Run set-up.cmd: it goes through every step again and uploads this copy.'; return }
}
$url = (Get-Site $fb $project).Url; if (-not $url) { $url = 'https://' + $project + '.web.app' }
if (Test-Online $url) { Good ('Updated, and your site answers: ' + $url) } else { Good ('Updated. Your site: ' + $url) }
Say ('To go back: run update.cmd again and drag in this folder:  ' + $backup)
