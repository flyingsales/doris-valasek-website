// Findet Websites von Orts-, Bezirks- und Kantonalparteien sowie persönliche Seiten von Nationalräten
// und prüft, welche eine auslesbare Terminliste haben.
// Aufruf: node quellen-finden.mjs                 (alles, dauert länger, schont die Server)
//         node quellen-finden.mjs --nur-personen  (nur persönliche Seiten der Nationalräte nachsuchen)
// Ergebnis: daten/quellen-gefunden.json  (wird von anlaesse-holen.mjs gelesen)

import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const ZIEL = path.join(HIER, 'daten', 'quellen-gefunden.json');
const UA = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130 Safari/537.36 doris-valasek.ch Anlass-Verzeichnis' };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function holen(url, ms = 25000) {
  try {
    const r = await fetch(url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(ms) });
    if (!r.ok || !/html|json|text/.test(r.headers.get('content-type') || '')) return null;
    return { url: r.url, text: await r.text() };
  } catch { return null; }
}
const links = (html, basis) => [...html.matchAll(/href=["']([^"'#\s]+)["']/g)].map((m) => { try { return new URL(m[1], basis).href; } catch { return null; } }).filter(Boolean);
const host = (u) => new URL(u).host.replace(/^www\./, '');

// Startpunkte: Kantonalparteien (svp.ch/partei/kantonalparteien), Junge SVP, nationale Seiten
export const KANTONAL = {
  AG: 'https://www.svpag.ch', AR: 'https://www.svp-ar.ch', AI: 'https://www.svp-ai.ch', BL: 'https://www.svp-bl.ch', BS: 'https://www.svp-basel.ch',
  BE: 'https://www.svp-bern.ch', FR: 'https://www.svp-fr.ch', GE: 'https://www.udc-ge.ch', GL: 'https://www.svp-gl.ch', GR: 'https://www.svp-gr.ch',
  JU: 'https://www.udc-ju.ch', LU: 'https://www.svp-lu.ch', NE: 'https://www.udc-ne.ch', NW: 'https://www.svp-nw.ch', OW: 'https://www.svp-ow.ch',
  SH: 'https://svp-sh.ch', SZ: 'https://www.svp-sz.ch', SO: 'https://www.svp-so.ch', SG: 'https://www.svp-sg.ch', TI: 'https://udc-ti.ch',
  TG: 'https://www.svp-thurgau.ch', UR: 'https://www.svpuri.ch', VD: 'https://www.udc-vaud.ch', VS: 'https://www.svpo.ch', VS2: 'https://www.udc-valais.ch',
  ZG: 'https://www.svp-zug.ch', ZH: 'https://www.svp-zuerich.ch',
};
const SEKTIONEN = /sektion|ortspartei|ortsgruppe|bezirk|gemeinde|kreispartei|amtsbezirk|wahlkreis|sections?|partis?-locaux|sezioni|regionen|region|parteien|organisation|ueber-uns|struktur|kontakt/i;
const PARTEI_HOST = /(^|[.-])(svp|udc|jsvp|jungesvp)([.-]|$)/i;

