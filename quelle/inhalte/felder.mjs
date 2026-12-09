// Welche Texte im Editor (doris-valasek.ch/admin/) bearbeitbar sind – und wie.
// Daraus entstehen: die Inhaltsdateien quelle/inhalte/<datei>.json (je Sprache de/fr/it)
// und die Formulare im Editor. Alle anderen Texte (Menü, Knöpfe, Rechtliches) bleiben in texte.mjs.
//
// Arten:
//   zeile      einzeilig, ohne Formatierung
//   text       mehrzeilig, ohne Formatierung
//   absatz     ein Absatz mit Formatierung (fett, kursiv, Link)
//   absaetze   mehrere Absätze mit Formatierung
//   liste      Liste von Einträgen mit eigenen Feldern (felder), in texte.mjs als [a, b, c]
//   rubriken   Rubriken auf «Über mich» (kaestchen | text | absaetze | liste)
//   abschnitte Überschrift + Absätze (Anlässe-Seite)

const SEO_T = { art: 'zeile', label: 'Seitentitel bei Google (max. 60 Zeichen)', max: 60 };
const SEO_B = { art: 'text', label: 'Beschreibung bei Google (max. 155 Zeichen)', max: 155 };

export const SEITEN = [
  {
    datei: 'startseite', label: 'Startseite',
    felder: [
      { key: 'start_titel', ...SEO_T },
      { key: 'start_beschreibung', ...SEO_B },
      { key: 'start_sub', art: 'absatz', label: 'Einleitung unter dem Namen' },
      { key: 'belege', art: 'liste', label: 'Zahlen-Leiste', felder: [['zahl', 'Zahl', 'zeile'], ['text', 'Text', 'zeile']] },
      { key: 'warum_kicker', art: 'zeile', label: '«Warum ich mich engagiere» – kleine Überschrift' },
      { key: 'zitat', art: 'absatz', label: 'Zitat' },
      { key: 'warum_text', art: 'absaetze', label: 'Text neben dem Zitat' },
      { key: 'anlaesse_h2', art: 'zeile', label: 'Überschrift Anlässe' },
      { key: 'bring_kicker', art: 'zeile', label: '«Was ich einbringe» – kleine Überschrift' },
      { key: 'bring_h2', art: 'zeile', label: '«Was ich einbringe» – Überschrift' },
      { key: 'bring', art: 'liste', label: '«Was ich einbringe» – Karten', felder: [['symbol', 'Symbol (netz, welt oder schild)', 'symbol'], ['titel', 'Titel', 'zeile'], ['text', 'Text', 'absatz']] },
      { key: 'cta_h2', art: 'zeile', label: 'Blauer Kasten – Überschrift' },
      { key: 'cta_text', art: 'absatz', label: 'Blauer Kasten – Text' },
      { key: 'cta_jetzt', art: 'zeile', label: 'Blauer Kasten – Knopf' },
      { key: 'kontakt_h2', art: 'zeile', label: 'Kontakt – Überschrift' },
      { key: 'kontakt_text', art: 'absatz', label: 'Kontakt – Text' },
    ],
  },
  {
    datei: 'ueber-mich', label: 'Über mich',
    felder: [
      { key: 'ueber_titel', ...SEO_T },
      { key: 'ueber_beschreibung', ...SEO_B },
      { key: 'ueber_h1', art: 'zeile', label: 'Hauptüberschrift' },
      { key: 'ueber_lead', art: 'absatz', label: 'Einleitung' },
      { key: 'ueber_text', art: 'absaetze', label: 'Text neben dem Foto' },
      { key: 'werdegang', art: 'zeile', label: 'Überschrift Werdegang' },
      { key: 'lebenslauf', art: 'liste', label: 'Werdegang', felder: [['zeit', 'Zeitraum', 'zeile'], ['titel', 'Firma / Stelle', 'zeile'], ['text', 'Beschreibung', 'absatz']] },
      { key: 'ueber_rubriken', art: 'rubriken', label: 'Rubriken unter dem Werdegang (Sprachen, Engagement …)' },
    ],
  },
  {
    datei: 'standpunkte-seite', label: 'Standpunkte (Übersichtsseite)',
    felder: [
      { key: 'standpunkte_titel', ...SEO_T },
      { key: 'standpunkte_beschreibung', ...SEO_B },
      { key: 'standpunkte_h1', art: 'zeile', label: 'Hauptüberschrift' },
      { key: 'standpunkte_lead', art: 'absatz', label: 'Einleitung' },
      { key: 'standpunkte_h2', art: 'zeile', label: 'Überschrift auf der Startseite' },
      { key: 'standpunkte_intro', art: 'liste', label: 'Texte unter der Liste', felder: [['titel', 'Überschrift', 'zeile'], ['text', 'Text', 'absatz']] },
      { key: 'artikel_cta_h', art: 'zeile', label: 'Unter jedem Beitrag – fetter Anfang' },
      { key: 'artikel_cta_text', art: 'absatz', label: 'Unter jedem Beitrag – Text' },
    ],
  },
  {
    datei: 'anlaesse-seite', label: 'Anlässe (Texte der Seite)',
    felder: [
      { key: 'anlaesse_titel', ...SEO_T },
      { key: 'anlaesse_beschreibung', ...SEO_B },
      { key: 'anlaesse_h1', art: 'zeile', label: 'Hauptüberschrift' },
      { key: 'anlaesse_lead', art: 'absatz', label: 'Einleitung' },
      { key: 'anlaesse_info', art: 'abschnitte', label: 'Texte unter der Karte' },
      { key: 'auswahl_h', art: 'zeile', label: '«Welche Anlässe hier stehen» – Überschrift' },
      { key: 'auswahl_text', art: 'absatz', label: '«Welche Anlässe hier stehen» – Text' },
      { key: 'anlass_eu_h', art: 'zeile', label: 'Einzelner Anlass: Hintergrund – Überschrift' },
      { key: 'anlass_eu_text', art: 'absatz', label: 'Einzelner Anlass: Hintergrund – Text' },
    ],
  },
  {
    datei: 'medien', label: 'Medien',
    felder: [
      { key: 'medien_titel', ...SEO_T },
      { key: 'medien_beschreibung', ...SEO_B },
      { key: 'medien_h1', art: 'zeile', label: 'Hauptüberschrift' },
      { key: 'medien_lead', art: 'absatz', label: 'Einleitung' },
      { key: 'kurzbio_h2', art: 'zeile', label: 'Überschrift Kurzbiografie' },
      { key: 'kurzbios', art: 'liste', label: 'Kurzbiografien', felder: [['titel', 'Titel', 'zeile'], ['text', 'Text', 'absatz']] },
      { key: 'pressefotos_h2', art: 'zeile', label: 'Überschrift Pressefotos' },
      { key: 'pressefotos_text', art: 'absatz', label: 'Text Pressefotos' },
      { key: 'medienkontakt_h2', art: 'zeile', label: 'Überschrift Medienkontakt' },
      { key: 'medienkontakt_text', art: 'zeile', label: 'Text Medienkontakt' },
    ],
  },
  {
    datei: 'links-seite', label: 'Linkseite (/links/)',
    felder: [
      { key: 'links_titel', ...SEO_T },
      { key: 'links_beschreibung', ...SEO_B },
      { key: 'links_h1', art: 'zeile', label: 'Hauptüberschrift' },
      { key: 'links_claim', art: 'absatz', label: 'Satz unter dem Namen' },
      { key: 'links_intro', art: 'absatz', label: 'Einleitung' },
    ],
  },
];

export const SPRACHEN_CMS = ['de', 'fr', 'it'];
