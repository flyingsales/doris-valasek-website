// Prüft den Editor lokal mit echtem Apache und PHP 8.3 (Docker) und einem nachgebauten GitHub.
// Das echte GitHub und der echte Server werden nie berührt.
// Aufruf: node server/editor-werkzeug/pruefen.mjs            (prüfen und aufräumen)
//         node server/editor-werkzeug/pruefen.mjs --offen    (danach auf http://localhost:8092/editor/ laufen lassen)
import http from 'node:http';
import https from 'node:https';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const NAME = 'doris-editor-test';
const OFFEN = process.argv.includes('--offen');
const docker = (...a) => execFileSync('docker', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, MSYS_NO_PATHCONV: '1' } });
const shell = (s) => docker('exec', NAME, 'sh', '-c', s);

// ---------- Nachgebautes GitHub ----------
const TOKEN = 'test-' + randomBytes(8).toString('hex');
const sha = (b) => createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
const blobs = new Map();
let baum = {};
for (const f of execFileSync('git', ['-C', REPO, '-c', 'core.quotepath=off', 'ls-files', 'quelle/inhalte', 'quelle/standpunkte', 'quelle/assets/bilder', 'quelle/build.mjs'], { encoding: 'utf8' }).split('\n').filter(Boolean)) {
  const b = readFileSync(path.join(REPO, f)); blobs.set(sha(b), b); baum[f] = sha(b);
}
const anfang = { ...baum };
const baeume = new Map([['t0', baum]]), commits = new Map([['c0', { tree: 't0', parents: [], message: 'Anfang' }]]);
let spitze = 'c0', n = 0, dazwischen = null, kaputt = false, ohneToken = 0;
const hub = http.createServer(async (q, r) => {
  let s = ''; for await (const t of q) s += t;
  const b = s ? JSON.parse(s) : {}, p = q.url.replace(/^\/repos\/[^/]+\/[^/]+/, '').split('?')[0];
  const sende = (c, d) => { r.writeHead(c, { 'content-type': 'application/json' }); r.end(JSON.stringify(d)); };
  if (q.headers.authorization !== `Bearer ${TOKEN}`) { ohneToken++; return sende(401, { message: 'Bad credentials' }); }
  if (kaputt) return sende(503, { message: 'Störung' });
  let m;
  if (q.method === 'GET' && p === '/git/ref/heads/main') return sende(200, { object: { sha: spitze } });
  if (q.method === 'GET' && (m = p.match(/^\/git\/trees\/(\w+)$/))) return sende(200, { tree: Object.entries(baeume.get(commits.get(m[1]).tree)).map(([path, s]) => ({ path, sha: s, type: 'blob', size: blobs.get(s).length })) });
  if (q.method === 'GET' && (m = p.match(/^\/git\/blobs\/(\w+)$/))) return sende(200, { content: blobs.get(m[1]).toString('base64').replace(/(.{60})/g, '$1\n') });
  if (q.method === 'GET' && (m = p.match(/^\/git\/commits\/(\w+)$/))) return sende(200, { tree: { sha: commits.get(m[1]).tree } });
  if (q.method === 'POST' && p === '/git/blobs') { const x = Buffer.from(b.content, 'base64'); blobs.set(sha(x), x); return sende(201, { sha: sha(x) }); }
  if (q.method === 'POST' && p === '/git/trees') { const t = { ...baeume.get(b.base_tree) }; for (const e of b.tree) t[e.path] = e.sha; const id = `t${++n}`; baeume.set(id, t); return sende(201, { sha: id }); }
  if (q.method === 'POST' && p === '/git/commits') { const id = `c${++n}`; commits.set(id, b); return sende(201, { sha: id }); }
  if (q.method === 'PATCH' && p === '/git/refs/heads/main') {
    if (dazwischen) { dazwischen(); dazwischen = null; }
    if (b.force !== false || commits.get(b.sha).parents[0] !== spitze) return sende(422, { message: 'Update is not a fast forward' });
    spitze = b.sha; return sende(200, { object: { sha: spitze } });
  }
  sende(404, { message: `${q.method} ${p}` });
});
await new Promise((ok) => hub.listen(8093, '0.0.0.0', ok));
const stand = () => baeume.get(commits.get(spitze).tree);

