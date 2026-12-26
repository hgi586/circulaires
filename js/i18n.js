// Langue de l'affichage (français / anglais). Le choix est gardé dans ce navigateur.
// Textes courts ici; les longs textes (accueil, aide) sont dans index.html, en deux blocs .l-fr / .l-en.

const CLE = "langue";
export const LANGUES = [["fr", "Français"], ["en", "English"]];

function initiale() {
  try { const v = localStorage.getItem(CLE); if (v === "fr" || v === "en") return v; } catch { /* stockage refusé */ }
  return String(navigator.language || "fr").toLowerCase().startsWith("en") ? "en" : "fr";
}
export let lang = initiale();
const ecouteurs = [];
export const quandLangueChange = (fn) => ecouteurs.push(fn);

export function changerLangue(l) {
  if (l !== "fr" && l !== "en") return;
  lang = l;
  try { localStorage.setItem(CLE, l); } catch { /* stockage refusé */ }
  appliquer();
  for (const fn of ecouteurs) fn(l);
}

export const locale = () => (lang === "en" ? "en-CA" : "fr-CA");

/** Texte traduit; {nom} est remplacé par vars.nom. */
export function t(cle, vars = {}) {
  const s = TEXTES[lang][cle] ?? TEXTES.fr[cle] ?? cle;
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

// ---------------------------------------------------------------- nombres
const formats = {};
function nf(digits, fixe = false) {
  const k = lang + digits + fixe;
  return (formats[k] ||= new Intl.NumberFormat(locale(), fixe
    ? { minimumFractionDigits: digits, maximumFractionDigits: digits } : { maximumFractionDigits: digits }));
}
export const fmtNombre = (v, digits = 2) => nf(digits).format(v);
export const fmtArgent = (v) => (lang === "en" ? "$" + nf(2, true).format(v) : nf(2, true).format(v) + " $");
export const fmtPct = (v) => (lang === "en" ? Math.round(v) + "%" : Math.round(v) + " %");

// ---------------------------------------------------------------- page
/** Textes fixes de la page : data-i18n (texte), data-i18n-ph (placeholder), data-i18n-aria, data-i18n-title. */
export function appliquer(root = document) {
  document.documentElement.lang = lang === "en" ? "en-CA" : "fr-CA";
  document.title = t("app.titre");
  for (const e of root.querySelectorAll("[data-i18n]")) e.textContent = t(e.dataset.i18n);
  for (const e of root.querySelectorAll("[data-i18n-ph]")) e.placeholder = t(e.dataset.i18nPh);
  for (const e of root.querySelectorAll("[data-i18n-aria]")) e.setAttribute("aria-label", t(e.dataset.i18nAria));
  for (const e of root.querySelectorAll("[data-i18n-title]")) e.title = t(e.dataset.i18nTitle);
}

// ---------------------------------------------------------------- dictionnaire
const TEXTES = {
  fr: {
    "app.titre": "Circulaires",
    "langue": "Langue",
    "nav.maj": "Mettre à jour", "nav.rapport": "Rapport", "nav.reglages": "Réglages", "nav.aide": "Aide",
    "ok": "OK", "annuler": "Annuler",

    "accueil.postal": "Votre code postal", "accueil.chercher": "Chercher les épiceries",
    "accueil.vos": "Vos épiceries", "accueil.commencer": "Commencer",
    "accueil.cochez": "Cochez celles qui vous intéressent. Distance à vol d'oiseau, approximative. Vous pourrez changer ce choix plus tard dans Réglages.",
    "postal.invalide": "Code postal invalide (format A1A 1A1).",
    "accueil.recherche": "Recherche des épiceries qui ont une circulaire dans votre secteur…",
    "accueil.aucune": "Aucune circulaire d'épicerie trouvée pour ce code postal.",
    "accueil.trouvees": "{n} épiceries trouvées. Calcul des distances…",
    "accueil.resultat": "{n} épiceries ont une circulaire dans votre secteur. Les épiceries à 10 km ou moins sont cochées.",
    "accueil.injoignable": "Impossible de joindre le service des circulaires : {m}",
    "accueil.pasEpicerie": "(pas une épicerie)", "distance.inconnue": "distance ?",

    "rapport.filtre": "Filtrer cette feuille…", "rapport.excel": "Télécharger en Excel", "rapport.imprimer": "Imprimer",
    "rapport.trier": "Trier", "rapport.fichier": "Circulaires",
    "etat.derniere": "Dernière mise à jour : {d} — {n} aubaines", "etat.aucune": "Pas encore de mise à jour.",
    "etat.annulee": "Mise à jour annulée.",

    "maj.titre": "Mise à jour", "maj.arrierePlan": "Vous pouvez laisser la page ouverte en arrière-plan.",
    "maj.echec": "La mise à jour a échoué : {m}", "maj.distances": "Calcul des distances…",
    "maj.ajoutee": "Ajoutée automatiquement le {d} (trouvée dans les circulaires)",
    "collecte.recherche": "Recherche des circulaires du secteur…", "collecte.circulaire": "circulaire",
    "collecte.aucune": "Aucune circulaire trouvée pour « {s} » près de {p}.",
    "collecte.circIllisible": "{s} : circulaire {id} illisible ({m})",
    "collecte.artIllisible": "{s} : article « {n} » illisible ({m})",
    "collecte.echec": "échec de {p} : {m}",
    "lieux.saisie": "position saisie dans les réglages",
    "lieux.illisible": "Position du domicile illisible : « {v} » (attendu : latitude, longitude)",
    "lieux.secteurInconnu": "Secteur postal {k} inconnu",
    "lieux.centre": "centre du secteur {k} ({p})",
    "lieux.osm": "carte OpenStreetMap indisponible (HTTP {s})",
    "lieux.nonCalculees": "Distances non calculées : {m}",
    "lieux.adresseErreur": "{s} : adresse non trouvée ({m})",
    "lieux.adresseIntrouvable": "{s} : adresse « {a} » introuvable sur la carte",
    "moteur.listeInconnue": "Liste inconnue dans Catégories : {w}",

    "reg.enregistrer": "Enregistrer", "reg.nonEnregistre": "Modifications non enregistrées",
    "reg.enregistre": "Enregistré. Les changements de catégories s'appliquent à la prochaine mise à jour.",
    "reg.p.general": "Général", "reg.p.epiceries": "Épiceries", "reg.p.categories": "Catégories", "reg.p.listes": "Listes",
    "reg.p.types": "Types de produits", "reg.p.exclusions": "Exclusions", "reg.p.costco": "Costco",
    "reg.retirerLigne": "Retirer cette ligne", "reg.ajouterLigne": "+ Ajouter une ligne", "reg.optionnel": "optionnel",
    "reg.postal": "Code postal", "reg.postalAide": "Les circulaires dépendent du code postal.",
    "reg.periode": "Période du rapport", "reg.semaine": "semaine (circulaires en cours)", "reg.mois": "mois (30 derniers jours)",
    "reg.majOuverture": "Mise à jour à l'ouverture", "reg.majOuvertureAide": "Une fois par jour, quand vous ouvrez la page.",
    "reg.autoAdd": "Ajouter les nouvelles épiceries",
    "reg.autoAddAide": "Une épicerie qui apparaît dans les circulaires de votre secteur est ajoutée automatiquement (active).",
    "reg.domicile": "Position du domicile (lat, lon)", "reg.domicilePh": "optionnel, ex. 45.4215, -75.6972",
    "reg.domicileAide": "Vide = centre du secteur postal (3 premiers caractères). Visible dans n'importe quelle carte en ligne.",
    "reg.langueCirc": "Langue des circulaires",
    "reg.langueCircAide": "Langue des noms d'épiceries et d'articles fournis par Flipp. À choisir une fois : la changer donne d'autres noms, et l'historique déjà noté ne correspondra plus.",
    "reg.epiceriesAide": "Décochez « Actif » pour retirer une épicerie du rapport (ne l'effacez pas : elle serait rajoutée automatiquement). La distance est recalculée à chaque mise à jour.",
    "reg.c.actif": "Actif", "reg.c.nom": "Nom dans les circulaires", "reg.c.distance": "Distance (km)",
    "reg.c.adresse": "Adresse de la succursale", "reg.c.carte": "Nom sur la carte", "reg.c.site": "Site web", "reg.c.note": "Note",
    "reg.categoriesAide": "Mots séparés par des virgules. Pluriel, féminin et accents sont gérés automatiquement. @Nom renvoie à une liste de l'onglet Listes. Après un changement, lancez « Mettre à jour ».",
    "reg.cat.nom": "Catégorie", "reg.cat.active": "Active", "reg.cat.mots": "Mots-clés (au moins un)",
    "reg.cat.doit": "Doit aussi contenir", "reg.cat.exclure": "Exclure", "reg.cat.pref": "Mots préférés (★)",
    "reg.cat.supprimer": "Supprimer cette catégorie", "reg.cat.supprimerQ": "Supprimer la catégorie « {n} » ?",
    "reg.supprimer": "Supprimer", "reg.cat.ajouter": "+ Ajouter une catégorie", "reg.cat.nouvelle": "Nouvelle catégorie",
    "reg.listesAide": "Listes de mots réutilisables dans les catégories avec @Nom (ex. @Fruits-liste).",
    "reg.liste.nom": "Nom de la liste", "reg.liste.mots": "Mots", "reg.liste.ajouter": "+ Ajouter une liste",
    "reg.liste.nouvelle": "Nouvelle-liste",
    "reg.typesAide": "Une ligne par type : « Type : mots-clés séparés par des virgules ». Les lignes du rapport sont regroupées par type; le mot qui apparaît le plus tôt dans le nom de l'article gagne (le plus long en cas d'égalité).",
    "reg.exclusionsAide": "Un mot ou une expression par ligne; après « ; », la raison (facultative). Un article qui contient un de ces mots est rejeté partout.",
    "reg.costcoAide": "Vos prix notés en entrepôt. Changez le prix et la date quand vous en notez un nouveau : l'ancien reste dans l'historique. Unité : kg, g, lb, L, ml ou un. Les mots-clés servent à trouver les offres comparables dans les circulaires.",
    "reg.co.produit": "Produit", "reg.co.marque": "Marque", "reg.co.qte": "Quantité", "reg.co.unite": "Unité", "reg.co.prix": "Prix",
    "reg.co.date": "Date observée", "reg.co.mots": "Mots-clés pour comparer", "reg.co.doit": "Doit aussi contenir",
    "reg.co.exclure": "Exclure", "reg.co.note": "Note",

    "aide.sauver": "Sauvegarder dans un fichier", "aide.restaurer": "Restaurer une sauvegarde", "aide.effacer": "Tout effacer",
    "sauve.pasSauvegarde": "ce fichier n'est pas une sauvegarde Circulaires.",
    "sauve.remplacerQ": "Remplacer vos réglages et votre historique par ceux de cette sauvegarde ({n} articles observés) ?",
    "sauve.remplacer": "Remplacer", "sauve.ok": "Sauvegarde restaurée : {n} articles observés.",
    "sauve.impossible": "Restauration impossible : {m}",
    "sauve.effacerQ": "Effacer tous les réglages et tout l'historique des prix de ce navigateur ? C'est définitif (sauf si vous avez une sauvegarde).",
  },
  en: {
    "app.titre": "Flyer Deals",
    "langue": "Language",
    "nav.maj": "Update", "nav.rapport": "Report", "nav.reglages": "Settings", "nav.aide": "Help",
    "ok": "OK", "annuler": "Cancel",

    "accueil.postal": "Your postal code", "accueil.chercher": "Find grocery stores",
    "accueil.vos": "Your grocery stores", "accueil.commencer": "Start",
    "accueil.cochez": "Check the ones you want. Distances are approximate, as the crow flies. You can change this later in Settings.",
    "postal.invalide": "Invalid postal code (format A1A 1A1).",
    "accueil.recherche": "Looking for grocery stores with a flyer in your area…",
    "accueil.aucune": "No grocery flyer found for this postal code.",
    "accueil.trouvees": "{n} stores found. Computing distances…",
    "accueil.resultat": "{n} stores have a flyer in your area. Grocery stores within 10 km are checked.",
    "accueil.injoignable": "Could not reach the flyer service: {m}",
    "accueil.pasEpicerie": "(not a grocery store)", "distance.inconnue": "distance ?",

    "rapport.filtre": "Filter this sheet…", "rapport.excel": "Download as Excel", "rapport.imprimer": "Print",
    "rapport.trier": "Sort", "rapport.fichier": "Flyer-deals",
    "etat.derniere": "Last update: {d} — {n} deals", "etat.aucune": "No update yet.",
    "etat.annulee": "Update cancelled.",

    "maj.titre": "Updating", "maj.arrierePlan": "You can leave the page open in the background.",
    "maj.echec": "The update failed: {m}", "maj.distances": "Computing distances…",
    "maj.ajoutee": "Added automatically on {d} (found in the flyers)",
    "collecte.recherche": "Looking up the flyers in your area…", "collecte.circulaire": "flyer",
    "collecte.aucune": "No flyer found for “{s}” near {p}.",
    "collecte.circIllisible": "{s}: flyer {id} could not be read ({m})",
    "collecte.artIllisible": "{s}: item “{n}” could not be read ({m})",
    "collecte.echec": "{p} failed: {m}",
    "lieux.saisie": "position entered in Settings",
    "lieux.illisible": "Home position not understood: “{v}” (expected: latitude, longitude)",
    "lieux.secteurInconnu": "Unknown postal area {k}",
    "lieux.centre": "centre of postal area {k} ({p})",
    "lieux.osm": "OpenStreetMap unavailable (HTTP {s})",
    "lieux.nonCalculees": "Distances not computed: {m}",
    "lieux.adresseErreur": "{s}: address not found ({m})",
    "lieux.adresseIntrouvable": "{s}: address “{a}” not found on the map",
    "moteur.listeInconnue": "Unknown list in Categories: {w}",

    "reg.enregistrer": "Save", "reg.nonEnregistre": "Unsaved changes",
    "reg.enregistre": "Saved. Category changes apply at the next update.",
    "reg.p.general": "General", "reg.p.epiceries": "Stores", "reg.p.categories": "Categories", "reg.p.listes": "Lists",
    "reg.p.types": "Product types", "reg.p.exclusions": "Exclusions", "reg.p.costco": "Costco",
    "reg.retirerLigne": "Remove this row", "reg.ajouterLigne": "+ Add a row", "reg.optionnel": "optional",
    "reg.postal": "Postal code", "reg.postalAide": "Flyers depend on the postal code.",
    "reg.periode": "Report period", "reg.semaine": "week (current flyers)", "reg.mois": "month (last 30 days)",
    "reg.majOuverture": "Update when opened", "reg.majOuvertureAide": "Once a day, when you open the page.",
    "reg.autoAdd": "Add new grocery stores",
    "reg.autoAddAide": "A store that appears in the flyers for your area is added automatically (active).",
    "reg.domicile": "Home position (lat, lon)", "reg.domicilePh": "optional, e.g. 45.4215, -75.6972",
    "reg.domicileAide": "Empty = centre of the postal area (first 3 characters). Shown by any online map.",
    "reg.langueCirc": "Flyer language",
    "reg.langueCircAide": "Language of the store and item names supplied by Flipp. Choose it once: changing it gives different names, and the price history already recorded will no longer match.",
    "reg.epiceriesAide": "Uncheck “Active” to remove a store from the report (don't delete it: it would be added back automatically). The distance is recomputed at each update.",
    "reg.c.actif": "Active", "reg.c.nom": "Name in the flyers", "reg.c.distance": "Distance (km)",
    "reg.c.adresse": "Branch address", "reg.c.carte": "Name on the map", "reg.c.site": "Website", "reg.c.note": "Note",
    "reg.categoriesAide": "Words separated by commas. Plurals, feminine forms and accents are handled automatically (write English plurals in -ies too, e.g. cherry, cherries). @Name refers to a list in the Lists tab. After a change, click “Update”.",
    "reg.cat.nom": "Category", "reg.cat.active": "Active", "reg.cat.mots": "Keywords (at least one)",
    "reg.cat.doit": "Must also contain", "reg.cat.exclure": "Exclude", "reg.cat.pref": "Preferred words (★)",
    "reg.cat.supprimer": "Delete this category", "reg.cat.supprimerQ": "Delete the category “{n}”?",
    "reg.supprimer": "Delete", "reg.cat.ajouter": "+ Add a category", "reg.cat.nouvelle": "New category",
    "reg.listesAide": "Word lists you can reuse in categories with @Name (e.g. @Fruits-list).",
    "reg.liste.nom": "List name", "reg.liste.mots": "Words", "reg.liste.ajouter": "+ Add a list",
    "reg.liste.nouvelle": "New-list",
    "reg.typesAide": "One line per type: “Type: keywords separated by commas”. Report rows are grouped by type; the word that appears first in the item name wins (the longest one on a tie).",
    "reg.exclusionsAide": "One word or phrase per line; after “;”, the reason (optional). An item containing one of these words is rejected everywhere.",
    "reg.costcoAide": "Prices you noted in the warehouse. Change the price and date when you note a new one: the old one stays in the history. Unit: kg, g, lb, L, ml or un (units). Keywords are used to find comparable offers in the flyers.",
    "reg.co.produit": "Product", "reg.co.marque": "Brand", "reg.co.qte": "Quantity", "reg.co.unite": "Unit", "reg.co.prix": "Price",
    "reg.co.date": "Date noted", "reg.co.mots": "Keywords to compare", "reg.co.doit": "Must also contain",
    "reg.co.exclure": "Exclude", "reg.co.note": "Note",

    "aide.sauver": "Save to a file", "aide.restaurer": "Restore a backup", "aide.effacer": "Erase everything",
    "sauve.pasSauvegarde": "this file is not a Circulaires backup.",
    "sauve.remplacerQ": "Replace your settings and price history with those in this backup ({n} items observed)?",
    "sauve.remplacer": "Replace", "sauve.ok": "Backup restored: {n} items observed.",
    "sauve.impossible": "Could not restore: {m}",
    "sauve.effacerQ": "Erase all settings and the whole price history from this browser? This cannot be undone (unless you have a backup).",
  },
};
