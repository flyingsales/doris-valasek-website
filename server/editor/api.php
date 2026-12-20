<?php
// Speicher-Schnittstelle des Editors (Decap CMS, Backend «proxy»). Nur für angemeldete Personen.
// Geschrieben werden darf NUR in Inhalts-Dateien (siehe erlaubt()). Löschen und Umbenennen sind abgeschaltet.
declare(strict_types=1);
require __DIR__ . '/_kern.php';
require __DIR__ . '/_github.php';

const BILD_MAX = 3_000_000;

kopfzeilen('application/json; charset=utf-8');

function antwort($daten, int $code = 200): never { http_response_code($code); echo json_encode($daten, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR); exit; }
function fehler(string $text, int $code = 400): never { protokoll("FEHLER $code $text"); antwort(['error' => $text], $code); }

function sauber(mixed $p): string {
    if (!is_string($p)) fehler('Pfad fehlt');
    $p = ltrim($p, '/');
    if ($p === '' || str_contains($p, '..') || !preg_match('#^[A-Za-z0-9_./-]+$#', $p) || preg_match('#(^|/)\.#', $p)) fehler('Pfad nicht erlaubt');
    return $p;
}
function erlaubt(string $p): bool {
    return (bool)(preg_match('#^quelle/inhalte/[a-z0-9-]+\.json\z#', $p)
        || preg_match('#^quelle/standpunkte/[a-z0-9-]+\.(de|fr|it)\.md\z#', $p)
        || preg_match('#^quelle/assets/bilder/[A-Za-z0-9_-]+\.(jpe?g|png|webp)\z#i', $p));
}
function lesbar(string $p): bool { return (bool)preg_match('#^quelle/(inhalte|standpunkte|assets/bilder)(/|\z)#', $p); }

function eintraege(Github $g, array $liste): array {
    $alle = $g->dateien();
    $shas = [];
    foreach ($liste as [$p]) if (lesbar($p) && isset($alle[$p])) $shas[] = $alle[$p]['sha'];
    $inhalt = $g->inhalte($shas);
    return array_map(function ($e) use ($alle, $inhalt) {
        [$p, $label] = $e;
        $d = lesbar($p) && isset($alle[$p]) ? $inhalt[$alle[$p]['sha']] : null;
        return ['data' => $d, 'file' => ['path' => $p, 'label' => $label, 'id' => $d === null ? null : $alle[$p]['sha']]];
    }, $liste);
}
function imOrdner(Github $g, string $ordner, string $endung, int $tiefe): array {
    $ordner = rtrim($ordner, '/');
    if (!lesbar($ordner)) return [];
    $l = array_filter(array_keys($g->dateien()), fn($p) => str_starts_with($p, "$ordner/")
        && substr_count(substr($p, strlen($ordner) + 1), '/') < $tiefe && ($endung === '' || str_ends_with($p, $endung)));
    sort($l);
    return array_values($l);
}
function medien(Github $g, array $pfade): array {
    $alle = $g->dateien();
    $pfade = array_values(array_filter($pfade, fn($p) => lesbar($p) && isset($alle[$p]) && $alle[$p]['size'] <= BILD_MAX));
    $inhalt = $g->inhalte(array_map(fn($p) => $alle[$p]['sha'], $pfade));
    return array_map(fn($p) => ['id' => $alle[$p]['sha'], 'content' => base64_encode($inhalt[$alle[$p]['sha']]), 'encoding' => 'base64', 'path' => $p, 'name' => basename($p)], $pfade);
}
function geprueft(string $p, string $inhalt): string {
    if (!erlaubt($p)) fehler('Diese Datei darf im Editor nicht geändert werden', 403);
    if (str_ends_with($p, '.json')) {
        if (!is_array(json_decode($inhalt, true))) fehler('Ungültige Daten');
    } elseif (str_ends_with($p, '.md')) {
        if (!mb_check_encoding($inhalt, 'UTF-8') || trim($inhalt) === '') fehler('Ungültiger Text');
    } else {
        if (strlen($inhalt) > BILD_MAX) fehler('Das Bild ist zu gross (höchstens 3 MB).', 413);
        $info = @getimagesizefromstring($inhalt);
        if (!$info || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) fehler('Das ist kein gültiges Bild (JPG, PNG oder WebP).');
    }
    return $inhalt;
}
function bild(array $a): array {
    $p = sauber($a['path'] ?? null);
    return [$p, geprueft($p, (string)base64_decode((string)($a['content'] ?? ''), true))];
}

