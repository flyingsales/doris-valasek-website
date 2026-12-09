// Liest die Inhaltsdateien quelle/inhalte/<datei>.json (aus dem Editor) und liefert die Texte
// im Format, das build.mjs erwartet (wie früher direkt in texte.mjs).
// Formatierte Felder kommen aus dem Editor als Markdown (**fett**, *kursiv*, [Link](https://…))
// und werden hier in HTML umgewandelt.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEITEN } from './felder.mjs';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const SITE = 'https://doris-valasek.ch';

// Markdown (eine Zeile / ein Absatz) -> HTML
export function inlineHtml(s) {
  if (typeof s !== 'string') throw new Error(`Text erwartet, bekommen: ${JSON.stringify(s)}`);
  const geschuetzt = [];
  let t = s.replace(/\r\n/g, '\n').replace(/\\\n/g, ' ').trim()
    .replace(/\\([\\`*_{}\[\]()#+\-.!>~|<&])/g, (_, z) => `\u0000${geschuetzt.push(z) - 1}\u0000`) // \* usw. aus dem Editor
    .replace(/\s*\n\s*/g, ' ')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, txt, u) => `<a href="${u.replace(/"/g, '&quot;')}"${/^https?:/.test(u) && !u.startsWith(SITE) ? ' target="_blank" rel="noopener"' : ''}>${txt}</a>`)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/__(.+?)__/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/(^|[\s(«“„])_([^_]+)_(?=$|[\s).,;:!?»”])/g, '$1<em>$2</em>');
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[geschuetzt[i]] || geschuetzt[i]);
}

function wert(art, v, wo) {
  switch (art) {
    case 'zeile': case 'text': case 'symbol':
      if (typeof v !== 'string') throw new Error(`${wo}: Text erwartet`);
      return v;
    case 'absatz': return inlineHtml(v);
    case 'absaetze': return liste(v, wo).map((p) => inlineHtml(typeof p === 'object' ? p.absatz : p));
    default: throw new Error(`${wo}: unbekannte Art ${art}`);
  }
}
const liste = (v, wo) => { if (!Array.isArray(v)) throw new Error(`${wo}: Liste erwartet`); return v; };

function feld(f, v, wo) {
  if (v === undefined) throw new Error(`${wo}: fehlt`);
  switch (f.art) {
    case 'liste':
      return liste(v, wo).map((e, i) => f.felder.map(([k, , art]) => wert(art, e[k], `${wo}[${i}].${k}`)));
    case 'abschnitte':
      return liste(v, wo).map((e, i) => [wert('zeile', e.titel, `${wo}[${i}].titel`), wert('absaetze', e.absaetze, `${wo}[${i}].absaetze`)]);
    case 'rubriken':
      return liste(v, wo).map((r, i) => {
        const o = { titel: wert('zeile', r.titel, `${wo}[${i}].titel`) };
        if (r.kaestchen !== undefined) o.kaestchen = liste(r.kaestchen, wo).map((s) => inlineHtml(s));
        if (r.text !== undefined) o.text = inlineHtml(r.text);
        if (r.absaetze !== undefined) o.absaetze = wert('absaetze', r.absaetze, `${wo}[${i}].absaetze`);
        if (r.liste !== undefined) o.liste = liste(r.liste, wo).map((s) => inlineHtml(s));
        return o;
      });
    default: return wert(f.art, v, wo);
  }
}

// Alle bearbeitbaren Texte einer Sprache
export function inhalte(lang) {
  const out = {};
  for (const s of SEITEN) {
    const datei = path.join(HIER, `${s.datei}.json`);
    let daten;
    try { daten = JSON.parse(readFileSync(datei, 'utf8')); } catch (e) { throw new Error(`quelle/inhalte/${s.datei}.json: ${e.message}`); }
    const d = daten[lang];
    if (!d) throw new Error(`quelle/inhalte/${s.datei}.json: Sprache «${lang}» fehlt`);
    for (const f of s.felder) out[f.key] = feld(f, d[f.key], `${s.datei}.json → ${lang}.${f.key}`);
  }
  return out;
}
