<?php
// Passwort ändern (angemeldet) oder erstmals festlegen (mit Einladungslink)
declare(strict_types=1);
require __DIR__ . '/_kern.php';

try {
    sitzung();
    $code = (string)($_POST['einladung'] ?? $_GET['einladung'] ?? '');
    $eingeladen = $code !== '' ? einladungFuer($code) : null;
    $name = $code !== '' ? $eingeladen : angemeldet();

    if ($name === null) {
        if ($code === '') { header('Location: /editor/', true, 303); exit; }
        http_response_code(410);
        seite('Link abgelaufen', '<p>Dieser Link wurde schon benutzt oder ist abgelaufen. Norman schickt gern einen neuen.</p><p><a href="/editor/">Zur Anmeldung</a></p>');
        exit;
    }

    $meldung = '';
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $neu = (string)($_POST['neu'] ?? '');
        $meldung = passwortFehler($neu, (string)($_POST['wdh'] ?? ''));
        if (!eigeneHerkunft() || !formularGueltig()) {
            http_response_code(403);
            $meldung = 'Die Seite war zu lange offen. Bitte nochmals versuchen.';
        } elseif ($eingeladen === null && zuVieleVersuche()) {
            http_response_code(429);
            $meldung = 'Zu viele Fehlversuche. Bitte in 15 Minuten nochmals versuchen.';
        } elseif ($eingeladen === null && passwortPruefen($name, (string)($_POST['alt'] ?? '')) === null) {
            fehlversuch();
            $meldung = 'Das bisherige Passwort stimmt nicht.';
        } elseif ($meldung === '') {
            if ($eingeladen !== null && einladungVerbrauchen($code) === null) throw new RuntimeException('Einladung schon verbraucht');
            anmelden($name, passwortSpeichern($name, $neu));
            protokoll("Passwort gesetzt: $name");
            seite('Passwort gespeichert', '<p class="gut">Dein Passwort ist gespeichert, du bist angemeldet.</p><p>Benutzername: <strong>' . h($name) . '</strong></p><p><a href="/editor/">Zum Editor</a></p>');
            exit;
        }
    }
    seite($eingeladen !== null ? 'Passwort festlegen' : 'Passwort ändern',
        '<p>Benutzername: <strong>' . h($name) . '</strong></p>' . ($meldung ? '<p class="fehler" role="alert">' . h($meldung) . '</p>' : '')
        . '<form method="post" action="/editor/passwort.php">' . formularfeld()
        . '<input type="hidden" name="benutzer" value="' . h($name) . '" autocomplete="username">'
        . ($eingeladen !== null ? '<input type="hidden" name="einladung" value="' . h($code) . '">'
            : '<label for="alt">Bisheriges Passwort</label><input id="alt" name="alt" type="password" autocomplete="current-password" required>')
        . '<label for="neu">Neues Passwort (mindestens ' . PASSWORT_MIN . ' Zeichen)</label><input id="neu" name="neu" type="password" autocomplete="new-password" required minlength="' . PASSWORT_MIN . '">'
        . '<label for="wdh">Neues Passwort wiederholen</label><input id="wdh" name="wdh" type="password" autocomplete="new-password" required minlength="' . PASSWORT_MIN . '">'
        . '<button type="submit">Speichern</button></form>'
        . ($eingeladen === null ? '<p><a href="/editor/">Zurück zum Editor</a></p>' : ''));
} catch (Throwable $e) {
    @protokoll('Ausnahme: ' . $e->getMessage());
    http_response_code(500);
    seite('Störung', '<p>Speichern hat nicht geklappt. Bitte Norman Bescheid geben.</p>');
}
