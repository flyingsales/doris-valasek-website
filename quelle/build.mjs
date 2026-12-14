// Erstellt die komplette Website in den Ordner ../public
// Aufruf: node build.mjs
// Danach den INHALT von public/ per FTP auf den Server laden.
//
// Sprachen: Deutsch ist die Hauptversion. Für Französisch/Italienisch in texte.mjs
// die Blöcke "fr" / "it" ergänzen und unten in SPRACHEN eintragen.

import { readFile, writeFile, mkdir, cp, rm, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEXTE } from './texte.mjs';
import { inlineHtml } from './inhalte/laden.mjs';
import { editorSeite } from './inhalte/editor.mjs';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HIER, '..', 'public');
const SITE = 'https://doris-valasek.ch';
const SPRACHEN = ['de', 'fr', 'it']; // Deutsch = Hauptversion unter /, Französisch unter /fr/, Italienisch unter /it/
const HEUTE = new Date();
// node build.mjs --entwuerfe  → zeigt auch Standpunkte mit status: entwurf (nur zur lokalen Vorschau, nicht hochladen!)
const MIT_ENTWUERFEN = process.argv.includes('--entwuerfe');

// ---------- Standpunkte (Markdown-Dateien in quelle/standpunkte) ----------
// Kopf jeder Datei:
// ---
// titel: Neutralität ist eine Stärke
// datum: 2027-02-03
// beschreibung: Ein Satz für Google und die Vorschau (max. 155 Zeichen)
// status: entwurf | aktiv
// bild: doris-valasek-lachend.jpg   (optional, aus assets/bilder)
// bildtext: Doris Valasek lachend …  (optional, Bildbeschreibung für Blinde und Google; ohne Angabe: «Doris Valasek» bzw. Titel)
// ogfoto: og-foto-erklaert.jpg      (optional, Foto im Vorschaubild, 2:3, aus assets/bilder)
// ---
// Markdown in einer Zeile -> HTML (gleiche Regeln wie im Editor, siehe inhalte/laden.mjs)
const mdInline = inlineHtml;
function md(text) {
  const out = [];
  for (const block of text.trim().split(/\n\s*\n/)) {
    const b = block.trim();
    if (/^## /.test(b)) out.push(`<h2>${mdInline(b.slice(3))}</h2>`);
    else if (/^### /.test(b)) out.push(`<h3>${mdInline(b.slice(4))}</h3>`);
    else if (/^> /.test(b)) out.push(`<blockquote><p>${mdInline(b.replace(/^> ?/gm, '').replace(/\n/g, ' '))}</p></blockquote>`);
    else if (/^[-*] /.test(b)) out.push(`<ul>${b.split(/\n(?=[-*] )/).map((l) => `<li>${mdInline(l.slice(2).replace(/\n\s*/g, ' '))}</li>`).join('')}</ul>`);
    else if (/^\d+\. /.test(b)) out.push(`<ol>${b.split(/\n(?=\d+\. )/).map((l) => `<li>${mdInline(l.replace(/^\d+\. /, '').replace(/\n\s*/g, ' '))}</li>`).join('')}</ol>`);
    else out.push(`<p>${mdInline(b.replace(/\n/g, ' '))}</p>`);
  }
  return out.join('\n');
}
// Kopf (YAML-Frontmatter) lesen: «name: wert», auch mit Anführungszeichen und mehrzeilig (so schreibt es der Editor)
function kopfLesen(text) {
  const kopf = {};
  const zeilen = text.split('\n');
  for (let i = 0; i < zeilen.length; i++) {
    const m = zeilen[i].match(/^(\w+):\s*(.*)$/);
    if (!m) continue;
    let [, k, v] = m;
    v = v.trim();
    const block = v.match(/^([>|])[-+]?$/);
    const weitere = [];
    while (i + 1 < zeilen.length && /^\s+\S/.test(zeilen[i + 1])) weitere.push(zeilen[++i].trim());
    if (block) v = weitere.join(block[1] === '>' ? ' ' : '\n');
    else if (weitere.length) v = [v, ...weitere].join(' ');
    if (/^'.*'$/s.test(v)) v = v.slice(1, -1).replace(/''/g, "'");
    else if (/^".*"$/s.test(v)) v = JSON.parse(v.replace(/\n/g, ' '));
    kopf[k] = v;
  }
  return kopf;
}
// Sprachfassungen: name.de.md (oder name.md) = Deutsch, name.fr.md = Französisch, name.it.md = Italienisch (gleiche Adresse je Sprache)
async function standpunkteLaden(lang = 'de') {
  const ordner = path.join(HIER, 'standpunkte');
  if (!existsSync(ordner)) return [];
  const liste = [];
  const passt = (n) => n.endsWith(`.${lang}.md`) || (lang === 'de' && /^[^.]+\.md$/.test(n)); // Deutsch: name.de.md (Editor) oder name.md
  for (const f of (await readdir(ordner)).filter(passt)) {
    const roh = (await readFile(path.join(ordner, f), 'utf8')).replace(/\r\n/g, '\n');
    const m = roh.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!m) { console.warn(`Standpunkt ohne Kopf übersprungen: ${f}`); continue; }
    const kopf = kopfLesen(m[1]);
    for (const k of ['bild', 'ogfoto']) if (kopf[k]) kopf[k] = path.basename(kopf[k]); // Editor schreibt evtl. «/bilder/name.jpg»
    if (kopf.datum) kopf.datum = String(kopf.datum).slice(0, 10);
    const woerter = m[2].split(/\s+/).filter(Boolean).length;
    liste.push({ slug: f.replace(/(\.(de|fr|it))?\.md$/, ''), ...kopf, text: m[2], html: md(m[2]), minuten: Math.max(1, Math.ceil(woerter / 200)) });
  }
  return liste.filter((s) => s.status === 'aktiv' || (MIT_ENTWUERFEN && s.status === 'entwurf')).sort((a, b) => b.datum.localeCompare(a.datum));
}

// ---------- Hilfen ----------
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const prefix = (lang) => (lang === 'de' ? '/' : `/${lang}/`);
const url = (lang, p = '') => `${prefix(lang)}${p}`;
const abs = (p) => SITE + p;
const LOCALE = { de: 'de-CH', fr: 'fr-CH', it: 'it-CH' };
const datumLang = (iso, lang) => new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Zurich' }).format(new Date(iso.length === 10 ? iso + 'T12:00:00' : iso));
const datumKurz = (iso, lang) => {
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
  const f = (o) => new Intl.DateTimeFormat(LOCALE[lang], { ...o, timeZone: 'Europe/Zurich' }).format(d);
  return { tag: f({ day: '2-digit' }), monat: f({ month: 'short' }).replace('.', ''), jahr: f({ year: 'numeric' }) };
};
const zeit = (iso, lang) => (iso.length === 10 ? '' : new Intl.DateTimeFormat(LOCALE[lang], { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich' }).format(new Date(iso)) + (lang === 'de' ? ' Uhr' : ''));
const datumZahl = (iso, lang) => new Intl.DateTimeFormat(LOCALE[lang], { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Zurich' }).format(new Date(iso.length === 10 ? iso + 'T12:00:00' : iso));
// Kürzt am Wortende und hängt … an
const kuerzen = (text, max) => (text.length <= max ? text : text.slice(0, max - 1).replace(/[\s,;:–-]+\S*$/, '').replace(/[\s,;:–-]+$/, '') + '…');
// Meta-Beschreibung: wenn möglich am Satzende kürzen, sonst am Wortende
function metaText(text, max = 155) {
  text = text.replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  const satz = text.slice(0, max).match(/^.*[.!?»](?=\s|$)/);
  return satz && satz[0].length > max * 0.6 ? satz[0] : kuerzen(text, max);
}
const ortKurz = (o) => (o ? [o.name, o.stadt].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ') : '');
// Steht ein Ort wirklich fest? Platzhalter aus den Quellen («noch offen», «WK Entlebuch») zählen nicht
const ortKonkret = (a) => !!(a.ort?.plz || a.ort?.stadt || a.ort?.strasse || a.geo?.genau || a.geo?.ort);
// Fliesstext nennt den Ort nur, wenn wirklich einer bekannt ist; sonst steht im Kasten «Ort noch offen»
const ortSicher = (a) => (a.ort?.plz || a.ort?.stadt || a.geo?.genau ? ortKurz(a.ort) : '');
const ortText = (o) => (o ? [o.name, o.strasse, [o.plz, o.stadt].filter(Boolean).join(' ')].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ') : '');
const absatz = (t = '') => t.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
async function schreiben(rel, inhalt) {
  // Auf der Seite nur WebP-Bilder (img src); Meta- und Download-Links bleiben JPG
  if (rel.endsWith('.html')) inhalt = inhalt.replace(/src="(\/bilder\/[^"]+)\.(?:jpg|jpeg|png)"/g, 'src="$1.webp"');
  const f = path.join(OUT, rel);
  await mkdir(path.dirname(f), { recursive: true });
  await writeFile(f, inhalt, 'utf8');
}
const ICON = {
  pfeil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.2 5.3 19.9 12l-6.7 6.7-1.4-1.4 4.3-4.3H4v-2h12.1l-4.3-4.3z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 4h20v16H2V4zm10 8.5L4 6.5V18h16V6.5l-8 6z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>',
  netz: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm-8 0a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13zm8 0c-.3 0-.6 0-1 .1 1.2.8 2 1.9 2 3.4V19h6v-2.5c0-2.3-4.7-3.5-7-3.5z"/></svg>',
  welt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm6.9 6h-2.9a15.7 15.7 0 0 0-1.4-3.6A8 8 0 0 1 18.9 8zM12 4a14 14 0 0 1 1.9 4h-3.8A14 14 0 0 1 12 4zM4.3 14a8.2 8.2 0 0 1 0-4h3.4a16.5 16.5 0 0 0 0 4zm.8 2h2.9a15.7 15.7 0 0 0 1.4 3.6A8 8 0 0 1 5.1 16zM8 8H5.1a8 8 0 0 1 4.3-3.6A15.7 15.7 0 0 0 8 8zm4 12a14 14 0 0 1-1.9-4h3.8A14 14 0 0 1 12 20zm2.3-6H9.7a14.7 14.7 0 0 1 0-4h4.6a14.7 14.7 0 0 1 0 4zm.3 5.6a15.7 15.7 0 0 0 1.4-3.6h2.9a8 8 0 0 1-4.3 3.6zm1.7-5.6a16.5 16.5 0 0 0 0-4h3.4a8.2 8.2 0 0 1 0 4z"/></svg>',
  schild: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1 3 5v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V5z"/></svg>',
  ort: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 14.5 9 2.5 2.5 0 0 1 12 11.5z"/></svg>',
  uhr: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 10.4 3.3 3.3-1.4 1.4L11 13.2V6h2z"/></svg>',
  kalender: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h2v2h6V2h2v2h3v18H4V4h3zm11 8H6v10h12z"/></svg>',
  download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3h2v9.2l3.3-3.3 1.4 1.4-5.7 5.7-5.7-5.7 1.4-1.4 3.3 3.3zM4 19h16v2H4z"/></svg>',
  ticket: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 7h20v3.5a2.5 2.5 0 0 0 0 5V19H2v-3.5a2.5 2.5 0 0 0 0-5zm6 2v6h2V9zm4 0v6h2V9z"/></svg>',
};

// Pressefotos auf /medien/ (assets/bilder/presse-doris-valasek-N.jpg + -N-klein.jpg; alle aus fotos-zuschneiden.ps1, retuschiert seit 05.12.2026)
const PRESSEFOTOS = [1, 2, 3, 4, 5, 6];

// ---------- Vorschaubilder (Open Graph) ----------
const ogCacheDatei = path.join(HIER, 'daten', 'og-cache.json');
const ogCache = existsSync(ogCacheDatei) ? JSON.parse(await readFile(ogCacheDatei, 'utf8')) : {};
const OG_BENUTZT = new Set();
function ogBild(name, kicker, titel, zeile, mitFoto = true, foto = 'doris-valasek-portrait.jpg') {
  OG_BENUTZT.add(`${name}.jpg`);
  const rel = `bilder/og/${name}.jpg`;
  const ziel = path.join(HIER, 'assets', rel);
  const hash = createHash('md5').update([kicker, titel, zeile, mitFoto, mitFoto ? foto + '|retusche-2026-12-05' : '', 'v3'].join('|')).digest('hex');
  if (ogCache[name] !== hash || !existsSync(ziel)) {
    execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(HIER, 'og-bild.ps1'), '-Out', ziel, '-Kicker', kicker, '-Titel', titel, '-Zeile', zeile,
      '-Foto', mitFoto ? path.join(HIER, 'assets', 'bilder', foto) : '', '-Logo', path.join(HIER, 'assets', 'bilder', 'pro-schweiz-logo.jpg')], { stdio: 'ignore' });
    ogCache[name] = hash;
  }
  return '/' + rel;
}

// ---------- Strukturierte Daten ----------
const PERSON_ID = `${SITE}/#person`;
const person = (t) => ({
  '@type': 'Person', '@id': PERSON_ID,
  name: 'Doris Elisabeth Valasek Dobsa', alternateName: 'Doris Valasek',
  jobTitle: 'Senior Advisor', description: t.person_beschreibung,
  url: SITE + '/', image: `${SITE}/bilder/presse-doris-valasek-1.jpg`, email: 'mailto:mail@doris-valasek.ch',
  address: { '@type': 'PostalAddress', addressLocality: 'Zürich', addressCountry: 'CH' },
  memberOf: { '@type': 'OrganizationRole', roleName: 'Senior Advisor', memberOf: { '@type': 'Organization', name: 'Pro Schweiz', url: 'https://proschweiz.ch/' } },
  knowsLanguage: ['de', 'fr', 'it', 'en', 'es', 'hr'],
  knowsAbout: ['Schweizer Neutralität', 'Direkte Demokratie', 'Verhältnis Schweiz–EU', 'Internationale Organisationen', 'Protokoll und Diplomatie', 'Eventmanagement'],
  sameAs: ['https://www.linkedin.com/in/doris-elisabeth-valasek-dobsa-29544b74/'],
  contactPoint: { '@type': 'ContactPoint', contactType: 'Medienanfragen und Anlässe', email: 'mail@doris-valasek.ch', url: `${SITE}/links/`, availableLanguage: ['de', 'fr', 'it', 'en'] },
  alumniOf: [
    { '@type': 'Organization', name: 'FIFA', url: 'https://www.fifa.com/' },
    { '@type': 'Organization', name: 'BMW (Schweiz) AG', url: 'https://www.bmw.ch/' },
    { '@type': 'GovernmentOrganization', name: 'Obergericht des Kantons Zürich' },
    { '@type': 'EducationalOrganization', name: 'Institut Minerva Zürich' },
  ],
  hasOccupation: { '@type': 'Occupation', name: 'Senior Advisor', occupationLocation: { '@type': 'City', name: 'Zürich' } },
});
const breadcrumb = (items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(p) })) });
function eventSchema(a, lang, t, seiteUrl, bild) {
  const ev = {
    '@type': 'Event', '@id': abs(seiteUrl) + '#event', name: a.titel, startDate: a.start, url: abs(seiteUrl),
    eventStatus: a.abgesagt ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
    eventAttendanceMode: a.online ? 'https://schema.org/OnlineEventAttendanceMode' : 'https://schema.org/OfflineEventAttendanceMode',
    image: [abs(bild)], description: (a.beschreibung || t.anlass_satz(a.titel, datumLang(a.start, lang), ortSicher(a) || a.geo?.ort || '', a.veranstalter?.name)).slice(0, 500), inLanguage: anlassSprache(a),
    isAccessibleForFree: a.kostenlos ? true : undefined,
  };
  if (a.ende) ev.endDate = a.ende;
  // Ort: Adresse aus der Quelle, sonst Ortschaft aus dem PLZ-Verzeichnis; Koordinaten wenn bekannt
  const geoPunkt = a.geo?.genau && a.geo.lat ? { '@type': 'GeoCoordinates', latitude: a.geo.lat, longitude: a.geo.lon } : undefined;
  if (a.online) ev.location = { '@type': 'VirtualLocation', url: a.quelle_url };
  else if (ortKonkret(a)) ev.location = { '@type': 'Place', name: a.ort?.name || a.geo.ort, geo: geoPunkt,
    address: { '@type': 'PostalAddress', streetAddress: a.ort?.strasse || undefined, postalCode: a.ort?.plz || a.geo?.plz || undefined, addressLocality: a.ort?.stadt || a.geo?.ort || a.ort?.name, addressRegion: a.geo?.kanton || undefined, addressCountry: 'CH' } };
  else if (a.geo?.kanton) ev.location = { '@type': 'Place', name: `Kanton ${KANTON_NAMEN[a.geo.kanton] || a.geo.kanton}`, address: { '@type': 'PostalAddress', addressRegion: a.geo.kanton, addressCountry: 'CH' } };
  if (a.veranstalter) ev.organizer = { '@type': 'Organization', name: a.veranstalter.name, url: a.veranstalter.url };
  // Anmeldung/Tickets beim Veranstalter
  ev.offers = { '@type': 'Offer', url: a.anmeldung_url || a.quelle_url, availability: 'https://schema.org/InStock', validFrom: a.gefunden_am || undefined, ...(a.kostenlos ? { price: 0, priceCurrency: 'CHF' } : a.preis?.betrag != null ? { price: a.preis.betrag, priceCurrency: a.preis.waehrung || 'CHF' } : {}) };
  if (a.rednerinnen?.length) ev.performer = a.rednerinnen.map((r) => ({ '@type': 'Person', name: r.name, jobTitle: r.rolle || undefined }));
  if (a.doris_dabei) ev.attendee = { '@id': PERSON_ID };
  return ev;
}

// ---------- Kalenderdatei (ICS) ----------
const icsEsc = (s = '') => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsFalten = (z) => { const out = []; let s = z; while (Buffer.byteLength(s) > 74) { let n = 74; while (Buffer.byteLength(s.slice(0, n)) > 74) n--; out.push(s.slice(0, n)); s = ' ' + s.slice(n); } out.push(s); return out.join('\r\n'); };
const icsZeit = (iso) => (iso.length === 10 ? `;VALUE=DATE:${iso.replace(/-/g, '')}` : `:${new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`);
const ortIcs = (a) => (ortKonkret(a) ? ortText(a.ort) || [a.geo?.plz, a.geo?.ort].filter(Boolean).join(' ') : a.geo?.kanton ? `Kanton ${KANTON_NAMEN[a.geo.kanton] || a.geo.kanton}` : '');
function icsEvent(a, seite) {
  const ende = a.ende || (a.start.length === 10 ? new Date(new Date(a.start).getTime() + 864e5).toISOString().slice(0, 10) : new Date(new Date(a.start).getTime() + 2 * 3600e3).toISOString());
  return ['BEGIN:VEVENT', `UID:${a.slug}@doris-valasek.ch`, `DTSTAMP${icsZeit(new Date().toISOString())}`, `DTSTART${icsZeit(a.start)}`, `DTEND${icsZeit(ende)}`,
    `SUMMARY:${icsEsc(a.titel)}`, ortIcs(a) ? `LOCATION:${icsEsc(ortIcs(a))}` : '', `DESCRIPTION:${icsEsc((a.beschreibung || '').slice(0, 600) + '\n\n' + abs(seite))}`, `URL:${abs(seite)}`, 'END:VEVENT']
    .filter(Boolean).map(icsFalten).join('\r\n');
}
const icsHuelle = (inhalt, name) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//doris-valasek.ch//Anlaesse//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${name}`, 'X-WR-TIMEZONE:Europe/Zurich', inhalt, 'END:VCALENDAR'].join('\r\n') + '\r\n';

// ---------- Seitengerüst ----------
// schlicht: ohne Kopf- und Fussnavigation (Linkseite für Social-Media-Profile)
function seite(lang, { pfad, titel, beschreibung, og, ogTyp = 'website', schema = [], inhalt, nav = '', noindex = false, schlicht = false, seitenTyp = 'WebPage', ueber = null, koerper = '' }) {
  const t = TEXTE[lang];
  // Dieselbe Seite in einer anderen Sprache (gleicher Pfad, anderes Präfix)
  const inSprache = (l) => pfad.replace(/^\/(fr|it)\//, '/').replace(/^\//, prefix(l));
  const alt = noindex || pfad === '/404.html' ? '' : [...SPRACHEN.map((l) => `<link rel="alternate" hreflang="${LOCALE[l]}" href="${abs(inSprache(l))}">`), `<link rel="alternate" hreflang="x-default" href="${abs(inSprache('de'))}">`].join('\n  ');
  // Jede Seite: WebPage (bzw. CollectionPage/AboutPage/ContactPage) mit Bezug zu Website, Person und Vorschaubild
  const webpage = schema.some((x) => x['@type'] === 'ProfilePage') ? null : { '@type': seitenTyp, '@id': abs(pfad) + '#webpage', url: abs(pfad), name: titel, description: beschreibung, inLanguage: LOCALE[lang],
    isPartOf: { '@id': `${SITE}/#website` }, about: ueber || { '@id': PERSON_ID }, primaryImageOfPage: { '@type': 'ImageObject', url: abs(og), width: 1200, height: 630 },
    ...(schema.find((x) => x['@type'] === 'BreadcrumbList') ? { breadcrumb: { '@id': abs(pfad) + '#breadcrumb' } } : {}) };
  for (const x of schema) if (x['@type'] === 'BreadcrumbList') x['@id'] = abs(pfad) + '#breadcrumb';
  const ld = { '@context': 'https://schema.org', '@graph': [person(t), { '@type': 'WebSite', '@id': `${SITE}/#website`, url: SITE + '/', name: 'Doris Valasek', inLanguage: LOCALE[lang], publisher: { '@id': PERSON_ID } }, ...(webpage ? [webpage] : []), ...schema] };
  const navLinks = [['ueber-mich/', t.nav_ueber], ...(STANDPUNKTE_DA ? [['standpunkte/', t.nav_standpunkte]] : []), ['anlaesse/', t.nav_anlaesse], ['medien/', t.nav_medien], ['#kontakt', t.nav_kontakt]];
  const sprachwahl = SPRACHEN.length > 1 ? `<ul class="lang">${SPRACHEN.map((l) => `<li><a href="${pfad === '/404.html' ? url(l) : inSprache(l)}" lang="${l}" hreflang="${LOCALE[l]}"${l === lang ? ' aria-current="true"' : ''}>${l.toUpperCase()}</a></li>`).join('')}</ul>` : '';
  return `<!DOCTYPE html>
<html lang="${LOCALE[lang]}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(titel)}</title>
  <meta name="description" content="${esc(beschreibung)}">
  <meta name="robots" content="${noindex ? 'noindex, follow' :'index, follow, max-image-preview:large'}">
  <link rel="canonical" href="${abs(pfad)}">
  ${alt}
  <meta property="og:site_name" content="Doris Valasek">
  <meta property="og:title" content="${esc(titel)}">
  <meta property="og:description" content="${esc(beschreibung)}">
  <meta property="og:url" content="${abs(pfad)}">
  <meta property="og:type" content="${ogTyp}">
  <meta property="og:locale" content="${LOCALE[lang].replace('-', '_')}">
  ${SPRACHEN.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${LOCALE[l].replace('-', '_')}">`).join('\n  ')}
  <meta property="og:image" content="${abs(og)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(titel)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#1c2740">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <script>document.documentElement.classList.add('js')</script>
  <style>${CSS_INLINE}</style>
  <link rel="alternate" type="application/rss+xml" title="${esc(t.feed_titel)}" href="/feed.xml">
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
  <script>var _paq=window._paq=window._paq||[];_paq.push(['disableCookies']);_paq.push(['trackPageView']);_paq.push(['enableLinkTracking']);(function(){var u='https://statistik.flyingsales.ch/';_paq.push(['setTrackerUrl',u+'matomo.php']);_paq.push(['setSiteId','8']);var d=document,g=d.createElement('script'),s=d.getElementsByTagName('script')[0];g.async=true;g.src=u+'matomo.js';s.parentNode.insertBefore(g,s);})();</script>
</head>
<body${koerper ? ` class="${koerper}"` : ''}>
  <a class="skip" href="#inhalt">${t.skip}</a>
  ${schlicht ? `<main id="inhalt" class="schlicht">
${inhalt}
  </main>
  <footer class="schlicht-fuss">${SPRACHEN.length > 1 ? `<span class="schlicht-sprachen">${SPRACHEN.map((l) => l === lang ? `<strong>${l.toUpperCase()}</strong>` : `<a href="${inSprache(l)}" lang="${l}" hreflang="${LOCALE[l]}">${l.toUpperCase()}</a>`).join(' · ')}</span><br>` : ''}<a href="${url(lang)}">doris-valasek.ch</a> · <a href="${url(lang, 'impressum/')}">${t.impressum}</a> · <a href="${url(lang, 'datenschutz/')}">${t.datenschutz}</a></footer>
</body>
</html>
` : ''}${schlicht ? '' : `<header class="topbar">
    <div class="wrap topbar-in">
      <a class="brand" href="${url(lang)}"><span class="brand-mark">DV</span><span>Doris Valasek</span></a>
      <nav aria-label="${t.nav_label}"><ul class="menu">${navLinks.map(([p, n]) => `<li><a href="${p.startsWith('#') ? url(lang) + p : url(lang, p)}"${nav === p ? ' aria-current="page"' : ''}>${n}</a></li>`).join('')}</ul></nav>
      ${sprachwahl}
    </div>
  </header>
  <main id="inhalt">
${inhalt}
  </main>
  ${koerper === 'startseite' ? `<script>(()=>{const b=document.body,f=()=>b.classList.toggle('gescrollt',scrollY>40);addEventListener('scroll',f,{passive:true});f();})()</script>` : ''}
  <footer class="footer" id="kontakt">
    <div class="wrap footer-grid">
      <div>
        <p class="footer-name">Doris Valasek</p>
        <p>${t.footer_rolle}</p>
        <a class="footer-logo" href="${t.ps_url}" target="_blank" rel="noopener"><img src="/bilder/pro-schweiz-logo.jpg" width="300" height="86" alt="${t.ps_name}" loading="lazy"></a>
      </div>
      <div>
        <p class="footer-h">${t.nav_kontakt}</p>
        <p><a href="mailto:mail@doris-valasek.ch">mail@doris-valasek.ch</a><br><a href="https://www.linkedin.com/in/doris-elisabeth-valasek-dobsa-29544b74/" target="_blank" rel="noopener">LinkedIn</a><br><a href="${url(lang, 'links/')}">${t.footer_links}</a></p>
      </div>
      <div>
        <p class="footer-h">${t.footer_seiten}</p>
        <p><a href="${url(lang, 'anlaesse/')}">${t.nav_anlaesse}</a><br><a href="/anlaesse/kalender.ics">${t.kalender_abo}</a><br><a href="/feed.xml">${t.feed_kurz}</a></p>
      </div>
      <div>
        <p class="footer-h">${t.footer_rechtliches}</p>
        <p><a href="${url(lang, 'impressum/')}">${t.impressum}</a><br><a href="${url(lang, 'datenschutz/')}">${t.datenschutz}</a></p>
      </div>
    </div>
    <div class="wrap copy">© ${HEUTE.getFullYear()} Doris Valasek</div>
  </footer>
</body>
</html>`}
`;
}

// ---------- Bausteine ----------
// Ortsangabe für Karten: Adresse, sonst Ortschaft, sonst «Ort im Kanton noch offen»
const ortAnzeige = (a, t) => (a.online ? t.online : a.ort?.plz || a.ort?.stadt ? ortText(a.ort) : a.geo?.genau ? [a.ort?.name, `${a.geo.plz} ${a.geo.ort}`].filter(Boolean).join(', ') : a.geo?.kanton ? `${t.ort_ungefaehr} (${t.kanton_name(a.geo.kanton, KANTON_NAMEN[a.geo.kanton] || a.geo.kanton)})` : a.ort?.name || '');
function anlassKarte(a, lang, t) {
  const d = datumKurz(a.start, lang);
  const z = zeit(a.start, lang);
  const g = a.geo || {};
  return `<article class="event-card${a.doris_dabei ? ' mit-doris' : ''}" data-id="${a.slug}" data-kat="${a.kategorie || 'weitere'}" data-kt="${g.kanton || ''}"${g.x !== undefined ? ` data-x="${g.x}" data-y="${g.y}"` : ''}>
        <div class="event-date" aria-hidden="true"><span class="d">${d.tag}</span><span class="m">${d.monat}</span><span class="y">${d.jahr}</span></div>
        <div class="event-body">
          <p class="tags">${a.doris_dabei ? `<span class="badge">${t.doris_dabei}</span>` : ''}<span class="tag tag-${a.kategorie || 'weitere'}">${a.kategorie === 'eu' ? t.kat_eu_kurz : t.kat_weitere_kurz}</span>${g.kanton ? `<span class="tag">${g.kanton}</span>` : ''}<span class="tag dist" hidden></span></p>
          <h3><a href="${url(lang, `anlaesse/${a.slug}/`)}"${langAttr(a, lang)}>${esc(a.titel)}</a></h3>
          <p class="event-meta"><span>${ICON.kalender}<time datetime="${a.start}">${datumLang(a.start, lang)}${z ? ', ' + z : ''}</time></span>${ortAnzeige(a, t) ? `<span>${ICON.ort}${esc(ortAnzeige(a, t))}</span>` : ''}</p>
          <p class="event-org">${t.veranstalter}: ${esc(a.veranstalter?.name || '–')}</p>
        </div>
      </article>`;
}

// Sprache des Original-Titels (Quelle: UDC Romandie → fr, UDC Ticino → it, sonst de)
const titelSprache = (a) => a.titel_sprache || (/udc-ti\.ch|\/\/it\.udc\.ch/.test(a.quelle_url || '') ? 'it' : /udc[-.]/.test(a.quelle_url || '') ? 'fr' : 'de');
// lang-Attribut nur, wenn die Titelsprache von der Seitensprache abweicht (für Screenreader und Google)
const langAttr = (a, lang) => (titelSprache(a) !== lang ? ` lang="${LOCALE[titelSprache(a)]}"` : '');
// Sprache, in der der Anlass stattfindet: Tessin italienisch, Romandie französisch, sonst Titelsprache
const anlassSprache = (a) => (a.geo?.kanton === 'TI' ? 'it-CH' : ['GE', 'VD', 'NE', 'JU'].includes(a.geo?.kanton) ? 'fr-CH' : LOCALE[titelSprache(a)]);

// ---------- Schweizer Karte (SVG, Koordinaten in km wie LV95) ----------
const KARTE = JSON.parse(await readFile(path.join(HIER, 'daten', 'karte.json'), 'utf8'));
const KANTON_NAMEN = Object.fromEntries(KARTE.kantone.map((k) => [k.k, k.name]));
const kn = (k, lang) => TEXTE[lang].kanton_name(k, KANTON_NAMEN[k] || k); // Kantonsname in der Seitensprache
const kantonSlug = (k) => (KANTON_NAMEN[k] || k).toLowerCase().replace(/ü/g, 'ue').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
// Eine Rubrik auf «Über mich» (ueber_rubriken in texte.mjs): titel + kaestchen | text | absaetze | liste
function rubrik(r, wo) {
  const arten = ['kaestchen', 'text', 'absaetze', 'liste'].filter((k) => r && r[k] !== undefined);
  if (!r?.titel || arten.length !== 1) throw new Error(`${wo}: braucht «titel» und genau eines von kaestchen, text, absaetze, liste`);
  const art = arten[0], inhalt = r[art];
  if (art === 'text' ? typeof inhalt !== 'string' : !Array.isArray(inhalt)) throw new Error(`${wo}: «${art}» hat das falsche Format`);
  const koerper = {
    kaestchen: () => `<ul class="chips">${inhalt.map((s) => `<li>${s}</li>`).join('')}</ul>`,
    text: () => `<p>${inhalt}</p>`,
    absaetze: () => inhalt.map((p) => `<p>${p}</p>`).join(''),
    liste: () => `<ul>${inhalt.map((s) => `<li>${s}</li>`).join('')}</ul>`,
  }[art]();
  return `<h2>${r.titel}</h2>\n        ${koerper}`;
}

// Punkte, die auf denselben Fleck fallen (z. B. nur Kanton bekannt), leicht spiralförmig verteilen
function punkte(liste) {
  const belegt = new Map();
  return liste.filter((a) => a.geo?.x !== undefined).map((a, i) => {
    const key = `${Math.round(a.geo.x)}|${Math.round(a.geo.y)}`; const n = belegt.get(key) || 0; belegt.set(key, n + 1);
    const w = n * 2.4, r = n ? 2.2 + n * 0.9 : 0;
    return { a, i, x: +(a.geo.x + Math.cos(w) * r).toFixed(2), y: +(a.geo.y + Math.sin(w) * r).toFixed(2) };
  });
}
function karteSvg(lang, t, liste, { kanton = '' } = {}) {
  const anzahl = {}; for (const a of liste) if (a.geo?.kanton) anzahl[a.geo.kanton] = (anzahl[a.geo.kanton] || 0) + 1;
  const stufe = (n) => (!n ? 0 : n < 3 ? 1 : n < 8 ? 2 : 3);
  return `<svg class="ch-karte" viewBox="${KARTE.viewBox}" role="img" aria-labelledby="karte-titel">
        <title id="karte-titel">${t.karte_alt}</title>
        <g class="kantone">${KARTE.kantone.map((k) => `<path d="${k.d}" data-kt="${k.k}" class="kt s${stufe(anzahl[k.k])}${k.k === kanton ? ' aktiv' : ''}"><title>${kn(k.k, lang)}: ${t.treffer(anzahl[k.k] || 0)}</title></path>`).join('')}</g>
        <path class="seen" d="${KARTE.seen}"/>
        <g class="suchkreis" hidden><circle class="radius" r="25"/><circle class="mitte" r="1.6"/></g>
        <g class="pins">${punkte(liste).map(({ a, i, x, y }) => `<a href="${url(lang, `anlaesse/${a.slug}/`)}" data-id="${a.slug}" class="pin ${a.kategorie === 'eu' ? 'pin-eu' : 'pin-weitere'}${a.geo.genau ? '' : ' ungefaehr'}" style="--i:${Math.min(i, 40)}"><title>${esc(a.titel)} – ${datumZahl(a.start, lang)}${a.geo.ort ? `, ${esc(a.geo.ort)}` : ''}</title><circle cx="${x}" cy="${y}" r="${a.kategorie === 'eu' ? 3.2 : 2.4}"/></a>`).join('')}</g>
      </svg>`;
}
// Suchmaske + Karte + Liste. Ohne JavaScript bleibt die vollständige Liste sichtbar.
function finder(lang, t, liste, { kanton = '' } = {}) {
  const kantoneMit = [...new Set(liste.map((a) => a.geo?.kanton).filter(Boolean))].sort((x, y) => (KANTON_NAMEN[x] || x).localeCompare(KANTON_NAMEN[y] || y));
  return `<div class="finder" data-kanton-fix="${kanton}">
      <form class="filter" role="search" aria-label="${t.finder_label}" onsubmit="return false">
        <div class="feld feld-suche"><label for="f-ort">${t.suche_label}</label>
          <div class="such-zeile"><input id="f-ort" type="search" list="f-ort-liste" autocomplete="off" placeholder="${t.suche_platzhalter}"><datalist id="f-ort-liste"></datalist>
          <button type="button" class="btn btn-ghost f-gps">${ICON.ort} <span>${t.in_der_naehe}</span></button></div></div>
        <div class="feld"><label for="f-umkreis">${t.umkreis_label}</label>
          <select id="f-umkreis"><option value="10">10 km</option><option value="25" selected>25 km</option><option value="50">50 km</option><option value="0">${t.umkreis_alle}</option></select></div>
        ${kanton ? '' : `<div class="feld"><label for="f-kanton">${t.kanton_label}</label>
          <select id="f-kanton"><option value="">${t.kanton_alle}</option>${kantoneMit.map((k) => `<option value="${k}">${kn(k, lang)}</option>`).join('')}</select></div>`}
        <fieldset class="feld kat"><legend>${t.kat_label}</legend>
          <label><input type="radio" name="f-kat" value="" checked> ${t.kat_alle}</label>
          <label><input type="radio" name="f-kat" value="eu"> <span class="punkt eu"></span>${t.kat_eu}</label>
          <label><input type="radio" name="f-kat" value="weitere"> <span class="punkt weitere"></span>${t.kat_weitere}</label></fieldset>
        <button type="reset" class="f-reset">${t.zuruecksetzen}</button>
      </form>
      <p class="treffer" aria-live="polite"><strong class="f-anzahl">${t.treffer(liste.length)}</strong></p>
      <div class="finder-grid">
        <div class="karte-box">${karteSvg(lang, t, liste, { kanton })}</div>
        <div class="event-list f-liste">${liste.map((a) => anlassKarte(a, lang, t)).join('\n')}</div>
      </div>
      <p class="empty f-leer" hidden>${t.treffer_keine}</p>
    </div>
    <script>${FINDER_JS.replace('__T__', JSON.stringify({ treffer1: t.treffer(1), trefferN: t.treffer(2).replace('2', '{n}'), km: t.km_entfernt('{n}'), fehler: t.standort_fehler }))}</script>`;
}
// Clientseitige Logik (klein, ohne Abhängigkeiten)
const FINDER_JS = `(()=>{const T=__T__;const f=document.querySelector('.finder');if(!f)return;
const q=(s)=>f.querySelector(s),qa=(s)=>[...f.querySelectorAll(s)];
const karten=qa('.f-liste .event-card'),pins=qa('.pin'),kts=qa('.kt');
const ort=q('#f-ort'),dl=q('#f-ort-liste'),um=q('#f-umkreis'),kt=q('#f-kanton'),kreis=q('.suchkreis');
let plz=null,mitte=null;
const laden=()=>plz?Promise.resolve(plz):fetch('/anlaesse/plz.json').then(r=>r.json()).then(d=>plz=d);
const norm=(s)=>s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').trim();
function suchen(v){v=norm(v);if(!v||!plz)return[];const z=/^\\d/.test(v);return plz.filter(p=>z?String(p[0]).startsWith(v):norm(p[1]).startsWith(v)).slice(0,8);}
function lv95(lat,lon){const p=(lat*3600-169028.66)/1e4,l=(lon*3600-26782.5)/1e4;const E=2600072.37+211455.93*l-10938.51*l*p-0.36*l*p*p-44.54*l*l*l;const N=1200147.07+308807.95*p+3745.25*l*l+76.63*p*p-194.56*l*l*p+119.79*p*p*p;return[E/1000-2485,1296-N/1000];}
function anwenden(){const k=(qa('[name=f-kat]').find(r=>r.checked)||{}).value||'';const kan=kt?kt.value:(f.dataset.kantonFix||'');const r=+um.value;let n=0;
 const liste=q('.f-liste');const sicht=[];
 for(const c of karten){const x=+c.dataset.x,y=+c.dataset.y;const d=mitte&&c.dataset.x!==undefined?Math.hypot(x-mitte[0],y-mitte[1]):null;
  const ok=(!k||c.dataset.kat===k)&&(!kan||c.dataset.kt===kan)&&(!mitte||!r||(d!==null&&d<=r));
  c.hidden=!ok;const t=c.querySelector('.dist');if(d!==null&&mitte){t.hidden=false;t.textContent=T.km.replace('{n}',Math.max(1,Math.round(d)));c.dataset.d=d;}else{t.hidden=true;delete c.dataset.d;}
  if(ok){n++;sicht.push(c);}}
 const dd=(c)=>c.dataset.d===undefined?1e9:+c.dataset.d;
 if(mitte)sicht.sort((a,b)=>dd(a)-dd(b)).forEach(c=>liste.appendChild(c));
 const ids=new Set(sicht.map(c=>c.dataset.id));pins.forEach(p=>p.classList.toggle('aus',!ids.has(p.dataset.id)));
 kts.forEach(p=>p.classList.toggle('aktiv',!!kan&&p.dataset.kt===kan));
 if(mitte){kreis.removeAttribute('hidden');kreis.querySelectorAll('circle').forEach(c=>{c.setAttribute('cx',mitte[0]);c.setAttribute('cy',mitte[1]);});kreis.querySelector('.radius').setAttribute('r',r||0);}else kreis.setAttribute('hidden','');
 // Karte animiert auf Suchkreis bzw. Kanton zoomen
 if(mitte){const w=Math.max((r||60)*2.6,40);zoom([mitte[0]-w/2,mitte[1]-w*0.32,w,w*0.64]);}
 else if(kan){const p=kts.find(x=>x.dataset.kt===kan);if(p){const b=p.getBBox(),pad=Math.max(b.width,b.height)*0.25+4;zoom([b.x-pad,b.y-pad,b.width+2*pad,b.height+2*pad]);}}
 else zoom(START);
 q('.f-anzahl').textContent=n===1?T.treffer1:T.trefferN.replace('{n}',n);q('.f-leer').hidden=n>0;}
const svg=q('.ch-karte'),START=svg.getAttribute('viewBox').split(' ').map(Number);let jetzt=START.slice(),lauf=0;
const basisR=pins.map(p=>+p.querySelector('circle').getAttribute('r'));
function zoom(ziel){const asp=START[2]/START[3];let[x,y,w,h]=ziel;if(w/h>asp){const nh=w/asp;y-=(nh-h)/2;h=nh;}else{const nw=h*asp;x-=(nw-w)/2;w=nw;}
 if(w>=START[2])ziel=START.slice();else ziel=[x,y,w,h];
 const von=jetzt.slice(),t0=performance.now(),dauer=matchMedia('(prefers-reduced-motion: reduce)').matches?0:650;cancelAnimationFrame(lauf);
 const schritt=(t)=>{const k=dauer?Math.min(1,(t-t0)/dauer):1,e=1-Math.pow(1-k,3);jetzt=von.map((v,i)=>v+(ziel[i]-v)*e);svg.setAttribute('viewBox',jetzt.join(' '));
  const f=Math.max(0.3,jetzt[2]/START[2]);pins.forEach((p,i)=>{const c=p.querySelector('circle');c.setAttribute('r',(basisR[i]*f).toFixed(2));c.style.strokeWidth=(0.8*f).toFixed(2);});kreis.querySelector('.mitte').setAttribute('r',(1.6*f).toFixed(2));
  if(k<1)lauf=requestAnimationFrame(schritt);};lauf=requestAnimationFrame(schritt);}
ort.addEventListener('focus',laden,{once:true});
ort.addEventListener('input',()=>{laden().then(()=>{const t=suchen(ort.value);dl.innerHTML=t.map(p=>'<option value="'+p[0]+' '+p[1]+'">').join('');
 const m=ort.value.match(/^(\\d{4})(?:\\s+(.+))?$/);const exakt=plz.find(p=>m?p[0]==+m[1]&&(!m[2]||norm(p[1])===norm(m[2])):norm(p[1])===norm(ort.value));
 mitte=exakt?[exakt[3],exakt[4]]:(ort.value.trim()?mitte:null);if(!ort.value.trim())mitte=null;anwenden();});});
q('.f-gps').addEventListener('click',()=>{if(!navigator.geolocation)return alert(T.fehler);navigator.geolocation.getCurrentPosition(p=>{mitte=lv95(p.coords.latitude,p.coords.longitude);ort.value='';anwenden();},()=>alert(T.fehler),{timeout:10000});});
[um,kt,...qa('[name=f-kat]')].filter(Boolean).forEach(e=>e.addEventListener('change',anwenden));
kts.forEach(p=>p.addEventListener('click',()=>{if(!kt)return;kt.value=kt.value===p.dataset.kt?'':p.dataset.kt;if(!kt.value&&!kt.querySelector('option[value="'+p.dataset.kt+'"]'))return;anwenden();}));
q('.f-reset').addEventListener('click',()=>{setTimeout(()=>{mitte=null;anwenden();},0);});
f.classList.add('js');if(f.dataset.kantonFix)anwenden();})();`;
const zukunft = (a) => new Date(a.start.length === 10 ? a.start + 'T23:59:59' : a.start).getTime() >= HEUTE.getTime() - 3 * 3600e3;

// ---------- Seiten ----------
let STANDPUNKTE_DA = false;
const standpunktKarte = (s, lang, t) => `<article class="post-card">
          <p class="post-meta"><time datetime="${s.datum}">${datumLang(s.datum, lang).replace(/^[^,]+, /, '')}</time> · ${s.minuten} ${t.minuten_lesen}${s.status === 'entwurf' ? ' · <strong class="draft">ENTWURF</strong>' : ''}</p>
          <h3><a href="${url(lang, `standpunkte/${s.slug}/`)}">${esc(s.titel)}</a></h3>
          <p>${esc(s.beschreibung || '')}</p>
        </article>`;
async function bauen() {
  const daten = JSON.parse(await readFile(path.join(HIER, 'daten', 'anlaesse.json'), 'utf8'));
  const aktiv = daten.anlaesse.filter((a) => a.status === 'aktiv').sort((x, y) => x.start.localeCompare(y.start));
  const kommend = aktiv.filter(zukunft);
  const vergangen = aktiv.filter((a) => !zukunft(a)).reverse();
  // Kantone mit mindestens 3 kommenden Anlässen erhalten eine eigene Seite
  const proKanton = {}; for (const a of kommend) if (a.geo?.kanton) (proKanton[a.geo.kanton] ||= []).push(a);
  const kantonSeiten = Object.entries(proKanton).filter(([, l]) => l.length >= 3).sort((x, y) => KANTON_NAMEN[x[0]].localeCompare(KANTON_NAMEN[y[0]]));
  const standpunkte = await standpunkteLaden();
  STANDPUNKTE_DA = standpunkte.length > 0;

  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });

  const t0 = TEXTE.de;
  const ogStandard = ogBild('standard', t0.og_kicker, t0.og_titel, t0.og_zeile);
  const ogAnlaesse = ogBild('anlaesse', t0.nav_anlaesse, t0.anlaesse_h1, t0.og_zeile);
  const ogUeber = ogBild('ueber-mich', t0.og_ueber[0], t0.og_ueber[1], t0.og_zeile, true, 'og-foto-ueber-mich.jpg');
  const ogMedien = ogBild('medien', t0.og_medien[0], t0.og_medien[1], t0.og_zeile, true, 'og-foto-medien.jpg');
  const ogLinks = ogBild('links', t0.og_links[0], t0.og_links[1], 'doris-valasek.ch/links', true, 'og-foto-links.jpg');
  const sitemap = [];
  const feedItems = [];
  let kalenderAlle = [];

  for (const lang of SPRACHEN) {
    const t = TEXTE[lang];
    // Vorschaubilder in der Seitensprache (Deutsch ohne Zusatz, sonst -fr / -it)
    const sfx = lang === 'de' ? '' : '-' + lang;
    const ogStandard = ogBild('standard' + sfx, t.og_kicker, t.og_titel, t.og_zeile);
    const ogAnlaesse = ogBild('anlaesse' + sfx, t.nav_anlaesse, t.anlaesse_h1, t.og_zeile);
    const ogUeber = ogBild('ueber-mich' + sfx, t.og_ueber[0], t.og_ueber[1], t.og_zeile, true, 'og-foto-ueber-mich.jpg');
    const ogMedien = ogBild('medien' + sfx, t.og_medien[0], t.og_medien[1], t.og_zeile, true, 'og-foto-medien.jpg');
    const ogLinks = ogBild('links' + sfx, t.og_links[0], t.og_links[1], 'doris-valasek.ch/links', true, 'og-foto-links.jpg');

    // Standpunkte in dieser Sprache (Navigation und Rubrik erscheinen nur, wenn es welche gibt)
    const standpunkte = await standpunkteLaden(lang);
    STANDPUNKTE_DA = standpunkte.length > 0;

    // Startseite
    // Startseite: zuerst die nächsten Anlässe zum EU-Vertrag, aufgefüllt mit weiteren
    // Anlässe mit "startseite": true stehen immer dabei (z. B. Albisgüetli-Tagung), der Rest wird wie bisher aufgefüllt
    const angeheftet = kommend.filter((a) => a.startseite);
    const naechste = [...angeheftet, ...kommend.filter((a) => !a.startseite && a.kategorie === 'eu'), ...kommend.filter((a) => !a.startseite && a.kategorie !== 'eu')].slice(0, 3).sort((x, y) => x.start.localeCompare(y.start));
    await schreiben(path.join(prefix(lang), 'index.html'), seite(lang, {
      pfad: url(lang), titel: t.start_titel, beschreibung: t.start_beschreibung, og: ogStandard, ogTyp: 'profile', nav: '',
      inhalt: `
    <section class="hero">
      <div class="wrap hero-grid">
        <div class="hero-text">
          <a class="logo-badge" href="${t.ps_url}" target="_blank" rel="noopener"><img src="/bilder/pro-schweiz-logo.jpg" width="300" height="86" alt="${t.ps_name}"></a>
          <p class="eyebrow">${t.rolle}</p>
          <h1>${t.start_h1}</h1>
          <p class="hero-sub">${t.start_sub}</p>
          <div class="actions">
            <a class="btn btn-red" href="${t.ps_mitglied}" target="_blank" rel="noopener">${t.cta_unterstuetzen} ${ICON.pfeil}</a>
            <a class="btn btn-ghost" href="${url(lang, 'anlaesse/')}">${t.cta_anlaesse}</a>
          </div>
        </div>
        <div class="hero-photo"><img src="/bilder/doris-valasek-portrait.jpg" width="960" height="1152" fetchpriority="high" alt="${t.alt_portrait}"></div>
      </div>
    </section>
    <div class="proof"><div class="wrap"><ul>${t.belege.map(([n, l]) => `<li><span class="num">${n}</span><span class="lbl">${l}</span></li>`).join('')}</ul></div></div>
    <section>
      <div class="wrap why">
        <div class="why-photo"><img src="/bilder/doris-valasek-hand-kinn.jpg" width="720" height="756" loading="lazy" alt="${t.alt_lachend}"></div>
        <div>
          <span class="kicker">${t.warum_kicker}</span>
          <blockquote><p>${t.zitat}</p></blockquote>
          ${t.warum_text.map((p) => `<p class="body">${p}</p>`).join('')}
          <p class="signature">Doris Valasek</p>
        </div>
      </div>
    </section>
    <section class="soft">
      <div class="wrap">
        <div class="section-head"><div><span class="kicker">${t.nav_anlaesse}</span><h2>${t.anlaesse_h2}</h2><p class="statistik"><a href="${url(lang, 'anlaesse/')}">${t.statistik(kommend.length, new Set(kommend.map((a) => a.geo?.kanton).filter(Boolean)).size)}</a></p></div><a class="more" href="${url(lang, 'anlaesse/')}">${t.alle_anlaesse} ${ICON.pfeil}</a></div>
        ${naechste.length ? `<div class="event-list">${naechste.map((a) => anlassKarte(a, lang, t)).join('\n')}</div>` : `<p class="empty">${t.keine_anlaesse}</p>`}
      </div>
    </section>
    ${standpunkte.length ? `<section>
      <div class="wrap">
        <div class="section-head"><div><span class="kicker">${t.nav_standpunkte}</span><h2>${t.standpunkte_h2}</h2></div><a class="more" href="${url(lang, 'standpunkte/')}">${t.alle_standpunkte} ${ICON.pfeil}</a></div>
        <div class="post-list">${standpunkte.slice(0, 3).map((s) => standpunktKarte(s, lang, t)).join('\n')}</div>
      </div>
    </section>` : ''}
    <section class="bring">
      <div class="wrap">
        <span class="kicker">${t.bring_kicker}</span>
        <h2>${t.bring_h2}</h2>
        <div class="cards">${t.bring.map(([ic, h, p]) => `<article class="card"><div class="icon">${ICON[ic]}</div><h3>${h}</h3><p>${p}</p></article>`).join('')}</div>
      </div>
    </section>
    <section class="cta">
      <div class="wrap">
        <h2>${t.cta_h2}</h2>
        <p>${t.cta_text}</p>
        <a class="btn btn-white" href="${t.ps_mitglied}" target="_blank" rel="noopener">${t.cta_jetzt} ${ICON.pfeil}</a>
      </div>
    </section>
    <section>
      <div class="wrap">
        <span class="kicker">${t.nav_kontakt}</span>
        <h2>${t.kontakt_h2}</h2>
        <p class="lead">${t.kontakt_text}</p>
        <div class="contact-grid">
          <a class="contact-card" href="mailto:mail@doris-valasek.ch"><span class="icon">${ICON.mail}</span><span>${t.email_label}<small>mail@doris-valasek.ch</small></span></a>
          <a class="contact-card" href="https://www.linkedin.com/in/doris-elisabeth-valasek-dobsa-29544b74/" target="_blank" rel="noopener"><span class="icon li">${ICON.linkedin}</span><span>LinkedIn<small>${t.linkedin_klein}</small></span></a>
        </div>
      </div>
    </section>`,
    }));
    sitemap.push(url(lang));

    // Über mich
    await schreiben(path.join(prefix(lang), 'ueber-mich', 'index.html'), seite(lang, {
      pfad: url(lang, 'ueber-mich/'), titel: t.ueber_titel, beschreibung: t.ueber_beschreibung, og: ogUeber, ogTyp: 'profile', nav: 'ueber-mich/',
      schema: [breadcrumb([[t.start_kurz, url(lang)], [t.nav_ueber, url(lang, 'ueber-mich/')]]), { '@type': 'ProfilePage', url: abs(url(lang, 'ueber-mich/')), mainEntity: { '@id': PERSON_ID } }],
      inhalt: `
    <section class="page-head"><div class="wrap"><span class="kicker">${t.nav_ueber}</span><h1>${t.ueber_h1}</h1><p class="lead">${t.ueber_lead}</p></div></section>
    <section><div class="wrap about">
      <div class="about-photo"><img src="/bilder/doris-valasek-blazer-kariert.jpg" width="600" height="900" alt="${t.alt_ueber}" loading="lazy"></div>
      <div>
        ${t.ueber_text.map((p) => `<p>${p}</p>`).join('')}
        <h2>${t.werdegang}</h2>
        <ol class="timeline">${t.lebenslauf.map(([z, h, p]) => `<li><span class="tl-zeit">${z}</span><div><h3>${h}</h3><p>${p}</p></div></li>`).join('')}</ol>
        ${t.ueber_rubriken.map((r, i) => rubrik(r, `${lang}: ueber_rubriken[${i}]`)).join('\n        ')}
      </div>
    </div></section>`,
    }));
    sitemap.push(url(lang, 'ueber-mich/'));

    // Anlässe Übersicht
    await schreiben(path.join(prefix(lang), 'anlaesse', 'index.html'), seite(lang, {
      pfad: url(lang, 'anlaesse/'), titel: t.anlaesse_titel, beschreibung: t.anlaesse_beschreibung, og: ogAnlaesse, nav: 'anlaesse/', seitenTyp: 'CollectionPage', ueber: { '@type': 'Thing', name: 'EU-Vertragspaket Schweiz–EU' },
      schema: [breadcrumb([[t.start_kurz, url(lang)], [t.nav_anlaesse, url(lang, 'anlaesse/')]]),
        { '@type': 'ItemList', itemListElement: kommend.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(url(lang, `anlaesse/${a.slug}/`)) })) }],
      inhalt: `
    <section class="page-head"><div class="wrap"><span class="kicker">${t.nav_anlaesse}</span><h1>${t.anlaesse_h1}</h1><p class="lead">${t.anlaesse_lead}</p>
      <p class="statistik">${t.statistik(kommend.length, new Set(kommend.map((a) => a.geo?.kanton).filter(Boolean)).size)}</p>
      <p class="subscribe"><a class="btn btn-ghost" href="/anlaesse/kalender.ics">${ICON.kalender} ${t.kalender_abo}</a> <a class="btn btn-ghost" href="/feed.xml">${t.feed_kurz}</a></p></div></section>
    <section><div class="wrap">
      <h2 class="sr-only">${t.kommende}</h2>
      ${kommend.length ? finder(lang, t, kommend) : `<p class="empty">${t.keine_anlaesse}</p>`}
      ${kantonSeiten.length ? `<h2 class="mt">${t.nach_kanton}</h2><ul class="chips kanton-links">${kantonSeiten.map(([k, l]) => `<li><a href="${url(lang, `anlaesse/kanton-${kantonSlug(k)}/`)}">${kn(k, lang)} <span>(${l.length})</span></a></li>`).join('')}</ul>` : ''}
      ${vergangen.length ? `<h2 class="mt">${t.vergangene}</h2><div class="event-list past">${vergangen.slice(0, 20).map((a) => anlassKarte(a, lang, t)).join('\n')}</div>` : ''}
      <div class="info-text">
        ${t.anlaesse_info.map(([h, ps]) => `<h2 class="mt">${h}</h2>${ps.map((p) => `<p>${p}</p>`).join('')}`).join('')}
        <dl class="steps">${t.kalender_schritte.map(([h, p]) => `<div><dt>${h}</dt><dd>${esc(p)}</dd></div>`).join('')}</dl>
        <p><a class="btn btn-ghost" href="/anlaesse/kalender.ics">${ICON.kalender} ${t.kalender_abo}</a></p>
        <h2 class="mt">${t.auswahl_h}</h2>
        <p>${t.auswahl_text}</p>
      </div>
      <p class="hinweis">${t.anlaesse_hinweis}</p>
    </div></section>`,
    }));
    sitemap.push(url(lang, 'anlaesse/'));

    // Kantonsseiten (ab 3 kommenden Anlässen)
    for (const [k, liste] of kantonSeiten) {
      const p = url(lang, `anlaesse/kanton-${kantonSlug(k)}/`); const name = kn(k, lang);
      await schreiben(path.join(prefix(lang), 'anlaesse', `kanton-${kantonSlug(k)}`, 'index.html'), seite(lang, {
        pfad: p, titel: t.kanton_seitentitel(name, k).length <= 60 ? t.kanton_seitentitel(name, k) : `Anlässe EU-Vertragspaket ${name}`, beschreibung: metaText(t.kanton_beschreibung(name, liste.length, k)), nav: 'anlaesse/',
        og: ogBild(`kanton-${kantonSlug(k)}${lang === 'de' ? '' : '-' + lang}`, `${t.nav_anlaesse} · ${t.kanton_label} ${name}`, t.kanton_og(name, liste.length, k), t.og_zeile, false),
        seitenTyp: 'CollectionPage', ueber: { '@type': 'AdministrativeArea', name: `Kanton ${name}`, containedInPlace: { '@type': 'Country', name: 'Schweiz' } },
        schema: [breadcrumb([[t.start_kurz, url(lang)], [t.nav_anlaesse, url(lang, 'anlaesse/')], [name, p]]),
          { '@type': 'ItemList', itemListElement: liste.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(url(lang, `anlaesse/${a.slug}/`)) })) }],
        inhalt: `
    <section class="page-head"><div class="wrap"><p class="crumbs"><a href="${url(lang, 'anlaesse/')}">← ${t.alle_kantone_karte}</a></p><span class="kicker">${t.nav_anlaesse} · ${name}</span><h1>${t.kanton_titel(name, k)}</h1><p class="lead">${t.kanton_lead(name, k)}</p></div></section>
    <section><div class="wrap">
      <h2 class="sr-only">${t.kommende}</h2>
      ${finder(lang, t, liste, { kanton: k })}
      <h2 class="mt">${t.nach_kanton}</h2><ul class="chips kanton-links">${kantonSeiten.map(([k2, l]) => `<li><a href="${url(lang, `anlaesse/kanton-${kantonSlug(k2)}/`)}"${k2 === k ? ' aria-current="page"' : ''}>${kn(k2, lang)} <span>(${l.length})</span></a></li>`).join('')}</ul>
      <p class="hinweis">${t.anlaesse_hinweis}</p>
    </div></section>`,
      }));
      sitemap.push(p);
    }

    // Anlass-Detailseiten
    for (const a of aktiv) {
      const p = url(lang, `anlaesse/${a.slug}/`);
      const z = zeit(a.start, lang);
      // Vorschaubild je Sprache: Datum/Zeit und Ortsangabe übersetzt, Anlass-Titel im Original
      const og = ogBild(`anlass-${a.slug}${sfx}`, `${datumLang(a.start, lang)}${z ? ' · ' + z : ''}`, a.titel, a.online ? t.online : ortAnzeige(a, t), !!a.doris_dabei);
      let beschr = metaText(`${datumLang(a.start, lang)}${z ? ', ' + z : ''}${a.online ? ', ' + t.online : ortSicher(a) ? ', ' + ortSicher(a) : a.geo?.ort ? ', ' + a.geo.ort : ''}. ${a.beschreibung && anlassSprache(a) === LOCALE[lang] ? a.beschreibung : t.anlass_meta_cta}`); // Originaltext nur in seiner eigenen Sprache, sonst übersetzter Nutzen-Satz
      if (beschr.length < 110) beschr = metaText(`${beschr.replace(/[.\s]*$/, '.')} ${t.anlass_meta_cta}`); // zu kurz → Nutzen ergänzen
      const datumTitel = ` – ${datumZahl(a.start, lang)}`;
      // Für Google kürzen (max. 60 Zeichen): erst Klammern, dann «mit …», dann «Öffentlicher» weglassen, zuletzt am Wortende schneiden
      // FR/IT: «Événement : …» / «Evento: …» davor, damit sich die Titel der Sprachfassungen unterscheiden
      const titelVor = t.anlass_titel_vor || '';
      const platz = 60 - datumTitel.length - titelVor.length;
      // Sehr kurze Titel («EU-Anlass») mit dem Ort ergänzen, wenn er nicht schon drinsteht
      let kurz = a.titel.length < 25 && a.geo?.genau && !a.titel.includes(a.geo.ort) ? `${a.titel} ${t.in_ort} ${a.geo.ort}` : a.titel;
      for (const schritt of [(x) => x.replace(/\s*\([^)]*\)/g, ''), (x) => x.replace(/\s+mit\s+.*$/i, ''), (x) => x.replace(/^Öffentliche[rs]?\s+/i, '')]) {
        if (kurz.length <= platz) break;
        kurz = schritt(kurz).trim();
      }
      const titelSeite = titelVor + kuerzen(kurz, platz) + datumTitel;
      const ics = icsEvent(a, p);
      if (lang === 'de') { kalenderAlle.push(ics); await schreiben(`anlaesse/${a.slug}.ics`, icsHuelle(ics, a.titel)); }
      const kartenText = a.online ? '' : a.ort?.plz || a.ort?.stadt ? ortText(a.ort) : a.geo?.genau ? [a.ort?.name, `${a.geo.plz} ${a.geo.ort}`].filter(Boolean).join(', ') : '';
      const karte = kartenText ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(kartenText)}` : '';
      await schreiben(path.join(prefix(lang), 'anlaesse', a.slug, 'index.html'), seite(lang, {
        pfad: p, titel: titelSeite, beschreibung: beschr, og, ogTyp: 'article', nav: 'anlaesse/',
        schema: [eventSchema(a, lang, t, p, og), breadcrumb([[t.start_kurz, url(lang)], [t.nav_anlaesse, url(lang, 'anlaesse/')], [a.titel, p]])],
        inhalt: `
    <section class="page-head"><div class="wrap">
      <p class="crumbs"><a href="${url(lang, 'anlaesse/')}">← ${t.alle_anlaesse}</a>${a.geo?.kanton && kantonSeiten.some(([k]) => k === a.geo.kanton) ? ` · <a href="${url(lang, `anlaesse/kanton-${kantonSlug(a.geo.kanton)}/`)}">${kn(a.geo.kanton, lang)}</a>` : ''}</p>
      <p class="tags">${a.doris_dabei ? `<span class="badge">${t.doris_dabei}</span>` : ''}<span class="tag tag-${a.kategorie || 'weitere'}">${a.kategorie === 'eu' ? t.kat_eu : t.kat_weitere}</span></p>
      <h1${langAttr(a, lang)}>${esc(a.titel.length < 25 && a.geo?.genau && !a.titel.includes(a.geo.ort) ? `${a.titel} ${t.in_ort} ${a.geo.ort}` : a.titel)}</h1>
      ${zukunft(a) ? '' : `<p class="vorbei">${t.stattgefunden} <a href="${url(lang, 'anlaesse/')}">${t.alle_anlaesse} →</a></p>`}
    </div></section>
    <section><div class="wrap event-detail">
      <div>
        <dl class="facts">
          <div><dt>${ICON.kalender} ${t.wann}</dt><dd><time datetime="${a.start}">${datumLang(a.start, lang)}</time>${z ? `<br>${z}` : ''}</dd></div>
          <div><dt>${ICON.ort} ${t.wo}</dt><dd>${ortAnzeige(a, t) ? esc(ortAnzeige(a, t)) + (karte ? `<br><a href="${karte}" target="_blank" rel="noopener">${t.karte}</a>` : '') : t.ort_folgt}</dd></div>
          <div><dt>${ICON.netz} ${t.veranstalter}</dt><dd>${a.veranstalter ? `<a href="${a.veranstalter.url}" target="_blank" rel="noopener">${esc(a.veranstalter.name)}</a>` : '–'}</dd></div>
          ${a.rednerinnen?.length ? `<div><dt>${ICON.schild} ${t.mit}</dt><dd>${a.rednerinnen.map((r) => esc(r.name + (r.rolle ? ', ' + r.rolle : ''))).join('<br>')}</dd></div>` : ''}
          ${a.preis?.text ? `<div><dt>${ICON.ticket} ${t.kosten}</dt><dd>${esc(a.preis.text)}${a.preis.hinweis ? `<br><span class="fact-note">${esc(a.preis.hinweis)}</span>` : ''}</dd></div>` : ''}
        </dl>
        <div class="event-text">
          <p>${esc(t.anlass_satz(a.titel, `${datumLang(a.start, lang)}${z ? `, ${z}` : ''}`, a.online ? t.online : ortSicher(a), a.veranstalter?.name))}</p>
          ${a.beschreibung ? absatz(a.beschreibung) : ''}
        </div>
        <div class="actions">
          <a class="btn btn-red" href="${a.anmeldung_url || a.quelle_url}" target="_blank" rel="noopener"${a.anmeldung_pdf ? ' type="application/pdf"' : ''}>${a.anmeldung_pdf ? t.einladung_pdf : t.details_anmeldung} ${ICON.pfeil}</a>
          <a class="btn btn-ghost" href="/anlaesse/${a.slug}.ics" download>${ICON.download} ${t.in_kalender}</a>
        </div>
        <div class="info-text">
          ${a.programm?.length ? `<h2 class="mt">${t.ablauf}</h2><ol class="programm"${langAttr(a, lang)}>${a.programm.map((x) => `<li><span class="programm-zeit">${esc(x.zeit)}</span><span>${esc(x.was)}</span></li>`).join('')}</ol>` : ''}
          ${a.details?.length ? `<h2 class="mt">${t.gut_zu_wissen}</h2><dl class="steps"${langAttr(a, lang)}>${a.details.map((x) => `<div><dt>${esc(x.titel)}</dt><dd>${absatz(x.text)}</dd></div>`).join('')}</dl>` : ''}
          <h2 class="mt">${t.teilnehmen_h}</h2>
          <ol class="steps-list">${(a.teilnehmen?.length && anlassSprache(a) === LOCALE[lang] ? a.teilnehmen.map((x) => esc(x)) : t.teilnehmen_schritte).map((x) => `<li>${x}</li>`).join('')}</ol>
          ${a.kategorie === 'eu' ? `<h2 class="mt">${t.anlass_eu_h}</h2><p>${t.anlass_eu_text}</p>` : ''}
        </div>
        <p class="hinweis">${t.quelle}: <a href="${a.quelle_url}" target="_blank" rel="noopener">${esc(a.quelle)}</a>. ${t.angaben_ohne_gewaehr}</p>
      </div>
      <aside class="share">
        <img src="${og}" width="1200" height="630" alt="${esc(a.titel)}" loading="lazy">
        <p class="share-h">${t.teilen}</p>
        <p class="share-links">
          <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(abs(p))}" target="_blank" rel="noopener">LinkedIn</a>
          <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(abs(p))}" target="_blank" rel="noopener">Facebook</a>
          <a href="https://wa.me/?text=${encodeURIComponent(a.titel + ' ' + abs(p))}" target="_blank" rel="noopener">WhatsApp</a>
          <a href="mailto:?subject=${encodeURIComponent(a.titel)}&amp;body=${encodeURIComponent(abs(p))}">${t.email_label}</a>
        </p>
      </aside>
    </div></section>
    ${(() => { const d = (x) => (a.geo && x.geo ? Math.hypot(a.geo.x - x.geo.x, a.geo.y - x.geo.y) : 999); const weitere = kommend.filter((x) => x !== a).sort((x, y) => d(x) - d(y) || x.start.localeCompare(y.start)).slice(0, 3); return weitere.length ? `<section class="soft"><div class="wrap"><div class="section-head"><div><h2>${a.geo ? t.weitere_naehe : t.weitere_anlaesse}</h2></div><a class="more" href="${url(lang, 'anlaesse/')}">${t.alle_anlaesse} ${ICON.pfeil}</a></div><div class="event-list">${weitere.map((x) => anlassKarte(x, lang, t)).join('\n')}</div></div></section>` : ''; })()}`,
      }));
      sitemap.push(p);
      if (lang === 'de') feedItems.push({ titel: a.titel, link: abs(p), datum: a.gefunden_am || a.start.slice(0, 10), text: beschr, bild: abs(og) });
    }

    // Standpunkte
    if (standpunkte.length) {
      await schreiben(path.join(prefix(lang), 'standpunkte', 'index.html'), seite(lang, {
        pfad: url(lang, 'standpunkte/'), titel: t.standpunkte_titel, beschreibung: t.standpunkte_beschreibung, og: ogStandard, nav: 'standpunkte/',
        schema: [breadcrumb([[t.start_kurz, url(lang)], [t.nav_standpunkte, url(lang, 'standpunkte/')]]),
          { '@type': 'Blog', '@id': abs(url(lang, 'standpunkte/')) + '#blog', name: t.standpunkte_titel, author: { '@id': PERSON_ID }, blogPost: standpunkte.map((s) => ({ '@id': abs(url(lang, `standpunkte/${s.slug}/`)) + '#artikel' })) }],
        inhalt: `
    <section class="page-head"><div class="wrap"><span class="kicker">${t.nav_standpunkte}</span><h1>${t.standpunkte_h1}</h1><p class="lead">${t.standpunkte_lead}</p></div></section>
    <section><div class="wrap">
      <h2>${t.alle_standpunkte}</h2>
      <div class="post-list">${standpunkte.map((s) => standpunktKarte(s, lang, t)).join('\n')}</div>
      <div class="info-text">${t.standpunkte_intro.map(([h, p]) => `<h2 class="mt">${h}</h2><p>${p}</p>`).join('')}
        <p><a class="btn btn-ghost" href="${url(lang, 'anlaesse/')}">${t.cta_anlaesse}</a></p></div>
    </div></section>`,
      }));
      sitemap.push(url(lang, 'standpunkte/'));

      for (const [i, s] of standpunkte.entries()) {
        const p = url(lang, `standpunkte/${s.slug}/`);
        const og = ogBild(`standpunkt-${s.slug}${sfx}`, `${t.nav_standpunkte} · ${datumLang(s.datum, lang).replace(/^[^,]+, /, '')}`, s.titel, `Doris Valasek, ${t.rolle_kurz}`, true, s.ogfoto || undefined);
        const bild = s.bild ? `/bilder/${s.bild}` : null;
        const weitere = standpunkte.filter((x) => x !== s).slice(0, 2);
        await schreiben(path.join(prefix(lang), 'standpunkte', s.slug, 'index.html'), seite(lang, {
          // Titel max. 60 Zeichen: mit Namen, sonst Kurzform, sonst nur Beitragstitel
          pfad: p, titel: [`${s.titel} – Doris Valasek`, `${s.titel} | D. Valasek`, s.titel].find((x) => x.length <= 60) || kuerzen(s.titel, 60), beschreibung: metaText(s.beschreibung || s.titel), og, ogTyp: 'article', nav: 'standpunkte/', noindex: s.status === 'entwurf',
          schema: [breadcrumb([[t.start_kurz, url(lang)], [t.nav_standpunkte, url(lang, 'standpunkte/')], [s.titel, p]]),
            { '@type': 'BlogPosting', '@id': abs(p) + '#artikel', headline: s.titel, description: s.beschreibung, datePublished: s.datum, dateModified: s.geaendert || s.datum,
              author: { '@id': PERSON_ID }, publisher: { '@id': PERSON_ID }, image: [abs(og)], inLanguage: LOCALE[lang], mainEntityOfPage: abs(p),
              isPartOf: { '@id': abs(url(lang, 'standpunkte/')) + '#blog' }, wordCount: s.text.split(/\s+/).filter(Boolean).length }],
          inhalt: `
    <article>
      <header class="page-head"><div class="wrap narrow">
        <p class="crumbs"><a href="${url(lang, 'standpunkte/')}">← ${t.alle_standpunkte}</a></p>
        <h1>${esc(s.titel)}</h1>
        <p class="byline"><img src="/bilder/doris-valasek-brille-rund.jpg" width="240" height="240" alt="" loading="lazy"><span><strong>Doris Valasek</strong><br>${t.rolle_kurz} · <time datetime="${s.datum}">${datumLang(s.datum, lang).replace(/^[^,]+, /, '')}</time> · ${s.minuten} ${t.minuten_lesen}</span></p>
        ${s.status === 'entwurf' ? '<p class="badge">Entwurf – noch nicht freigegeben</p>' : ''}
      </div></header>
      <div class="wrap narrow article-body">
        ${bild ? `<img class="article-img" src="${bild}" alt="${esc(s.bildtext || (/^doris-valasek/.test(s.bild || '') ? 'Doris Valasek' : s.titel))}" loading="lazy">` : ''}
        ${s.html}
        <aside class="article-cta">
          <p><strong>${t.artikel_cta_h}</strong> ${t.artikel_cta_text}</p>
          <div class="actions"><a class="btn btn-red" href="${t.ps_mitglied}" target="_blank" rel="noopener">${t.cta_unterstuetzen} ${ICON.pfeil}</a><a class="btn btn-ghost" href="${url(lang, 'anlaesse/')}">${t.cta_anlaesse}</a></div>
        </aside>
        <p class="share-links"><span>${t.teilen_kurz}:</span>
          <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(abs(p))}" target="_blank" rel="noopener">LinkedIn</a>
          <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(abs(p))}" target="_blank" rel="noopener">Facebook</a>
          <a href="https://wa.me/?text=${encodeURIComponent(s.titel + ' ' + abs(p))}" target="_blank" rel="noopener">WhatsApp</a>
          <a href="mailto:?subject=${encodeURIComponent(s.titel)}&amp;body=${encodeURIComponent(abs(p))}">${t.email_label}</a></p>
      </div>
    </article>
    ${weitere.length ? `<section class="soft"><div class="wrap"><h2>${t.weitere_standpunkte}</h2><div class="post-list">${weitere.map((x) => standpunktKarte(x, lang, t)).join('\n')}</div></div></section>` : ''}`,
        }));
        sitemap.push(p);
        if (lang === 'de') feedItems.push({ titel: s.titel, link: abs(p), datum: s.datum, text: s.beschreibung || '', bild: abs(og) });
      }
    }

    // Linkseite /links/ (schlicht, für Social-Media-Profile; noindex, da reine Verteilerseite)
    {
      const L = t.links;
      // Nächster Anlass, der das EU-Thema im Titel trägt (nicht nur über den Veranstalter als «EU» eingeordnet)
      const naechsterEu = kommend.find((a) => a.kategorie === 'eu' && /\bEU\b|EU-|Vertrag|Unterwerf|Bilateral/i.test(a.titel)) || kommend.find((a) => a.kategorie === 'eu');
      const knopf = (href, [titel, sub], icon, { extern = false, klasse = '', download = false } = {}) =>
        `<li><a class="link-knopf${klasse}" href="${href}"${extern ? ' target="_blank" rel="noopener"' : ''}${download ? ' download' : ''}><span class="link-icon">${icon}</span><span class="link-text"><strong>${titel}</strong><small>${sub}</small></span><span class="link-pfeil" aria-hidden="true">${ICON.pfeil}</span></a></li>`;
      await schreiben(path.join(prefix(lang), 'links', 'index.html'), seite(lang, {
        pfad: url(lang, 'links/'), titel: t.links_titel, beschreibung: t.links_beschreibung, og: ogLinks, ogTyp: 'profile', schlicht: true, seitenTyp: 'ContactPage',
        schema: [breadcrumb([[t.start_kurz, url(lang)], [t.links_kurz, url(lang, 'links/')]])],
        inhalt: `
    <div class="links-kopf">
      <img class="links-foto" src="/bilder/doris-valasek-rund.jpg" width="480" height="480" alt="${t.alt_links}">
      <h1>${t.links_h1}</h1>
      <p class="links-claim">${t.links_claim}</p>
      <a class="links-logo" href="${t.ps_url}" target="_blank" rel="noopener"><img src="/bilder/pro-schweiz-logo.jpg" width="300" height="86" alt="${t.ps_name}"></a>
      <p class="links-intro">${t.links_intro}</p>
    </div>
    ${naechsterEu ? `<a class="links-naechster" href="${url(lang, `anlaesse/${naechsterEu.slug}/`)}"><span class="kicker">${t.links_naechster}</span><strong${langAttr(naechsterEu, lang)}>${esc(naechsterEu.titel)}</strong><span>${datumLang(naechsterEu.start, lang)}${zeit(naechsterEu.start, lang) ? ', ' + zeit(naechsterEu.start, lang) : ''}${ortAnzeige(naechsterEu, t) ? ' · ' + esc(ortAnzeige(naechsterEu, t)) : ''}</span></a>` : ''}
    <ul class="link-liste">
      ${knopf(url(lang, 'anlaesse/'), L.anlaesse, ICON.ort, { klasse: ' rot' })}
      ${knopf(t.ps_mitglied, L.pro_schweiz, ICON.schild, { extern: true })}
      ${knopf('https://www.linkedin.com/in/doris-elisabeth-valasek-dobsa-29544b74/', L.linkedin, ICON.linkedin, { extern: true })}
      ${knopf('mailto:mail@doris-valasek.ch', L.mail, ICON.mail)}
      ${knopf('/doris-valasek.vcf', L.vcard, ICON.download, { download: true })}
      ${knopf('/anlaesse/kalender.ics', L.kalender, ICON.kalender)}
      ${knopf(url(lang, 'ueber-mich/'), L.ueber, ICON.welt)}
      ${knopf(url(lang, 'medien/'), L.medien, ICON.netz)}
    </ul>`,
      }));
    }

    sitemap.push(url(lang, 'links/'));

    // Medien
    await schreiben(path.join(prefix(lang), 'medien', 'index.html'), seite(lang, {
      pfad: url(lang, 'medien/'), titel: t.medien_titel, beschreibung: t.medien_beschreibung, og: ogMedien, nav: 'medien/', seitenTyp: 'CollectionPage',
      schema: [breadcrumb([[t.start_kurz, url(lang)], [t.nav_medien, url(lang, 'medien/')]]),
        ...PRESSEFOTOS.map((n) => ({ '@type': 'ImageObject', '@id': `${abs(url(lang, 'medien/'))}#pressefoto-${n}`, name: `${t.alt_pressefoto} ${n}`,
          contentUrl: abs(`/bilder/presse-doris-valasek-${n}.jpg`), thumbnailUrl: abs(`/bilder/presse-doris-valasek-${n}-klein.webp`),
          creditText: 'Foto: zVg', copyrightNotice: 'Doris Valasek', license: abs(url(lang, 'medien/')), acquireLicensePage: abs(url(lang, 'medien/')),
          about: { '@id': PERSON_ID } }))],
      inhalt: `
    <section class="page-head"><div class="wrap"><span class="kicker">${t.nav_medien}</span><h1>${t.medien_h1}</h1><p class="lead">${t.medien_lead}</p></div></section>
    <section><div class="wrap">
      <h2>${t.kurzbio_h2}</h2>
      ${t.kurzbios.map(([titel, txt]) => `<div class="bio"><h3>${titel}</h3><p>${txt}</p></div>`).join('')}
      <h2 class="mt">${t.pressefotos_h2}</h2>
      <p>${t.pressefotos_text}</p>
      <div class="press-grid">${PRESSEFOTOS.map((n) => `<figure><img src="/bilder/presse-doris-valasek-${n}-klein.jpg" width="400" height="600" loading="lazy" alt="${t.alt_pressefoto} ${n}"><figcaption><a class="btn btn-ghost" href="/bilder/presse-doris-valasek-${n}.jpg" download>${ICON.download} ${t.herunterladen}</a></figcaption></figure>`).join('')}</div>
      <h2 class="mt">${t.medienkontakt_h2}</h2>
      <p>${t.medienkontakt_text} <a href="mailto:mail@doris-valasek.ch">mail@doris-valasek.ch</a></p>
    </div></section>`,
    }));
    sitemap.push(url(lang, 'medien/'));

    // Impressum, Datenschutz
    // Rechtsseiten (indexiert, Entscheid Norman 03.12.2026)
    for (const [slug, h, html, beschreibung, titel, h1] of [['impressum', t.impressum, t.impressum_html, t.impressum_beschreibung, t.impressum_titel, t.impressum_h1], ['datenschutz', t.datenschutz, t.datenschutz_html, t.datenschutz_beschreibung, t.datenschutz_titel, t.datenschutz_h1]]) {
      await schreiben(path.join(prefix(lang), slug, 'index.html'), seite(lang, {
        pfad: url(lang, `${slug}/`), titel, beschreibung, og: ogStandard, nav: `${slug}/`,
        schema: [breadcrumb([[t.start_kurz, url(lang)], [h, url(lang, `${slug}/`)]])],
        inhalt: `<section class="page-head"><div class="wrap"><h1>${h1}</h1></div></section><section><div class="wrap legal-text">${html}</div></section>`,
      }));
      sitemap.push(url(lang, `${slug}/`));
    }
  }

  // Kalender-Abo, RSS, Sitemap, robots, 404
  await schreiben('anlaesse/kalender.ics', icsHuelle(kalenderAlle.join('\r\n'), 'Anlässe – Doris Valasek'));
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
  <title>${esc(t0.feed_titel)}</title>
  <link>${SITE}/anlaesse/</link>
  <description>${esc(t0.feed_beschreibung)}</description>
  <language>de-ch</language>
  <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
  <atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/>
