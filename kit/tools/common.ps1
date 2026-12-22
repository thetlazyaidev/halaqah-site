# Shared helpers for set-up.ps1 and update.ps1. Not run by itself.
# (Plain ASCII on purpose: Windows PowerShell 5.1 reads a script without a BOM in the old code page.)

$Root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).ProviderPath
$StandaloneUrl = 'https://firebase.tools/bin/win/instant/latest'    # Google's official Windows download of the Firebase tool
$StandalonePath = Join-Path $Root 'firebase-tool\firebase-tools-win.exe'
$NamePath = Join-Path $Root 'site-name.txt'                         # the name you chose for your site (kept by updates)
$Utf8 = New-Object Text.UTF8Encoding $false

function Say([string]$text) { Write-Host $text }
function Title([string]$text) { Write-Host ''; Write-Host ('=== ' + $text + ' ===') -ForegroundColor Cyan }
function Warn([string]$text) { Write-Host $text -ForegroundColor Yellow }
function Bad([string]$text) { Write-Host $text -ForegroundColor Red }
function Good([string]$text) { Write-Host $text -ForegroundColor Green }

function Ask-YesNo([string]$question) {
  while ($true) {
    $a = ([string](Read-Host ($question + ' Type Y for yes or N for no, then press Enter'))).Trim().ToUpper()
    if ($a -eq 'Y' -or $a -eq 'YES') { return $true }
    if ($a -eq 'N' -or $a -eq 'NO') { return $false }
  }
}
function Ask-Number([string]$question, [int]$most) {
  while ($true) {
    $n = 0
    if ([int]::TryParse(([string](Read-Host $question)).Trim().TrimEnd('.'), [ref]$n) -and $n -ge 1 -and $n -le $most) { return $n }
    Say ('Please type a number from 1 to ' + $most + '.')
  }
}
function Wait-Enter([string]$text) { [void](Read-Host ($text + ' Then press Enter here')) }
function Write-Plain([string]$path, [string]$text) {
  # UTF-8 without BOM, LF line ends (how every file of the site is kept)
  [IO.File]::WriteAllText($path, $text.Replace("`r`n", "`n"), $Utf8)
}

