# Puts this copy of the site online in YOUR OWN Firebase project. Start it with set-up.cmd (double-click).
# It explains each step before doing it, and it can be run again safely at any time (also to change the site's name).
# What it cannot do (Google allows these only by hand, in the Firebase console; README.md explains each click):
#   making the Firebase project, making its Realtime Database, and (maybe) switching on the sign-in kinds.
# (Plain ASCII on purpose: Windows PowerShell 5.1 reads a script without a BOM in the old code page.)
$ErrorActionPreference = 'Continue'
. (Join-Path $PSScriptRoot 'common.ps1')
if (-not (Test-Folder)) { return }
Set-Location -LiteralPath $Root

Say 'This puts your copy of the site online, in your own free Google Firebase project.'
Say 'Before you start, you should already have made, in the Firebase console (https://console.firebase.google.com):'
Say '  1. a project,  2. a Realtime Database in it,  3. the Email/Password and Anonymous sign-in kinds switched on,'
Say '  4. a web app in it.  README.md explains each of these.'
Say 'Never type a password into this window. Google asks for it only on its own sign-in page in your browser.'
Say 'You can stop at any time by closing this window, and start again later by double-clicking set-up.cmd.'
if (-not (Ask-YesNo 'Ready to begin?')) { Say 'Nothing was changed. Run set-up.cmd again when you are ready.'; return }
if (-not (Test-Internet)) {
  Warn 'The internet does not seem to answer on this computer. Check the connection first.'
  if (-not (Ask-YesNo 'Go on anyway?')) { Say 'Nothing was changed.'; return }
}

# ---------------------------------------------------------------------------------------------------------------
Title 'Step 1 of 9: the Firebase tool'
Say 'The Firebase tool is Google''s official program that uploads a site to Firebase. This step finds it, or downloads it.'
$fb = Find-Firebase
if (-not $fb) { return }

# ---------------------------------------------------------------------------------------------------------------
Title 'Step 2 of 9: sign the Firebase tool in to your Google account'
Say 'Your browser will open on Google''s sign-in page. Choose the SAME Google account that owns your Firebase project,'
Say 'and press Allow. You sign in on Google''s page, never in this window.'
Say 'If this window first asks about usage information or about Gemini, either answer is fine (type N, then Enter).'
Say 'If no browser opens, copy the long address that this window shows into your browser.'
Say 'If you closed the browser page before you finished, close this window too and double-click set-up.cmd again.'
Wait-Enter 'Read the lines above.'
$code = Invoke-Firebase $fb @('login')
if ($code -ne 0) { Bad 'Signing in did not finish. Run set-up.cmd again, and finish the sign-in in the browser.'; if (-not (Test-Internet)) { Explain-Failure '' }; return }
if (-not (Ask-YesNo 'Is the Google account shown above the one that owns your Firebase project?')) {
  Say 'Signing the Firebase tool out, then in again: choose the right Google account in the browser.'
  [void](Invoke-Firebase $fb @('logout'))
  $code = Invoke-Firebase $fb @('login')
  if ($code -ne 0) { Bad 'Signing in did not finish. Run set-up.cmd again, and finish the sign-in in the browser.'; return }
}

