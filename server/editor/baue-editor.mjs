// Erzeugt server/editor/editor.html aus quelle/inhalte/editor.mjs. Aufruf: node server/editor/baue-editor.mjs
// index.php gibt die Datei nur an angemeldete Personen aus und ersetzt %%FORMULAR%%.
import { writeFileSync } from 'node:fs';
import { editorKonfiguration } from '../../quelle/inhalte/editor.mjs';
const k = editorKonfiguration();
k.backend = { name: 'proxy', proxy_url: '/editor/api.php', branch: 'main' };
delete k.publish_mode;
const json = JSON.stringify(k).replace(/</g, '\\u003c');
// Feste Version mit Prüfsumme: Wird die Datei beim Anbieter verändert, lädt der Browser sie nicht.
const DECAP = 'https://unpkg.com/decap-cms@3.19.0/dist/decap-cms.js';
const PRUEFSUMME = 'sha384-MAdObDadoqoePDQvPhzv1agDE3KloGTIeks4xnidQUtcLLejonvqG0S6cAMuNa2D';
writeFileSync(new URL('./editor.html', import.meta.url), `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Editor – doris-valasek.ch</title>
<style>#konto[hidden]{display:none}#konto:not([hidden]){position:fixed;right:14px;bottom:12px;z-index:9999;display:flex;gap:8px;margin:0}#konto a,#konto button{font:14px system-ui,sans-serif;background:#fff;border:1px solid #737d92;border-radius:6px;padding:6px 10px;color:#1c2740;text-decoration:none;cursor:pointer}</style>
</head>
<body>
<form id="konto" method="post" action="/editor/"><input type="hidden" name="formular" value="%%FORMULAR%%"><a href="/editor/passwort.php">Passwort ändern</a><button name="abmelden" value="1">Abmelden</button></form>
<script>window.CMS_MANUAL_INIT = true;</script>
<script src="${DECAP}" integrity="${PRUEFSUMME}" crossorigin="anonymous"></script>
<script>
CMS.init({ config: ${json} });
// «Passwort ändern» und «Abmelden» nur in den Übersichten zeigen, beim Bearbeiten wären sie im Weg
const kontoZeigen = () => { document.getElementById('konto').hidden = /\\/(entries|new)(\\/|$)/.test(location.hash); };
addEventListener('hashchange', kontoZeigen); kontoZeigen();
// Die Person ist hier schon angemeldet: den zweiten «Login»-Knopf des Editors einmal automatisch drücken
(() => {
  const druecken = () => { const k = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Login'); if (k) { waechter.disconnect(); k.click(); } };
  const waechter = new MutationObserver(druecken);
  waechter.observe(document.body, { childList: true, subtree: true });
  druecken();
})();
</script>
</body>
</html>
`);
console.log('editor.html geschrieben');
