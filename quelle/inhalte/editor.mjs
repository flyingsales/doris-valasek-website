// Erzeugt den Editor doris-valasek.ch/admin/ (Decap CMS) aus felder.mjs.
// Änderungen im Editor werden als Pull Request gespeichert («Entwurf»); «Veröffentlichen» im Editor
// führt den Pull Request zusammen, danach lädt GitHub die Seite hoch.
import { SEITEN, SPRACHEN_CMS } from './felder.mjs';

const REPO = 'flyingsales/doris-valasek-website';
const AUTH_BASIS = 'https://flyingsales.ch';
const AUTH_PFAD = 'api/cms-auth.php';
const DECAP = 'https://unpkg.com/decap-cms@3.19.0/dist/decap-cms.js';

const formatiert = (name, label, extra = {}) => ({
  name, label, widget: 'markdown', minimal: true, modes: ['rich_text'],
  buttons: ['bold', 'italic', 'link'], editor_components: [], sanitize_preview: true, ...extra,
});
const ohneFormat = (name, label, widget = 'string', extra = {}) => ({ name, label, widget, ...extra });

function unterfeld([name, label, art]) {
  if (art === 'absatz') return formatiert(name, label);
  if (art === 'symbol') return { name, label: 'Symbol', widget: 'select', options: [{ label: 'Netz', value: 'netz' }, { label: 'Welt', value: 'welt' }, { label: 'Schild', value: 'schild' }] };
  return ohneFormat(name, label, art === 'text' ? 'text' : 'string');
}

function feld(f) {
  const basis = { i18n: true };
  const hinweis = f.max ? { hint: `Höchstens ${f.max} Zeichen, wichtigstes Wort zuerst.` } : {};
  switch (f.art) {
    case 'zeile': return { ...ohneFormat(f.key, f.label), ...hinweis, ...basis };
    case 'text': return { ...ohneFormat(f.key, f.label, 'text'), ...hinweis, ...basis };
    case 'absatz': return { ...formatiert(f.key, f.label), ...basis };
    case 'absaetze': return { name: f.key, label: f.label, widget: 'list', label_singular: 'Absatz', collapsed: false, field: formatiert('absatz', 'Absatz'), ...basis };
    case 'liste': return {
      name: f.key, label: f.label, widget: 'list', label_singular: 'Eintrag', collapsed: true,
      summary: f.felder.filter(([, , a]) => a === 'zeile').slice(0, 2).map(([k]) => `{{fields.${k}}}`).join(' – '),
      fields: f.felder.map(unterfeld), ...basis,
    };
    case 'abschnitte': return {
      name: f.key, label: f.label, widget: 'list', label_singular: 'Abschnitt', collapsed: true, summary: '{{fields.titel}}',
      fields: [ohneFormat('titel', 'Überschrift'), { name: 'absaetze', label: 'Absätze', widget: 'list', label_singular: 'Absatz', field: formatiert('absatz', 'Absatz') }], ...basis,
    };
    case 'rubriken': return {
      name: f.key, label: f.label, widget: 'list', label_singular: 'Rubrik', collapsed: true, summary: '{{fields.titel}}', typeKey: 'type',
      types: [
        { name: 'kaestchen', label: 'Kästchen (wie «Sprachen»)', widget: 'object', summary: '{{fields.titel}}', fields: [ohneFormat('titel', 'Überschrift'), { name: 'kaestchen', label: 'Kästchen', widget: 'list', label_singular: 'Kästchen', field: ohneFormat('eintrag', 'Text') }] },
        { name: 'text', label: 'Ein Absatz (wie «Engagement»)', widget: 'object', summary: '{{fields.titel}}', fields: [ohneFormat('titel', 'Überschrift'), formatiert('text', 'Text')] },
        { name: 'absaetze', label: 'Mehrere Absätze', widget: 'object', summary: '{{fields.titel}}', fields: [ohneFormat('titel', 'Überschrift'), { name: 'absaetze', label: 'Absätze', widget: 'list', label_singular: 'Absatz', field: formatiert('absatz', 'Absatz') }] },
        { name: 'liste', label: 'Aufzählung mit Punkten', widget: 'object', summary: '{{fields.titel}}', fields: [ohneFormat('titel', 'Überschrift'), { name: 'liste', label: 'Punkte', widget: 'list', label_singular: 'Punkt', field: formatiert('punkt', 'Punkt') }] },
      ],
      ...basis,
    };
    default: throw new Error(`Editor: unbekannte Art ${f.art}`);
  }
}

