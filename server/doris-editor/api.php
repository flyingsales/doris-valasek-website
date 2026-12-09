<?php
// Speicher-Schnittstelle für den Editor https://flyingsales.ch/doris-editor/ (Decap CMS, Backend «proxy»).
// Doris meldet sich per Passwort an (.htaccess, Basic Auth). Dieses Skript liest und schreibt in einer
// Kopie des Repos (~/private/doris-cms-repo) und schickt Änderungen mit einem eigenen Schlüssel
// (Deploy-Key ~/.ssh/doris_cms_deploy) direkt auf main. Danach baut und veröffentlicht GitHub die Seite.
// Geschrieben werden darf NUR in Inhalts-Dateien (siehe erlaubt()). Löschen ist abgeschaltet.
declare(strict_types=1);

const REPO = '/home/flyingsa/private/doris-cms-repo';
const LOG = '/home/flyingsa/private/doris-cms-editor.log';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');

function antwort($daten, int $code = 200): void { http_response_code($code); echo json_encode($daten, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE); exit; }
function fehler(string $text, int $code = 400): void { protokoll("FEHLER $text"); antwort(['error' => $text], $code); }
function protokoll(string $z): void { @file_put_contents(LOG, date('Y-m-d H:i:s') . ' ' . $z . "\n", FILE_APPEND | LOCK_EX); }

function git(array $args, bool $pflicht = true): string {
    $cmd = 'git ' . implode(' ', array_map('escapeshellarg', $args)) . ' 2>&1';
    $alt = getcwd(); chdir(REPO);
    exec($cmd, $out, $rc);
    chdir($alt);
    $text = implode("\n", $out);
    if ($rc !== 0 && $pflicht) { protokoll("git " . implode(' ', $args) . " -> $rc: $text"); throw new RuntimeException('Git: ' . $text); }
    return $text;
}

// Neuesten Stand von GitHub holen (höchstens alle 20 Sekunden)
function aktualisieren(bool $immer = false): void {
    $marke = REPO . '/.git/editor-letzter-abgleich';
    if (!$immer && is_file($marke) && time() - filemtime($marke) < 20) return;
    git(['fetch', '-q', 'origin', 'main']);
    git(['reset', '-q', '--hard', 'origin/main']);
    touch($marke);
}

function sauber(string $p): string {
    $p = str_replace('\\', '/', $p);
    $p = ltrim($p, '/');
    if ($p === '' || str_contains($p, '..') || str_contains($p, "\0") || preg_match('#(^|/)\.#', $p)) fehler('Pfad nicht erlaubt: ' . $p);
    return $p;
}
function erlaubt(string $p): bool {
    return (bool)(preg_match('#^quelle/inhalte/[a-z0-9-]+\.json$#', $p)
        || preg_match('#^quelle/standpunkte/[a-z0-9-]+\.(de|fr|it)\.md$#', $p)
        || preg_match('#^quelle/assets/bilder/[A-Za-z0-9_-]+\.(jpe?g|png|webp)$#i', $p));
}
function lesbar(string $p): bool {
    return (bool)preg_match('#^quelle/(inhalte|standpunkte|assets/bilder)(/|$)#', $p);
}
function eintrag(string $p, ?string $label = null): array {
    $p = sauber($p);
    $voll = REPO . '/' . $p;
    if (!lesbar($p) || !is_file($voll)) return ['data' => null, 'file' => ['path' => $p, 'label' => $label, 'id' => null]];
    $inhalt = (string)file_get_contents($voll);
    return ['data' => $inhalt, 'file' => ['path' => $p, 'label' => $label, 'id' => hash('sha256', $inhalt)]];
}
function medium(string $p): array {
    $p = sauber($p);
    $voll = REPO . '/' . $p;
    if (!lesbar($p) || !is_file($voll)) fehler('Bild nicht gefunden: ' . $p, 404);
    $inhalt = (string)file_get_contents($voll);
    return ['id' => hash('sha256', $inhalt), 'content' => base64_encode($inhalt), 'encoding' => 'base64', 'path' => $p, 'name' => basename($p)];
}
function dateien(string $ordner, string $endung, int $tiefe): array {
    $ordner = rtrim(sauber($ordner), '/');
    if (!lesbar($ordner . '/')) return [];
    $liste = [];
    $gehe = function (string $rel, int $t) use (&$gehe, &$liste, $endung) {
        if ($t <= 0) return;
        foreach (@scandir(REPO . '/' . $rel) ?: [] as $n) {
            if ($n[0] === '.') continue;
            $r = $rel . '/' . $n;
            if (is_dir(REPO . '/' . $r)) $gehe($r, $t - 1);
            elseif ($endung === '' || str_ends_with($n, $endung)) $liste[] = $r;
        }
    };
    $gehe($ordner, $tiefe);
    sort($liste);
    return $liste;
}
function schreiben(string $p, string $inhalt): void {
    $p = sauber($p);
    if (!erlaubt($p)) fehler('Diese Datei darf im Editor nicht geändert werden: ' . $p, 403);
    if (str_ends_with($p, '.json') && json_decode($inhalt) === null) fehler('Ungültige Daten für ' . $p);
    if (!is_dir(dirname(REPO . '/' . $p))) fehler('Ordner fehlt: ' . $p);
    file_put_contents(REPO . '/' . $p, $inhalt, LOCK_EX);
    git(['add', '--', $p]);
}
function abschicken(string $nachricht): void {
    if (trim(git(['status', '--porcelain'])) === '') return; // nichts geändert
    git(['commit', '-q', '-m', $nachricht . "\n\nÜber den Editor flyingsales.ch/doris-editor/ gespeichert."]);
    for ($versuch = 0; $versuch < 3; $versuch++) {
        $aus = git(['push', '-q', 'origin', 'HEAD:main'], false);
        if (!preg_match('/rejected|error|fatal/i', $aus)) { protokoll('push ok: ' . $nachricht); touch(REPO . '/.git/editor-letzter-abgleich'); return; }
        git(['fetch', '-q', 'origin', 'main']);
        git(['rebase', '-q', 'origin/main']);
    }
    git(['reset', '-q', '--hard', 'origin/main'], false);
    fehler('Speichern bei GitHub fehlgeschlagen. Bitte nochmals versuchen.', 502);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') antwort(['ok' => true]);
$sperre = fopen(REPO . '/.git/editor.lock', 'c');
flock($sperre, LOCK_EX);
$body = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($body) || !isset($body['action'])) fehler('Ungültige Anfrage');
$p = is_array($body['params'] ?? null) ? $body['params'] : [];

