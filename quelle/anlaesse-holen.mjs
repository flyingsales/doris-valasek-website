// Holt Anlässe aus allen Quellen und ergänzt daten/anlaesse.json.
// Aufruf:  node anlaesse-holen.mjs            (holen und speichern)
//          node anlaesse-holen.mjs --test     (nur anzeigen, nichts speichern)
//
// Was ins Verzeichnis kommt (Entscheid Norman 02.12.2026):
// - Kategorie «eu»: öffentliche Anlässe zum EU-Vertragspaket (immer)
// - Kategorie «weitere»: weitere öffentliche politische Anlässe (SVP bi de Lüt, Podien, Albisgüetli,
//   Messestände, Neujahrsanlässe, Wahlveranstaltungen, Standaktionen …)
// - Nie: Abstimmungs- und Wahltermine, Sessionen, Rats- und Gemeindeversammlungen, interne Sitzungen
//   (Delegierten-, Mitglieder-, Generalversammlungen, Vorstände), gesellige Anlässe (Raclette, Jass …)
// Status:
// - Freigegebene Veranstalter (Pro Schweiz, SVP-Plattform, Kampagne) → sofort «aktiv»
// - Persönliche Seiten und andere unbekannte Quellen → «neu» (erst nach Prüfung sichtbar)
// - Einträge mit "manuell": true werden nie überschrieben; Status wird nie zurückgesetzt.

