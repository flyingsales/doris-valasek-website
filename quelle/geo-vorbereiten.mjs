// Bereitet die Geodaten für Karte und PLZ-Suche vor (einmalig bzw. bei neuen Rohdaten).
// Aufruf: node geo-vorbereiten.mjs
//
// Rohdaten (daten/roh/):
// - swiss-maps-2026-ch-combined.json  Kantone und Seen (TopoJSON, WGS84), Paket «swiss-maps» 4.7.0
//   von Interactive Things, BSD-3-Clause, Grundlage swisstopo swissBOUNDARIES3D
// - ortschaftenverzeichnis-plz-wgs84.csv  Amtliches Ortschaftenverzeichnis mit PLZ, swisstopo (OGD, frei)
//
// Ergebnis:
// - daten/karte.json  SVG-Pfade der Kantone und Seen in Kilometern (LV95), viewBox -4 -4 357 229
// - daten/plz.json    [PLZ, Ort, Kanton, x, y] je Ortschaft (x/y in km wie die Karte)

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const ROH = path.join(HIER, 'daten', 'roh');

// WGS84 → LV95 (Näherungsformeln swisstopo, Genauigkeit ~1 m)
export function lv95(lon, lat) {
  const p = (lat * 3600 - 169028.66) / 10000;
  const l = (lon * 3600 - 26782.5) / 10000;
  const E = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l ** 3;
  const N = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p ** 3;
  return [E, N];
}
// Kartenkoordinaten in km: x = Ost ab 2'485 km, y = Nord nach unten ab 1'296 km
export const xy = (lon, lat) => { const [E, N] = lv95(lon, lat); return [E / 1000 - 2485, 1296 - N / 1000]; };

const KANTONE = ['', 'ZH', 'BE', 'LU', 'UR', 'SZ', 'OW', 'NW', 'GL', 'ZG', 'FR', 'SO', 'BS', 'BL', 'SH', 'AR', 'AI', 'SG', 'GR', 'AG', 'TG', 'TI', 'VD', 'VS', 'NE', 'GE', 'JU'];
const NAMEN = { ZH: 'Zürich', BE: 'Bern', LU: 'Luzern', UR: 'Uri', SZ: 'Schwyz', OW: 'Obwalden', NW: 'Nidwalden', GL: 'Glarus', ZG: 'Zug', FR: 'Freiburg', SO: 'Solothurn', BS: 'Basel-Stadt', BL: 'Basel-Landschaft', SH: 'Schaffhausen', AR: 'Appenzell Ausserrhoden', AI: 'Appenzell Innerrhoden', SG: 'St. Gallen', GR: 'Graubünden', AG: 'Aargau', TG: 'Thurgau', TI: 'Tessin', VD: 'Waadt', VS: 'Wallis', NE: 'Neuenburg', GE: 'Genf', JU: 'Jura' };

// Douglas-Peucker
function vereinfachen(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let max = 0, idx = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b]; const dx = bx - ax, dy = by - ay; const len = Math.hypot(dx, dy) || 1e-9;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len; if (d > max) { max = d; idx = i; } }
    if (max > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

const topo = JSON.parse(await readFile(path.join(ROH, 'swiss-maps-2026-ch-combined.json'), 'utf8'));
const { scale, translate } = topo.transform;
// Bögen dekodieren, projizieren und einzeln vereinfachen (gemeinsame Grenzen bleiben deckungsgleich)
const TOL = 0.35; // km
const boegen = topo.arcs.map((arc) => {
  let x = 0, y = 0;
  const pts = arc.map(([dx, dy]) => { x += dx; y += dy; return xy(x * scale[0] + translate[0], y * scale[1] + translate[1]); });
  return vereinfachen(pts, TOL);
});
const ring = (idx) => idx.flatMap((i, k) => { const a = i >= 0 ? boegen[i] : [...boegen[~i]].reverse(); return k ? a.slice(1) : a; });
const pfad = (g) => {
  const polys = g.type === 'Polygon' ? [g.arcs] : g.arcs;
  return polys.flatMap((poly) => poly.map((r) => { const p = ring(r); return p.length < 3 ? '' : 'M' + p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z'; })).join('');
};
const kantone = topo.objects.cantons.geometries.map((g) => ({ k: KANTONE[g.id], name: NAMEN[KANTONE[g.id]], d: pfad(g) })).sort((a, b) => a.k.localeCompare(b.k));
// Nur grössere Seen (Fläche grob über Anzahl Punkte)
const seen = topo.objects.lakes.geometries.map(pfad).filter((d) => d.length > 120).join('');
await writeFile(path.join(HIER, 'daten', 'karte.json'), JSON.stringify({ viewBox: '-4 -4 357 229', kantone, seen }));

// PLZ-Verzeichnis
const csv = (await readFile(path.join(ROH, 'ortschaftenverzeichnis-plz-wgs84.csv'), 'utf8')).replace(/^﻿/, '').trim().split(/\r?\n/);
const kopf = csv[0].split(';');
const col = (n) => kopf.indexOf(n);
const gesehen = new Map();
for (const z of csv.slice(1)) {
  const f = z.split(';');
  const ort = f[col('Ortschaftsname')].replace(/\s+\d+$/, ''); // «Lausanne 25» → «Lausanne»
  const plz = +f[col('PLZ4')]; const kt = f[col('Kantonskürzel')];
  const lon = +f[col('E')], lat = +f[col('N')]; if (!plz || !lon) continue;
  const key = `${plz}|${ort}`;
  if (!gesehen.has(key)) { const [x, y] = xy(lon, lat); gesehen.set(key, [plz, ort, kt, +x.toFixed(2), +y.toFixed(2), f[col('Gemeindename')], +lat.toFixed(5), +lon.toFixed(5)]); }
}
const plz = [...gesehen.values()].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));
// Vollständig fürs Skript (mit Gemeinde, Breite, Länge), kurz für die Website-Suche (PLZ, Ort, Kanton, x, y)
await writeFile(path.join(HIER, 'daten', 'plz.json'), JSON.stringify(plz));
await writeFile(path.join(HIER, 'daten', 'plz-suche.json'), JSON.stringify(plz.map((p) => p.slice(0, 5))));
console.log(`Karte: ${kantone.length} Kantone, Pfade ${(JSON.stringify(kantone).length / 1024).toFixed(0)} KB, Seen ${(seen.length / 1024).toFixed(0)} KB · PLZ: ${plz.length} Ortschaften`);