# ---------------------------------------------------------------------------------------------------------------
Title 'Step 3 of 9: choose your project'
Say 'Asking Google for the Firebase projects this account can use...'
$r = Ask-Firebase $fb @('projects:list')
if (-not $r.Ok) {
  Bad 'Google did not give the list of projects.'
  Explain-Failure $r.Error
  Say 'Nothing was changed. If you are not sure why, run set-up.cmd again and answer N when it asks about the Google account: that signs you in afresh.'
  return
}
$list = @($r.Result | Where-Object { $_ -and $_.projectId })
if ($list.Count -eq 0) {
  Bad 'This Google account has no Firebase project yet.'
  Bad 'Make one first in the Firebase console (README.md, "Make your Firebase project"), then run set-up.cmd again.'
  Bad 'If you did make one, you are signed in with another Google account: run set-up.cmd again and answer N when it asks about the account.'
  return
}
$before = Get-ProjectId
for ($i = 0; $i -lt $list.Count; $i++) {
  $last = ''; if ($list[$i].projectId -eq $before) { $last = '   <- this folder uses it now' }
  Say ('  ' + ($i + 1) + '.  ' + $list[$i].displayName + '   (project ID: ' + $list[$i].projectId + ')' + $last)
}
$project = [string]$list[(Ask-Number 'Type the number of the project for this site, then press Enter' $list.Count) - 1].projectId
if ($before -and $before -ne $project) {
  Warn ('Until now this folder belonged to the project "' + $before + '". The site there stays as it is; from now on this folder is for "' + $project + '".')
  if (-not (Ask-YesNo 'Is that what you want?')) { Say 'Nothing was changed.'; return }
}
Write-Plain (Join-Path $Root '.firebaserc') ("{`n  `"projects`": {`n    `"default`": `"" + $project + "`"`n  }`n}`n")
Good ('This folder now uploads to the project "' + $project + '" (written in the file .firebaserc).')

# ---------------------------------------------------------------------------------------------------------------
Title 'Step 4 of 9: the database'
Say 'The site keeps its live data (lessons, accounts, the gardens) in a Firebase Realtime Database. Checking it is there...'
$db = $null
while (-not $db) {
  $r = Ask-Firebase $fb @('database:instances:list', '--project', $project)
  $found = @($r.Result | Where-Object { $_ -and $_.databaseUrl })
  $db = @($found | Where-Object { $_.type -eq 'DEFAULT_DATABASE' }) + $found | Select-Object -First 1
  if ($db) { Good 'The database is there.'; break }
  if (-not $r.Ok -and -not (Test-Internet)) { Explain-Failure ''; return }
  Warn 'No Realtime Database was found in this project yet. It can only be made by hand:'
  Warn '  In the Firebase console, open your project, find "Realtime Database" in the menu on the left'
  Warn '  (under "Databases & Storage" or "Build"; or type it into the search box at the top), press "Create database",'
  Warn '  choose the place nearest you, choose "Start in locked mode", and finish.'
  Warn '  ("Firestore" is another kind of database: the site does not use it.)'
  if (-not (Ask-YesNo 'Have you made it now? (N stops here; nothing is lost)')) { Say 'Run set-up.cmd again after making it.'; return }
}