import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const DATEI = path.join(HIER, 'daten', 'anlaesse.json');
const TEST = process.argv.includes('--test');
const UA = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130 Safari/537.36 doris-valasek.ch Anlass-Verzeichnis' };
const TAGE_VORAUS = 400;
const HEUTE = new Date().toISOString().slice(0, 10);
const GRENZE = new Date(Date.now() + TAGE_VORAUS * 864e5).toISOString().slice(0, 10);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Einordnung ----------
const EU = /\bEU\b|EU-|Vertragspaket|Unterwerf|Rahmenvertrag|Rahmenabkommen|Bilateral|Souveränität|Neutralität|Unabhängigkeit|Brüssel|Kompass|Pro Schweiz|\bUE\b|accords? (avec l'|Suisse-)UE|paquet d'accords|soumission|accordi|Unione europea/i;
const NIE = /Delegiert|Vorstand|Fraktion|sitzung|séance|seduta|Session|Gemeindeversammlung|Gemeinderat|Einwohnerrat|Grosse[rn]? Rat|Grossrat|Kantonsrat|Landrat|Bürgergemeinde|Stadtrat|Parlament|Gran consiglio|Mitgliederversammlung|Generalversammlung|Hauptversammlung|Parteitag|Parteiversammlung|Kantonalversammlung|Nominationsversammlung|\b(GV|MV|DV|HV)\b|Abstimmung|votation|votazion|Wahlgang|Wahlsonntag|Wahlen\b|élections|elezion|Bundesratswahl|Gesamterneuerungswahl|Leader|Ausschuss|Kommission|Parteileitung|intern|nur für Mitglieder|Budget|Raclette|Jass|Fondue|Advent|Weihnacht|Märit|Brunch|Grill|Buurezmorge|Höck|Chlaus|Lotto|Schiessen|Ausschiesset|Ausflug|Wanderung|Metzgete|Surchabis|Senioren|Seniorennachmittag|Sommeranlass|Maria Empfängnis|Feiertag|Apéro|Apero|Stammtisch|Sommerevent|Herbstfest|Sommerfest|Fest\b|Neujahr|Serviert|\b(Nacht|Mittag|Abend|Jahres|Spaghetti)?essen\b|Party|Plausch|Kegeln|Bowling|Racletteplausch|Grümpel|Turnier|Reise|Besichtigung|Führung/i;
const WEITERE = /bi de Lüt|proche de vous|vicino a te|Podium|Referat|Vortrag|Informationsabend|Informationsanlass|Infoabend|Diskussion|Tagung|Albisgüetli|Aschermittwoch|Mobilisierung|Sempachertag|Wahlauftakt|Wahlveranstaltung|Wahlanlass|Wahlaufruf|Messe|BEA\b|LUGA|OLMA|WEGA|HIGA|Standaktion|Stand\b|Unterschriften|Sammeltag|Aktionstag|Public Viewing|Kundgebung|Kongress|Forum|Gespräch|soirée|conférence|débat|serata|incontro|evento pubblico/i;
export function einordnen(text) {
  if (EU.test(text) && !/Delegiertenversammlung|Fraktion|Session/i.test(text)) return 'eu';
  if (NIE.test(text)) return null;
  if (WEITERE.test(text)) return 'weitere';
  return null;
}
// Redner aus Titel oder Infotext: «mit Nationalrat Franz Grüter und Nationalrätin Stefanie Heimgartner»
const ROLLE = '(?:alt-?)?(?:Nationalr(?:at|ätin|äte)|Ständer(?:at|ätin)|Bundesr(?:at|ätin)|Regierungsr(?:at|ätin)|Kantonsr(?:at|ätin)|SVP-Präsident(?:in)?|Parteipräsident(?:in)?|Conseill(?:er|ère) national[e]?|Consigliere nazionale)';
const NAME = `(?!${ROLLE}\\b)[A-ZÄÖÜ][\\p{L}'’-]+`;
function redner(...texte) {
  const out = [];
  for (const t of texte) {
    if (!t) continue;
    // Name: zwei bis drei grossgeschriebene Wörter auf derselben Zeile, keines davon wieder eine Rolle
    // (sonst verschluckt «Nationalrat A B\nNationalrat C D» den nächsten Namen)
    for (const m of String(t).matchAll(new RegExp(`${ROLLE}[^\\S\\n]+(${NAME}(?:[^\\S\\n]+${NAME}){1,2})`, 'gu'))) {
      const rolle = m[0].replace(m[1], '').trim();
      const name = m[1].trim().replace(/\s+(und|et|e)$/, '');
      if (!out.some((r) => r.name === name)) out.push({ name, rolle: rolle.replace(/^Nationalräte$/, 'Nationalrat') });
    }
  }
  return out;
}
// Ablauf aus einem Infotext: Zeilen wie «18:30 Türöffnung» (erst ab zwei Punkten ein Programm)
function programmAusText(t = '') {
  const out = [];
  for (const z of t.split('\n')) {
    // [Aufzählungszeichen] 19.30 [Uhr] [– 20.15 [Uhr]] [–|:] Text
    const m = z.trim().match(/^[-–—•*]?\s*(?:ab\s+)?([01]?\d|2[0-3])[:.h]([0-5]\d)\s*(?:Uhr)?\s*(?:(?:bis|[-–—])\s*(?:maximum\s*)?(?:[01]?\d|2[0-3])[:.h][0-5]\d\s*(?:Uhr)?)?\s*[-–—:]?\s+(\S.{2,160})$/i);
    if (m && !/^\d/.test(m[3])) out.push({ zeit: `${m[1].padStart(2, '0')}:${m[2]}`, was: m[3].trim().replace(/[.;,]$/, '') });
  }
  return out.length >= 2 ? out : [];
}
// Eintrittspreis aus einem Infotext: «Eintritt CHF 20», «Kosten: Fr. 35.–»
function preisAusText(t = '') {
  const m = t.match(/(?:Eintritt|Kosten|Preis|Unkostenbeitrag)[^\n]{0,40}?(?:CHF|Fr\.)\s?(\d{1,4})(?:[.,]\-{0,2}|[.,]\d{2})?/i);
  if (!m) return null;
  const betrag = +m[1];
  if (!betrag || betrag > 500) return null;
  return { betrag, waehrung: 'CHF', text: `CHF ${betrag}.–` };
}
// Kennwörter für das Erkennen von Doppelten (allgemeine Wörter zählen nicht)
const ALLGEMEIN = new Set('anlass anlasses svp udc schweiz suisse svizzera kanton kantonal nationaler nationale informationen information informationsabend öffentlicher öffentliche abend mit und der die das zum zur von vom des eu-vertragspaket vertragspaket stand bi de lüt proche vous nationalrat nationalrätin'.split(' '));
// Bindestriche entfernen: «Albisgüetli-Tagung» = «Albisgüetlitagung»
const kennwoerter = (t) => new Set(t.toLowerCase().split(/[^a-zäöüéèàç0-9-]+/).map((w) => w.replace(/-/g, '')).filter((w) => w.length >= 4 && !ALLGEMEIN.has(w) && !/^\d+$/.test(w)));
// Lesbarer Name aus der Webadresse: «svp-bezirk-dietikon.ch» → «SVP Bezirk Dietikon»
function hostName(h) {
  const gross = { svp: 'SVP', jsvp: 'JSVP', udc: 'UDC', zh: 'ZH', sg: 'SG', lu: 'LU', be: 'BE', ag: 'AG', tg: 'TG', so: 'SO', sz: 'SZ' };
  return h.replace(/^(www|bezirk)\./, '').replace(/\.(ch|swiss|com|org|net)$/, '').replace(/^svp(bezirk|kreis)/, 'svp-$1-').replace(/^svp([a-z])/, 'svp-$1').replace(/-(bezirk|kreis)(?=[a-z])/, '-$1-')
    .split(/[-.]/).filter(Boolean).map((w) => gross[w] || (w.replace(/ue/g, 'ü').replace(/oe/g, 'ö').replace(/ae/g, 'ä').replace(/^./, (c) => c.toUpperCase()))).join(' ');
}
const kostenlos = (s) => /kostenlos|gratis|Eintritt frei|freier Eintritt|entrée libre|entrata libera/i.test(s);

// ---------- Geodaten: PLZ → Kartenposition ----------
const PLZ = JSON.parse(await readFile(path.join(HIER, 'daten', 'plz.json'), 'utf8')); // [plz, ort, kt, x, y, gemeinde]
const nachPlz = new Map(); for (const p of PLZ) if (!nachPlz.has(p[0])) nachPlz.set(p[0], p);
// Gemeindenamen zuerst, Ortschaftsnamen überschreiben (z. B. Gemeinde Chur ≠ Ortschaft Tschiertschen)
const ortsnamen = [...new Map([...PLZ.map((p) => [p[5].toLowerCase(), p]), ...PLZ.map((p) => [p[1].toLowerCase(), p])]).entries()].filter(([n]) => n.length >= 4).sort((a, b) => b[0].length - a[0].length);
const KANTON_MITTE = {}; for (const p of PLZ) { const k = (KANTON_MITTE[p[2]] ||= { x: 0, y: 0, n: 0 }); k.x += p[3]; k.y += p[4]; k.n++; }
// texte: in absteigender Verlässlichkeit, z. B. [Ortsangabe, Titel, Beschreibung]
function verorten(ort, texte, kanton) {
  if (typeof texte === 'string') texte = [texte];
  const plz = ort?.plz ? +ort.plz : +((texte.join(' ').match(/\b([1-9]\d{3})\s+[A-ZÄÖÜ]/) || [])[1] || 0);
  if (plz && nachPlz.has(plz)) { const p = nachPlz.get(plz); return { x: p[3], y: p[4], lat: p[6], lon: p[7], kanton: p[2], plz: String(p[0]), ort: p[1], genau: true }; }
  // Ortsangabe (erster Text) schweizweit, Titel/Beschreibung nur im Kanton der Quelle
  for (const [i, text] of texte.entries()) {
    if (!text) continue;
    // «SVP Kanton Zürich» / «Bezirk Bülach» sind Veranstalter, keine Orte
    const t = ` ${text.replace(/\b(Kanton[s]?|Kt\.|Bezirk[s]?|Wahlkreis|WK)\s+[A-ZÄÖÜ][\p{L}.-]*/gu, ' ').toLowerCase()} `;
    const treffer = ortsnamen.filter(([n, p]) => (!kanton || i === 0 || p[2] === kanton) && new RegExp(`[\\s,/(:|-]${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s,/):|-]`).test(t));
    if (treffer.length) { const p = treffer[0][1]; return { x: p[3], y: p[4], lat: p[6], lon: p[7], kanton: p[2], plz: String(p[0]), ort: p[1], genau: true }; }
  }
  // Bekannte Messen und Orte ohne Adresse
  const MESSEN = { BEA: 3014, LUGA: 6005, OLMA: 9000, WEGA: 8570, HIGA: 7000, Albisgüetli: 8045, Frauenfelder: 8500 };
  for (const [w, p] of Object.entries(MESSEN)) if (new RegExp(`(^|[^\\p{L}])${w}`, 'u').test(texte.join(' ')) && nachPlz.has(p)) { const q = nachPlz.get(p); return { x: q[3], y: q[4], lat: q[6], lon: q[7], kanton: q[2], plz: String(q[0]), ort: q[1], genau: true }; }
  if (kanton && KANTON_MITTE[kanton]) { const k = KANTON_MITTE[kanton]; return { x: +(k.x / k.n).toFixed(2), y: +(k.y / k.n).toFixed(2), kanton, genau: false }; }
  return null;
}

// ---------- Hilfsfunktionen ----------
async function holen(url) {
  const r = await fetch(url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${r.status} bei ${url}`);
  return r.text();
}
const entities = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#8211;/g, '–').replace(/&#8217;/g, '’')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const text = (html) => entities(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<br\s*\/?>/g, '\n').replace(/<\/(p|div|li|h\d)>/g, '\n').replace(/<[^>]+>/g, ' ')).replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
export const slugify = (s) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/[éèêë]/g, 'e').replace(/[àâ]/g, 'a').replace(/[ìî]/g, 'i').replace(/[òô]/g, 'o').replace(/ç/g, 'c')
  .replace(/«|»|"/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/, '');
const isoZuerich = (jahr, monat, tag, std = null, min = 0) => {
  if (std === null) return `${jahr}-${String(monat).padStart(2, '0')}-${String(tag).padStart(2, '0')}`;
  const probe = new Date(Date.UTC(jahr, monat - 1, tag, 12));
  const off = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Zurich', timeZoneName: 'shortOffset' }).formatToParts(probe).find((p) => p.type === 'timeZoneName').value;
  const h = off.replace('GMT', '') || '+0';
  return `${jahr}-${String(monat).padStart(2, '0')}-${String(tag).padStart(2, '0')}T${String(std).padStart(2, '0')}:${String(min).padStart(2, '0')}:00${h[0]}${String(Math.abs(parseInt(h))).padStart(2, '0')}:00`;
};
function ortAusText(s) {
  // «Radisson Blu Hotel Luzern, Inseliquai 12, 6005 Luzern, Schweiz» / «Hotel Die Perle - Perlensaal - 6035 Perlen / Luzern»
  const teile = s.split(/,|\s[-–]\s|\s\/\s/).map((t) => t.trim()).filter((t) => t && !/^(schweiz|suisse|svizzera)$/i.test(t));
  const plzIdx = teile.findIndex((t) => /^\d{4}\s/.test(t));
  if (plzIdx < 0) return teile.length ? { name: teile.join(', ') } : null;
  const [plz, ...stadt] = teile[plzIdx].split(' ');
  const strasse = plzIdx > 1 && /\d/.test(teile[plzIdx - 1]) ? teile[plzIdx - 1] : '';
  return { name: plzIdx > 0 ? teile[0] : stadt.join(' '), strasse, plz, stadt: stadt.join(' ') };
}

// ---------- Quellen ----------
const SVP_KANTONAL = [
  ['SVP Schweiz', 'https://www.svp.ch/termine/', ''], ['UDC Suisse', 'https://www.udc.ch/actualites/agenda/', ''],
  ['SVP Aargau', 'https://www.svpag.ch/termine/', 'AG'], ['SVP Appenzell Ausserrhoden', 'https://www.svp-ar.ch/termine-2/', 'AR'],
  ['SVP Appenzell Innerrhoden', 'https://www.svp-ai.ch/termine-2/', 'AI'], ['SVP Basel-Landschaft', 'https://www.svp-bl.ch/termine/', 'BL'],
  ['SVP Basel-Stadt', 'https://www.svp-basel.ch/termine/', 'BS'], ['SVP Kanton Bern', 'https://www.svp-bern.ch/termine/', 'BE'],
  ['SVP Freiburg', 'https://www.svp-fr.ch/termine/', 'FR'], ['SVP Glarus', 'https://www.svp-gl.ch/partei/termine/', 'GL'],
  ['SVP Graubünden', 'https://www.svp-gr.ch/aktuell/termine/', 'GR'], ['SVP Kanton Luzern', 'https://www.svp-lu.ch/termine/', 'LU'],
  ['SVP Nidwalden', 'https://www.svp-nw.ch/aktuell/termine-veranstaltungen/', 'NW'], ['SVP Obwalden', 'https://www.svp-ow.ch/termine/', 'OW'],
  ['SVP Schaffhausen', 'https://svp-sh.ch/partei/termine/', 'SH'], ['SVP Kanton Schwyz', 'https://www.svp-sz.ch/partei/termine/', 'SZ'],
  ['SVP Solothurn', 'https://www.svp-so.ch/termine-2/', 'SO'], ['SVP Kanton St. Gallen', 'https://www.svp-sg.ch/partei/termine-2/', 'SG'],
  ['SVP Thurgau', 'https://www.svp-thurgau.ch/partei/termine/', 'TG'], ['SVP Kanton Zug', 'https://www.svp-zug.ch/termine/', 'ZG'],
  ['SVP Kanton Zürich', 'https://www.svp-zuerich.ch/veranstaltungen/', 'ZH'], ['SVP Oberwallis', 'https://www.svpo.ch/termine/', 'VS'],
];
const QUELLEN = [
  { name: 'Pro Schweiz', typ: 'ics', url: 'https://proschweiz.ch/events.ics', veranstalter: { name: 'Pro Schweiz', url: 'https://proschweiz.ch/' }, freigegeben: true, alleNehmen: true, prio: 1 },
  { name: 'Kampagne «Nein zum EU-Unterwerfungsvertrag»', typ: 'wpem', url: 'https://unterwerfungsvertrag.ch/wp-json/wp/v2/termin_g10?per_page=100&_fields=id,link,title', veranstalter: { name: 'Komitee «Nein zum EU-Unterwerfungsvertrag»', url: 'https://unterwerfungsvertrag.ch/' }, freigegeben: true, alleNehmen: true, prio: 2 },
  // Priorität bei Doppelten: kleiner gewinnt (Titel, Veranstalter). UDC Suisse nach SVP Schweiz, damit deutsche Titel bleiben.
  ...SVP_KANTONAL.map(([name, url, kanton]) => ({ name, typ: 'svp', url, kanton, veranstalter: { name, url: new URL(url).origin + '/' }, freigegeben: true, prio: kanton ? 4 : name.startsWith('UDC') ? 3.5 : 3 })),
];
// Automatisch gefundene Orts-/Bezirksparteien und persönliche Seiten (node quellen-finden.mjs)
const GEFUNDEN = path.join(HIER, 'daten', 'quellen-gefunden.json');
if (existsSync(GEFUNDEN)) {
  const bekannt = new Set(QUELLEN.map((q) => new URL(q.url).host.replace(/^www\./, '')));
  for (const q of JSON.parse(await readFile(GEFUNDEN, 'utf8')).quellen) {
    if (bekannt.has(q.host)) continue; bekannt.add(q.host);
    const name = q.person ? q.person : hostName(q.host);
    QUELLEN.push({ name, typ: q.typ, url: q.url, kanton: q.kanton, veranstalter: { name, url: `https://${q.host}/` }, freigegeben: q.typ === 'svp' && !q.person, person: q.person, prio: 5 });
  }
}

// ICS
function icsLesen(ics) {
  const zeilen = ics.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
  const ev = []; let cur = null;
  for (const z of zeilen) {
    if (z === 'BEGIN:VEVENT') cur = {};
    else if (z === 'END:VEVENT') { ev.push(cur); cur = null; }
    else if (cur) { const i = z.indexOf(':'); if (i < 0) continue; const [key, ...params] = z.slice(0, i).split(';'); cur[key] = { wert: z.slice(i + 1).replace(/\\n/g, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';'), params }; }
  }
  return ev;
}
const icsDatum = (v) => {
  const m = v.wert.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/); if (!m) return null;
  if (v.wert.endsWith('Z')) return new Date(v.wert.replace(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/, '$1-$2-$3T$4:$5:$6Z')).toISOString();
  return isoZuerich(+m[1], +m[2], +m[3], m[4] ? +m[4] : null, m[5] ? +m[5] : 0);
};
async function quelleIcs(q) {
  return icsLesen(await holen(q.url)).map((e) => ({
    id: `${slugify(q.name)}:${e.UID?.wert || e.URL?.wert}`, titel: e.SUMMARY?.wert?.trim(),
    start: e.DTSTART ? icsDatum(e.DTSTART) : null, ende: e.DTEND && e.DTEND.wert !== e.DTSTART?.wert ? icsDatum(e.DTEND) : null,
    beschreibung: (e.DESCRIPTION?.wert || '').replace(/\n{2,}/g, '\n\n').trim(), ort: e.LOCATION ? ortAusText(e.LOCATION.wert) : null,
    online: /online|webinar|zoom/i.test((e.SUMMARY?.wert || '') + (e.LOCATION?.wert || '')), quelle_url: e.URL?.wert || q.url,
  }));
}