// ---------- Apache + PHP ----------
const aufraeumen = () => { try { docker('rm', '-f', NAME); } catch { /* lief nicht */ } };
aufraeumen();
docker('run', '-d', '--name', NAME, '--add-host', 'host.docker.internal:host-gateway', '-p', '127.0.0.1:8092:80', '-p', '127.0.0.1:8443:443', '-v', `${REPO}:/repo:ro`, 'php:8.3-apache');
shell(`mkdir -p /web /frei /privat && cp -r /repo/server/editor /web/editor && cp /repo/quelle/assets/.htaccess /web/ && echo Start > /web/index.html && echo '<?php echo 1;' > /web/boese.php && ln -s /web/editor /frei/editor
cat > /privat/config.php <<'E'
<?php return ['token' => '${TOKEN}', 'api' => 'http://host.docker.internal:8093'];
E
cp /repo/server/editor-werkzeug/einladung.php /privat/ && chown -R www-data /privat && chmod -R go= /privat
openssl req -x509 -newkey rsa:2048 -nodes -keyout /tmp/k.pem -out /tmp/c.pem -days 2 -subj /CN=doris-valasek.ch 2>/dev/null
cat > /etc/apache2/sites-enabled/000-default.conf <<'E'
ServerName localhost
<Directory /web>
AllowOverride All
Require all granted
</Directory>
<Directory /frei>
AllowOverride All
Require all granted
Options FollowSymLinks
</Directory>
<VirtualHost *:80>
DocumentRoot /frei
SetEnv DORIS_EDITOR_PRIVAT /privat
</VirtualHost>
<VirtualHost *:443>
DocumentRoot /web
ServerName doris-valasek.ch
SSLEngine on
SSLCertificateFile /tmp/c.pem
SSLCertificateKeyFile /tmp/k.pem
SetEnv DORIS_EDITOR_PRIVAT /privat
</VirtualHost>
E
a2enmod -q ssl rewrite expires headers >/dev/null && for f in /web/editor/*.php /privat/einladung.php; do php -l $f >/dev/null || exit 1; done`);
docker('restart', '-t', '1', NAME);

const UR = 'https://doris-valasek.ch';
let keks = '';
function ruf(methode, pfad, { form, json, kopf = {}, mitKeks = true } = {}) {
  const inhalt = form ? new URLSearchParams(form).toString() : json !== undefined ? JSON.stringify(json) : null;
  return new Promise((ok, schlecht) => {
    const q = https.request({ host: '127.0.0.1', port: 8443, servername: 'doris-valasek.ch', rejectUnauthorized: false, method: methode, path: pfad, headers: {
      host: 'doris-valasek.ch', ...(mitKeks && keks ? { cookie: keks } : {}), ...(methode === 'POST' ? { origin: UR, 'sec-fetch-site': 'same-origin' } : {}),
      ...(inhalt !== null ? { 'content-type': form ? 'application/x-www-form-urlencoded' : 'application/json', 'content-length': Buffer.byteLength(inhalt) } : {}), ...kopf } }, async (r) => {
      let s = ''; for await (const t of r) s += t;
      const c = r.headers['set-cookie']?.at(-1); if (c && mitKeks) keks = c.split(';')[0];
      ok({ code: r.statusCode, text: s, kopf: r.headers, keksroh: c, get json() { return JSON.parse(s); } });
    });
    q.on('error', schlecht); q.end(inhalt ?? undefined);
  });
}
for (let i = 0; ; i++) { try { await ruf('GET', '/', { mitKeks: false }); break; } catch (e) { if (i > 100) throw e; await new Promise((r) => setTimeout(r, 100)); } }

let gut = 0; const schlecht = [];
const pruefe = (was, ok, info = '') => { if (ok) { gut++; console.log(`  ok  ${was}`); } else { schlecht.push(was); console.log(`FEHLER ${was} ${info}`); } };
const marke = (t) => t.match(/name="formular" value="(\w+)"/)?.[1];
const api = (action, params, kopf) => ruf('POST', '/editor/api.php', { json: { branch: 'main', action, params }, kopf });
const einladen = (w) => docker('exec', '-u', 'www-data', '-e', 'DORIS_EDITOR_PRIVAT=/privat', NAME, 'php', '/privat/einladung.php', w).trim().replace(UR, '');

