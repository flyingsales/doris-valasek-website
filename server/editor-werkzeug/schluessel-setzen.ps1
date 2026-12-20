# Hinterlegt den GitHub-Schluessel des Editors auf dem Server. Die Eingabe bleibt unsichtbar,
# der Schluessel wird weder angezeigt noch auf diesem Computer gespeichert.
# Aufruf: powershell -ExecutionPolicy Bypass -File schluessel-setzen.ps1
$sicher = Read-Host 'GitHub-Schluessel einfuegen und Enter druecken' -AsSecureString
$zeiger = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sicher)
$t = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($zeiger).Trim()
[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($zeiger)
if ($t -notmatch '^github_pat_[A-Za-z0-9_]{30,}$') { Write-Host 'Das ist kein gueltiger Schluessel (er beginnt mit github_pat_). Nichts gespeichert.' -ForegroundColor Red; exit 1 }
$befehl = 'umask 077; read -r t; t=$(printf %s "$t" | tr -cd A-Za-z0-9_); d=$HOME/private/doris-editor; [ ${#t} -gt 40 ] && printf "<?php return [\047token\047 => \047%s\047];\n" "$t" > $d/config.neu && mv $d/config.neu $d/config.php && php -l $d/config.php > /dev/null && echo GESPEICHERT'
$antwort = $t | ssh -o BatchMode=yes flyingsa@s058.cyon.net $befehl.Replace('"', '\"')
$t = $null
if ("$antwort" -match 'GESPEICHERT') { Write-Host 'Schluessel ist auf dem Server gespeichert.' -ForegroundColor Green } else { Write-Host "Hat nicht geklappt: $antwort" -ForegroundColor Red; exit 1 }
