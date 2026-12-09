<?php
// Anmeldung für den Editor https://doris-valasek.ch/admin/ (Decap CMS) über GitHub.
// Liegt auf cyon unter https://flyingsales.ch/api/cms-auth.php (nicht Teil des Website-Uploads).
// Zugangsdaten der GitHub-OAuth-App: ~/private/doris-cms-oauth.php (ausserhalb des Webordners):
//   <?php return ['client_id' => '…', 'client_secret' => '…'];
declare(strict_types=1);

const ERLAUBTE_SEITE = 'https://doris-valasek.ch';
const SCOPE = 'public_repo,read:user';

$cfg = require dirname(__DIR__, 3) . '/private/doris-cms-oauth.php';
$selbst = 'https://flyingsales.ch/api/cms-auth.php';

header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');
header('Referrer-Policy: no-referrer');
session_name('doris_cms');
session_set_cookie_params(['lifetime' => 600, 'path' => '/api/', 'secure' => true, 'httponly' => true, 'samesite' => 'Lax']);
session_start();

function antwort(string $status, array $inhalt): void {
    $nachricht = 'authorization:github:' . $status . ':' . json_encode($inhalt, JSON_UNESCAPED_SLASHES);
    $js = json_encode($nachricht, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP);
    $herkunft = json_encode(ERLAUBTE_SEITE);
    header('Content-Type: text/html; charset=utf-8');
    echo "<!doctype html><meta charset=utf-8><title>Anmeldung</title><p>Anmeldung … dieses Fenster schliesst sich gleich.</p><script>
(function () {
  function empfangen(e) {
    if (e.origin !== $herkunft) return;
    window.opener.postMessage($js, $herkunft);
    window.removeEventListener('message', empfangen, false);
  }
  window.addEventListener('message', empfangen, false);
  window.opener && window.opener.postMessage('authorizing:github', $herkunft);
})();
</script>";
    exit;
}

// Schritt 2: GitHub kommt mit ?code=…&state=… zurück
if (isset($_GET['code'])) {
    $state = (string)($_GET['state'] ?? '');
    if ($state === '' || !hash_equals((string)($_SESSION['state'] ?? ''), $state)) {
        antwort('error', ['message' => 'Sitzung abgelaufen. Bitte erneut anmelden.']);
    }
    unset($_SESSION['state']);
    $ch = curl_init('https://github.com/login/oauth/access_token');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => ['Accept: application/json', 'User-Agent: doris-valasek-cms'],
        CURLOPT_POSTFIELDS => http_build_query([
            'client_id' => $cfg['client_id'],
            'client_secret' => $cfg['client_secret'],
            'code' => (string)$_GET['code'],
            'redirect_uri' => $selbst,
        ]),
    ]);
    $roh = curl_exec($ch);
    curl_close($ch);
    $daten = is_string($roh) ? json_decode($roh, true) : null;
    if (!is_array($daten) || empty($daten['access_token'])) {
        antwort('error', ['message' => 'Anmeldung bei GitHub fehlgeschlagen.']);
    }
    antwort('success', ['token' => $daten['access_token'], 'provider' => 'github']);
}

// Schritt 1: Editor öffnet dieses Fenster -> weiter zu GitHub
if (($_GET['provider'] ?? 'github') !== 'github') {
    http_response_code(400);
    exit('Nur GitHub.');
}
$_SESSION['state'] = bin2hex(random_bytes(16));
header('Location: https://github.com/login/oauth/authorize?' . http_build_query([
    'client_id' => $cfg['client_id'],
    'redirect_uri' => $selbst,
    'scope' => SCOPE,
    'state' => $_SESSION['state'],
    'allow_signup' => 'false',
]));
exit;