// Datum/Zeit/Ort aus einer Detailseite (Text) lesen
const MONATE = { januar: 1, janvier: 1, gennaio: 1, februar: 2, février: 2, febbraio: 2, märz: 3, mars: 3, marzo: 3, april: 4, avril: 4, aprile: 4, mai: 5, maggio: 5, juni: 6, juin: 6, giugno: 6, juli: 7, juillet: 7, luglio: 7, august: 8, août: 8, agosto: 8, september: 9, septembre: 9, settembre: 9, oktober: 10, octobre: 10, ottobre: 10, november: 11, novembre: 11, dezember: 12, décembre: 12, dicembre: 12 };
function datumAusText(t) {
  let m = t.match(/\b(\d{1,2})\.\s?(\d{1,2})\.\s?(20\d\d)\b/);
  let d = m ? [+m[3], +m[2], +m[1]] : null;
  if (!d) { m = t.match(new RegExp(`\\b(\\d{1,2})\\.?\\s+(${Object.keys(MONATE).join('|')})\\s+(20\\d\\d)`, 'i')); if (m) d = [+m[3], MONATE[m[2].toLowerCase()], +m[1]]; }
  if (!d) return null;
  if (!(d[1] >= 1 && d[1] <= 12 && d[2] >= 1 && d[2] <= 31)) return null;
  // Uhrzeit nur nach dem Datum und nur als «19:30», «19h30» oder «19.30 Uhr» (nicht «03.01» aus einem Datum)
  const nach = t.slice(t.indexOf(m[0]) + m[0].length, t.indexOf(m[0]) + m[0].length + 80);
  const z = nach.match(/\b([01]?\d|2[0-3])[:h]([0-5]\d)\b/) || nach.match(/\b([01]?\d|2[0-3])\.([0-5]\d)\s*Uhr/);
  return isoZuerich(d[0], d[1], d[2], z ? +z[1] : null, z ? +z[2] : 0);
}

