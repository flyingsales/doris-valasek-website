<?php
// Passwort für den Editor ändern (geschützt durch dieselbe Anmeldung wie der Editor).
declare(strict_types=1);

const HTPASSWD = '/home/flyingsa/private/doris-editor.htpasswd';

header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('Content-Type: text/html; charset=utf-8');

$benutzer = (string)($_SERVER['REMOTE_USER'] ?? $_SERVER['REDIRECT_REMOTE_USER'] ?? $_SERVER['PHP_AUTH_USER'] ?? '');
$meldung = '';
$erfolg = false;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $neu = (string)($_POST['neu'] ?? '');
    $wdh = (string)($_POST['wdh'] ?? '');
    if ($benutzer === '') {
        $meldung = 'Anmeldung nicht erkannt. Bitte die Seite neu laden.';
    } elseif (mb_strlen($neu) < 10) {
        $meldung = 'Das neue Passwort muss mindestens 10 Zeichen lang sein.';
    } elseif ($neu !== $wdh) {
        $meldung = 'Die beiden Passwörter stimmen nicht überein.';
    } else {
        $zeilen = file(HTPASSWD, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
        $neueZeilen = [];
        foreach ($zeilen as $z) {
            if (str_starts_with($z, $benutzer . ':')) continue;
            $neueZeilen[] = $z;
        }
        $neueZeilen[] = $benutzer . ':' . password_hash($neu, PASSWORD_BCRYPT);
        if (file_put_contents(HTPASSWD, implode("\n", $neueZeilen) . "\n", LOCK_EX) !== false) {
            $erfolg = true;
            @file_put_contents('/home/flyingsa/private/doris-cms-editor.log', date('Y-m-d H:i:s') . " Passwort geändert für $benutzer\n", FILE_APPEND);
        } else {
            $meldung = 'Speichern hat nicht geklappt. Bitte Norman Bescheid geben.';
        }
    }
}
?><!doctype html>
<html lang="de">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Passwort ändern – Editor doris-valasek.ch</title>
<style>
body{font:18px/1.5 system-ui,sans-serif;max-width:480px;margin:8vh auto;padding:0 20px;color:#1a1a1a}
label{display:block;margin:16px 0 4px;font-weight:600}
input{width:100%;box-sizing:border-box;font-size:18px;padding:10px;border:1px solid #888;border-radius:6px}
button,.knopf{display:inline-block;margin-top:20px;background:#c8102e;color:#fff;border:0;padding:12px 22px;border-radius:6px;font-size:18px;font-weight:600;cursor:pointer;text-decoration:none}
.fehler{background:#fde8e8;padding:10px 14px;border-radius:6px}
</style>
<h1>Passwort ändern</h1>
<?php if ($erfolg): ?>
<p>Dein neues Passwort ist gespeichert. Der Browser fragt dich gleich noch einmal nach Benutzername und Passwort – dann bitte das <strong>neue</strong> Passwort eingeben.</p>
<p><a class="knopf" href="./">Zum Editor</a></p>
<?php else: ?>
<p>Angemeldet als <strong><?= htmlspecialchars($benutzer) ?></strong>.</p>
<?php if ($meldung): ?><p class="fehler"><?= htmlspecialchars($meldung) ?></p><?php endif; ?>
<form method="post" autocomplete="off">
<label for="neu">Neues Passwort (mindestens 10 Zeichen)</label>
<input id="neu" name="neu" type="password" autocomplete="new-password" required minlength="10">
<label for="wdh">Neues Passwort wiederholen</label>
<input id="wdh" name="wdh" type="password" autocomplete="new-password" required minlength="10">
<button type="submit">Passwort speichern</button>
</form>
<p><a href="./">Zurück zum Editor</a></p>
<?php endif; ?>
</html>