${feedItems.sort((x, y) => y.datum.localeCompare(x.datum)).map((i) => `  <item>
    <title>${esc(i.titel)}</title>
    <link>${i.link}</link>
    <guid isPermaLink="true">${i.link}</guid>
    <pubDate>${new Date(i.datum + 'T08:00:00Z').toUTCString()}</pubDate>
    <description>${esc(i.text)}</description>
    <media:content url="${i.bild}" medium="image" type="image/jpeg" width="1200" height="630"/>
  </item>`).join('\n')}
</channel>
</rss>
`;
  await schreiben('feed.xml', rss);
  const heute = new Date().toISOString().slice(0, 10);
  await schreiben('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map((p) => `  <url><loc>${abs(p)}</loc><lastmod>${heute}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  await schreiben('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  // llms.txt: Steckbrief für KI-Systeme (ChatGPT, Perplexity …), nur aus vorhandenen Inhalten erzeugt
  const klar = (s = '') => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  await schreiben('llms.txt', `# Doris Valasek

> ${klar(t0.person_beschreibung)}

${klar(t0.kurzbios[0][1])}

Offizielle Website: ${SITE}/ (Deutsch), ${SITE}/fr/ (Französisch), ${SITE}/it/ (Italienisch).
Vollständiger Name: Doris Elisabeth Valasek Dobsa, Zürich.

## Seiten

- [Über mich – Werdegang](${SITE}/ueber-mich/): ${klar(t0.ueber_lead)}
- [Standpunkte](${SITE}/standpunkte/): ${klar(t0.standpunkte_lead)}
- [Anlässe gegen das EU-Vertragspaket](${SITE}/anlaesse/): ${klar(t0.anlaesse_lead)}
- [Medien: Pressefotos und Kurzbiografie](${SITE}/medien/): ${klar(t0.medien_lead)}
- [Kontakt und Links](${SITE}/links/)

## Werdegang

${t0.lebenslauf.map(([z, h, p]) => `- ${klar(z)}: ${klar(h)} – ${klar(p)}`).join('\n')}

## Standpunkte

${standpunkte.map((s) => `- [${klar(s.titel)}](${SITE}/standpunkte/${s.slug}/): ${klar(s.beschreibung)}`).join('\n') || '- (noch keine)'}

## Nächste Anlässe

${kommend.slice(0, 10).map((a) => `- ${a.start.slice(0, 10)}: [${klar(a.titel)}](${SITE}/anlaesse/${a.slug}/)${a.geo?.ort ? `, ${a.geo.ort}` : ''}`).join('\n') || '- (zurzeit keine)'}

Alle Termine als Kalender: ${SITE}/anlaesse/kalender.ics

## Kontakt

- E-Mail: mail@doris-valasek.ch
- LinkedIn: https://www.linkedin.com/in/doris-elisabeth-valasek-dobsa-29544b74/
- Pro Schweiz: ${t0.ps_url}
`);
  // Editor für Doris (Decap CMS), nicht indexiert
  await schreiben(path.join('admin', 'index.html'), editorSeite());
  // Kontakt fürs Adressbuch (vCard 3.0) – ohne Privatadresse
  await schreiben('doris-valasek.vcf', ['BEGIN:VCARD', 'VERSION:3.0', 'N:Valasek Dobsa;Doris Elisabeth;;;', 'FN:Doris Valasek',
    'ORG:Pro Schweiz', 'TITLE:Senior Advisor', 'EMAIL;TYPE=INTERNET,PREF:mail@doris-valasek.ch', `URL:${SITE}/`,
    'X-SOCIALPROFILE;TYPE=linkedin:https://www.linkedin.com/in/doris-elisabeth-valasek-dobsa-29544b74/',
    `PHOTO;VALUE=URI:${SITE}/bilder/presse-doris-valasek-2.jpg`, 'ADR;TYPE=WORK:;;;Zürich;;;Schweiz',
    `NOTE:Senior Advisor bei Pro Schweiz. Anlässe: ${SITE}/anlaesse/`, `REV:${new Date().toISOString().slice(0, 10)}`, 'END:VCARD'].join('\r\n') + '\r\n');
  await schreiben('404.html', seite('de', { pfad: '/404.html', titel: 'Seite nicht gefunden – Doris Valasek', beschreibung: 'Diese Seite gibt es nicht (mehr). Zur Startseite von Doris Valasek, Senior Advisor bei Pro Schweiz, oder direkt zu den Anlässen gegen das EU-Vertragspaket.', og: ogStandard,
    inhalt: `<section class="page-head"><div class="wrap"><h1>Seite nicht gefunden</h1><p class="lead">Diese Seite gibt es nicht (mehr).</p><p><a class="btn btn-red" href="/">Zur Startseite</a></p></div></section>` }).replace('index, follow', 'noindex'));
  // Favicon-Set (Schweizer Kreuz): SVG (modern), ICO aus 16/32/48-PNG (ältere Browser), PNG für Apple/Android (aus favicon-erzeugen.ps1), Web-Manifest
  await schreiben('favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#f00"/><path d="M13 6h6v7h7v6h-7v7h-6v-7H6v-6h7z" fill="#fff"/></svg>'); // Schweizer Kreuz, offizielle Proportionen (Balken 6, Arme 7 → 20/32)
  {
    const pngs = await Promise.all([16, 32, 48].map((g) => readFile(path.join(HIER, 'assets', `favicon-${g}.png`))));
    const kopf = Buffer.alloc(6 + 16 * pngs.length); kopf.writeUInt16LE(0, 0); kopf.writeUInt16LE(1, 2); kopf.writeUInt16LE(pngs.length, 4);
    let off = kopf.length;
    pngs.forEach((b, i) => { const g = [16, 32, 48][i]; const e = 6 + 16 * i; kopf.writeUInt8(g, e); kopf.writeUInt8(g, e + 1); kopf.writeUInt16LE(1, e + 4); kopf.writeUInt16LE(32, e + 6); kopf.writeUInt32LE(b.length, e + 8); kopf.writeUInt32LE(off, e + 12); off += b.length; });
    await writeFile(path.join(OUT, 'favicon.ico'), Buffer.concat([kopf, ...pngs]));
  }
  await schreiben('site.webmanifest', JSON.stringify({ name: 'Doris Valasek', short_name: 'D. Valasek', start_url: '/', display: 'standalone', background_color: '#fbfaf8', theme_color: '#1c2740',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] }, null, 1));

  // Assets kopieren (Bilder, .htaccess, Stil)
  await cp(path.join(HIER, 'assets'), OUT, { recursive: true });
  // Nur Vorschaubilder behalten, die in diesem Build verwendet werden (keine Entwurfs-Bilder aus dem Cache)
  for (const f of await readdir(path.join(OUT, 'bilder', 'og'))) {
    if (!OG_BENUTZT.has(f)) await rm(path.join(OUT, 'bilder', 'og', f));
  }
  await bilderAlsWebp();
  await cp(path.join(HIER, 'daten', 'plz-suche.json'), path.join(OUT, 'anlaesse', 'plz.json'));
  // Ausgeblendete Anlässe (doppelt, gesellig …): Seiten nie löschen, sondern 301 auf den behaltenen Eintrag bzw. die Übersicht
  const sichtbareSlugs = new Set(aktiv.map((a) => a.slug));
  // Nur einfache Namen (Buchstaben, Ziffern, Bindestrich) – schützt die .htaccess vor eingeschmuggelten Befehlen
  const SICHER = /^[A-Za-z0-9-]+$/;
  const umleitungen = daten.anlaesse.filter((a) => a.status === 'aus' && a.slug && SICHER.test(a.slug) && !sichtbareSlugs.has(a.slug)).map((a) => {
    const ziel = (a.ausgeblendet_grund || '').match(/doppelt: (\S+)/)?.[1];
    const z = ziel && SICHER.test(ziel) && sichtbareSlugs.has(ziel) ? ziel : '';
    const esc2 = a.slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return `RewriteRule ^anlaesse/${esc2}/?$ https://doris-valasek.ch/anlaesse/${z ? z + '/' : ''} [R=301,L]\nRewriteRule ^anlaesse/${esc2}\\.ics$ https://doris-valasek.ch/anlaesse/${z ? z + '.ics' : 'kalender.ics'} [R=301,L]`;
  });
  if (umleitungen.length) await writeFile(path.join(OUT, '.htaccess'), (await readFile(path.join(OUT, '.htaccess'), 'utf8')) + `\n# Ausgeblendete Anlässe (automatisch erzeugt)\n${umleitungen.join('\n')}\n`);
  await writeFile(ogCacheDatei, JSON.stringify(ogCache, null, 2));

  const neu = daten.anlaesse.filter((a) => a.status === 'neu');
  console.log(`Fertig: ${sitemap.length} Seiten, ${aktiv.length} Anlässe sichtbar (${kommend.length} kommend), ${standpunkte.length} Standpunkte${MIT_ENTWUERFEN ? ' (MIT ENTWÜRFEN – nur zur Vorschau, so nicht hochladen!)' : ''}.`);
  if (neu.length) console.log(`Zu prüfen (status "neu", noch nicht sichtbar):\n  ${neu.map((a) => `${a.start.slice(0, 10)}  ${a.titel}`).join('\n  ')}`);
}

