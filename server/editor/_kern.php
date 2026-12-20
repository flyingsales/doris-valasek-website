<?php
// Gemeinsame Teile des Editors https://doris-valasek.ch/editor/ (Anmeldung, Sitzung, Einladungen).
// Alle Geheimnisse und Daten liegen ausserhalb der Website in PRIVAT, nie im Repo.
declare(strict_types=1);

define('PRIVAT', rtrim(getenv('DORIS_EDITOR_PRIVAT') ?: '/home/flyingsa/private/doris-editor', '/'));
const SITZUNG_TAGE = 14;
const FEHLVERSUCHE_PRO_IP = 8;        // innert 15 Minuten
const FEHLVERSUCHE_GESAMT = 60;       // innert 15 Minuten, über alle Anschlüsse
const PASSWORT_MIN = 10;

function kopfzeilen(string $typ = 'text/html; charset=utf-8'): void {
    header('Content-Type: ' . $typ);
    header('Cache-Control: no-store');
    header('X-Robots-Tag: noindex, nofollow');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header("Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
    header('Referrer-Policy: same-origin');
}

function protokoll(string $z): void {
    $z = preg_replace('/[\r\n]+/', ' ', $z);
    @file_put_contents(PRIVAT . '/editor.log', date('Y-m-d H:i:s') . ' ' . mb_substr($z, 0, 400) . "\n", FILE_APPEND | LOCK_EX);
}

// JSON-Datei in PRIVAT unter Sperre lesen und (falls $aendern etwas zurückgibt) neu schreiben
function daten(string $name, ?callable $aendern = null): array {
    $sperre = fopen(PRIVAT . "/$name.lock", 'c');
    if (!$sperre) throw new RuntimeException("Kein Zugriff auf $name");
    flock($sperre, $aendern ? LOCK_EX : LOCK_SH);
    $datei = PRIVAT . "/$name.json";
    $d = is_file($datei) ? json_decode((string)file_get_contents($datei), true) : [];
    if (!is_array($d)) throw new RuntimeException("$name.json ist beschädigt");
    if ($aendern) {
        $d = $aendern($d);
        $neu = $datei . '.neu';
        if (file_put_contents($neu, json_encode($d, JSON_PRETTY_PRINT)) === false) throw new RuntimeException("$name.json nicht schreibbar");
        chmod($neu, 0600);
        rename($neu, $datei);
    }
    flock($sperre, LOCK_UN);
    return $d;
}

function sicher(): bool {
    return ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['SERVER_PORT'] ?? '') === '443';
}

function sitzung(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $ordner = PRIVAT . '/sitzungen';
    if (!is_dir($ordner)) mkdir($ordner, 0700);
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.gc_maxlifetime', (string)(SITZUNG_TAGE * 86400));
    ini_set('session.gc_probability', '1');
    ini_set('session.gc_divisor', '100');
    session_save_path($ordner);
    session_name('doris_editor');
    session_set_cookie_params(['lifetime' => SITZUNG_TAGE * 86400, 'path' => '/editor/', 'secure' => sicher(), 'httponly' => true, 'samesite' => 'Lax']);
    session_start();
    $_SESSION['formular'] ??= bin2hex(random_bytes(16));
}

// Wer ist angemeldet? Nach einer Passwortänderung gelten ältere Sitzungen nicht mehr.
function angemeldet(): ?string {
    $name = $_SESSION['benutzer'] ?? null;
    if (!is_string($name) || ($_SESSION['seit'] ?? 0) < time() - SITZUNG_TAGE * 86400) return null;
    $hash = daten('benutzer')[$name]['hash'] ?? '';
    return $hash !== '' && hash_equals(hash('sha256', $hash), (string)($_SESSION['stand'] ?? '')) ? $name : null;
}

function anmelden(string $name, string $hash): void {
    session_regenerate_id(true);
    $_SESSION['benutzer'] = $name;
    $_SESSION['stand'] = hash('sha256', $hash);
    $_SESSION['seit'] = time();
    $_SESSION['formular'] = bin2hex(random_bytes(16));
}

function abmelden(): void {
    $_SESSION = [];
    session_regenerate_id(true);
    $_SESSION['formular'] = bin2hex(random_bytes(16));
}

// Schutz vor untergeschobenen Anfragen fremder Websites (CSRF)
function eigeneHerkunft(): bool {
    $herkunft = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
    $stelle = (string)($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '');
    if ($stelle !== '' && $stelle !== 'same-origin') return false;
    if ($herkunft === '' || $herkunft === 'null') return $stelle === 'same-origin';
    $teile = parse_url($herkunft);
    $host = ($teile['host'] ?? '') . (isset($teile['port']) ? ':' . $teile['port'] : '');
    return hash_equals((string)($_SERVER['HTTP_HOST'] ?? ''), $host);
}
function formularGueltig(): bool {
    return hash_equals((string)($_SESSION['formular'] ?? '-'), (string)($_POST['formular'] ?? ''));
}