# ---------------------------------------------------------------------------------------------------------------
Title 'Step 5 of 9: the site''s settings for your project'
Say 'The site needs your project''s "web app" settings (they are not secret: every visitor''s browser receives them).'
Say 'They are written into the file app\config.js.'
$cfgPath = Join-Path $Root 'app\config.js'
$current = ''
if (Test-Path -LiteralPath $cfgPath) { $current = [IO.File]::ReadAllText($cfgPath) }
$whole = $true
foreach ($k in 'apiKey', 'appId', 'databaseURL') { if ($current -notmatch ('(?m)^\s*' + $k + '\s*:\s*"[^"]+"')) { $whole = $false } }
if ($whole -and $current -match ('(?m)^\s*projectId\s*:\s*"' + [regex]::Escape($project) + '"')) {
  Good 'app\config.js already holds the settings of this project: kept.'
} else {
  $cfg = $null
  $r = Ask-Firebase $fb @('apps:list', 'WEB', '--project', $project)
  $apps = @($r.Result | Where-Object { $_ -and $_.appId })
  if ($r.Ok -and $apps.Count -eq 0) {
    Say 'This project has no web app yet. The Firebase tool can make one now (it is only a name inside your project).'
    if (Ask-YesNo 'Make a web app called "site" now?') {
      [void](Invoke-Firebase $fb @('apps:create', 'WEB', 'site', '--project', $project))
      $r = Ask-Firebase $fb @('apps:list', 'WEB', '--project', $project)
      $apps = @($r.Result | Where-Object { $_ -and $_.appId })
    }
  }
  if ($apps.Count -gt 0) {
    $app = $apps[0]
    if ($apps.Count -gt 1) {
      for ($i = 0; $i -lt $apps.Count; $i++) { Say ('  ' + ($i + 1) + '.  ' + $apps[$i].displayName) }
      $app = $apps[(Ask-Number 'Type the number of the web app to use (any of them works), then press Enter' $apps.Count) - 1]
    }
    Say 'Fetching its settings...'
    $r = Ask-Firebase $fb @('apps:sdkconfig', 'WEB', [string]$app.appId, '--project', $project)
    if ($r.Ok -and $r.Result) {
      $text = ''
      if ($r.Result.sdkConfig) { $text = ($r.Result.sdkConfig | ConvertTo-Json -Compress) } else { $text = [string]$r.Result.fileContents }
      $cfg = [ordered]@{}
      foreach ($m in [regex]::Matches($text, '"?(\w+)"?\s*:\s*"([^"]*)"')) { $cfg[$m.Groups[1].Value] = $m.Groups[2].Value }
      if (-not $cfg['apiKey']) { $cfg = $null }
    }
  }
  if (-not $cfg) {
    Warn 'The settings could not be fetched by the tool, so please copy them from the console:'
    Warn '  Firebase console > the gear beside "Project Overview" > Project settings > General > "Your apps" >'
    Warn '  your web app > "SDK setup and configuration" > Config. Copy the part from "const firebaseConfig = {" to "};"'
    Say 'Paste it into THIS window (right-click pastes), then press Enter.'
    $lines = @()
    while ($true) { $l = [string](Read-Host); if ($l -match '^\s*\}') { break }; if ($l.Trim() -eq '' -and $lines.Count) { break }; $lines += $l }
    # What was pasted after the "}" must not answer the next questions.
    try { Start-Sleep -Milliseconds 400; while ([Console]::KeyAvailable) { [void][Console]::ReadKey($true) } } catch { }
    $cfg = [ordered]@{}
    foreach ($m in [regex]::Matches(($lines -join "`n"), '"?(\w+)"?\s*:\s*["'']([^"'']*)["'']')) { $cfg[$m.Groups[1].Value] = $m.Groups[2].Value }
  }
  $cfg['databaseURL'] = [string]$db.databaseUrl
  if (-not $cfg['authDomain']) { $cfg['authDomain'] = $project + '.firebaseapp.com' }
  foreach ($k in 'apiKey', 'projectId', 'appId', 'databaseURL') {
    if (-not $cfg[$k]) { Bad ('The settings have no "' + $k + '". Nothing was written. Run set-up.cmd again.'); return }
  }
  if ($cfg['projectId'] -ne $project) { Bad ('These settings belong to another project ("' + $cfg['projectId'] + '"). Nothing was written. Run set-up.cmd again.'); return }
  $order = 'apiKey', 'authDomain', 'databaseURL', 'projectId', 'storageBucket', 'messagingSenderId', 'appId', 'measurementId'
  $body = @()
  foreach ($k in $order) { if ($cfg[$k]) { $body += ('  ' + $k + ': ' + ($cfg[$k] | ConvertTo-Json)) } }
  $js = "// Online settings: they tell the site which Firebase project it belongs to (written by set-up.cmd).`n" +
        "// They are not secrets: every visitor's browser receives them. What protects the data is the rules in database.rules.json.`n" +
        "// Setting this back to null puts the site in `"Not online yet`" mode: everything is then kept only in the browser.`n" +
        "export const firebaseConfig = {`n" + ($body -join ",`n") + "`n};`n"
  Write-Plain $cfgPath $js
  Good 'Written: app\config.js'
}

# ---------------------------------------------------------------------------------------------------------------
Title 'Step 6 of 9: the web address'
Say 'Checking that your project has its web address (Firebase Hosting)...'
$site = Get-Site $fb $project
if (-not $site.Url) {
  Say 'It has none yet. Asking the Firebase tool to make it...'
  [void](Invoke-Firebase $fb @('hosting:sites:create', $project, '--project', $project, '--non-interactive'))
  $site = Get-Site $fb $project
}
while (-not $site.Url) {
  Warn 'That did not work here. Please do it by hand: in the Firebase console, find "Hosting" in the menu on the left'
  Warn '(under "Hosting & Serverless" or "Build", or use the search box), press "Get started", and press Next through'
  Warn 'its steps until it says you are done. You do not need to type any of the commands it shows.'
  if (-not (Ask-YesNo 'Is that done now? (N stops here; nothing is lost)')) { Say 'Run set-up.cmd again after doing it.'; return }
  $site = Get-Site $fb $project
}
$url = $site.Url
Good ('Your site''s address will be:  ' + $url)