try {
    switch ($body['action']) {
        case 'info':
            antwort(['repo' => 'doris-valasek-website', 'publish_modes' => ['simple'], 'type' => 'local_fs']);
        case 'entriesByFolder':
            aktualisieren();
            antwort(array_map(fn($f) => eintrag($f), dateien((string)$p['folder'], (string)($p['extension'] ?? ''), (int)($p['depth'] ?? 1))));
        case 'entriesByFiles':
            aktualisieren();
            antwort(array_map(fn($f) => eintrag((string)$f['path'], $f['label'] ?? null), (array)($p['files'] ?? [])));
        case 'getEntry':
            aktualisieren();
            antwort(eintrag((string)$p['path']));
        case 'persistEntry':
            aktualisieren(true);
            $daten = $p['dataFiles'] ?? [$p['entry']];
            foreach ((array)($p['assets'] ?? []) as $a) schreiben((string)$a['path'], base64_decode((string)$a['content'], true) ?: '');
            $namen = [];
            foreach ($daten as $d) {
                if (!empty($d['newPath'])) fehler('Umbenennen ist im Editor nicht möglich.');
                schreiben((string)$d['path'], (string)$d['raw']);
                $namen[] = basename((string)$d['path']);
            }
            abschicken('Editor: ' . implode(', ', $namen) . ' geändert');
            antwort(['message' => 'entry persisted']);
        case 'getMedia':
            aktualisieren();
            $liste = [];
            foreach (dateien((string)$p['mediaFolder'], '', 1) as $f) {
                if (!preg_match('/\.(jpe?g|png|webp|svg)$/i', $f) || filesize(REPO . '/' . $f) > 3_000_000) continue;
                $liste[] = medium($f);
            }
            antwort($liste);
        case 'getMediaFile':
            antwort(medium((string)$p['path']));
        case 'persistMedia':
            aktualisieren(true);
            $a = $p['asset'];
            schreiben((string)$a['path'], base64_decode((string)$a['content'], true) ?: fehler('Bild leer'));
            abschicken('Editor: Bild ' . basename((string)$a['path']) . ' hochgeladen');
            antwort(medium((string)$a['path']));
        case 'deleteFile':
        case 'deleteFiles':
            fehler('Löschen ist im Editor abgeschaltet. Bitte Norman Bescheid geben.', 403);
        case 'getDeployPreview':
            antwort(null);
        default:
            fehler('Unbekannte Aktion ' . $body['action'], 422);
    }
} catch (Throwable $e) {
    protokoll('Ausnahme: ' . $e->getMessage());
    antwort(['error' => 'Fehler auf dem Server. Bitte nochmals versuchen.'], 500);
}
