<?php
// Einmalige Einrichtung der Anmeldung für den Editor doris-valasek.ch/admin/.
// Legt per «GitHub App Manifest» eine GitHub-App an (Norman klickt nur «Create» und «Install»)
// und speichert deren Zugangsdaten in ~/private/doris-cms-oauth.php.
// Funktioniert nur mit dem geheimen Schlüssel in ~/private/doris-cms-einrichten.txt und nur, solange
// noch keine Zugangsdaten existieren.
declare(strict_types=1);

$privat = dirname(__DIR__, 3) . '/private';
$ziel = $privat . '/doris-cms-oauth.php';
$schluesselDatei = $privat . '/doris-cms-einrichten.txt';
$selbst = 'https://flyingsales.ch/api/cms-einrichten.php';

header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');
header('Referrer-Policy: no-referrer');
header('Content-Type: text/html; charset=utf-8');

function seite(string $titel, string $inhalt): void {
    echo '<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        . '<title>' . htmlspecialchars($titel) . '</title>'
        . '<body style="font:18px/1.5 system-ui,sans-serif;max-width:640px;margin:10vh auto;padding:0 20px;color:#1a1a1a">'
        . '<h1 style="font-size:26px">' . htmlspecialchars($titel) . '</h1>' . $inhalt . '</body></html>';
    exit;
}

if (is_file($ziel)) {
    seite('Schon eingerichtet', '<p>Die Anmeldung für den Editor ist bereits eingerichtet. Hier gibt es nichts mehr zu tun.</p>'
        . '<p><a href="https://doris-valasek.ch/admin/">Zum Editor</a></p>');
}
$schluessel = is_file($schluesselDatei) ? trim((string)file_get_contents($schluesselDatei)) : '';
if ($schluessel === '') {
    http_response_code(403);
    seite('Nicht verfügbar', '<p>Diese Seite ist nicht aktiv.</p>');
}

session_name('doris_cms_setup');
session_set_cookie_params(['lifetime' => 1800, 'path' => '/api/', 'secure' => true, 'httponly' => true, 'samesite' => 'Lax']);
session_start();

// Schritt 2: GitHub kommt nach «Create GitHub App» mit ?code=… zurück
if (isset($_GET['code'])) {
    if (!hash_equals((string)($_SESSION['state'] ?? 'x'), (string)($_GET['state'] ?? ''))) {
        http_response_code(400);
        seite('Abgelaufen', '<p>Bitte den Link aus dem Chat noch einmal öffnen.</p>');
    }
    $code = preg_replace('/[^A-Za-z0-9_-]/', '', (string)$_GET['code']);
    $ch = curl_init('https://api.github.com/app-manifests/' . $code . '/conversions');
    curl_setopt_array($ch, [
        CURLOPT_POST => true, CURLOPT_POSTFIELDS => '', CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20,
        CURLOPT_HTTPHEADER => ['Accept: application/vnd.github+json', 'User-Agent: doris-valasek-cms', 'X-GitHub-Api-Version: 2022-11-28'],
    ]);
    $roh = curl_exec($ch);
    curl_close($ch);
    $app = is_string($roh) ? json_decode($roh, true) : null;
    if (!is_array($app) || empty($app['client_id']) || empty($app['client_secret'])) {
        seite('Hat nicht geklappt', '<p>GitHub hat die App nicht bestätigt. Bitte Claude Bescheid geben.</p>');
    }
    $inhalt = "<?php\n// GitHub-App «" . addslashes((string)$app['name']) . "» (ID " . (int)$app['id'] . "), angelegt " . date('d.m.Y H:i') . "\n"
        . 'return ' . var_export(['client_id' => $app['client_id'], 'client_secret' => $app['client_secret'], 'app_slug' => $app['slug'], 'app_id' => $app['id']], true) . ";\n";
    if (file_put_contents($ziel, $inhalt, LOCK_EX) === false) {
        seite('Hat nicht geklappt', '<p>Die Zugangsdaten konnten nicht gespeichert werden. Bitte Claude Bescheid geben.</p>');
    }
    chmod($ziel, 0600);
    file_put_contents($schluesselDatei, ''); // Einrichtung abgeschlossen: Link funktioniert nicht mehr
    unset($_SESSION['state']);
    $install = 'https://github.com/apps/' . rawurlencode((string)$app['slug']) . '/installations/new';
    seite('Fast fertig', '<p>Die App ist angelegt. <strong>Letzter Schritt:</strong> Auf den Knopf klicken, dann bei GitHub '
        . '«Only select repositories» → <strong>doris-valasek-website</strong> wählen und «Install» klicken.</p>'
        . '<p><a href="' . htmlspecialchars($install) . '" style="display:inline-block;background:#1f883d;color:#fff;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:600">Weiter zu GitHub</a></p>');
}

// Schritt 1: Knopf, der das Manifest an GitHub schickt
if (!hash_equals($schluessel, (string)($_GET['k'] ?? ''))) {
    http_response_code(403);
    seite('Nicht verfügbar', '<p>Dieser Link ist nicht gültig.</p>');
}
$_SESSION['state'] = bin2hex(random_bytes(16));
$manifest = [
    'name' => 'Editor doris-valasek.ch',
    'url' => 'https://doris-valasek.ch/admin/',
    'description' => 'Anmeldung für den Text-Editor von doris-valasek.ch (Decap CMS).',
    'redirect_url' => $selbst,
    'callback_urls' => ['https://flyingsales.ch/api/cms-auth.php'],
    'public' => false,
    'request_oauth_on_install' => false,
    'hook_attributes' => ['url' => 'https://doris-valasek.ch/', 'active' => false],
    'default_permissions' => ['contents' => 'write', 'pull_requests' => 'write', 'issues' => 'write', 'metadata' => 'read'],
];
$json = htmlspecialchars(json_encode($manifest, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), ENT_QUOTES);
seite('Editor für Doris einrichten', '<p>Ein Klick auf den Knopf öffnet GitHub. Dort unten auf den grünen Knopf <strong>«Create GitHub App for flyingsales»</strong> klicken.</p>'
    . '<form method="post" action="https://github.com/settings/apps/new?state=' . $_SESSION['state'] . '">'
    . '<input type="hidden" name="manifest" value="' . $json . '">'
    . '<button style="background:#1f883d;color:#fff;border:0;padding:12px 22px;border-radius:6px;font-size:18px;font-weight:600;cursor:pointer">Weiter zu GitHub</button></form>');