try {
    sitzung();
    $name = angemeldet();
    session_write_close(); // Sitzung nicht blockieren, der Editor fragt mehrfach gleichzeitig
    if ($name === null) antwort(['error' => 'Bitte neu anmelden: Seite neu laden.'], 401);
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') antwort(['error' => 'Nur POST'], 405);
    if (!eigeneHerkunft() || !str_starts_with((string)($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json')) fehler('Anfrage nicht erlaubt', 403);

    $body = json_decode((string)file_get_contents('php://input'), true);
    if (!is_array($body) || !is_string($body['action'] ?? null)) fehler('Ungültige Anfrage');
    $p = is_array($body['params'] ?? null) ? $body['params'] : [];
    $g = new Github();

    switch ($body['action']) {
        case 'info':
            antwort(['repo' => 'doris-valasek-website', 'publish_modes' => ['simple'], 'type' => 'local_fs']);
        case 'entriesByFolder':
            antwort(eintraege($g, array_map(fn($f) => [$f, null], imOrdner($g, sauber($p['folder'] ?? null), (string)($p['extension'] ?? ''), (int)($p['depth'] ?? 1)))));
        case 'entriesByFiles':
            antwort(eintraege($g, array_map(fn($f) => [sauber($f['path'] ?? null), $f['label'] ?? null], array_values((array)($p['files'] ?? [])))));
        case 'getEntry':
            antwort(eintraege($g, [[sauber($p['path'] ?? null), null]])[0]);
        case 'persistEntry':
            $neu = [];
            foreach ((array)($p['assets'] ?? []) as $a) { [$pfad, $inhalt] = bild((array)$a); $neu[$pfad] = $inhalt; }
            $namen = [];
            foreach ((array)($p['dataFiles'] ?? [$p['entry'] ?? []]) as $d) {
                $pfad = sauber($d['path'] ?? null);
                if (!empty($d['newPath']) && sauber($d['newPath']) !== $pfad) fehler('Umbenennen ist im Editor nicht möglich.');
                $neu[$pfad] = geprueft($pfad, (string)($d['raw'] ?? ''));
                $namen[] = basename($pfad);
            }
            if (!$namen) fehler('Nichts zu speichern');
            $ok = $g->speichern($neu, 'Editor: ' . implode(', ', $namen) . " geändert\n\nÜber den Editor doris-valasek.ch/editor/ gespeichert ($name).");
            protokoll(($ok ? 'gespeichert: ' : 'unverändert: ') . implode(', ', $namen) . " ($name)");
            antwort(['message' => 'entry persisted']);
        case 'getMedia':
            antwort(medien($g, array_filter(imOrdner($g, sauber($p['mediaFolder'] ?? null), '', 1), fn($f) => preg_match('/\.(jpe?g|png|webp|svg)\z/i', $f))));
        case 'getMediaFile':
            antwort(medien($g, [sauber($p['path'] ?? null)])[0] ?? fehler('Bild nicht gefunden', 404));
        case 'persistMedia':
            [$pfad, $inhalt] = bild((array)($p['asset'] ?? []));
            $g->speichern([$pfad => $inhalt], 'Editor: Bild ' . basename($pfad) . " hochgeladen\n\nÜber den Editor doris-valasek.ch/editor/ gespeichert ($name).");
            protokoll("Bild gespeichert: $pfad ($name)");
            antwort(medien($g, [$pfad])[0]);
        case 'deleteFile':
        case 'deleteFiles':
            fehler('Löschen ist im Editor abgeschaltet. Bitte Norman Bescheid geben.', 403);
        case 'getDeployPreview':
            antwort(null);
        default:
            fehler('Unbekannte Aktion', 422);
    }
} catch (Throwable $e) {
    @protokoll('Ausnahme: ' . $e->getMessage());
    antwort(['error' => 'Fehler auf dem Server. Der Text ist noch nicht gespeichert. Bitte nochmals versuchen.'], 500);
}
