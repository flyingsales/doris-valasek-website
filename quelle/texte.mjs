// Feste Texte der Website (Menü, Knöpfe, Karte, Rechtliches). Deutsch ist die Hauptversion.
// Die Seitentexte (Startseite, Über mich, Standpunkte-, Anlässe-, Medien- und Linkseite)
// stehen in quelle/inhalte/*.json und werden im Editor doris-valasek.ch/admin/ bearbeitet.
import { inhalte } from './inhalte/laden.mjs';

const de = {
  skip: 'Zum Inhalt springen',
  nav_label: 'Hauptnavigation',
  nav_ueber: 'Über mich', nav_standpunkte: 'Standpunkte', nav_anlaesse: 'Anlässe', nav_medien: 'Medien', nav_kontakt: 'Kontakt',
  rolle_kurz: 'Senior Advisor Pro Schweiz',

  // Standpunkte
  alle_standpunkte: 'Alle Standpunkte', weitere_standpunkte: 'Weitere Standpunkte',
  minuten_lesen: 'Min. Lesezeit',
  teilen_kurz: 'Teilen',
  rolle: 'Senior Advisor · Pro Schweiz',
  footer_rolle: 'Senior Advisor bei Pro Schweiz, Zürich',
  footer_seiten: 'Anlässe', footer_rechtliches: 'Rechtliches',
  impressum: 'Impressum', datenschutz: 'Datenschutz',
  feed_titel: 'Anlässe – Doris Valasek', feed_kurz: 'RSS-Feed', feed_beschreibung: 'Anlässe für eine freie und unabhängige Schweiz – zusammengestellt von Doris Valasek.',
  kalender_abo: 'Kalender abonnieren',
  person_beschreibung: 'Senior Advisor bei Pro Schweiz. Über 40 Jahre Erfahrung in internationalen Organisationen und Unternehmen, u. a. 18 Jahre FIFA und 15 Jahre BMW (Schweiz) AG.',

  og_kicker: 'Senior Advisor · Pro Schweiz', og_titel: 'Für eine freie und unabhängige Schweiz.', og_zeile: 'Doris Valasek, Zürich',

  // Startseite
  start_h1: '<span class="h1-name">Doris Valasek</span> Für eine <span class="accent">freie</span> und unabhängige Schweiz.',
  cta_unterstuetzen: 'Pro Schweiz unterstützen', cta_anlaesse: 'Anlässe ansehen',
  alt_portrait: 'Doris Valasek im dunkelblauen Blazer, lächelnd',
  alt_lachend: 'Doris Valasek lachend, im dunkelblauen Blazer',
  alt_ueber: 'Doris Valasek im karierten Blazer und weisser Bluse, lächelnd',
  alt_links: 'Doris Valasek lächelnd, Porträt',
  alle_anlaesse: 'Alle Anlässe',
  keine_anlaesse: 'Zurzeit sind keine Anlässe eingetragen. Schauen Sie bald wieder vorbei oder abonnieren Sie den Kalender.',
  linkedin_klein: 'Profil ansehen',

  // Über mich

  // Anlässe
  kommende: 'Kommende Anlässe', vergangene: 'Vergangene Anlässe',
  // Karte und Suche
  finder_label: 'Anlässe finden',
  suche_label: 'PLZ oder Ort', suche_platzhalter: 'z. B. 8001 oder Winterthur',
  umkreis_label: 'Umkreis', umkreis_alle: 'ganze Schweiz',
  kanton_label: 'Kanton', kanton_alle: 'Alle Kantone',
  kat_label: 'Art', kat_alle: 'Alle', kat_eu: 'Zum EU-Vertrag', kat_weitere: 'Weitere Anlässe',
  in_der_naehe: 'In meiner Nähe', standort_fehler: 'Ihr Standort konnte nicht ermittelt werden.',
  zuruecksetzen: 'Zurücksetzen',
  treffer: (n) => n === 1 ? '1 Anlass' : `${n} Anlässe`,
  treffer_keine: 'Keine Anlässe für diese Auswahl. Vergrössern Sie den Umkreis oder wählen Sie «ganze Schweiz».',
  karte_alt: 'Schweizer Karte mit allen kommenden Anlässen',
  km_entfernt: (km) => `ca. ${km} km`,
  ort_ungefaehr: 'Ort im Kanton noch offen',
  statistik: (n, k) => `${n} kommende Anlässe in ${k} Kantonen`,
  nach_kanton: 'Anlässe nach Kanton',
  kanton_titel: (name) => `Anlässe gegen das EU-Vertragspaket im Kanton ${name}`,
  kanton_seitentitel: (name) => `Anlässe EU-Vertragspaket Kanton ${name} | Doris Valasek`,
  kanton_beschreibung: (name, n) => `${n} öffentliche Anlässe gegen das EU-Vertragspaket im Kanton ${name}: Infoabende, Podien und Aktionen mit Datum, Ort und Anmeldung. Jetzt in den Kalender eintragen.`,
  kanton_lead: (name) => `Alle öffentlichen Anlässe im Kanton ${name} auf einen Blick – mit Datum, Ort, Anmeldung und Kalendereintrag.`,
  alle_kantone_karte: 'Zur Karte der ganzen Schweiz',
  kat_eu_kurz: 'EU-Vertrag', kat_weitere_kurz: 'Politik',
  stattgefunden: 'Dieser Anlass hat stattgefunden.',
  weitere_naehe: 'Weitere Anlässe in der Nähe',
  anlaesse_hinweis: 'Die Angaben stammen von den Veranstaltern. Massgebend sind deren Websites.',
  doris_dabei: 'Doris Valasek ist dabei',
  veranstalter: 'Veranstalter', online: 'Online', wann: 'Wann', wo: 'Wo', mit: 'Mit', karte: 'Auf der Karte zeigen', ort_folgt: 'Ort wird noch bekannt gegeben',
  anlass_standardtext: 'Weitere Informationen finden Sie beim Veranstalter.',
  anlass_meta_cta: 'Alle Details, Anmeldung beim Veranstalter und Eintrag in Ihren Kalender.',
  details_anmeldung: 'Details und Anmeldung', in_kalender: 'In meinen Kalender',
  einladung_pdf: 'Einladung und Anmeldung (PDF)',
  kosten: 'Kosten', ablauf: 'Ablauf des Abends', gut_zu_wissen: 'Gut zu wissen',
  quelle: 'Quelle', angaben_ohne_gewaehr: 'Angaben ohne Gewähr.', teilen: 'Anlass teilen',

  // Anlässe: Zusatzwissen (Übersicht)
  kalender_schritte: [
    ['iPhone und Mac', 'Auf «Kalender abonnieren» tippen und «Abonnieren» bestätigen.'],
    ['Google Kalender', 'Im Google Kalender links bei «Weitere Kalender» auf «+» und «Per URL» klicken, dann diese Adresse einfügen: https://doris-valasek.ch/anlaesse/kalender.ics'],
    ['Outlook', 'Unter «Kalender hinzufügen» die Option «Aus dem Internet abonnieren» wählen und dieselbe Adresse einfügen.'],
  ],

  // Anlass-Detailseite: Zusatzwissen
  teilnehmen_h: 'So nehmen Sie teil',
  teilnehmen_schritte: [
    'Prüfen Sie Programm und Anmeldung beim Veranstalter: Klicken Sie auf «Details und Anmeldung».',
    'Speichern Sie den Termin mit «In meinen Kalender» – so haben Sie Datum, Zeit und Ort immer dabei.',
    'Planen Sie die Anreise: Der Link «Auf der Karte zeigen» öffnet den Ort in Google Maps.',
    'Nehmen Sie jemanden mit: Teilen Sie den Anlass per WhatsApp, E-Mail oder LinkedIn.',
  ],
  weitere_anlaesse: 'Weitere Anlässe',
  anlass_satz: (titel, wann, wo, wer) => `«${titel}» findet am ${wann}${wo ? ` in ${wo}` : ''} statt.${wer ? ` Veranstalter ist ${wer}.` : ''} Massgebend für Programm, Anmeldung und allfällige Änderungen sind die Angaben des Veranstalters.`,

  // Linkseite (für Profile auf Instagram, LinkedIn, WhatsApp)
  links_kurz: 'Kontakt und Links',
  links_naechster: 'Nächster Anlass zum EU-Vertrag',
  footer_links: 'Kontakt und Links',
  links: {
    anlaesse: ['Anlässe in Ihrer Nähe finden', 'Karte mit allen Infoabenden und Podien'],
    pro_schweiz: ['Pro Schweiz unterstützen', 'Mitglied werden, unterschreiben, spenden'],
    linkedin: ['LinkedIn', 'Profil und aktuelle Beiträge'],
    mail: ['E-Mail schreiben', 'mail@doris-valasek.ch'],
    vcard: ['Kontakt speichern', 'Direkt ins Adressbuch übernehmen'],
    kalender: ['Kalender abonnieren', 'Neue Anlässe automatisch im Kalender'],
    ueber: ['Über mich', 'Von der FIFA zu Pro Schweiz'],
    medien: ['Für Medien', 'Pressefotos und Kurzbiografie'],
  },

  // Vorschaubilder (Social Media) je Seite: [Kicker, Titel]
  og_ueber: ['Werdegang', 'Von der FIFA zu Pro Schweiz.'],
  og_medien: ['Für Medien', 'Pressefotos und Kurzbiografie.'],
  og_links: ['Kontakt und Links', 'Doris Valasek, Senior Advisor Pro Schweiz.'],
  kanton_og: (name, n) => `${n} Anlässe gegen das EU-Vertragspaket im Kanton ${name}.`,

  // Rechtliches: Titel, H1, Beschreibungen
  impressum_titel: 'Impressum – Doris Valasek, Senior Advisor Pro Schweiz',
  impressum_h1: 'Impressum doris-valasek.ch',
  datenschutz_titel: 'Datenschutzerklärung doris-valasek.ch (DSG)',
  datenschutz_h1: 'Datenschutzerklärung doris-valasek.ch',
  impressum_beschreibung: 'Impressum von doris-valasek.ch: verantwortlich für den Inhalt, Kontakt per E-Mail, Hinweise zu Anlässen, Links und zum Logo von Pro Schweiz.',
  datenschutz_beschreibung: 'Datenschutz auf doris-valasek.ch: keine Cookies, keine Inhalte Dritter, Besucherstatistik ohne Cookies. Was gespeichert wird und Ihre Rechte.',

  // Medien
  alt_pressefoto: 'Pressefoto Doris Valasek', herunterladen: 'Herunterladen',

  // Rechtliches
  impressum_html: `
    <h2>Verantwortlich für den Inhalt</h2>
    <p>Doris Elisabeth Valasek Dobsa<br>Zürich, Schweiz<br>E-Mail: <a href="mailto:mail@doris-valasek.ch">mail@doris-valasek.ch</a></p>
    <p>Dies ist die persönliche Website von Doris Valasek. Für die Inhalte von Pro Schweiz ist der Verein Pro Schweiz verantwortlich (<a href="https://proschweiz.ch/" target="_blank" rel="noopener">proschweiz.ch</a>). Das Logo von Pro Schweiz wird mit Erlaubnis verwendet.</p>
    <h2>Anlässe</h2>
    <p>Die Angaben zu Anlässen stammen von den jeweiligen Veranstaltern und werden ohne Gewähr wiedergegeben. Massgebend sind die Angaben der Veranstalter.</p>
    <h2>Urheberrecht und Bildnachweis</h2>
    <p>Texte und Gestaltung dieser Website sind urheberrechtlich geschützt. Die Porträt- und Pressefotos stammen aus einem professionellen Fotoshooting und dürfen mit der Nennung «Foto: zVg» im Zusammenhang mit Doris Valasek frei verwendet werden. Die Schweizer Karte beruht auf Daten von swisstopo, die Kalenderdaten auf den Angaben der Veranstalter.</p>
    <h2>Haftung für Links</h2>
    <p>Für die Inhalte verlinkter Websites sind ausschliesslich deren Betreiber verantwortlich.</p>`,
  datenschutz_html: `
    <h2>Verantwortliche</h2>
    <p>Doris Elisabeth Valasek Dobsa, Zürich, <a href="mailto:mail@doris-valasek.ch">mail@doris-valasek.ch</a></p>
    <h2>Besuch dieser Website</h2>
    <p>Beim Aufruf speichert der Webhoster technisch notwendige Daten in Server-Logdateien (z. B. IP-Adresse, Datum und Uhrzeit, aufgerufene Seite, Browser). Diese Daten dienen dem sicheren Betrieb der Website und werden nach kurzer Zeit gelöscht.</p>
    <h2>Keine Cookies, Besucherstatistik ohne Tracking</h2>
    <p>Diese Website setzt keine Cookies und lädt keine Inhalte von Drittanbietern (z. B. Schriften oder Videos).</p>
    <p>Um zu sehen, welche Inhalte gelesen werden und wie Besucherinnen und Besucher hierher finden, nutze ich die Statistik-Software Matomo. Sie wird in meinem Auftrag von FlyingSales.ch – Norman Irion, Marktgasse 1, 8600 Dübendorf, auf einem Server bei cyon in der Schweiz betrieben (statistik.flyingsales.ch). Matomo setzt keine Cookies; Ihre IP-Adresse wird vor dem Speichern gekürzt, sodass sie Ihnen nicht zugeordnet werden kann. Erfasst werden aufgerufene Seiten, Datum und Uhrzeit, die verweisende Website, Browser, Betriebssystem, Gerätetyp, Bildschirmgrösse, Sprache und das ungefähre Land. Die Angaben werden nur zusammengefasst ausgewertet und nicht weitergegeben. Wenn Sie in Ihrem Browser «Do Not Track» aktivieren, werden Ihre Besuche nicht erfasst. Die einzelnen Besuchsdaten werden nach 13 Monaten automatisch gelöscht; danach bleiben nur zusammengefasste Statistiken ohne Personenbezug.</p>
    <h2>Kontakt per E-Mail</h2>
    <p>Wenn Sie mir schreiben, verwende ich Ihre Angaben nur zur Beantwortung Ihrer Anfrage und gebe sie nicht weiter.</p>
    <h2>Teilen und Links auf andere Websites</h2>
    <p>Die Knöpfe zum Teilen sind einfache Links. Erst wenn Sie darauf klicken, gelangen Sie zum jeweiligen Anbieter (z. B. LinkedIn, Facebook, WhatsApp); dort gelten dessen Datenschutzbestimmungen. Dasselbe gilt für Links zu Pro Schweiz, Google Maps und Veranstaltern.</p>
    <h2>Ihre Rechte</h2>
    <p>Sie haben nach dem Schweizer Datenschutzgesetz (DSG) das Recht auf Auskunft, Berichtigung und Löschung Ihrer Daten. Eine Anfrage per E-Mail genügt.</p>
    <p>Stand: Dezember 2026</p>`,
};

