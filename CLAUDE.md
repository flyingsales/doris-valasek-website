# doris-valasek.ch – Anleitung für Claude

Persönliche Website von Doris Elisabeth Valasek Dobsa, Senior Advisor bei Pro Schweiz (Zürich).
Betreuung: FlyingSales.ch – Norman Irion (GitHub: flyingsales).

## So laufen Änderungen ab (wichtig)

1. Nie direkt auf `main` arbeiten. Für jede Änderung einen neuen Branch anlegen, z. B. `aenderung/foto-startseite`.
2. Änderung machen, lokal bauen und prüfen (siehe «Bauen und Vorschau»).
3. Committen, pushen und einen **Pull Request** auf `main` eröffnen. Im Pull Request kurz auf Deutsch beschreiben, was geändert wurde und warum.
4. Norman prüft und gibt frei. Erst dann wird zusammengeführt, und GitHub lädt die Seite automatisch hoch (Workflow «Veröffentlichen», ca. 5 Minuten).
5. Jeder Pull Request wird automatisch gebaut (Workflow «Prüfen»). Schlägt er fehl, Fehler beheben und neu pushen. Die fertige Seite liegt dort als Download «vorschau-website».

Nie ändern ohne ausdrücklichen Auftrag von Norman: `.github/` (Abläufe, Freigabe-Regel), `quelle/build.mjs` (Aufbau der Seite), `quelle/anlaesse-holen.mjs`, `quelle/quellen-finden.mjs`.

## Bauen und Vorschau

Voraussetzung: Windows mit Node.js ab Version 20 (der Bau nutzt PowerShell und `quelle/werkzeuge/cwebp.exe`).

```
cd quelle
node build.mjs              # baut die ganze Website nach ../public
node build.mjs --entwuerfe  # zeigt auch Standpunkte mit status: entwurf (nur Vorschau)
```

Vorschau: Ordner `public/` mit einem lokalen Webserver öffnen, z. B. `npx serve public`. Der Ordner `public/` kommt nie ins Repo.

## Aufbau

| Was | Wo |
|---|---|
| Alle Seitentexte (Startseite, Über mich, Medien, Kontakt, Impressum, Datenschutz, Menü …) | `quelle/texte.mjs`, Blöcke `de`, `fr`, `it` |
| Standpunkte (Beiträge) | `quelle/standpunkte/NAME.md` (Deutsch), `NAME.fr.md`, `NAME.it.md` |
| Anlässe | `quelle/daten/anlaesse.json` (wird jeden Montag automatisch ergänzt) |
| Fotos und Bilder | `quelle/assets/bilder/` |
| Gestaltung (Farben, Schrift, Abstände) | `quelle/assets/style.css` |
| Seitenaufbau, Seitenliste, SEO | `quelle/build.mjs` (nur mit Auftrag ändern) |

Seitenadressen: Deutsch unter `/`, Französisch unter `/fr/`, Italienisch unter `/it/`. Gleiche Seite = gleiche Adresse in allen Sprachen, z. B. `/ueber-mich/`, `/fr/ueber-mich/`.

### Drei Sprachen

Deutsch ist die Hauptversion. **Jede Textänderung immer in allen drei Sprachen machen** (in `texte.mjs` in den Blöcken `de`, `fr` und `it`, bei Standpunkten in allen drei Dateien). Pro Schweiz heisst auf Französisch «Pro Suisse» (prosuisse.info), auf Italienisch «Pro Svizzera» (prosvizzera.ch).

### Standpunkt (Beitrag) schreiben

Neue Datei `quelle/standpunkte/kurzer-name-mit-bindestrichen.md` plus `.fr.md` und `.it.md` mit gleichem Namen. Kopf:

```
---
titel: Titel des Beitrags
datum: 2026-12-03
beschreibung: Ein bis zwei Sätze, höchstens 155 Zeichen (erscheint bei Google).
status: aktiv
ogfoto: og-foto-engagement.jpg
bild: doris-valasek-lachend.jpg
---
Text in Markdown. Zwischentitel mit ## …
```

- `status: entwurf` = nicht sichtbar, `status: aktiv` = veröffentlicht.
- `bild` = Foto im Beitrag, `ogfoto` = Foto im Vorschaubild beim Teilen (beides aus `quelle/assets/bilder/`).
- Erlebnisse und Zitate von Doris nie erfinden. Nur schreiben, was Doris selbst gesagt oder geschrieben hat.

### Fotos

- Neue Fotos als JPG in `quelle/assets/bilder/` legen, Dateiname klein, mit Bindestrichen, z. B. `doris-valasek-podium.jpg`. Beim Bauen entsteht automatisch eine WebP-Fassung; auf der Seite werden nur WebP verwendet.
- Fotos vorher zuschneiden und verkleinern. Bestehende Grössen (Breite × Höhe in Pixel):
  - Hauptbild Startseite `doris-valasek-portrait.jpg`: 960 × 1152
  - «Warum ich mich engagiere» `doris-valasek-hand-kinn.jpg`: 720 × 756
  - Über mich `doris-valasek-blazer-kariert.jpg`: 600 × 900
  - Runde Bilder `doris-valasek-rund.jpg` 480 × 480, `doris-valasek-brille-rund.jpg` 240 × 240
  - Fotos für Vorschaubilder `og-foto-*.jpg`: 840 × 1260
  - Pressefotos `presse-doris-valasek-N.jpg`: 2000 px breit (Hochformat 2:3), dazu `-N-klein.jpg` 400 px breit
- Ein Foto ersetzen: am einfachsten die Datei mit gleichem Namen und gleicher Grösse überschreiben.
- Dateigrösse: Fotos auf der Seite höchstens ca. 300 KB, Pressefotos höchstens ca. 2 MB.
- Nur retuschierte, von Doris freigegebene Fotos verwenden.
- Jedes Bild braucht einen Alt-Text (Beschreibung für Blinde und Google). Die Alt-Texte stehen in `texte.mjs` bzw. `build.mjs`.

### Anlässe

`quelle/daten/anlaesse.json`, jeden Montag automatisch ergänzt. Von Hand nur:
- `"status"`: `"aktiv"` (sichtbar), `"neu"` (wartet auf Prüfung), `"aus"` (ausgeblendet). Einträge nie löschen, nur auf `"aus"` setzen (sonst fehlt die Umleitung).
- `"doris_dabei": true`, wenn Doris teilnimmt (wird hervorgehoben, ihr Foto kommt ins Vorschaubild).
- Eigene Korrekturen mit `"manuell": true` markieren, damit sie nicht überschrieben werden.
- Nur öffentliche Anlässe. Nie Delegierten-, Mitglieder- oder Parteiversammlungen.

## Regeln für Inhalte

- Doris' Privatadresse nie veröffentlichen.
- SVP-Mitgliedschaft darf erkennbar sein, steht aber nicht im Vordergrund.
- Besucher werden per Sie angesprochen. Schweizer Schreibweise (ss statt ß).
- SEO: Seitentitel höchstens 60 Zeichen, Beschreibung höchstens 155 Zeichen. Jede Seite hat genau eine Hauptüberschrift (H1).
- Keine Passwörter, Zugangsdaten oder privaten Daten ins Repo. Das Repo ist öffentlich.
