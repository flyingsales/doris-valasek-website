<?php
// Anmeldeseite und Editor für https://doris-valasek.ch/editor/
declare(strict_types=1);
require __DIR__ . '/_kern.php';

try {
    sitzung();
    $meldung = '';
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        if (!eigeneHerkunft() || !formularGueltig()) {
            http_response_code(403);
            $meldung = 'Die Seite war zu lange offen. Bitte nochmals versuchen.';
        } elseif (isset($_POST['abmelden'])) {
            abmelden();
            header('Location: /editor/', true, 303);
            exit;
        } elseif (zuVieleVersuche()) {
            http_response_code(429);
            $meldung = 'Zu viele Fehlversuche. Bitte in 15 Minuten nochmals versuchen.';
        } else {
            $name = mb_strtolower(trim((string)($_POST['benutzer'] ?? '')));
            $hash = passwortPruefen($name, (string)($_POST['passwort'] ?? ''));
            if ($hash !== null) {
                anmelden($name, $hash);
                protokoll("Anmeldung ok: $name");
                header('Location: /editor/', true, 303);
                exit;
            }
            fehlversuch();
            protokoll('Anmeldung fehlgeschlagen');
            http_response_code(401);
            $meldung = 'Benutzername oder Passwort stimmt nicht.';
        }
    }

    if (angemeldet() !== null && $meldung === '') {
        kopfzeilen();
        echo str_replace('%%FORMULAR%%', h($_SESSION['formular']), (string)file_get_contents(__DIR__ . '/editor.html'));
        exit;
    }
    seite('Anmelden', ($meldung ? '<p class="fehler" role="alert">' . h($meldung) . '</p>' : '<p>Hier änderst du die Texte deiner Website.</p>')
        . '<form method="post" action="/editor/">' . formularfeld()
        . '<label for="benutzer">Benutzername</label><input id="benutzer" name="benutzer" autocomplete="username" autocapitalize="none" spellcheck="false" required autofocus>'
        . '<label for="passwort">Passwort</label><input id="passwort" name="passwort" type="password" autocomplete="current-password" required>'
        . '<button type="submit">Anmelden</button></form>'
        . '<p><small>Passwort vergessen? Norman schickt einen neuen Link.</small></p>');
} catch (Throwable $e) {
    @protokoll('Ausnahme: ' . $e->getMessage());
    http_response_code(500);
    seite('Störung', '<p>Der Editor ist im Moment nicht erreichbar. Bitte Norman Bescheid geben.</p>');
}