// Sprachunabhängige Ergänzungen für Deutsch
Object.assign(de, {
  start_kurz: 'Start', in_ort: 'in', email_label: 'E-Mail',
  ps_name: 'Pro Schweiz', ps_url: 'https://proschweiz.ch/', ps_mitglied: 'https://proschweiz.ch/mitglied-werden/',
  kanton_name: (k, deName) => deName,
});

// ======================================================================
// Französisch (Suisse romande). Pro Schweiz heisst hier «Pro Suisse».
// ======================================================================
const KT_FR = { ZH: ['Zurich', 'de Zurich'], BE: ['Berne', 'de Berne'], LU: ['Lucerne', 'de Lucerne'], UR: ['Uri', 'd’Uri'], SZ: ['Schwytz', 'de Schwytz'], OW: ['Obwald', 'd’Obwald'], NW: ['Nidwald', 'de Nidwald'], GL: ['Glaris', 'de Glaris'], ZG: ['Zoug', 'de Zoug'], FR: ['Fribourg', 'de Fribourg'], SO: ['Soleure', 'de Soleure'], BS: ['Bâle-Ville', 'de Bâle-Ville'], BL: ['Bâle-Campagne', 'de Bâle-Campagne'], SH: ['Schaffhouse', 'de Schaffhouse'], AR: ['Appenzell Rhodes-Extérieures', 'd’Appenzell Rhodes-Extérieures'], AI: ['Appenzell Rhodes-Intérieures', 'd’Appenzell Rhodes-Intérieures'], SG: ['Saint-Gall', 'de Saint-Gall'], GR: ['Grisons', 'des Grisons'], AG: ['Argovie', 'd’Argovie'], TG: ['Thurgovie', 'de Thurgovie'], TI: ['Tessin', 'du Tessin'], VD: ['Vaud', 'de Vaud'], VS: ['Valais', 'du Valais'], NE: ['Neuchâtel', 'de Neuchâtel'], GE: ['Genève', 'de Genève'], JU: ['Jura', 'du Jura'] };
const ktFr = (k) => KT_FR[k]?.[1] || `de ${k}`;
const fr = {
  ...de,
  skip: 'Aller au contenu',
  nav_label: 'Navigation principale',
  nav_ueber: 'À propos', nav_standpunkte: 'Positions', nav_anlaesse: 'Événements', nav_medien: 'Médias', nav_kontakt: 'Contact',
  rolle_kurz: 'Senior Advisor Pro Suisse',
  rolle: 'Senior Advisor · Pro Suisse',
  footer_rolle: 'Senior Advisor chez Pro Suisse, Zurich',
  footer_seiten: 'Événements', footer_rechtliches: 'Informations légales',
  impressum: 'Mentions légales', datenschutz: 'Protection des données',
  feed_kurz: 'Flux RSS',
  kalender_abo: 'S’abonner au calendrier',
  person_beschreibung: 'Senior Advisor chez Pro Suisse. Plus de 40 ans d’expérience dans des organisations internationales et des entreprises, dont 18 ans à la FIFA et 15 ans chez BMW (Suisse) SA.',
  og_kicker: 'Senior Advisor · Pro Suisse', og_titel: 'Pour une Suisse libre et indépendante.', og_zeile: 'Doris Valasek, Zurich',

  start_h1: '<span class="h1-name">Doris Valasek</span> Pour une Suisse <span class="accent">libre</span> et indépendante.',
  cta_unterstuetzen: 'Soutenir Pro Suisse', cta_anlaesse: 'Voir les événements',
  alt_portrait: 'Doris Valasek en blazer bleu foncé, souriante',
  alt_lachend: 'Doris Valasek riant, en blazer bleu foncé',
  alt_ueber: 'Doris Valasek en blazer pied-de-poule et chemisier blanc, souriante',
  alt_links: 'Doris Valasek souriante, portrait',
  alle_anlaesse: 'Tous les événements',
  keine_anlaesse: 'Aucun événement n’est inscrit pour le moment. Revenez bientôt ou abonnez-vous au calendrier.',
  linkedin_klein: 'Voir le profil',

  kommende: 'Événements à venir', vergangene: 'Événements passés',
  finder_label: 'Trouver des événements',
  suche_label: 'NPA ou localité', suche_platzhalter: 'p. ex. 1003 ou Lausanne',
  umkreis_label: 'Rayon', umkreis_alle: 'toute la Suisse',
  kanton_label: 'Canton', kanton_alle: 'Tous les cantons',
  kat_label: 'Type', kat_alle: 'Tous', kat_eu: 'Sur l’accord UE', kat_weitere: 'Autres événements',
  in_der_naehe: 'Près de chez moi', standort_fehler: 'Votre position n’a pas pu être déterminée.',
  zuruecksetzen: 'Réinitialiser',
  treffer: (n) => (n === 1 ? '1 événement' : `${n} événements`),
  treffer_keine: 'Aucun événement pour cette sélection. Agrandissez le rayon ou choisissez « toute la Suisse ».',
  karte_alt: 'Carte de la Suisse avec tous les événements à venir',
  km_entfernt: (km) => `env. ${km} km`,
  ort_ungefaehr: 'Lieu dans le canton encore à préciser',
  statistik: (n, k) => `${n} événements à venir dans ${k} cantons`,
  nach_kanton: 'Événements par canton',
  kanton_titel: (name, k) => `Événements contre le paquet d’accords UE dans le canton ${ktFr(k)}`,
  kanton_seitentitel: (name, k) => `Événements accord UE canton ${ktFr(k)} | D. Valasek`,
  kanton_beschreibung: (name, n, k) => `${n} événements publics contre le paquet d’accords avec l’UE dans le canton ${ktFr(k)} : dates, lieux et inscription. Ajoutez-les à votre calendrier.`,
  kanton_lead: (name, k) => `Tous les événements publics du canton ${ktFr(k)} en un coup d’œil – avec date, lieu, inscription et entrée de calendrier.`,
  kanton_og: (name, n, k) => `${n} événements contre le paquet d’accords UE dans le canton ${ktFr(k)}.`,
  alle_kantone_karte: 'Vers la carte de toute la Suisse',
  kat_eu_kurz: 'Accord UE', kat_weitere_kurz: 'Politique',
  stattgefunden: 'Cet événement a eu lieu.',
  weitere_naehe: 'Autres événements à proximité',
  anlaesse_hinweis: 'Les informations proviennent des organisateurs. Seuls leurs sites font foi.',
  doris_dabei: 'Doris Valasek sera présente',
  veranstalter: 'Organisateur', online: 'En ligne', wann: 'Quand', wo: 'Où', mit: 'Avec', karte: 'Voir sur la carte', ort_folgt: 'Lieu communiqué ultérieurement',
  anlass_standardtext: 'Vous trouverez plus d’informations auprès de l’organisateur.',
  anlass_meta_cta: 'Tous les détails, l’inscription auprès de l’organisateur et l’ajout à votre calendrier.',
  details_anmeldung: 'Détails et inscription', in_kalender: 'Ajouter à mon calendrier',
  einladung_pdf: 'Invitation et inscription (PDF)',
  kosten: 'Coût', ablauf: 'Déroulement de la soirée', gut_zu_wissen: 'Bon à savoir',
  quelle: 'Source', angaben_ohne_gewaehr: 'Informations sans garantie.', teilen: 'Partager l’événement',
  kalender_schritte: [
    ['iPhone et Mac', 'Touchez « S’abonner au calendrier » et confirmez avec « S’abonner ».'],
    ['Google Agenda', 'Dans Google Agenda, cliquez à gauche sur « + » à côté de « Autres agendas », puis « À partir de l’URL », et collez cette adresse : https://doris-valasek.ch/anlaesse/kalender.ics'],
    ['Outlook', 'Sous « Ajouter un calendrier », choisissez « S’abonner à partir du web » et collez la même adresse.'],
  ],
  teilnehmen_h: 'Comment participer',
  teilnehmen_schritte: [
    'Vérifiez le programme et l’inscription auprès de l’organisateur : cliquez sur « Détails et inscription ».',
    'Enregistrez la date avec « Ajouter à mon calendrier » – vous aurez ainsi toujours la date, l’heure et le lieu avec vous.',
    'Planifiez le trajet : le lien « Voir sur la carte » ouvre le lieu dans Google Maps.',
    'Venez accompagné·e : partagez l’événement par WhatsApp, e-mail ou LinkedIn.',
  ],
  weitere_anlaesse: 'Autres événements',
  anlass_satz: (titel, wann, wo, wer) => `« ${titel} » a lieu le ${wann}${wo ? ` à ${wo}` : ''}.${wer ? ` Organisateur : ${wer}.` : ''} Seules les indications de l’organisateur font foi pour le programme, l’inscription et d’éventuelles modifications.`,

  links_kurz: 'Contact et liens',
  links_naechster: 'Prochain événement sur l’accord UE',
  footer_links: 'Contact et liens',
  links: {
    anlaesse: ['Trouver des événements près de chez vous', 'Carte de toutes les soirées et débats'],
    pro_schweiz: ['Soutenir Pro Suisse', 'Devenir membre, signer, faire un don'],
    linkedin: ['LinkedIn', 'Profil et publications récentes'],
    mail: ['Écrire un e-mail', 'mail@doris-valasek.ch'],
    vcard: ['Enregistrer le contact', 'Directement dans votre carnet d’adresses'],
    kalender: ['S’abonner au calendrier', 'Les nouveaux événements automatiquement'],
    ueber: ['À propos', 'De la FIFA à Pro Suisse'],
    medien: ['Pour les médias', 'Photos de presse et biographie'],
  },
  og_ueber: ['Parcours', 'De la FIFA à Pro Suisse.'],
  og_medien: ['Pour les médias', 'Photos de presse et biographie.'],
  og_links: ['Contact et liens', 'Doris Valasek, Senior Advisor Pro Suisse.'],

  impressum_titel: 'Mentions légales – Doris Valasek, Senior Advisor Pro Suisse',
  impressum_h1: 'Mentions légales doris-valasek.ch',
  datenschutz_titel: 'Protection des données doris-valasek.ch (LPD)',
  datenschutz_h1: 'Déclaration de protection des données',
  impressum_beschreibung: 'Mentions légales de doris-valasek.ch : responsable du contenu, contact par e-mail, indications sur les événements, les liens et le logo de Pro Suisse.',
  datenschutz_beschreibung: 'Protection des données sur doris-valasek.ch : pas de cookies, aucun contenu de tiers, statistiques sans cookies. Données enregistrées et vos droits.',

  alt_pressefoto: 'Photo de presse Doris Valasek', herunterladen: 'Télécharger',

  impressum_html: `
    <h2>Responsable du contenu</h2>
    <p>Doris Elisabeth Valasek Dobsa<br>Zurich, Suisse<br>E-mail : <a href="mailto:mail@doris-valasek.ch">mail@doris-valasek.ch</a></p>
    <p>Ceci est le site personnel de Doris Valasek. L’association Pro Suisse est responsable des contenus de Pro Suisse (<a href="https://prosuisse.info/" target="_blank" rel="noopener">prosuisse.info</a>). Le logo de Pro Suisse est utilisé avec autorisation.</p>
    <h2>Événements</h2>
    <p>Les informations sur les événements proviennent des organisateurs respectifs et sont reproduites sans garantie. Seules les indications des organisateurs font foi.</p>
    <h2>Droits d’auteur et crédits photos</h2>
    <p>Les textes et la conception de ce site sont protégés par le droit d’auteur. Les portraits et photos de presse proviennent d’une séance photo professionnelle et peuvent être utilisés librement en lien avec Doris Valasek, avec la mention « Photo : màd ». La carte de la Suisse repose sur des données de swisstopo, les dates sur les indications des organisateurs.</p>
    <h2>Responsabilité pour les liens</h2>
    <p>Les exploitants des sites liés sont seuls responsables de leurs contenus.</p>`,
  datenschutz_html: `
    <h2>Responsable</h2>
    <p>Doris Elisabeth Valasek Dobsa, Zurich, <a href="mailto:mail@doris-valasek.ch">mail@doris-valasek.ch</a></p>
    <h2>Visite de ce site</h2>
    <p>Lors de la consultation, l’hébergeur enregistre des données techniquement nécessaires dans des fichiers journaux (p. ex. adresse IP, date et heure, page consultée, navigateur). Ces données servent à l’exploitation sûre du site et sont effacées après peu de temps.</p>
    <h2>Pas de cookies, statistiques sans suivi</h2>
    <p>Ce site n’utilise pas de cookies et ne charge aucun contenu de tiers (p. ex. polices ou vidéos).</p>
    <p>Pour savoir quels contenus sont lus et comment les visiteurs arrivent ici, j’utilise le logiciel de statistiques Matomo. Il est exploité sur mandat par FlyingSales.ch – Norman Irion, Marktgasse 1, 8600 Dübendorf, sur un serveur de cyon en Suisse (statistik.flyingsales.ch). Matomo n’utilise pas de cookies ; votre adresse IP est raccourcie avant l’enregistrement, de sorte qu’elle ne peut pas vous être attribuée. Sont enregistrés : pages consultées, date et heure, site de provenance, navigateur, système d’exploitation, type d’appareil, taille d’écran, langue et pays approximatif. Ces données sont évaluées uniquement sous forme agrégée et ne sont pas transmises. Si vous activez « Do Not Track » dans votre navigateur, vos visites ne sont pas enregistrées. Les données de visite individuelles sont supprimées automatiquement après 13 mois ; seules des statistiques agrégées sans lien avec des personnes sont conservées.</p>
    <h2>Contact par e-mail</h2>
    <p>Si vous m’écrivez, j’utilise vos données uniquement pour répondre à votre demande et ne les transmets pas.</p>
    <h2>Partage et liens vers d’autres sites</h2>
    <p>Les boutons de partage sont de simples liens. Ce n’est qu’en cliquant dessus que vous accédez au fournisseur concerné (p. ex. LinkedIn, Facebook, WhatsApp) ; ses dispositions de protection des données s’appliquent alors. Il en va de même pour les liens vers Pro Suisse, Google Maps et les organisateurs.</p>
    <h2>Vos droits</h2>
    <p>Selon la loi suisse sur la protection des données (LPD), vous avez le droit d’accéder à vos données, de les faire rectifier et effacer. Une demande par e-mail suffit.</p>
    <p>État : décembre 2026</p>`,

  alle_standpunkte: 'Toutes les positions', weitere_standpunkte: 'Autres positions',
  minuten_lesen: 'min de lecture',
  teilen_kurz: 'Partager',
  start_kurz: 'Accueil', in_ort: 'à', email_label: 'E-mail', anlass_titel_vor: 'Événement : ',
  ps_name: 'Pro Suisse', ps_url: 'https://prosuisse.info/', ps_mitglied: 'https://prosuisse.info/devenir-membre/',
  kanton_name: (k, deName) => KT_FR[k]?.[0] || deName,
};