// Bremse gegen Passwort-Raten. Adressen werden nur als Prüfsumme gespeichert.
function zuVieleVersuche(): bool {
    $v = daten('versuche');
    $grenze = time() - 900;
    $ip = substr(hash('sha256', 'editor' . ($_SERVER['REMOTE_ADDR'] ?? '')), 0, 20);
    $alle = 0;
    foreach ($v as $k => $zeiten) {
        $n = count(array_filter((array)$zeiten, fn($t) => $t > $grenze));
        if ($k === $ip && $n >= FEHLVERSUCHE_PRO_IP) return true;
        $alle += $n;
    }
    return $alle >= FEHLVERSUCHE_GESAMT;
}
function fehlversuch(): void {
    $ip = substr(hash('sha256', 'editor' . ($_SERVER['REMOTE_ADDR'] ?? '')), 0, 20);
    daten('versuche', function (array $v) use ($ip) {
        $grenze = time() - 900;
        $v[$ip][] = time();
        return array_filter(array_map(fn($z) => array_values(array_filter((array)$z, fn($t) => $t > $grenze)), $v));
    });
}

function passwortPruefen(string $name, string $passwort): ?string {
    $hash = daten('benutzer')[$name]['hash'] ?? null;
    // Auch bei unbekanntem Namen rechnen, damit die Antwortzeit nichts verrät
    $ok = password_verify($passwort, $hash ?? '$2y$12$C6UzMDM.H6dfI/f/IKcEeO7ZBnQ0nJwQb1l6yq1m0mQ7yq5h0mZyK');
    return $ok && $hash !== null ? $hash : null;
}
function passwortSpeichern(string $name, string $passwort): string {
    $hash = password_hash($passwort, PASSWORD_BCRYPT, ['cost' => 12]);
    daten('benutzer', function (array $b) use ($name, $hash) { $b[$name] = ['hash' => $hash, 'geaendert' => date('c')]; return $b; });
    return $hash;
}
function passwortFehler(string $neu, string $wdh): string {
    if (mb_strlen($neu) < PASSWORT_MIN) return 'Das neue Passwort muss mindestens ' . PASSWORT_MIN . ' Zeichen lang sein.';
    if (strlen($neu) > 72) return 'Das neue Passwort ist zu lang (höchstens 72 Zeichen).';
    if ($neu !== $wdh) return 'Die beiden Passwörter stimmen nicht überein.';
    return '';
}

// Einladung: einmaliger Link, mit dem die Person ihr Passwort selbst festlegt
function einladungFuer(string $code): ?string {
    if (!preg_match('/^[a-f0-9]{48}$/', $code)) return null;
    $e = daten('einladungen')[hash('sha256', $code)] ?? null;
    return $e && $e['bis'] > time() ? $e['benutzer'] : null;
}
function einladungVerbrauchen(string $code): ?string {
    $name = null;
    daten('einladungen', function (array $alle) use ($code, &$name) {
        $k = hash('sha256', $code);
        if (isset($alle[$k]) && $alle[$k]['bis'] > time()) $name = $alle[$k]['benutzer'];
        unset($alle[$k]);
        return array_filter($alle, fn($e) => $e['bis'] > time());
    });
    return $name;
}

function h(string $s): string { return htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); }

function seite(string $titel, string $inhalt): void {
    kopfzeilen();
    echo '<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
        . '<meta name="robots" content="noindex, nofollow"><title>' . h($titel) . ' – doris-valasek.ch</title><style>'
        . 'body{font:18px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;margin:0;background:#eef0f2;color:#1c2740}'
        . 'main{max-width:420px;margin:8vh auto;padding:28px;background:#fff;border-radius:14px;box-shadow:0 10px 30px rgba(28,39,64,.12)}'
        . '@media(max-width:480px){main{margin:16px}}h1{font:700 28px/1.2 Georgia,serif;margin:0 0 12px}'
        . 'label{display:block;margin:16px 0 4px;font-weight:600}input{width:100%;box-sizing:border-box;font-size:18px;padding:11px;border:1px solid #737d92;border-radius:8px}'
        . 'button{margin-top:22px;width:100%;background:#c8102e;color:#fff;border:0;padding:13px;border-radius:8px;font:600 18px system-ui,sans-serif;cursor:pointer}button:hover{background:#a50d26}'
        . ':focus-visible{outline:3px solid #2b6cb0;outline-offset:2px}a{color:#1c2740}.fehler{background:#fde8e8;color:#8a1020;padding:10px 14px;border-radius:8px}.gut{background:#e6f4ea;color:#14532d;padding:10px 14px;border-radius:8px}'
        . '</style></head><body><main><h1>' . h($titel) . '</h1>' . $inhalt . '</main></body></html>';
}
function formularfeld(): string { return '<input type="hidden" name="formular" value="' . h($_SESSION['formular']) . '">'; }