// SVP-Plattform: eingebettete Termin-Liste suchen
const TERMIN_PFADE = ['/termine/', '/termine-2/', '/aktuell/termine/', '/partei/termine/', '/partei/termine-2/', '/veranstaltungen/', '/agenda/', '/actualites/agenda/', '/aktuell/termine-veranstaltungen/'];
export function svpListe(html) {
  const ev = [];
  for (const m of html.matchAll(/\{"id":\d+,"title":[\s\S]*?"className":"[^"]*"\}/g)) { try { ev.push(JSON.parse(m[0])); } catch {} }
  return [...new Map(ev.map((e) => [e.id, e])).values()];
}
async function terminSeite(basis) {
  for (const p of TERMIN_PFADE) {
    const r = await holen(new URL(p, basis).href); await pause(250);
    if (r && svpListe(r.text).length) return { typ: 'svp', url: r.url };
  }
  const start = await holen(basis); if (!start) return null;
  const kand = [...new Set(links(start.text, start.url).filter((l) => host(l) === host(start.url) && /termin|veranstalt|agenda|event|anlaesse|anlass/i.test(l) && !/\/(termine|veranstaltung|event)s?\/[^/]+\/[^/]+/.test(new URL(l).pathname)))].slice(0, 4);
  for (const k of kand) {
    const r = await holen(k); await pause(250);
    if (r && svpListe(r.text).length) return { typ: 'svp', url: r.url };
    if (r && /\d{1,2}\.\s?\d{1,2}\.\s?20\d\d|\d{1,2}\.\s+(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\s+20\d\d/.test(r.text)) return { typ: 'html', url: r.url };
  }
  return null;
}

// 1) Kantonalparteien: Sektionsseiten durchsuchen und Partei-Websites einsammeln
const NUR_PERSONEN = process.argv.includes('--nur-personen');
const gefunden = new Map(); // host → { url, kanton, via }
for (const [kt, url] of NUR_PERSONEN ? [] : Object.entries(KANTONAL)) {
  const start = await holen(url); if (!start) { console.log(`${kt}: nicht erreichbar`); continue; }
  const eigene = links(start.text, start.url).filter((l) => host(l) === host(start.url) && SEKTIONEN.test(new URL(l).pathname)).slice(0, 25);
  const seiten = [start, ...(await (async () => { const out = []; for (const l of [...new Set(eigene)]) { const r = await holen(l); if (r) out.push(r); await pause(200); } return out; })())];
  let n = 0;
  for (const s of seiten) for (const l of links(s.text, s.url)) {
    const h = host(l);
    if (h !== host(start.url) && PARTEI_HOST.test(h) && !/svp\.ch$|udc\.ch$|facebook|instagram/.test(h) && !gefunden.has(h)) { gefunden.set(h, { url: `https://${new URL(l).host}/`, kanton: kt.slice(0, 2), via: start.url }); n++; }
  }
  console.log(`${kt}: ${n} Partei-Websites gefunden`);
}

// 2) Persönliche Seiten der SVP-Nationalräte (Personenliste svp.ch) und des Vorstands Pro Schweiz
const personen = [];
const liste = await holen('https://www.svp.ch/menschen/personen/?f=N');
if (liste) {
  const profile = [...new Set(links(liste.text, liste.url).filter((l) => /svp\.ch\/menschen\/portrait\/[^/?]+\/?$/.test(l)))];
  for (const p of profile) {
    const r = await holen(p); await pause(200); if (!r) continue;
    const name = (r.text.match(/<h1[^>]*>([^<]+)</) || [, ''])[1].trim();
    const web = links(r.text, r.url).find((l) => !/svp\.ch|udc\.ch|facebook|instagram|twitter|x\.com|linkedin|youtube|tiktok|parlament\.ch|google|gstatic|w3\.org|wordpress|cookie|cdn\.|knightlab/i.test(l) && /^https?:\/\/[^/]+\/?$/.test(l));
    if (web) personen.push({ name, url: web });
  }
}
console.log(`Nationalräte mit eigener Website: ${personen.length}`);
for (const p of personen) if (!gefunden.has(host(p.url))) gefunden.set(host(p.url), { url: p.url, kanton: '', via: 'svp.ch/menschen', person: p.name });

// 3) Jede gefundene Website auf eine Terminliste prüfen
const alt = existsSync(ZIEL) ? JSON.parse(await readFile(ZIEL, 'utf8')) : { quellen: [], alle: [] };
// Nur Personen: bisherige Partei-Quellen übernehmen, nur neue Personen prüfen
const quellen = NUR_PERSONEN ? alt.quellen.filter((q) => !q.person) : [];
if (NUR_PERSONEN) for (const q of alt.alle || []) if (!q.person && !gefunden.has(q.host)) gefunden.set(q.host, { ...q, schon: true });
for (const [h, q] of gefunden) {
  if (q.schon) continue;
  const t = await terminSeite(q.url);
  if (t) quellen.push({ name: q.person || h, host: h, kanton: q.kanton, typ: t.typ, url: t.url, person: q.person || undefined });
  process.stdout.write(t ? '+' : '.');
}
console.log(`\nMit Terminliste: ${quellen.length} von ${gefunden.size}`);
await writeFile(ZIEL, JSON.stringify({ stand: new Date().toISOString().slice(0, 10), geprueft: gefunden.size, quellen, alle: [...gefunden.entries()].map(([h, q]) => ({ host: h, ...q })) }, null, 1));