// ---------- WebP ----------
// Alle Fotos werden mit cwebp (quelle/werkzeuge/cwebp.exe, Google libwebp) umgewandelt.
// Auf der Seite erscheinen nur WebP. JPG bleiben nur, wo sie verlinkt sind:
// Vorschaubilder für Social Media (og:image, RSS) und Pressefotos zum Herunterladen.
const CWEBP = path.join(HIER, 'werkzeuge', 'cwebp.exe');
async function alleDateien(ordner) {
  const out = [];
  for (const e of await readdir(ordner, { withFileTypes: true })) {
    const f = path.join(ordner, e.name);
    if (e.isDirectory()) out.push(...await alleDateien(f)); else out.push(f);
  }
  return out;
}
async function bilderAlsWebp() {
  if (!existsSync(CWEBP)) throw new Error('cwebp.exe fehlt in quelle/werkzeuge – ohne WebP wird nicht gebaut.');
  const bilder = path.join(OUT, 'bilder');
  for (const f of (await alleDateien(bilder)).filter((f) => /\.(jpe?g|png)$/i.test(f))) {
    // Logo nur so gross wie nötig (doppelte Anzeigegrösse für scharfe Bildschirme)
    const gross = /pro-schweiz-logo\./.test(f) ? ['-resize', '300', '0'] : [];
    execFileSync(CWEBP, ['-quiet', '-q', '80', '-m', '6', '-metadata', 'none', ...gross, f, '-o', f.replace(/\.(jpe?g|png)$/i, '.webp')]);
  }
  // Was nirgends verlinkt ist, kommt nicht auf den Server
  const texte = (await Promise.all((await alleDateien(OUT)).filter((f) => /\.(html|xml|ics|css)$/.test(f)).map((f) => readFile(f, 'utf8')))).join('\n');
  for (const f of await alleDateien(bilder)) {
    const rel = '/' + path.relative(OUT, f).split(path.sep).join('/');
    if (!texte.includes(rel)) await rm(f);
  }
}

// CSS direkt in jede Seite (klein, spart eine blockierende Anfrage)
const CSS_INLINE = (await readFile(path.join(HIER, 'assets', 'style.css'), 'utf8'))
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/\s*([{};,>])\s*/g, '$1').replace(/;}/g, '}');
const CSS_VERSION = createHash('md5').update(await readFile(path.join(HIER, 'assets', 'style.css'))).digest('hex').slice(0, 8);
await bauen();
