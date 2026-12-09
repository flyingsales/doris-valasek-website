// Erzeugt server/doris-editor/index.html aus quelle/inhalte/editor.mjs, aber mit Speichern über den eigenen Server.
import { writeFileSync } from 'node:fs';
import { editorKonfiguration } from '../../quelle/inhalte/editor.mjs';
const k = editorKonfiguration();
k.backend = { name: 'proxy', proxy_url: '/doris-editor/api.php', branch: 'main' };
delete k.publish_mode;
const esc = (s) => s.replace(/</g, '\u003c');
writeFileSync(new URL('./index.html', import.meta.url), `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Editor – doris-valasek.ch</title>
<style>#pw-link{position:fixed;right:14px;bottom:12px;z-index:9999;font:14px system-ui,sans-serif;background:#fff;border:1px solid #ccc;border-radius:6px;padding:6px 10px;color:#333;text-decoration:none}</style>
</head>
<body>
<a id="pw-link" href="/doris-editor/passwort.php">Passwort ändern</a>
<script>window.CMS_MANUAL_INIT = true;</script>
<script src="https://unpkg.com/decap-cms@3.19.0/dist/decap-cms.js"></script>
<script>
CMS.init({ config: ${esc(JSON.stringify(k))} });
</script>
</body>
</html>
`);
console.log('index.html geschrieben');
