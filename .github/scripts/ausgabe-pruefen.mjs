// Sicherheitsprüfung der fertigen Website vor dem Hochladen (läuft getrennt vom Bauen).
// Aufruf: node .github/scripts/ausgabe-pruefen.mjs <ordner-mit-website> <quelle/assets/.htaccess>
// Erlaubt sind nur Dateien einer statischen Website. Alles andere (PHP, Programme, Links,
// versteckte Dateien, veränderte Server-Einstellungen) bricht ab – dann wird nichts hochgeladen.
import { readdirSync, lstatSync, readFileSync } from 'node:fs';
import path from 'node:path';

const [ordner, htaccessVorlage] = process.argv.slice(2);
if (!ordner || !htaccessVorlage) { console.error('Aufruf: ausgabe-pruefen.mjs <ordner> <htaccess-vorlage>'); process.exit(2); }

const ENDUNGEN = new Set(['html', 'css', 'ico', 'ics', 'jpg', 'jpeg', 'json', 'png', 'svg', 'txt', 'vcf', 'webmanifest', 'webp', 'xml']);
const NAME = /^[a-z0-9][a-z0-9_-]*$/i;
const fehler = [];
let anzahl = 0;

function durchgehen(dir, rel = '') {
  for (const name of readdirSync(dir)) {
    const voll = path.join(dir, name);
    const r = rel ? `${rel}/${name}` : name;
    const info = lstatSync(voll);
    if (info.isSymbolicLink()) { fehler.push(`Verknüpfung nicht erlaubt: ${r}`); continue; }
    if (info.isDirectory()) {
      if (!NAME.test(name)) fehler.push(`Ordnername nicht erlaubt: ${r}`);
      else durchgehen(voll, r);
      continue;
    }
    if (!info.isFile()) { fehler.push(`Sonderdatei nicht erlaubt: ${r}`); continue; }
    anzahl++;
    if (r === '.htaccess') continue; // wird unten geprüft
    const teile = name.split('.');
    if (teile.length !== 2 || !NAME.test(teile[0]) || !ENDUNGEN.has(teile[1].toLowerCase())) {
      fehler.push(`Datei nicht erlaubt: ${r}`);
    }
  }
}
durchgehen(ordner);

// .htaccess: genau die Vorlage aus dem Repo, danach nur automatisch erzeugte 301-Umleitungen für Anlässe
const ht = readFileSync(path.join(ordner, '.htaccess'), 'utf8').replace(/\r\n/g, '\n');
const vorlage = readFileSync(htaccessVorlage, 'utf8').replace(/\r\n/g, '\n');
if (!ht.startsWith(vorlage)) {
  fehler.push('.htaccess weicht von quelle/assets/.htaccess ab');
} else {
  const rest = ht.slice(vorlage.length).split('\n').filter((z) => z.trim() !== '');
  const UMLEITUNG = /^RewriteRule \^anlaesse\/[A-Za-z0-9-]+(\/\?|\\?\.ics)\$ https:\/\/doris-valasek\.ch\/anlaesse\/([A-Za-z0-9-]+(\/|\.ics)|kalender\.ics)? \[R=301,L\]$/;
  for (const z of rest) {
    if (z === '# Ausgeblendete Anlässe (automatisch erzeugt)') continue;
    if (!UMLEITUNG.test(z)) fehler.push(`.htaccess: Zeile nicht erlaubt: ${z.slice(0, 120)}`);
  }
}

if (fehler.length) {
  console.error(`ABBRUCH – ${fehler.length} Problem(e), nichts wird hochgeladen:\n  ${fehler.slice(0, 50).join('\n  ')}`);
  process.exit(1);
}
console.log(`Prüfung bestanden: ${anzahl} Dateien, nur erlaubte Dateitypen, .htaccess unverändert.`);