// Kampagnenseite (WP Event Manager): Liste über REST, Details aus der Seite
async function quelleWpem(q) {
  const out = [];
  for (const e of JSON.parse(await holen(q.url))) {
    let t = ''; try { t = text(await holen(e.link)); } catch { continue; }
    const titel = entities(e.title.rendered);
    const rest = t.slice(Math.max(0, t.indexOf(titel)));
    const start = datumAusText(rest); if (!start) continue;
    if (start.slice(0, 10) < HEUTE || start.slice(0, 10) > GRENZE) continue; // nur kommende Anlässe, wie bei den übrigen Quellen
    const ortZeile = (rest.match(/\n([^\n]*\b\d{4}\s+[A-ZÄÖÜ][^\n]*)\n/) || [])[1] || '';
    out.push({ id: `kampagne-termin:${e.id}`, titel, start, ende: null, beschreibung: '', ort: ortZeile ? ortAusText(ortZeile.replace(/^.*?um\s+\d{1,2}:\d{2}\s*/, '').replace(/\b[a-z]+_[a-z_]+\b/g, ' ').replace(/\s{2,}/g, ' ').trim()) : null, online: false, quelle_url: e.link });
    await pause(300);
  }
  return out;
}

// SVP-Plattform: eingebettete Terminliste, Details nur für passende Anlässe
function svpListe(html) {
  const ev = [];
  for (const m of html.matchAll(/\{"id":\d+,"title":[\s\S]*?"className":"[^"]*"\}/g)) { try { ev.push(JSON.parse(m[0])); } catch {} }
  return [...new Map(ev.map((e) => [e.id, e])).values()];
}
async function quelleSvp(q) {
  const out = [];
  for (const e of svpListe(await holen(q.url))) {
    if (!/eventClass_public/.test(e.className) || !/^\d{4}-\d{2}-\d{2}$/.test(e.start || '') || e.start < HEUTE || e.start > GRENZE) continue;
    const titel = entities(e.title).trim().replace(/\b(EU|SVP|UDC)-\s+/g, '$1-').replace(/\s{2,}/g, ' '); // «EU- Anlass» → «EU-Anlass»
    if (!einordnen(`${titel} ${e.place || ''}`) && !/People/.test(e.className)) continue; // Rest gar nicht erst laden
    let detail = '';
    try { detail = await holen(e.url); } catch { continue; }
    await pause(250);
    const feld = (label) => { const m = detail.match(new RegExp(`>${label}:<\\/div>\\s*<div[^>]*>([\\s\\S]*?)<\\/div>`)); return m ? text(m[1]) : ''; };
    const ortRoh = feld('Ort') || feld('Lieu') || feld('Luogo') || e.place || '';
    const zeit = feld('Zeit') || feld('Heure') || feld('Ora');
    const infos = feld('Weitere Infos') || feld('Informations complémentaires') || feld('Ulteriori informazioni');
    const zeiten = [...zeit.matchAll(/(\d{1,2})[:.h](\d{2})/g)];
    let zm = zeiten[0] || null;
    if (zm && +zm[1] === 0 && +zm[2] === 0) zm = null; // «00:00» = ganztägig
    const [j, mo, t] = e.start.split('-').map(Number);
    // Zweite Zeitangabe = Ende. Liegt sie vor dem Beginn (z. B. 00:00), ist der nächste Tag gemeint.
    let ende = null;
    if (zm && zeiten[1]) {
      const [es, em] = [+zeiten[1][1], +zeiten[1][2]];
      const tagPlus = es * 60 + em <= +zm[1] * 60 + +zm[2] ? 1 : 0;
      const dEnde = new Date(Date.UTC(j, mo - 1, t + tagPlus));
      ende = isoZuerich(dEnde.getUTCFullYear(), dEnde.getUTCMonth() + 1, dEnde.getUTCDate(), es, em);
    }
    // «Referenten: …» wandert zu den Rednern und wird aus dem Beschreibungstext entfernt
    const rednerListe = redner(titel, infos);
    const beschreibung = infos.replace(/^\s*(Referent(?:en|innen)?|Gastredner|Intervenants?|Relatori)\s*:?\s*\n?(?:\s*\S.*\n?)*?(?=\n\s*\n|$)/i, '').trim();
    out.push({ id: `svp:${e.url.replace(/^https?:\/\/(www\.)?/, '')}`, titel, start: isoZuerich(j, mo, t, zm ? +zm[1] : null, zm ? +zm[2] : 0), ende,
      beschreibung: beschreibung.slice(0, 1200), rednerinnen: rednerListe, programm: programmAusText(infos), preis: preisAusText(infos),
      ort: ortRoh ? ortAusText(ortRoh) : null, online: /online|webinar/i.test(titel), quelle_url: e.url, svp_kategorie: e.className });
  }
  return out;
}

// Allgemeine Seiten (z. B. persönliche Websites): Zeilen mit Datum + passendem Text
async function quelleHtml(q) {
  const t = text(await holen(q.url));
  const out = []; const zeilen = t.split('\n');
  for (let i = 0; i < zeilen.length; i++) {
    const block = zeilen.slice(i, i + 3).join(' · ');
    if (!/\d{1,2}\.\s?\d{1,2}\.\s?20\d\d|\d{1,2}\.?\s+(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\s+20\d\d/i.test(zeilen[i])) continue;
    const start = datumAusText(block); if (!start || start.slice(0, 10) < HEUTE || start.slice(0, 10) > GRENZE) continue;
    const titel = block.replace(/^[^,]*?\b20\d\d\b[,:]?\s*(\d{1,2}[:.]\d{2}(\s*Uhr)?)?[,:]?\s*/i, '').split(' · ')[0].slice(0, 160).trim();
    if (titel.length < 8) continue;
    out.push({ id: `${slugify(q.name)}:${start.slice(0, 10)}:${slugify(titel).slice(0, 40)}`, titel, start, ende: null, beschreibung: '', ort: (() => { const z = block.split(' · ').find((x) => /\b[1-9]\d{3}\s+[A-ZÄÖÜ]/.test(x) && !/\d{1,2}\.\d{1,2}\.20\d\d/.test(x)); return z ? ortAusText(z) : null; })(), online: false, quelle_url: q.url });
  }
  return out;
}

// ---------- Ablauf ----------
const daten = JSON.parse(await readFile(DATEI, 'utf8'));
// Bestehende Einträge angleichen: altes ID-Format der SVP-Quellen, Kategorie, Kartenposition, Redner
for (const a of daten.anlaesse) {
  if (/^svp-[a-z-]+:https?:/.test(a.id)) a.id = 'svp:' + a.id.replace(/^svp-[a-z-]+:https?:\/\/(www\.)?/, '');
  if (!a.kategorie) a.kategorie = einordnen(`${a.titel} ${a.beschreibung || ''}`) || 'weitere';
  if (!a.geo || (a.geo.genau && a.geo.lat === undefined)) a.geo = verorten(a.ort, [a.ort ? Object.values(a.ort).join(' ') : '', a.titel], '');
  if (!a.rednerinnen?.length) a.rednerinnen = redner(a.titel, a.beschreibung);
  if (/Delegiertenversammlung/i.test(a.titel)) a.status = 'aus';
  // Ungültiges Datum oder nach heutigen Regeln nicht passend (z. B. gesellig) → ausblenden, nie löschen
  const datumOk = /^\d{4}-\d{2}-\d{2}/.test(a.start) && !isNaN(new Date(a.start.length === 10 ? a.start + 'T12:00:00' : a.start));
  if (!a.manuell && a.status !== 'aus' && (!datumOk || (!einordnen(a.titel) && !/^(pro-schweiz|kampagne):/.test(a.id) && !/bi de Lüt/i.test(a.titel)))) { a.status = 'aus'; a.ausgeblendet_grund = datumOk ? 'Regel: gesellig/intern' : 'ungültiges Datum'; }
}
const nachId = new Map(daten.anlaesse.map((a) => [a.id, a]));
const bericht = { neu: [], aktualisiert: [], doppelt: 0, uebersprungen: 0, fehler: [], proQuelle: {} };
const holer = { ics: quelleIcs, wpem: quelleWpem, svp: quelleSvp, html: quelleHtml };

for (const q of QUELLEN) {
  let liste = [];
  try { liste = await holer[q.typ](q); } catch (e) { bericht.fehler.push(`${q.name}: ${e.message}`); continue; }
  let n = 0;
  for (const a of liste) {
    if (!a.titel || !a.start || !/^\d{4}-\d{2}-\d{2}/.test(a.start) || isNaN(new Date(a.start.length === 10 ? a.start + 'T12:00:00' : a.start))) continue;
    const volltext = `${a.titel}\n${a.beschreibung}\n${a.ort ? Object.values(a.ort).join(' ') : ''}`;
    let kategorie = einordnen(`${a.titel} ${a.beschreibung.slice(0, 300)}`);
    if (!kategorie && /eventCat_People/.test(a.svp_kategorie || '') && !NIE.test(a.titel)) kategorie = 'weitere'; // Auftritte von Nationalräten
    if (q.alleNehmen && !kategorie) kategorie = 'eu';
    if (!kategorie) {
      bericht.uebersprungen++;
      // Früher aufgenommen, nach heutigen Regeln nicht passend → ausblenden (nie löschen)
      const frueher = nachId.get(a.id);
      if (frueher && !frueher.manuell && frueher.status !== 'aus') { frueher.status = 'aus'; frueher.ausgeblendet_grund = 'Regel: gesellig/intern'; bericht.ausgeblendet = (bericht.ausgeblendet || 0) + 1; }
      continue;
    }
    const geo = verorten(a.ort, [a.ort ? Object.values(a.ort).join(' ') : '', a.titel, a.beschreibung], q.kanton || '');
    const felder = {
      titel: a.titel, start: a.start, ende: a.ende, ort: a.ort, online: a.online, quelle_url: a.quelle_url, kategorie, geo,
      rednerinnen: a.rednerinnen?.length ? a.rednerinnen : redner(a.titel), kostenlos: kostenlos(volltext) || undefined,
    };
    // Ablauf und Preis nur setzen, wenn die Quelle etwas hergibt (von Hand Eingetragenes bleibt sonst stehen)
    if (a.programm?.length) felder.programm = a.programm;
    if (a.preis) felder.preis = a.preis;
    const alt = nachId.get(a.id);
    if (alt) {
      if (alt.manuell) continue;
      const vorher = JSON.stringify([alt.start, alt.ort, alt.titel]);
      // Von Hand gepflegte Felder bleiben: «<feld>_eigen»: true schützt beschreibung, rednerinnen, programm, details, preis, teilnehmen
      const eigen = {};
      for (const f of ['titel', 'beschreibung', 'rednerinnen', 'programm', 'details', 'preis', 'teilnehmen']) if (alt[`${f}_eigen`]) eigen[f] = alt[f];
      // Veranstalter nur von einer mindestens gleich verlässlichen Quelle übernehmen: Bezirksseiten
      // verlinken dieselben Detailseiten der Kantonalpartei und würden sich sonst als Veranstalter eintragen.
      const besser = (q.prio || 9) <= (alt.prio || 9);
      Object.assign(alt, felder, { beschreibung: a.beschreibung }, besser ? { veranstalter: q.veranstalter, quelle: q.name, prio: q.prio } : {}, eigen);
      if (vorher !== JSON.stringify([alt.start, alt.ort, alt.titel])) bericht.aktualisiert.push(`${a.start.slice(0, 10)} ${a.titel}`);
      continue;
    }
    // Doppelt? gleicher Tag und: Ort innerhalb 3 km, gleicher Titelanfang oder gemeinsames Kennwort
    const tag = a.start.slice(0, 10);
    const zwilling = daten.anlaesse.find((x) => x.start.slice(0, 10) === tag && x.status !== 'aus' && (
      (x.geo?.genau && geo?.genau && Math.hypot(x.geo.x - geo.x, x.geo.y - geo.y) < 3 && (x.kategorie === kategorie || x.kategorie === 'eu' || kategorie === 'eu')) ||
      slugify(x.titel).slice(0, 30) === slugify(a.titel).slice(0, 30) ||
      ((!x.geo?.genau || !geo?.genau || Math.hypot(x.geo.x - geo.x, x.geo.y - geo.y) < 30) && [...kennwoerter(x.titel)].some((w) => kennwoerter(a.titel).has(w)))));
    if (zwilling) {
      bericht.doppelt++;
      (zwilling.weitere_quellen ||= []); if (!zwilling.weitere_quellen.includes(a.quelle_url) && zwilling.quelle_url !== a.quelle_url) zwilling.weitere_quellen.push(a.quelle_url);
      if (!zwilling.manuell && (q.prio < (zwilling.prio || 9) || (q.prio === zwilling.prio && a.titel.length > zwilling.titel.length))) Object.assign(zwilling, { titel: a.titel, rednerinnen: felder.rednerinnen, prio: q.prio });
      if (!zwilling.manuell && ((!zwilling.ort?.plz && a.ort?.plz) || (!zwilling.geo?.genau && geo?.genau))) Object.assign(zwilling, { ort: a.ort, geo });
      continue;
    }
    let slug = `${slugify(a.titel).slice(0, 58).replace(/-+$/, '')}-${tag}`; // Datum bleibt immer vollständig
    while (daten.anlaesse.some((x) => x.slug === slug)) slug += '-2';
    const neu = { id: a.id, slug, status: q.freigegeben ? 'aktiv' : 'neu', ...felder, veranstalter: q.veranstalter, beschreibung: a.beschreibung, quelle: q.name, prio: q.prio, gefunden_am: HEUTE };
    daten.anlaesse.push(neu); nachId.set(neu.id, neu); n++;
    bericht.neu.push(`[${neu.status}/${kategorie}] ${tag} ${a.titel.slice(0, 80)} – ${geo?.ort || geo?.kanton || '?'} (${q.name})`);
  }
  bericht.proQuelle[q.name] = n;
}

// Doppelte unter den sichtbaren Einträgen nachträglich zusammenführen (z. B. anders geschriebene Titel)
const sichtbar = daten.anlaesse.filter((a) => a.status === 'aktiv');
for (const [i, a] of sichtbar.entries()) {
  if (a.status !== 'aktiv') continue;
  for (const b of sichtbar.slice(i + 1)) {
    if (b.status !== 'aktiv' || a.start.slice(0, 10) !== b.start.slice(0, 10)) continue;
    const nah = a.geo && b.geo ? Math.hypot(a.geo.x - b.geo.x, a.geo.y - b.geo.y) : 99;
    const gleich = [...kennwoerter(a.titel)].some((w) => kennwoerter(b.titel).has(w)) && (nah < 30 || !a.geo?.genau || !b.geo?.genau);
    if (!gleich) continue;
    // Behalten: tiefere Priorität (nationale/kantonale Quelle), sonst genauerer Ort, sonst längerer Titel
    const wert = (x) => (x.prio || 9) * 100 - (x.geo?.genau ? 10 : 0) - (x.ort?.strasse ? 5 : 0) - Math.min(x.titel.length, 60) / 100;
    if (a.manuell && b.manuell) continue;
    // Von Hand eingetragene Anlässe werden nie ausgeblendet
    const [behalten, weg] = a.manuell ? [a, b] : b.manuell ? [b, a] : wert(a) <= wert(b) ? [a, b] : [b, a];
    weg.status = 'aus'; weg.ausgeblendet_grund = `doppelt: ${behalten.slug}`;
    (behalten.weitere_quellen ||= []); if (!behalten.weitere_quellen.includes(weg.quelle_url)) behalten.weitere_quellen.push(weg.quelle_url);
    if (!behalten.ort?.strasse && weg.ort?.strasse) Object.assign(behalten, { ort: weg.ort, geo: weg.geo });
    bericht.doppelt++;
  }
}

daten.anlaesse.sort((x, y) => x.start.localeCompare(y.start));
daten.zuletzt_geholt = new Date().toISOString();
console.log(`Quellen: ${QUELLEN.length}`);
console.log(`Neu: ${bericht.neu.length}\n  ${bericht.neu.join('\n  ')}`);
console.log(`Aktualisiert: ${bericht.aktualisiert.length}${bericht.aktualisiert.length ? '\n  ' + bericht.aktualisiert.join('\n  ') : ''}`);
console.log(`Doppelt zusammengeführt: ${bericht.doppelt} · Nicht passend (übersprungen): ${bericht.uebersprungen}`);
if (bericht.fehler.length) console.log(`Fehler:\n  ${bericht.fehler.join('\n  ')}`);
if (TEST) console.log('\n--test: nichts gespeichert.');
else { await writeFile(DATEI, JSON.stringify(daten, null, 2) + '\n', 'utf8'); console.log(`\nGespeichert: ${DATEI}`); }
