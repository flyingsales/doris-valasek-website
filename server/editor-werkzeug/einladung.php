<?php
// Erstellt einen einmaligen Link, mit dem jemand sein Editor-Passwort selbst festlegt (7 Tage gültig).
// Nur auf der Kommandozeile des Servers: php ~/private/doris-editor/einladung.php doris
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
$privat = rtrim(getenv('DORIS_EDITOR_PRIVAT') ?: '/home/flyingsa/private/doris-editor', '/');
$name = $argv[1] ?? '';
if (!preg_match('/^[a-z]{3,20}$/', $name)) { fwrite(STDERR, "Aufruf: php einladung.php <name>\n"); exit(1); }
umask(0077);
$sperre = fopen("$privat/einladungen.lock", 'c');
if (!$sperre || !flock($sperre, LOCK_EX)) { fwrite(STDERR, "Kein Zugriff auf $privat\n"); exit(1); }
$datei = "$privat/einladungen.json";
$alle = is_file($datei) ? (json_decode((string)file_get_contents($datei), true) ?: []) : [];
$alle = array_filter($alle, fn($e) => $e['bis'] > time() && $e['benutzer'] !== $name);
$code = bin2hex(random_bytes(24));
$alle[hash('sha256', $code)] = ['benutzer' => $name, 'bis' => time() + 7 * 86400];
if (file_put_contents($datei, json_encode($alle, JSON_PRETTY_PRINT)) === false) { fwrite(STDERR, "Speichern fehlgeschlagen\n"); exit(1); }
echo "https://doris-valasek.ch/editor/passwort.php?einladung=$code\n";