try {
  // Dateien und Sperren
  for (const f of ['/boese.php', '/editor/_kern.php', '/editor/_github.php', '/editor/editor.html', '/editor/baue-editor.mjs', '/editor/.htaccess', '/editor/fremd.php']) {
    const r = await ruf('GET', f); pruefe(`gesperrt: ${f}`, r.code === 403 || r.code === 404, r.code);
  }
  let r = await ruf('GET', '/editor/');
  pruefe('Anmeldeseite erscheint als normale Seite', r.code === 200 && r.text.includes('name="passwort"') && !r.kopf['www-authenticate'], r.code);
  pruefe('Anmeldeseite wird nicht zwischengespeichert', r.kopf['cache-control'] === 'no-store', r.kopf['cache-control']);
  pruefe('Sitzungskeks geschützt', /secure/i.test(r.keksroh) && /httponly/i.test(r.keksroh) && /samesite=lax/i.test(r.keksroh), r.keksroh);
  pruefe('Ohne Anmeldung kein Editor', !r.text.includes('CMS.init'));
  pruefe('Ohne Anmeldung kein Zugriff auf Texte', (await api('getEntry', { path: 'quelle/inhalte/startseite.json' })).code === 401);

  // Einladung und Passwort
  const link = einladen('doris'), pw = randomBytes(9).toString('base64url');
  pruefe('Falscher Einladungslink abgelehnt', (await ruf('GET', '/editor/passwort.php?einladung=' + 'a'.repeat(48))).code === 410);
  r = await ruf('GET', link); const code = link.split('=')[1];
  pruefe('Einladungslink öffnet «Passwort festlegen»', r.code === 200 && r.text.includes('Passwort festlegen'));
  const setze = (neu, wdh) => ruf('POST', '/editor/passwort.php', { form: { formular: marke(r.text), einladung: code, neu, wdh } });
  pruefe('Zu kurzes Passwort abgelehnt', (await setze('kurz', 'kurz')).text.includes('mindestens'));
  r = await setze(pw, pw); pruefe('Passwort festgelegt und angemeldet', r.text.includes('gespeichert'), r.text.slice(-300));
  pruefe('Einladungslink gilt nur einmal', (await ruf('GET', link)).code === 410);
  r = await ruf('GET', '/editor/'); pruefe('Editor wird angezeigt', r.text.includes('CMS.init') && !r.text.includes('%%FORMULAR%%'));

  // Lesen
  r = await api('entriesByFiles', { files: [{ path: 'quelle/inhalte/startseite.json', label: 'Startseite' }] });
  pruefe('Startseite lesen, Umlaute stimmen', r.json[0].data === blobs.get(anfang['quelle/inhalte/startseite.json']).toString('utf8'));
  r = await api('entriesByFolder', { folder: 'quelle/standpunkte', extension: 'md', depth: 1 });
  const erwartet = Object.keys(anfang).filter((f) => /^quelle\/standpunkte\/[^/]+\.md$/.test(f)).length;
  pruefe(`Alle ${erwartet} Standpunkt-Dateien`, r.json.length === erwartet, r.json.length);
  r = await api('getMedia', { mediaFolder: 'quelle/assets/bilder' });
  pruefe(`Bilder-Auswahl (${r.json.length} Bilder)`, r.json.length > 0 && r.json.every((b) => sha(Buffer.from(b.content, 'base64')) === b.id));
  pruefe('Andere Dateien nicht lesbar', (await api('getEntry', { path: 'quelle/build.mjs' })).json.data === null);
  pruefe('Pfad-Trick abgelehnt', (await api('getEntry', { path: 'quelle/inhalte/../build.mjs' })).code === 400);

  // Speichern
  const st = 'quelle/inhalte/startseite.json';
  const inhalt = (f) => blobs.get(stand()[f]).toString('utf8');
  const aendern = (t) => { const j = JSON.parse(inhalt(st)); j.de.start_titel = t; return JSON.stringify(j, null, 2) + '\n'; };
  const sichern = (p, raw, kopf) => api('persistEntry', { dataFiles: [{ path: p, raw }], assets: [], options: {} }, kopf);
  r = await sichern(st, aendern('Prüfung «äöü»')); const c1 = commits.get(spitze);
  pruefe('Speichern ergibt einen Eintrag bei GitHub', r.code === 200 && JSON.parse(inhalt(st)).de.start_titel === 'Prüfung «äöü»' && c1.parents[0] === 'c0', r.text);
  pruefe('Alle anderen Dateien unverändert', Object.keys(anfang).every((f) => f === st || stand()[f] === anfang[f]) && Object.keys(stand()).length === Object.keys(anfang).length);
  const vor = spitze; await sichern(st, inhalt(st)); pruefe('Ohne Änderung kein neuer Eintrag', spitze === vor);
  dazwischen = () => { const x = Buffer.from('{}\n'), t = { ...stand(), 'quelle/daten/anlaesse.json': sha(x) }; blobs.set(sha(x), x); baeume.set('tx', t); commits.set('cx', { tree: 'tx', parents: [spitze] }); spitze = 'cx'; };
  r = await sichern(st, aendern('Zweite Prüfung'));
  pruefe('Gleichzeitige Änderung (Montagslauf) bleibt erhalten', r.code === 200 && stand()['quelle/daten/anlaesse.json'] && JSON.parse(inhalt(st)).de.start_titel === 'Zweite Prüfung', r.text);
  const b4 = spitze;
  pruefe('Aufbau der Seite nicht änderbar', (await sichern('quelle/build.mjs', 'x')).code === 403);
  pruefe('GitHub-Abläufe nicht änderbar', (await sichern('.github/workflows/x.yml', 'x')).code === 400);
  pruefe('Kaputte Daten abgelehnt', (await sichern(st, '{kaputt')).code === 400);
  pruefe('Löschen abgeschaltet', (await api('deleteFiles', { paths: [st] })).code === 403);
  pruefe('Falsches Bild abgelehnt', (await api('persistMedia', { asset: { path: 'quelle/assets/bilder/x.jpg', content: Buffer.from('<?php').toString('base64') } })).code === 400);
  pruefe('Fremde Website kann nichts auslösen', (await sichern(st, aendern('Fremd'), { origin: 'https://boese.example', 'sec-fetch-site': 'cross-site' })).code === 403);
  kaputt = true; r = await sichern(st, aendern('Störung')); kaputt = false;
  pruefe('Störung bei GitHub: klare Meldung, ohne Schlüssel', r.code === 500 && r.json.error.includes('nicht gespeichert') && !r.text.includes(TOKEN));
  pruefe('Nichts davon wurde gespeichert', spitze === b4);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  pruefe('Bild hochladen', (await api('persistMedia', { asset: { path: 'quelle/assets/bilder/test.png', content: png.toString('base64') } })).json.id === sha(png));

  // Passwort ändern, andere Sitzungen, Abmelden
  const alteSitzung = keks, pw2 = randomBytes(9).toString('base64url');
  const loginKeks = async (p) => { const s = await ruf('GET', '/editor/'); return ruf('POST', '/editor/', { form: { formular: marke(s.text), benutzer: ' Doris ', passwort: p } }); };
  keks = ''; r = await loginKeks(pw); pruefe('Anmelden mit Passwort (Gross-/Kleinschreibung egal)', r.code === 303, r.code);
  r = await ruf('GET', '/editor/passwort.php');
  const f = marke(r.text);
  pruefe('Passwort ändern verlangt das bisherige', (await ruf('POST', '/editor/passwort.php', { form: { formular: f, alt: 'falsch', neu: pw2, wdh: pw2 } })).text.includes('bisherige Passwort stimmt nicht'));
  r = await ruf('POST', '/editor/passwort.php', { form: { formular: f, alt: pw, neu: pw2, wdh: pw2 } }); pruefe('Passwort geändert', r.text.includes('gespeichert'));
  const neu = keks; keks = alteSitzung; pruefe('Alte Sitzung gilt danach nicht mehr', (await api('info', {})).code === 401);
  keks = neu; pruefe('Neue Sitzung gilt', (await api('info', {})).code === 200);
  r = await ruf('GET', '/editor/'); await ruf('POST', '/editor/', { form: { formular: marke(r.text), abmelden: '1' } });
  pruefe('Nach dem Abmelden kein Zugriff', (await api('info', {})).code === 401);
  keks = ''; pruefe('Altes Passwort gilt nicht mehr', (await loginKeks(pw)).code === 401);
  let letzter; for (let i = 0; i < 8; i++) letzter = await loginKeks('falsch' + i);
  pruefe('Bremse gegen Passwort-Raten', letzter.code === 429 && (await loginKeks(pw2)).code === 429, letzter.code);
  pruefe('Unbekannter Name rechnet gleich lang (gültige Prüfsumme)', docker('exec', NAME, 'php', '-r', 'preg_match("/\\\\$2y\\\\$12\\\\$[^\\x27]+/", file_get_contents("/web/editor/_kern.php"), $m); $t=hrtime(true); password_verify("x",$m[0]); echo (hrtime(true)-$t)>2e7?"ja":"nein";') === 'ja');
  const log = shell('cat /privat/editor.log');
  pruefe('Protokoll enthält keine Passwörter oder Schlüssel', ![pw, pw2, TOKEN, code].some((x) => log.includes(x)));
  pruefe('GitHub-Anfragen immer mit Schlüssel', ohneToken === 0);
  pruefe('Kein Programmaufruf mehr im Code', !/\b(exec|shell_exec|system|passthru|proc_open|popen)\s*\(/.test(['_kern.php', '_github.php', 'api.php', 'index.php', 'passwort.php'].map((x) => readFileSync(path.join(REPO, 'server/editor', x), 'utf8')).join('').replaceAll('curl_exec(', '').replaceAll('curl_multi_exec(', '')));
} catch (e) { schlecht.push('Abbruch'); console.error('ABBRUCH', e); console.error(docker('logs', '--tail', '20', NAME)); }

console.log(`\n${gut} bestanden, ${schlecht.length} fehlgeschlagen${schlecht.length ? ': ' + schlecht.join('; ') : ''}`);
if (OFFEN) { shell('rm -f /privat/versuche.json'); console.log('Offen: http://localhost:8092' + einladen('doris')); } else { aufraeumen(); hub.close(); hub.closeAllConnections(); }
process.exitCode = schlecht.length ? 1 : 0;
