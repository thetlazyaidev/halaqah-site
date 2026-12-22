# Writes into app/index.html the list of files the site needs first, so that a phone fetches them all together
# and not one after another as each file asks for the next. Run it before an upload when files were added or taken away:
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/preload.ps1
# (An old list does no harm: what is missing in it is fetched a little later.)
# It also writes the mark of the drawing files into js/garden/kept.js: phones keep the garden's finished pictures, and paint them again
# only when this mark has changed. So after any change in js/garden ALWAYS run this before the upload, or phones keep showing the old pictures.
$root = Split-Path -Parent $PSScriptRoot; $js = Join-Path $root 'app\js'; $page = Join-Path $root 'app\index.html'
function Deps($p) { $t = [IO.File]::ReadAllText($p); foreach ($m in [regex]::Matches($t, '(?m)^\s*(?:import|export)\b(?!\s*\()[^;''"]*?(?:from\s*)?[''"](\.{1,2}/[^''"]+)[''"]')) { [IO.Path]::GetFullPath([IO.Path]::Combine([IO.Path]::GetDirectoryName($p), $m.Groups[1].Value)) } }
function Graph($roots, $known) { $out = New-Object Collections.Generic.List[string]; $q = @($roots); while ($q.Count) { $next = @(); foreach ($f in $q) { if ($out.Contains($f) -or $known -contains $f) { continue }; $out.Add($f); $next += @(Deps $f) }; $q = $next }; $out }
$painter = Join-Path $js 'garden\sprite-worker.js'; $made = Graph (@($painter) + ([regex]::Matches([IO.File]::ReadAllText($painter), "'(\./[\w-]+\.js)'") | % { Join-Path $js ('garden\' + $_.Groups[1].Value.Substring(2)) } | Sort-Object -Unique)) @()
$draw = $made | ? { $_ -notmatch '\\(kept|rest|old|fresh)\.js$' } | Sort-Object | % { Get-Item $_ }      # (only what the painter itself uses: a change of scene.js or lake.js leaves the kept pictures as they are)
$all = ($draw | % { (Get-FileHash $_.FullName -Algorithm SHA256).Hash }) -join ''
$mark = (([Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::ASCII.GetBytes($all)) | % { $_.ToString('x2') }) -join '').Substring(0, 10)
$kept = Join-Path $js 'garden\kept.js'; $k = [IO.File]::ReadAllText($kept)
[IO.File]::WriteAllText($kept, [regex]::Replace($k, "export const MADE = '[^']*'", "export const MADE = '$mark'"), (New-Object Text.UTF8Encoding $false))
"mark of the drawings: $mark"
$web = { param($f) $f.Substring((Join-Path $root 'app').Length + 1).Replace('\', '/') }
$first = Graph @("$js\main.js", "$js\db-firebase.js") @()
$garden = Graph (@("$js\view-portal.js", "$js\garden\scene.js") + ('plants', 'build', 'builds', 'festive', 'wild', 'back', 'palace' | % { "$js\garden\$_.js" })) $first
$dash = Graph @("$js\view-lead.js") $first; $phone = Graph @("$js\view-play.js") $first; $wall = Graph @("$js\view-tv.js") $first      # opened straight at the Teacher dashboard, a team phone's link, the big screen
$sdk = [regex]::Match([IO.File]::ReadAllText("$js\db-firebase.js"), "SDK = '([^']+)'").Groups[1].Value
$lines = @('<!-- preload: begin (written by tools/preload.ps1: the files that are needed first, so that they are fetched together) -->')
$lines += $first | % { '<link rel="modulepreload" href="' + (& $web $_) + '">' }
$lines += '<script>'
$lines += "(function () { var at = location.hash.replace(/^#\/?/, ''), kind = '', add = function (f) { var l = document.createElement('link'); l.rel = 'modulepreload'; l.href = f; document.head.appendChild(l); };"
$lines += "  try { kind = localStorage.getItem('hl.kind') || ''; } catch (e) { /* nothing kept */ }"
# A teacher this device knows (js/known.js) who opens the site from the home screen goes straight to the Teacher dashboard: the same as js/view-home.js would do a moment later.
$lines += "  try { if (at === '' && !/[?&](local|as)=/.test(location.search) && window.top === window && localStorage.getItem('hl.me')) { history.replaceState(null, '', location.pathname + location.search + '#/lead'); at = 'lead'; } } catch (e) { /* then as for anybody */ }"
# (Google's two addresses that the sign-in is looked up at: the line to them is made while the files are read)
$lines += "  if (!/[?&]local=/.test(location.search)) ['https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com'].forEach(function (u) { var l = document.createElement('link'); l.rel = 'preconnect'; l.href = u; l.crossOrigin = ''; document.head.appendChild(l); });"
$lines += "  if (!/[?&]local=/.test(location.search)) ['config.js', '" + (('firebase-app.js', 'firebase-auth.js', 'firebase-database.js' | % { $sdk + $_ }) -join "', '") + "'].forEach(add);"
$lines += "  if (at === 'class' || (at === '' && kind === 'class')) ['" + (($garden | % { & $web $_ }) -join "', '") + "'].forEach(add);"
$lines += "  else if (at === 'lead' || (at === '' && kind === 'lead')) ['" + (($dash | % { & $web $_ }) -join "', '") + "'].forEach(add);"
$lines += "  else if (at.indexOf('play/') === 0) ['" + (($phone | % { & $web $_ }) -join "', '") + "'].forEach(add);"
$lines += "  else if (at.indexOf('tv/') === 0) ['" + (($wall | % { & $web $_ }) -join "', '") + "'].forEach(add);"
$lines += '}());', '</script>', '<!-- preload: end -->'
$t = [IO.File]::ReadAllText($page); $a = $t.IndexOf('<!-- preload: begin'); $end = '<!-- preload: end -->'; $b = $t.IndexOf($end) + $end.Length
[IO.File]::WriteAllText($page, $t.Substring(0, $a) + ($lines -join "`n") + $t.Substring($b), (New-Object Text.UTF8Encoding $false))
"first: $($first.Count) files, $([int](($first | % { (Get-Item $_).Length } | Measure-Object -Sum).Sum / 1024)) KB; the garden: $($garden.Count) files, $([int](($garden | % { (Get-Item $_).Length } | Measure-Object -Sum).Sum / 1024)) KB"
($first | % { & $web $_ }) -join ' '
# The mark of the whole site, in app/version.txt: phones (sw.js) ask only for this small file after an opening, and gather the site
# again only when it has changed. So ALWAYS run this (tools/deploy.ps1 does) after the last change, before an upload.
$app = Join-Path $root 'app'
$files = Get-ChildItem $app -Recurse -File | ? { $r = & $web $_.FullName; $r -ne 'version.txt' -and $r -notmatch '^(lab|sample)/' -and $r -notmatch '(^|/)\.' } | Sort-Object FullName
$sum = ($files | % { (& $web $_.FullName) + ':' + (Get-FileHash $_.FullName -Algorithm SHA256).Hash }) -join "`n"
$site = (([Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::UTF8.GetBytes($sum)) | % { $_.ToString('x2') }) -join '').Substring(0, 16)
[IO.File]::WriteAllText((Join-Path $app 'version.txt'), $site, (New-Object Text.UTF8Encoding $false))
"mark of the site: $site ($($files.Count) files)"