# ---------------------------------------------------------------------------------------------------------------
Title 'Step 7 of 9: the sign-in kinds'
Say 'The site needs two kinds of sign-in switched on in your project: Email/Password (teachers and students) and'
Say 'Anonymous (team phones and the big screen). README.md shows how to switch them on in the console.'
if (Ask-YesNo 'Have you already switched both on in the Firebase console?') {
  Good 'Good.'
} else {
  Say 'The Firebase tool can try to switch them on for you now.'
  $code = Invoke-Firebase $fb @('deploy', '--only', 'auth', '--project', $project, '--non-interactive')
  if ($code -eq 0) { Good 'Switched on. (You can see them in the console, under Authentication > Sign-in method.)' }
  else {
    Warn 'The tool could not do it here, so please do it by hand: in the Firebase console, open Authentication'
    Warn '(under "Security" or "Build", or use the search box), press "Get started" if it shows, open "Sign-in method",'
    Warn 'switch on "Email/Password" (the first switch only) and save, then add "Anonymous", switch it on and save.'
    Wait-Enter 'When that is done,'
  }
}

# ---------------------------------------------------------------------------------------------------------------
Title 'Step 8 of 9: the name of your site'
$old = Get-SiteName
$now = $old; if (-not $now) { $now = $KitName }
Say 'Visitors see this name on the browser tab, under the icon on a phone''s home screen, and at the top of the pages.'
Say 'Up to 24 letters; about 12 fit under an icon. No street, no phone number: anyone can read it.'
$name = $now
while ($true) {
  $name = Tidy-Name ([string](Read-Host ('Type a name, or press Enter to keep "' + $now + '"')))
  if (-not $name) { $name = $now }
  if ($name.Length -gt 24) { Say ('That is ' + $name.Length + ' letters. Please choose a name of 24 or fewer.'); continue }
  if ($name -eq $now -or (Ask-YesNo ('The name will be: ' + $name + '   Is that right?'))) { break }
}
if ($old -or $name -cne $KitName) {
  Write-Plain $NamePath ($name + "`n")
  $missed = Set-SiteName (Join-Path $Root 'app') $name
  if ($missed.Count) { Warn ('The name could not be put in: ' + ($missed -join ', ') + '. The site still works.') }
  Good ('The name is "' + $name + '" (kept in the file site-name.txt).')
} else { Good ('The name stays "' + $KitName + '".') }

# ---------------------------------------------------------------------------------------------------------------
Title 'Step 9 of 9: upload the site'
if (-not (Prepare-Files $fb)) { return }
Say 'Now the database rules (who may read and write what) and the site itself are uploaded to your project.'
if (-not (Ask-YesNo 'Upload now?')) { Say 'Nothing was uploaded. Run set-up.cmd again when you are ready.'; return }
if (-not (Upload-Site $fb $project)) { Say 'Run set-up.cmd again: it remembers what is already done.'; return }

Title 'Finished'
if (Test-Online $url) { Good ('Your site is online, and it answers at:  ' + $url) }
else { Good ('Your site was uploaded to:  ' + $url); Say 'It did not answer yet. That can take a few minutes the first time: open the address in your browser.' }
Say 'Next, straight away:'
Say ('  1. Open  ' + $url + '/#/signin  and press "First time here? Create the organizer''s account".')
Say '     The FIRST account made on your site becomes its organizer, so do this before you give anyone the address.'
Say '     Use an email you can open, and a long password that you type only into your own site, never into a chat.'
Say '  2. To add teachers and let students in: Teacher dashboard > People.'
Say '  3. For other languages: Teacher dashboard > Settings > This site > Languages.'
if (Ask-YesNo 'Open that page in your browser now?') { Start-Process ($url + '/#/signin') }