// ======================================================================
// Italienisch (Svizzera italiana). Pro Schweiz heisst hier «Pro Svizzera».
// ======================================================================
const KT_IT = { ZH: ['Zurigo', 'di Zurigo'], BE: ['Berna', 'di Berna'], LU: ['Lucerna', 'di Lucerna'], UR: ['Uri', 'di Uri'], SZ: ['Svitto', 'di Svitto'], OW: ['Obvaldo', 'di Obvaldo'], NW: ['Nidvaldo', 'di Nidvaldo'], GL: ['Glarona', 'di Glarona'], ZG: ['Zugo', 'di Zugo'], FR: ['Friburgo', 'di Friburgo'], SO: ['Soletta', 'di Soletta'], BS: ['Basilea Città', 'di Basilea Città'], BL: ['Basilea Campagna', 'di Basilea Campagna'], SH: ['Sciaffusa', 'di Sciaffusa'], AR: ['Appenzello Esterno', 'di Appenzello Esterno'], AI: ['Appenzello Interno', 'di Appenzello Interno'], SG: ['San Gallo', 'di San Gallo'], GR: ['Grigioni', 'dei Grigioni'], AG: ['Argovia', 'di Argovia'], TG: ['Turgovia', 'di Turgovia'], TI: ['Ticino', 'del Ticino'], VD: ['Vaud', 'di Vaud'], VS: ['Vallese', 'del Vallese'], NE: ['Neuchâtel', 'di Neuchâtel'], GE: ['Ginevra', 'di Ginevra'], JU: ['Giura', 'del Giura'] };
const ktIt = (k) => KT_IT[k]?.[1] || `di ${k}`;
const it = {
  ...de,
  skip: 'Vai al contenuto',
  nav_label: 'Navigazione principale',
  nav_ueber: 'Chi sono', nav_standpunkte: 'Posizioni', nav_anlaesse: 'Eventi', nav_medien: 'Media', nav_kontakt: 'Contatto',
  rolle_kurz: 'Senior Advisor Pro Svizzera',
  rolle: 'Senior Advisor · Pro Svizzera',
  footer_rolle: 'Senior Advisor di Pro Svizzera, Zurigo',
  footer_seiten: 'Eventi', footer_rechtliches: 'Note legali',
  impressum: 'Colophon', datenschutz: 'Protezione dei dati',
  feed_kurz: 'Feed RSS',
  kalender_abo: 'Abbonarsi al calendario',
  person_beschreibung: 'Senior Advisor di Pro Svizzera. Oltre 40 anni di esperienza in organizzazioni internazionali e aziende, tra cui 18 anni alla FIFA e 15 anni presso BMW (Svizzera) SA.',
  og_kicker: 'Senior Advisor · Pro Svizzera', og_titel: 'Per una Svizzera libera e indipendente.', og_zeile: 'Doris Valasek, Zurigo',

  start_h1: '<span class="h1-name">Doris Valasek</span> Per una Svizzera <span class="accent">libera</span> e indipendente.',
  cta_unterstuetzen: 'Sostenere Pro Svizzera', cta_anlaesse: 'Vedere gli eventi',
  alt_portrait: 'Doris Valasek in blazer blu scuro, sorridente',
  alt_lachend: 'Doris Valasek sorridente, in blazer blu scuro',
  alt_ueber: 'Doris Valasek con blazer pied-de-poule e camicetta bianca, sorridente',
  alt_links: 'Doris Valasek sorridente, ritratto',
  alle_anlaesse: 'Tutti gli eventi',
  keine_anlaesse: 'Al momento non ci sono eventi. Torni presto o si abboni al calendario.',
  linkedin_klein: 'Vedere il profilo',

  kommende: 'Prossimi eventi', vergangene: 'Eventi passati',
  finder_label: 'Trovare eventi',
  suche_label: 'NPA o località', suche_platzhalter: 'p. es. 6900 o Lugano',
  umkreis_label: 'Raggio', umkreis_alle: 'tutta la Svizzera',
  kanton_label: 'Cantone', kanton_alle: 'Tutti i Cantoni',
  kat_label: 'Tipo', kat_alle: 'Tutti', kat_eu: 'Sull’accordo UE', kat_weitere: 'Altri eventi',
  in_der_naehe: 'Vicino a me', standort_fehler: 'Non è stato possibile determinare la sua posizione.',
  zuruecksetzen: 'Reimpostare',
  treffer: (n) => (n === 1 ? '1 evento' : `${n} eventi`),
  treffer_keine: 'Nessun evento per questa selezione. Allarghi il raggio o scelga «tutta la Svizzera».',
  karte_alt: 'Mappa della Svizzera con tutti i prossimi eventi',
  km_entfernt: (km) => `ca. ${km} km`,
  ort_ungefaehr: 'Luogo nel Cantone ancora da definire',
  statistik: (n, k) => `${n} prossimi eventi in ${k} Cantoni`,
  nach_kanton: 'Eventi per Cantone',
  kanton_titel: (name, k) => `Eventi contro il pacchetto di accordi UE nel Cantone ${ktIt(k)}`,
  kanton_seitentitel: (name, k) => `Eventi accordo UE Cantone ${ktIt(k)} | D. Valasek`,
  kanton_beschreibung: (name, n, k) => `${n} eventi pubblici contro il pacchetto di accordi con l’UE nel Cantone ${ktIt(k)}: date, luoghi e iscrizione. Li aggiunga al suo calendario.`,
  kanton_lead: (name, k) => `Tutti gli eventi pubblici nel Cantone ${ktIt(k)} a colpo d’occhio – con data, luogo, iscrizione e voce di calendario.`,
  kanton_og: (name, n, k) => `${n} eventi contro il pacchetto di accordi UE nel Cantone ${ktIt(k)}.`,
  alle_kantone_karte: 'Alla mappa di tutta la Svizzera',
  kat_eu_kurz: 'Accordo UE', kat_weitere_kurz: 'Politica',
  stattgefunden: 'Questo evento ha avuto luogo.',
  weitere_naehe: 'Altri eventi nelle vicinanze',
  anlaesse_hinweis: 'Le informazioni provengono dagli organizzatori. Fanno stato i loro siti.',
  doris_dabei: 'Doris Valasek sarà presente',
  veranstalter: 'Organizzatore', online: 'Online', wann: 'Quando', wo: 'Dove', mit: 'Con', karte: 'Mostrare sulla mappa', ort_folgt: 'Luogo ancora da comunicare',
  anlass_standardtext: 'Ulteriori informazioni presso l’organizzatore.',
  anlass_meta_cta: 'Tutti i dettagli, l’iscrizione presso l’organizzatore e l’aggiunta al suo calendario.',
  details_anmeldung: 'Dettagli e iscrizione', in_kalender: 'Aggiungere al calendario',
  einladung_pdf: 'Invito e iscrizione (PDF)',
  kosten: 'Costo', ablauf: 'Programma della serata', gut_zu_wissen: 'Buono a sapersi',
  quelle: 'Fonte', angaben_ohne_gewaehr: 'Informazioni senza garanzia.', teilen: 'Condividere l’evento',
  kalender_schritte: [
    ['iPhone e Mac', 'Tocchi «Abbonarsi al calendario» e confermi con «Abbonati».'],
    ['Google Calendar', 'In Google Calendar clicchi a sinistra su «+» accanto a «Altri calendari», poi «Da URL», e incolli questo indirizzo: https://doris-valasek.ch/anlaesse/kalender.ics'],
    ['Outlook', 'In «Aggiungi calendario» scelga «Sottoscrivi dal Web» e incolli lo stesso indirizzo.'],
  ],
  teilnehmen_h: 'Come partecipare',
  teilnehmen_schritte: [
    'Verifichi il programma e l’iscrizione presso l’organizzatore: clicchi su «Dettagli e iscrizione».',
    'Salvi la data con «Aggiungere al calendario» – così avrà sempre con sé data, ora e luogo.',
    'Pianifichi il viaggio: il link «Mostrare sulla mappa» apre il luogo in Google Maps.',
    'Porti qualcuno con sé: condivida l’evento via WhatsApp, e-mail o LinkedIn.',
  ],
  weitere_anlaesse: 'Altri eventi',
  anlass_satz: (titel, wann, wo, wer) => `«${titel}» si svolge ${wann}${wo ? ` a ${wo}` : ''}.${wer ? ` Organizzatore: ${wer}.` : ''} Per programma, iscrizione ed eventuali modifiche fanno stato le indicazioni dell’organizzatore.`,

  links_kurz: 'Contatto e link',
  links_naechster: 'Prossimo evento sull’accordo UE',
  footer_links: 'Contatto e link',
  links: {
    anlaesse: ['Trovare eventi vicino a lei', 'Mappa di tutte le serate e i dibattiti'],
    pro_schweiz: ['Sostenere Pro Svizzera', 'Diventare socio, firmare, donare'],
    linkedin: ['LinkedIn', 'Profilo e contributi recenti'],
    mail: ['Scrivere un’e-mail', 'mail@doris-valasek.ch'],
    vcard: ['Salvare il contatto', 'Direttamente nella rubrica'],
    kalender: ['Abbonarsi al calendario', 'I nuovi eventi automaticamente'],
    ueber: ['Chi sono', 'Dalla FIFA a Pro Svizzera'],
    medien: ['Per i media', 'Foto stampa e biografia'],
  },
  og_ueber: ['Percorso', 'Dalla FIFA a Pro Svizzera.'],
  og_medien: ['Per i media', 'Foto stampa e biografia.'],
  og_links: ['Contatto e link', 'Doris Valasek, Senior Advisor Pro Svizzera.'],

  impressum_titel: 'Colophon – Doris Valasek, Senior Advisor Pro Svizzera',
  impressum_h1: 'Colophon doris-valasek.ch',
  datenschutz_titel: 'Protezione dei dati doris-valasek.ch (LPD)',
  datenschutz_h1: 'Dichiarazione sulla protezione dei dati',
  impressum_beschreibung: 'Colophon di doris-valasek.ch: responsabile dei contenuti, contatto via e-mail, indicazioni su eventi, link e logo di Pro Svizzera.',
  datenschutz_beschreibung: 'Protezione dei dati su doris-valasek.ch: nessun cookie, nessun contenuto di terzi, statistiche senza cookie. Che cosa viene registrato e i suoi diritti.',

  alt_pressefoto: 'Foto stampa Doris Valasek', herunterladen: 'Scaricare',

  impressum_html: `
    <h2>Responsabile dei contenuti</h2>
    <p>Doris Elisabeth Valasek Dobsa<br>Zurigo, Svizzera<br>E-mail: <a href="mailto:mail@doris-valasek.ch">mail@doris-valasek.ch</a></p>
    <p>Questo è il sito personale di Doris Valasek. Dei contenuti di Pro Svizzera è responsabile l’associazione Pro Svizzera (<a href="https://prosvizzera.ch/" target="_blank" rel="noopener">prosvizzera.ch</a>). Il logo di Pro Svizzera è utilizzato con autorizzazione.</p>
    <h2>Eventi</h2>
    <p>Le informazioni sugli eventi provengono dai rispettivi organizzatori e sono riprodotte senza garanzia. Fanno stato le indicazioni degli organizzatori.</p>
    <h2>Diritti d’autore e crediti fotografici</h2>
    <p>I testi e la grafica di questo sito sono protetti dal diritto d’autore. I ritratti e le foto stampa provengono da un servizio fotografico professionale e possono essere utilizzati liberamente in relazione a Doris Valasek con la menzione «Foto: mad». La mappa della Svizzera si basa su dati di swisstopo, le date sulle indicazioni degli organizzatori.</p>
    <h2>Responsabilità per i link</h2>
    <p>Dei contenuti dei siti collegati sono responsabili esclusivamente i rispettivi gestori.</p>`,
  datenschutz_html: `
    <h2>Responsabile</h2>
    <p>Doris Elisabeth Valasek Dobsa, Zurigo, <a href="mailto:mail@doris-valasek.ch">mail@doris-valasek.ch</a></p>
    <h2>Visita di questo sito</h2>
    <p>Durante la consultazione, il provider registra dati tecnicamente necessari nei file di log del server (p. es. indirizzo IP, data e ora, pagina consultata, browser). Questi dati servono al funzionamento sicuro del sito e vengono cancellati dopo breve tempo.</p>
    <h2>Nessun cookie, statistiche senza tracciamento</h2>
    <p>Questo sito non utilizza cookie e non carica contenuti di terzi (p. es. caratteri o video).</p>
    <p>Per sapere quali contenuti vengono letti e come i visitatori arrivano qui, utilizzo il software di statistica Matomo. È gestito su mio incarico da FlyingSales.ch – Norman Irion, Marktgasse 1, 8600 Dübendorf, su un server di cyon in Svizzera (statistik.flyingsales.ch). Matomo non utilizza cookie; il suo indirizzo IP viene abbreviato prima del salvataggio, in modo che non possa esserle attribuito. Vengono registrati: pagine visitate, data e ora, sito di provenienza, browser, sistema operativo, tipo di dispositivo, dimensione dello schermo, lingua e paese approssimativo. I dati vengono valutati solo in forma aggregata e non vengono trasmessi a terzi. Se attiva «Do Not Track» nel suo browser, le sue visite non vengono registrate. I dati delle singole visite vengono cancellati automaticamente dopo 13 mesi; restano solo statistiche aggregate senza riferimento a persone.</p>
    <h2>Contatto via e-mail</h2>
    <p>Se mi scrive, utilizzo i suoi dati solo per rispondere alla sua richiesta e non li trasmetto a terzi.</p>
    <h2>Condivisione e link ad altri siti</h2>
    <p>I pulsanti di condivisione sono semplici link. Solo cliccandoci accede al rispettivo fornitore (p. es. LinkedIn, Facebook, WhatsApp); valgono allora le sue disposizioni sulla protezione dei dati. Lo stesso vale per i link a Pro Svizzera, Google Maps e agli organizzatori.</p>
    <h2>I suoi diritti</h2>
    <p>Secondo la legge svizzera sulla protezione dei dati (LPD) ha il diritto di accedere ai suoi dati, di farli rettificare e cancellare. Basta una richiesta via e-mail.</p>
    <p>Stato: dicembre 2026</p>`,

  alle_standpunkte: 'Tutte le posizioni', weitere_standpunkte: 'Altre posizioni',
  minuten_lesen: 'min di lettura',
  teilen_kurz: 'Condividere',
  start_kurz: 'Home', in_ort: 'a', email_label: 'E-mail', anlass_titel_vor: 'Evento: ',
  ps_name: 'Pro Svizzera', ps_url: 'https://prosvizzera.ch/', ps_mitglied: 'https://prosvizzera.ch/diventa-membro/',
  kanton_name: (k, deName) => KT_IT[k]?.[0] || deName,
};

export const TEXTE = {
  de: { ...de, ...inhalte('de') },
  fr: { ...fr, ...inhalte('fr') },
  it: { ...it, ...inhalte('it') },
};