export function editorKonfiguration() {
  return {
    load_config_file: false,
    backend: { name: 'github', repo: REPO, branch: 'main', base_url: AUTH_BASIS, auth_endpoint: AUTH_PFAD, commit_messages: {
      create: 'Neu: {{collection}} «{{slug}}» (Editor)', update: 'Geändert: {{collection}} «{{slug}}» (Editor)',
      delete: 'Gelöscht: {{collection}} «{{slug}}» (Editor)', uploadMedia: 'Bild hochgeladen: {{path}} (Editor)', deleteMedia: 'Bild entfernt: {{path}} (Editor)',
    } },
    publish_mode: 'editorial_workflow',
    locale: 'de',
    site_url: 'https://doris-valasek.ch',
    display_url: 'https://doris-valasek.ch',
    media_folder: 'quelle/assets/bilder',
    public_folder: '/bilder',
    slug: { encoding: 'ascii', clean_accents: true, sanitize_replacement: '-' },
    i18n: { structure: 'single_file', locales: SPRACHEN_CMS, default_locale: 'de' },
    collections: [
      {
        name: 'seiten', label: 'Seitentexte', label_singular: 'Seite', editor: { preview: false },
        i18n: true,
        files: SEITEN.map((s) => ({ name: s.datei, label: s.label, file: `quelle/inhalte/${s.datei}.json`, format: 'json', i18n: true, fields: s.felder.map(feld) })),
      },
      {
        name: 'standpunkte', label: 'Standpunkte', label_singular: 'Standpunkt', editor: { preview: false },
        folder: 'quelle/standpunkte', extension: 'md', format: 'frontmatter', create: true, delete: false,
        slug: '{{titel}}', identifier_field: 'titel', summary: '{{titel}} ({{datum}}, {{status}})', sortable_fields: ['datum', 'titel'],
        i18n: { structure: 'multiple_files', locales: SPRACHEN_CMS, default_locale: 'de' },
        fields: [
          { name: 'titel', label: 'Titel', widget: 'string', i18n: true },
          { name: 'datum', label: 'Datum', widget: 'datetime', format: 'YYYY-MM-DD', date_format: 'DD.MM.YYYY', time_format: false, i18n: 'duplicate' },
          { name: 'beschreibung', label: 'Beschreibung bei Google (max. 155 Zeichen)', widget: 'text', i18n: true },
          { name: 'status', label: 'Status', widget: 'select', default: 'entwurf', options: [{ label: 'Entwurf (nicht sichtbar)', value: 'entwurf' }, { label: 'Online', value: 'aktiv' }], i18n: 'duplicate' },
          { name: 'bild', label: 'Bild', widget: 'image', required: false, choose_url: false, i18n: 'duplicate' },
          { name: 'bildtext', label: 'Bildbeschreibung (was ist auf dem Bild zu sehen?)', widget: 'string', required: false, i18n: true },
          { name: 'ogfoto', label: 'Foto für Vorschaubild (Hochformat 2:3)', widget: 'image', required: false, choose_url: false, i18n: 'duplicate' },
          { name: 'body', label: 'Text', widget: 'markdown', modes: ['rich_text'], buttons: ['bold', 'italic', 'link', 'heading-two', 'heading-three', 'quote', 'bulleted-list', 'numbered-list'], editor_components: [], i18n: true },
        ],
      },
    ],
  };
}

const esc = (s) => s.replace(/</g, '\\u003c');

// Seit 09.12.2026 läuft der Editor ohne GitHub-Login auf https://flyingsales.ch/doris-editor/
// (Passwort, Speichern über den Server, siehe server/doris-editor/). /admin/ leitet nur noch dorthin.
export function editorSeite() {
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<meta http-equiv="refresh" content="0; url=https://flyingsales.ch/doris-editor/">
<title>Editor – doris-valasek.ch</title>
</head>
<body>
<p><a href="https://flyingsales.ch/doris-editor/">Zum Editor</a></p>
</body>
</html>
`;
}

// Frühere Fassung mit GitHub-Login (nicht mehr verwendet)
export function editorSeiteGithub() {
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Editor – doris-valasek.ch</title>
</head>
<body>
<script>window.CMS_MANUAL_INIT = true;</script>
<script src="${DECAP}"></script>
<script>
CMS.init({ config: ${esc(JSON.stringify(editorKonfiguration()))} });
</script>
</body>
</html>
`;
}