# Is this folder a place where the scripts can work? Explains what is wrong and returns $false if not.
function Test-Folder {
  foreach ($f in 'app\index.html', 'app\js\main.js', 'database.rules.json', 'firebase.json', 'tools\preload.ps1', 'tools\check-syntax.js') {
    if (-not (Test-Path -LiteralPath (Join-Path $Root $f))) {
      Bad ('A part of the kit is missing here: ' + $f)
      Bad 'Most likely the zip file was opened but not extracted, or only some files were copied.'
      Bad 'Right-click the zip file, choose "Extract All", and double-click the file in the NEW folder that opens.'
      return $false
    }
  }
  if ($Root -match '[\[\]]') { Bad 'This folder''s name (or a folder above it) has a [ or ] in it, which these scripts cannot work with. Rename it, then start again.'; return $false }
  $probe = Join-Path $Root 'write-test.tmp'
  try { [IO.File]::WriteAllText($probe, 'x'); [IO.File]::Delete($probe) } catch {
    Bad 'Windows does not let this program write into this folder:'
    Bad ('  ' + $Root)
    Bad 'Move the whole folder to a place of your own, for example C:\halaqah-site, then start again.'
    return $false
  }
  if ($Root -match '\\OneDrive( - [^\\]*)?(\\|$)' -or ($env:OneDrive -and $Root.StartsWith($env:OneDrive + '\', [StringComparison]::OrdinalIgnoreCase))) {
    Warn 'This folder is inside OneDrive. OneDrive can hold on to files while they are being changed, and would also upload'
    Warn 'Google''s big program file. It is better to move the whole folder to, for example, C:\halaqah-site, and start again there.'
    if (-not (Ask-YesNo 'Go on here anyway?')) { Say 'Nothing was changed.'; return $false }
  }
  return $true
}

# Does the internet work here? (Any answer from Google's own page counts.)
function Test-Internet {
  try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    $q = [Net.WebRequest]::Create('https://firebase.google.com/'); $q.Method = 'HEAD'; $q.Timeout = 10000
    if ($q.Proxy) { $q.Proxy.Credentials = [Net.CredentialCache]::DefaultCredentials }
    $q.GetResponse().Close(); return $true
  } catch [Net.WebException] { return ($null -ne $_.Exception.Response) } catch { return $false }
}

# Says in plain words why the Firebase tool could not answer.
function Explain-Failure([string]$text) {
  if (-not (Test-Internet)) { Bad 'The internet does not answer on this computer. Check the connection, then start again.'; return }
  if ($text -match '(?i)authenticat|not logged in|login|credential|\b401\b|invalid_grant') { Bad 'The Firebase tool is not signed in any more. Run set-up.cmd: it signs in again.' }
  elseif ($text -match '(?i)\b403\b|permission|not authorized') { Bad 'Google says this account may not do that. The tool is probably signed in with another Google account than the one that owns the project.'; Bad 'Run set-up.cmd again; when it asks whether this is the right Google account, answer N.' }
  elseif ($text -match '(?i)terms of service') { Bad 'Google first wants you to accept its terms: open the Firebase console (https://console.firebase.google.com) once, accept them, then start again.' }
  if ($text) { Say ('(What the tool said: ' + ($text -replace '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[your email]') + ')') }
}

# Can this Firebase tool start? Returns its version ('' if it cannot).
function Get-ToolVersion([string]$exe) {
  $eap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
  try { $out = (& $exe --version 2>$null | ForEach-Object { "$_" }) -join "`n" } catch { $out = '' } finally { $ErrorActionPreference = $eap }
  return [regex]::Match([string]$out, '(?m)^\s*(\d+\.\d+\.\d+)').Groups[1].Value
}

# Downloads Google's program into the folder firebase-tool. Returns $true when a whole program file is there.
function Get-Standalone {
  $dir = Split-Path $StandalonePath; $part = $StandalonePath + '.part'
  if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory $dir | Out-Null }
  $whole = {
    if (-not (Test-Path -LiteralPath $part) -or (Get-Item -LiteralPath $part).Length -lt 20MB) { return $false }
    $s = [IO.File]::OpenRead($part); try { return ($s.ReadByte() -eq 77 -and $s.ReadByte() -eq 90) } finally { $s.Close() }      # (every Windows program begins with MZ)
  }
  Say 'Downloading. This can take several minutes: please leave this window open.'
  $curl = Get-Command 'curl.exe' -ErrorAction SilentlyContinue
  if ($curl) { [void](Run-Here $curl.Source @('-L', '--fail', '--retry', '3', '--progress-bar', '-o', $part, $StandaloneUrl)) }
  if (-not (& $whole)) {
    try {
      [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
      $ProgressPreference = 'SilentlyContinue'      # (its progress bar makes a big download many times slower)
      Say 'Trying another way (the window may look still for a few minutes; please wait)...'
      Invoke-WebRequest -UseBasicParsing -Uri $StandaloneUrl -OutFile $part
    } catch { Bad ('The download did not work: ' + $_.Exception.Message) }
  }
  if (& $whole) { Move-Item -Force -LiteralPath $part -Destination $StandalonePath; Good 'Downloaded.'; return $true }
  if (Test-Path -LiteralPath $part) { Remove-Item -Force -LiteralPath $part -ErrorAction SilentlyContinue }
  if (-not (Test-Internet)) { Bad 'The internet does not answer on this computer. Check the connection, then start again.' } else { Bad 'The whole file did not arrive. Start again; a phone''s hotspot helps if this Wi-Fi blocks downloads.' }
  return $false
}

# Finds the official Firebase command-line tool, or offers to download it. Returns @{ Exe; Pre; Kind } or $null.
function Find-Firebase {
  if (Test-Path -LiteralPath $StandalonePath) {
    if (Get-ToolVersion $StandalonePath) { Say 'Found the Firebase tool in this folder (firebase-tool).'; return @{ Exe = $StandalonePath; Pre = @(); Kind = 'standalone' } }
    Warn 'The Firebase tool is in this folder but does not start. It may have arrived only in part, or Windows or a virus scanner may be blocking it.'
    if (-not (Ask-YesNo 'Download it again?')) { return $null }
    if (-not (Get-Standalone)) { return $null }
    if (Get-ToolVersion $StandalonePath) { return @{ Exe = $StandalonePath; Pre = @(); Kind = 'standalone' } }
    Bad 'It still does not start. Look in Windows Security (Protection history) whether it was blocked, or ask someone who knows this computer.'
    return $null
  }
  $cmd = Get-Command 'firebase.cmd' -ErrorAction SilentlyContinue
  if (-not $cmd) { $cmd = Get-Command 'firebase.exe' -ErrorAction SilentlyContinue }
  if ($cmd) {
    $v = Get-ToolVersion $cmd.Source
    if ($v -and [int]$v.Split('.')[0] -ge 14) { Say ('Found the Firebase tool already installed on this computer: ' + $cmd.Source); return @{ Exe = $cmd.Source; Pre = @(); Kind = 'path' } }
    Say 'There is a Firebase tool on this computer, but it is too old or does not start. A fresh one is needed.'
  }
  Say 'The Firebase tool is not here yet. It is the official program from Google that uploads the site.'
  Say ('It can be downloaded now from Google''s own address: ' + $StandaloneUrl)
  Say 'It is one big file (about 300 MB). It is saved in this folder, in "firebase-tool".'
  if (Ask-YesNo 'Download it now?') {
    if (Get-Standalone) {
      if (Get-ToolVersion $StandalonePath) { return @{ Exe = $StandalonePath; Pre = @(); Kind = 'standalone' } }
      Bad 'It was downloaded, but Windows did not let it start. Look in Windows Security (Protection history) whether it was blocked, then start again.'
      return $null
    }
  }
  $npx = Get-Command 'npx.cmd' -ErrorAction SilentlyContinue
  if ($npx) {
    Say 'Node.js is on this computer, so the Firebase tool can also run through it (npx firebase-tools).'
    if (Ask-YesNo 'Use that instead?') { return @{ Exe = $npx.Source; Pre = @('--yes', 'firebase-tools@latest'); Kind = 'npx' } }
  }
  Bad 'Without the Firebase tool the site cannot be uploaded. You can download it yourself from'
  Bad ('  ' + $StandaloneUrl)
  Bad ('and save it as: ' + $StandalonePath + '   Then start again.')
  return $null
}

# Runs a program in this same window (it may ask questions or open the browser) and returns its exit code.
# (Start-Process, so that its words go straight to the screen and are not mixed into the result.)
function Join-Args([string[]]$a) {
  return (($a | ForEach-Object { if ($_ -match '[\s"&()^]' -or $_ -eq '') { '"' + ($_ -replace '"', '\"') + '"' } else { $_ } }) -join ' ')
}
function Run-Here([string]$exe, [string[]]$arguments) {
  try { $p = Start-Process -FilePath $exe -ArgumentList (Join-Args $arguments) -WorkingDirectory $Root -NoNewWindow -Wait -PassThru; return $p.ExitCode }
  catch { Bad ('This program did not start: ' + $exe + ' (' + $_.Exception.Message + ')'); return 99 }
}
# Runs the Firebase tool in this window. Returns its exit code.
function Invoke-Firebase($fb, [string[]]$arguments) { return (Run-Here $fb.Exe (@($fb.Pre) + $arguments)) }

# Asks the Firebase tool for a list or a record (--json). Returns @{ Ok; Result; Error }: a tool that could not answer is not
# the same as an empty list. (The tool prints { "status": "success", "result": ... } or { "status": "error", "error": "..." }.)
function Ask-Firebase($fb, [string[]]$arguments) {
  $all = @($fb.Pre) + $arguments + @('--json')
  $eap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'; $enc = $null
  try { $enc = [Console]::OutputEncoding; [Console]::OutputEncoding = $Utf8 } catch { $enc = $null }      # (a project may have an Arabic name)
  $err = ''
  try { $out = & $fb.Exe @all 2>$null } catch { $out = $null; $err = $_.Exception.Message }
  $ErrorActionPreference = $eap
  if ($enc) { try { [Console]::OutputEncoding = $enc } catch { $enc = $null } }
  $text = ($out | ForEach-Object { "$_" }) -join "`n"
  $at = $text.IndexOf('{'); $j = $null
  if ($at -ge 0) { try { $j = $text.Substring($at) | ConvertFrom-Json } catch { $j = $null } }
  if ($null -eq $j) { return @{ Ok = $false; Result = $null; Error = $err } }
  if ($j.status -ne 'success') { return @{ Ok = $false; Result = $null; Error = [string]$j.error } }
  return @{ Ok = $true; Result = $j.result; Error = '' }
}

# Runs a JavaScript tool of the site (tools\check-syntax.js) with Node.js. Returns its exit code, or 2 if no Node.js is at hand.
function Invoke-Node($fb, [string[]]$arguments) {
  if ($fb -and $fb.Kind -eq 'standalone') {
    # The standalone Firebase tool carries its own Node.js: it runs a script as plain Node while PKG_EXECPATH is set.
    $env:PKG_EXECPATH = 'PKG_INVOKE_NODEJS'
    try { $code = Run-Here $fb.Exe $arguments } finally { Remove-Item Env:PKG_EXECPATH -ErrorAction SilentlyContinue }
    return $code
  }
  $node = Get-Command 'node.exe' -ErrorAction SilentlyContinue
  if ($node) { return (Run-Here $node.Source $arguments) }
  return 2
}

# ---------- the site's own name ----------
# Where a visitor sees the site's name before the site has loaded (browser tab, home screen, old-browser message) and the first name on
# its pages. THE ONE LIST: file, what stands before the name, what stands after it, and how letters such as ' " & < are written there.
# (Tail: put after the name. Empty: this place is emptied: the kit has no Arabic word above the name.)
$KitName = 'My Halaqah'      # the name a copy has until its leader chooses one
$NameSpots = @(
  @{ File = 'index.html'; Before = '<title>'; After = '</title>'; As = 'html' },
  @{ File = 'index.html'; Before = '<meta name="description" content="'; After = ' Run an interactive halaqah'; As = 'html'; Tail = '.' },
  @{ File = 'index.html'; Before = '<meta name="apple-mobile-web-app-title" content="'; After = '">'; As = 'html' },
  @{ File = 'index.html'; Before = 'This browser is too old for '; After = '. Please update it'; As = 'html' },
  @{ File = '404.html'; Before = '<title>'; After = '</title>'; As = 'html' },
  @{ File = '404.html'; Before = '<meta name="apple-mobile-web-app-title" content="'; After = '">'; As = 'html' },
  @{ File = 'manifest.webmanifest'; Before = '"name": "'; After = '",'; As = 'code' },
  @{ File = 'manifest.webmanifest'; Before = '"short_name": "'; After = '",'; As = 'code' },
  @{ File = 'js\brand.js'; Before = 'export let APP_NAME = '''; After = ''';'; As = 'code' },
  @{ File = 'js\brand.js'; Before = 'export let APP_NAME_AR = '''; After = ''';'; As = 'code'; Empty = $true }
)
# One line, no control letters, 24 letters at the most (as the site's own Settings page).
function Tidy-Name([string]$name) {
  $n = ([regex]::Replace($name, '[\p{Cc}\u2028\u2029]', ' ') -replace '\s+', ' ').Trim()
  return $n
}
function Encode-Name([string]$name, [string]$as) {
  $b = New-Object Text.StringBuilder
  foreach ($c in $name.ToCharArray()) {
    if ('&<>"''\`'.IndexOf($c) -lt 0) { [void]$b.Append($c) }
    elseif ($as -eq 'html') { [void]$b.Append('&#' + [int]$c + ';') }
    else { [void]$b.Append('\u' + ([int]$c).ToString('x4')) }
  }
  return $b.ToString()
}
# Writes the name into the site's files in $app. Returns the places it did not find (an empty list when all went well).
function Set-SiteName([string]$app, [string]$name) {
  $missed = @()
  foreach ($s in $NameSpots) {
    $path = Join-Path $app $s.File
    if (-not (Test-Path -LiteralPath $path)) { $missed += $s.File; continue }
    $t = [IO.File]::ReadAllText($path, $Utf8)
    $a = $t.IndexOf($s.Before, [StringComparison]::Ordinal); $z = -1
    if ($a -ge 0) { $a += $s.Before.Length; $z = $t.IndexOf($s.After, $a, [StringComparison]::Ordinal) }
    if ($z -lt 0 -or $t.Substring($a, $z - $a).Contains("`n")) { $missed += ($s.File + ' (' + $s.Before.Trim() + ')'); continue }
    $put = ''; if (-not $s.Empty) { $put = (Encode-Name $name $s.As) + [string]$s.Tail }
    [IO.File]::WriteAllText($path, $t.Substring(0, $a) + $put + $t.Substring($z), $Utf8)
  }
  return , $missed
}
# The name chosen for this copy ('' when none was: the site then keeps the kit's name).
function Get-SiteName {
  if (-not (Test-Path -LiteralPath $NamePath)) { return '' }
  return (Tidy-Name ([IO.File]::ReadAllText($NamePath, $Utf8)))
}

# Gets the site's files ready for an upload: checks every code file reads as JavaScript, and writes the site's mark
# (app\version.txt), which tells phones that new files are there. Returns $false if a code file has a mistake.
function Prepare-Files($fb) {
  Say 'Checking that every code file of the site is complete...'
  $code = Invoke-Node $fb @((Join-Path $Root 'tools\check-syntax.js'), $Root)
  if ($code -eq 1) { Bad 'A code file has a mistake (listed above). Nothing was uploaded.'; return $false }
  if ($code -ne 0) { Warn 'This check could not run here (it needs Node.js). That is fine: it is only an extra safety check.' }
  Say 'Writing the site''s mark (app\version.txt), so that phones fetch the new files...'
  $mark = Join-Path $Root 'app\version.txt'
  if (Test-Path -LiteralPath $mark) { Remove-Item -LiteralPath $mark -Force -ErrorAction SilentlyContinue }
  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Root 'tools\preload.ps1') | Out-Null
  if (-not (Test-Path -LiteralPath $mark) -or (Get-Item -LiteralPath $mark).Length -lt 16) { Bad 'The mark could not be written. Nothing was uploaded.'; return $false }
  return $true
}

# The project this folder uploads to (from .firebaserc), or ''.
function Get-ProjectId {
  $rc = Join-Path $Root '.firebaserc'
  if (-not (Test-Path -LiteralPath $rc)) { return '' }
  try { return [string]([IO.File]::ReadAllText($rc) | ConvertFrom-Json).projects.default } catch { return '' }
}

# The web address of the project's own site ('' when it has none yet). Failed: the tool could not answer.
function Get-Site($fb, [string]$project) {
  $r = Ask-Firebase $fb @('hosting:sites:list', '--project', $project)
  $s = @($r.Result.sites | Where-Object { $_ -and $_.type -eq 'DEFAULT_SITE' }) | Select-Object -First 1
  $url = ''
  if ($s) { $url = [string]$s.defaultUrl; if (-not $url) { $url = 'https://' + ([string]$s.name).Split('/')[-1] + '.web.app' } }
  return @{ Failed = (-not $r.Ok); Url = $url.TrimEnd('/') }
}

# Uploads the database rules and the site. Returns $true when it worked.
function Upload-Site($fb, [string]$project) {
  Say ('Uploading the database rules and the site to your project "' + $project + '"...')
  $code = Invoke-Firebase $fb @('deploy', '--only', 'database,hosting', '--project', $project, '--non-interactive')
  if ($code -eq 0) { Good 'Uploaded.'; Remove-Item -LiteralPath (Join-Path $Root 'firebase-debug.log') -Force -ErrorAction SilentlyContinue; return $true }
  Bad 'The upload did not finish. The message above says why. It is safe to try again.'
  if (-not (Test-Internet)) { Bad 'The internet does not answer on this computer. Check the connection.' }
  return $false
}

# After an upload: does the site answer at its address, with the files that were just uploaded?
function Test-Online([string]$url) {
  $want = [IO.File]::ReadAllText((Join-Path $Root 'app\version.txt')).Trim()
  for ($i = 0; $i -lt 4; $i++) {
    try {
      $c = (Invoke-WebRequest -UseBasicParsing -TimeoutSec 15 -Uri ($url + '/version.txt?' + (Get-Random))).Content
      if ($c -is [byte[]]) { $c = [Text.Encoding]::UTF8.GetString($c) }
      if (([string]$c).Trim() -eq $want) { return $true }
    } catch { }      # (not there yet: asked again below)
    if ($i -lt 3) { Start-Sleep -Seconds 3 }
  }
  return $false
}
