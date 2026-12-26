// Interface de l'application web Circulaires.
import { DEFAUTS } from "./defauts.js";
import { DEFAUTS_EN } from "./defauts-en.js";
import { t, lang, changerLangue, quandLangueChange, appliquer, fmtNombre, fmtArgent, fmtPct } from "./i18n.js";
import { compileConfig, norm } from "./moteur.js";
import { kvGet, kvSet, obsAll, exporter, restaurer, toutEffacer } from "./base.js";
import { collect, recordCostco, epiceriesDuSecteur } from "./collecte.js";
import { computeDistances, homePosition } from "./lieux.js";
import { buildReport, fmtKm } from "./rapport.js";
import { toXlsx } from "./xlsx.js";

const $ = (s) => document.querySelector(s);
const escH = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const POSTAL_RE = /^[A-Z]\d[A-Z]\d[A-Z]\d$/;
const pad = (n) => String(n).padStart(2, "0");
export const aujourdhui = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
// Commerces présents dans la catégorie « épicerie » de Flipp mais qui n'en sont pas vraiment : non cochés d'office
const NON_EPICERIES = ["couche-tard", "jean coutu", "choix du president", "pharmaprix", "familiprix", "uniprix",
  "proxim", "brunet", "shoppers", "dollarama", "canadian tire", "president's choice", "on the run", "rexall",
  "london drugs", "circle k", "7-eleven"].map((n) => norm(n).trim());
const estEpicerie = (nom) => !NON_EPICERIES.some((n) => norm(nom).includes(" " + n + " ") || norm(nom).trim() === n);
const cleanPostal = (s) => String(s || "").replace(/\s/g, "").toUpperCase();

let conf = null;          // réglages enregistrés
let rapport = null;       // {sheets, total, nLow}
let ongletActif = 0;
let enCours = null;       // AbortController de la mise à jour

// ------------------------------------------------------------------ vues
function montrer(vue) {
  for (const s of document.querySelectorAll(".vue")) s.hidden = s.id !== "vue-" + vue;
  for (const b of document.querySelectorAll("[data-vue]")) b.classList.toggle("actif", b.dataset.vue === vue);
  if (vue === "reglages") ouvrirReglages();
}
for (const b of document.querySelectorAll("[data-vue]")) b.addEventListener("click", () => {
  if (!conf && b.dataset.vue !== "aide") return montrer("accueil");
  montrer(b.dataset.vue);
});

function etat(txt) { $("#etat").textContent = txt; }

/** Fenêtre de la page (au lieu de confirm/alert du navigateur). Retourne true si l'utilisateur confirme. */
function demander(texte, { oui = t("ok"), non = t("annuler") } = {}) {
  const d = $("#question");
  $("#q-texte").textContent = texte;
  $("#q-oui").textContent = oui;
  $("#q-non").textContent = non;
  $("#q-non").hidden = !non;
  return new Promise((resolve) => {
    const fin = (v) => { d.close(); $("#q-oui").onclick = $("#q-non").onclick = d.oncancel = null; resolve(v); };
    $("#q-oui").onclick = () => fin(true);
    $("#q-non").onclick = () => fin(false);
    d.oncancel = () => fin(false);
    d.showModal();
  });
}
const informer = (texte) => demander(texte, { non: null });

// ------------------------------------------------------------------ réglages par défaut
// Un nouvel utilisateur reçoit les catégories dans la langue choisie, et les circulaires dans cette langue.
const defauts = () => (lang === "en" ? DEFAUTS_EN : DEFAUTS);
const localeFlipp = () => (lang === "en" ? "en-ca" : "fr-ca");
function confParDefaut(postal, epiceries) {
  const D = defauts();
  return {
    version: 1, postal, period: "semaine", locale: localeFlipp(), autoAdd: true, autoUpdate: true, home: "",
    stores: epiceries,
    categories: structuredClone(D.categories),
    lists: structuredClone(D.lists),
    types: structuredClone(D.types),
    exclusions: structuredClone(D.exclusions),
    costco: [],
    mapNames: { ...structuredClone(DEFAUTS.mapNames), ...structuredClone(DEFAUTS_EN.mapNames) },
  };
}
const fmtKmTexte = (km) => (km !== null && km !== undefined ? fmtNombre(km, 1) + " km" : t("distance.inconnue"));

// ------------------------------------------------------------------ premier lancement
let trouvees = [], accueilMsg = null; // accueilMsg : [clé, variables] du dernier message, pour le traduire
$("#f-postal").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const postal = cleanPostal($("#i-postal").value);
  const dire = (cle, vars = {}) => { accueilMsg = [cle, vars]; $("#accueil-msg").textContent = t(cle, vars); };
  if (!POSTAL_RE.test(postal)) return dire("postal.invalide");
  dire("accueil.recherche");
  $("#accueil-epiceries").hidden = true;
  try {
    const noms = await epiceriesDuSecteur(postal, localeFlipp());
    if (!noms.length) return dire("accueil.aucune");
    dire("accueil.trouvees", { n: noms.length });
    const tmp = compileConfig({ postal, stores: noms.map((name) => ({ name, active: true })),
      mapNames: { ...DEFAUTS.mapNames, ...DEFAUTS_EN.mapNames } });
    const warn = [];
    const { distances } = await computeDistances(tmp, aujourdhui(), warn);
    trouvees = noms.map((name) => ({ name, km: distances[name] ? fmtKm(distances[name]) : null, epicerie: estEpicerie(name) }))
      .sort((a, b) => (a.km ?? 999) - (b.km ?? 999) || a.name.localeCompare(b.name, "fr"));
    for (const e of trouvees) e.coche = e.epicerie && e.km !== null && e.km <= 10;
    dessinerListeAccueil();
    if (warn.length) { accueilMsg = null; $("#accueil-msg").textContent = warn.join(" "); }
    else dire("accueil.resultat", { n: noms.length });
    $("#accueil-epiceries").hidden = false;
  } catch (e) {
    dire("accueil.injoignable", { m: e.message });
  }
});
function dessinerListeAccueil() {
  $("#liste-epiceries").innerHTML = trouvees.map((e, i) =>
    `<label><input type="checkbox" data-i="${i}" ${e.coche ? "checked" : ""}> ${escH(e.name)}` +
    (e.epicerie ? "" : ` <span class="km">${escH(t("accueil.pasEpicerie"))}</span>`) +
    `<span class="km">${escH(fmtKmTexte(e.km))}</span></label>`).join("");
  for (const c of document.querySelectorAll("#liste-epiceries input")) c.addEventListener("change", () => { trouvees[+c.dataset.i].coche = c.checked; });
}

$("#b-commencer").addEventListener("click", async () => {
  const postal = cleanPostal($("#i-postal").value);
  const stores = trouvees.map((e) => ({ name: e.name, active: !!e.coche, distance: e.km ?? "?", site: "", map: "", address: "", note: "" }));
  conf = confParDefaut(postal, stores);
  await kvSet("config", conf);
  navigator.storage?.persist?.();
  montrer("rapport");
  await mettreAJour();
});

// ------------------------------------------------------------------ mise à jour
async function mettreAJour() {
  if (enCours || !conf) return;
  const dlg = $("#progression");
  enCours = new AbortController();
  $("#b-maj").disabled = true;
  dlg.showModal();
  const progress = (txt, frac) => {
    if (txt) $("#prog-texte").textContent = txt;
    if (frac !== undefined && frac !== null) $("#prog-barre").value = Math.min(1, frac);
  };
  const today = aujourdhui();
  try {
    const cfg = compileConfig(conf);
    await recordCostco(cfg, today);
    const res = await collect(cfg, today, progress, enCours.signal);
    progress(t("maj.distances"), 1);
    const { distances, homeDesc } = await computeDistances(cfg, today, res.warnings);
    // nouvelles épiceries et distances dans les réglages
    for (const n of res.added) conf.stores.push({ name: n, active: true, site: "", map: "", address: "",
      note: t("maj.ajoutee", { d: today }) });
    for (const s of conf.stores) if (s.name in distances) s.distance = distances[s.name] ? fmtKm(distances[s.name]) : "?";
    await kvSet("config", conf);
    await kvSet("dernier", { date: today, heure: new Date().toISOString(), warnings: res.warnings, nearby: res.nearby,
      added: res.added, distances, homeDesc, nItems: res.nItems, calls: res.calls });
    await produireRapport();
  } catch (e) {
    if (e.name !== "AbortError") informer(t("maj.echec", { m: e.message }));
    else etat(t("etat.annulee"));
  } finally {
    dlg.close();
    enCours = null;
    $("#b-maj").disabled = false;
  }
}
$("#b-maj").addEventListener("click", () => (conf ? mettreAJour() : montrer("accueil")));
$("#b-annuler").addEventListener("click", () => enCours?.abort());

async function produireRapport() {
  const d = (await kvGet("dernier")) || {};
  const cfg = compileConfig(conf);
  // description du domicile dans la langue actuelle (table locale, aucun envoi)
  let homeDesc = d.homeDesc || "";
  if (homeDesc) try { homeDesc = (await homePosition(cfg.postal, cfg.home))[2]; } catch { /* on garde l'ancienne */ }
  rapport = buildReport(cfg, await obsAll(), {
    today: aujourdhui(), warnings: d.warnings || [], nearby: d.nearby || [], added: d.added || [],
    distances: d.distances || {}, homeDesc, costcoHist: (await kvGet("costcoHist")) || [], lang,
  });
  if (ongletActif >= rapport.sheets.length) ongletActif = 0;
  etat(d.date ? t("etat.derniere", { d: d.date, n: rapport.total }) : t("etat.aucune"));
  afficherOnglets();
}

// ------------------------------------------------------------------ affichage du rapport
function afficherOnglets() {
  const o = $("#onglets");
  o.innerHTML = rapport.sheets.map((s, i) =>
    `<button type="button" role="tab" data-i="${i}" aria-selected="${i === ongletActif}" class="${i === ongletActif ? "actif" : ""}">${escH(s.name)}</button>`).join("");
  for (const b of o.querySelectorAll("button")) b.addEventListener("click", () => { ongletActif = +b.dataset.i; tri = null; afficherOnglets(); });
  afficherFeuille();
}

function unwrap(raw) {
  if (raw && typeof raw === "object" && "cell" in raw) return [raw.cell, raw];
  return [raw, {}];
}
function cellHtml(raw, rowColor, rowBold, sheetWrap, span = 1) {
  const [v, st] = unwrap(raw);
  const cls = [];
  const color = st.color || rowColor;
  if (color === "titre") cls.push("titre"); else if (color) cls.push("c-" + color);
  if (st.bold || rowBold) cls.push("b");
  if (st.wrap) cls.push("wrap");
  let html = "";
  if (v === null || v === undefined) html = "";
  else if (typeof v === "object" && v.t === "money") { html = fmtArgent(v.v); cls.push("n"); }
  else if (typeof v === "object" && v.t === "pct") { html = fmtPct(v.v); cls.push("n"); }
  else if (typeof v === "object" && v.t === "date") { html = v.v; cls.push("d"); }
  else if (typeof v === "object" && v.t === "link") html = `<a href="${escH(v.url)}" target="_blank" rel="noopener noreferrer">${escH(v.text)}</a>`;
  else if (typeof v === "number") { html = fmtNombre(v); cls.push("n"); }
  else html = escH(v);
  return `<td${span > 1 ? ` colspan="${span}"` : ""}${cls.length ? ` class="${cls.join(" ")}"` : ""}>${html}</td>`;
}
function cleTri(raw) {
  const [v] = unwrap(raw);
  if (v === null || v === undefined || v === "") return [1, ""];
  if (typeof v === "number") return [0, v];
  if (typeof v === "object" && v.t === "link") return [0, v.url];
  if (typeof v === "object") return [0, v.v];
  return [0, norm(v)];
}
function texteLigne(cells) {
  return norm(cells.map((raw) => { const [v] = unwrap(raw); return v && typeof v === "object" ? (v.text ?? v.v) : v; }).join(" "));
}

let tri = null; // {col, sens}
function afficherFeuille() {
  const sh = rapport.sheets[ongletActif];
  const box = $("#feuille");
  box.classList.toggle("nowrap", !sh.wrap);
  const q = norm($("#filtre").value).trim();
  const hasHead = sh.freeze > 0;
  let corps = hasHead ? sh.rows.slice(1) : sh.rows;
  if (q) corps = corps.filter((r) => texteLigne(r.cells).includes(q));
  if (tri && hasHead) {
    corps = [...corps].sort((a, b) => {
      const x = cleTri(a.cells[tri.col]), y = cleTri(b.cells[tri.col]);
      if (x[0] !== y[0]) return x[0] - y[0];
      return (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0) * tri.sens;
    });
  }
  // largeurs de colonnes fixes (en cm, comme dans le tableur); le texte non replié déborde sur les cases voisines
  const ncols = Math.max(1, ...sh.rows.map((r) => r.cells.length));
  const w = Array.from({ length: ncols }, (_, i) => sh.widths[i] || 2.6);
  let html = `<table style="width:${w.reduce((a, b) => a + b, 0).toFixed(1)}cm"><colgroup>` +
    w.map((x) => `<col style="width:${x}cm">`).join("") + "</colgroup>";
  if (hasHead) {
    html += "<thead><tr>" + sh.rows[0].cells.map((c, i) =>
      `<th data-col="${i}" class="${tri && tri.col === i ? (tri.sens > 0 ? "tri-asc" : "tri-desc") : ""}" title="${escH(t("rapport.trier"))}">${escH(unwrap(c)[0])}</th>`).join("") + "</tr></thead>";
  }
  html += "<tbody>" + corps.map((r) => "<tr>" + r.cells.map((c) => cellHtml(c, r.color, r.bold, sh.wrap)).join("") +
    "<td></td>".repeat(Math.max(0, ncols - r.cells.length)) + "</tr>").join("") + "</tbody></table>";
  box.innerHTML = html;
  for (const th of box.querySelectorAll("th")) th.addEventListener("click", () => {
    const col = +th.dataset.col;
    tri = !tri || tri.col !== col ? { col, sens: 1 } : tri.sens === 1 ? { col, sens: -1 } : null;
    afficherFeuille();
  });
}
$("#filtre").addEventListener("input", () => afficherFeuille());

$("#b-excel").addEventListener("click", () => {
  if (!rapport) return;
  telecharger(toXlsx(rapport.sheets, lang), `${t("rapport.fichier")}_${aujourdhui()}.xlsx`);
});
$("#b-imprimer").addEventListener("click", () => window.print());

function telecharger(blob, nom) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nom;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// ------------------------------------------------------------------ réglages
let brouillon = null, pageReglages = "general";
const PAGES = ["general", "epiceries", "categories", "listes", "types", "exclusions", "costco"];

function ouvrirReglages(garder = false) {
  if (!garder || !brouillon) { brouillon = structuredClone(conf); $("#reglages-msg").textContent = ""; }
  const o = $("#onglets-reglages");
  o.innerHTML = PAGES.map((k) => `<button type="button" data-p="${k}" class="${k === pageReglages ? "actif" : ""}">${escH(t("reg.p." + k))}</button>`).join("");
  for (const b of o.querySelectorAll("button")) b.addEventListener("click", () => {
    pageReglages = b.dataset.p;
    for (const x of o.querySelectorAll("button")) x.classList.toggle("actif", x === b);
    dessinerPage();
  });
  dessinerPage();
}
const modifie = () => { $("#reglages-msg").textContent = t("reg.nonEnregistre"); };

function champ(label, input, aide = "") {
  const d = document.createElement("div");
  d.className = "champ";
  const l = document.createElement("label");
  l.textContent = label;
  d.append(l, input);
  if (aide) { const p = document.createElement("div"); p.className = "aide"; p.style.gridColumn = "2"; p.textContent = aide; d.append(p); }
  return d;
}
function entree(obj, key, type = "text", attrs = {}) {
  const i = document.createElement(type === "textarea" ? "textarea" : "input");
  if (type === "checkbox") { i.type = "checkbox"; i.checked = obj[key] !== false; i.addEventListener("change", () => { obj[key] = i.checked; modifie(); }); }
  else {
    if (type !== "textarea") i.type = type;
    i.value = obj[key] ?? "";
    i.addEventListener("input", () => { obj[key] = type === "number" ? (i.value === "" ? null : +i.value) : i.value; modifie(); });
  }
  Object.assign(i, attrs);
  return i;
}
function paragraphe(txt) { const p = document.createElement("p"); p.className = "aide"; p.textContent = txt; return p; }

/** Tableau éditable d'objets. cols : [clé, titre, type, attributs] */
function tableau(rows, cols, { ajouter = true, retirer = true, nouveau = () => ({}) } = {}) {
  const wrap = document.createElement("div");
  const tab = document.createElement("table");
  tab.innerHTML = "<thead><tr>" + cols.map(([, h]) => `<th>${escH(h)}</th>`).join("") + (retirer ? "<th></th>" : "") + "</tr></thead>";
  const tb = document.createElement("tbody");
  rows.forEach((r, idx) => {
    const tr = document.createElement("tr");
    for (const [k, , type, attrs] of cols) {
      const td = document.createElement("td");
      if (type === "lecture") td.textContent = r[k] === undefined || r[k] === null ? "" : typeof r[k] === "number" ? fmtNombre(r[k], 1) : String(r[k]);
      else td.append(entree(r, k, type || "text", attrs || {}));
      tr.append(td);
    }
    if (retirer) {
      const td = document.createElement("td");
      const b = document.createElement("button");
      b.type = "button"; b.textContent = "✕"; b.title = t("reg.retirerLigne");
      b.addEventListener("click", () => { rows.splice(idx, 1); modifie(); dessinerPage(); });
      td.append(b); tr.append(td);
    }
    tb.append(tr);
  });
  tab.append(tb);
  wrap.append(tab);
  if (ajouter) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = t("reg.ajouterLigne");
    b.addEventListener("click", () => { rows.push(nouveau()); modifie(); dessinerPage(); });
    const p = document.createElement("p"); p.append(b); wrap.append(p);
  }
  return wrap;
}

function zoneTexte(lignes, versTexte, depuisTexte, aide) {
  const box = document.createElement("div");
  box.append(paragraphe(aide));
  const ta = document.createElement("textarea");
  ta.className = "grand";
  ta.value = lignes.map(versTexte).join("\n");
  ta.addEventListener("input", () => { depuisTexte(ta.value.split("\n").map((l) => l.trim()).filter(Boolean)); modifie(); });
  box.append(ta);
  return box;
}

function dessinerPage() {
  const p = $("#page-reglages");
  p.innerHTML = "";
  const b = brouillon;
  if (pageReglages === "general") {
    p.append(champ(t("reg.postal"), entree(b, "postal", "text", { maxLength: 7 }), t("reg.postalAide")));
    const sel = document.createElement("select");
    sel.innerHTML = `<option value="semaine">${escH(t("reg.semaine"))}</option><option value="mois">${escH(t("reg.mois"))}</option>`;
    sel.value = b.period; sel.addEventListener("change", () => { b.period = sel.value; modifie(); });
    p.append(champ(t("reg.periode"), sel));
    p.append(champ(t("reg.majOuverture"), entree(b, "autoUpdate", "checkbox"), t("reg.majOuvertureAide")));
    p.append(champ(t("reg.autoAdd"), entree(b, "autoAdd", "checkbox"), t("reg.autoAddAide")));
    p.append(champ(t("reg.domicile"), entree(b, "home", "text", { placeholder: t("reg.domicilePh") }), t("reg.domicileAide")));
    const lc = document.createElement("select");
    lc.innerHTML = '<option value="fr-ca">Français</option><option value="en-ca">English</option>';
    lc.value = b.locale || "fr-ca"; lc.addEventListener("change", () => { b.locale = lc.value; modifie(); });
    p.append(champ(t("reg.langueCirc"), lc, t("reg.langueCircAide")));
  } else if (pageReglages === "epiceries") {
    p.append(paragraphe(t("reg.epiceriesAide")));
    p.append(tableau(b.stores, [["active", t("reg.c.actif"), "checkbox"], ["name", t("reg.c.nom")], ["distance", t("reg.c.distance"), "lecture"],
      ["address", t("reg.c.adresse"), "text", { placeholder: t("reg.optionnel") }], ["map", t("reg.c.carte"), "text", { placeholder: t("reg.optionnel") }],
      ["site", t("reg.c.site")], ["note", t("reg.c.note")]], { nouveau: () => ({ name: "", active: true }) }));
  } else if (pageReglages === "categories") {
    p.append(paragraphe(t("reg.categoriesAide")));
    b.categories.forEach((c, i) => {
      const box = document.createElement("div");
      box.className = "cat";
      box.append(champ(t("reg.cat.nom"), entree(c, "name")), champ(t("reg.cat.active"), entree(c, "active", "checkbox")),
        champ(t("reg.cat.mots"), entree(c, "keywords", "textarea")),
        champ(t("reg.cat.doit"), entree(c, "must", "textarea")),
        champ(t("reg.cat.exclure"), entree(c, "exclude", "textarea")),
        champ(t("reg.cat.pref"), entree(c, "prefer", "textarea")));
      const del = document.createElement("button");
      del.type = "button"; del.textContent = t("reg.cat.supprimer"); del.className = "danger";
      del.addEventListener("click", async () => { if (await demander(t("reg.cat.supprimerQ", { n: c.name }), { oui: t("reg.supprimer") })) { b.categories.splice(i, 1); modifie(); dessinerPage(); } });
      box.append(del);
      p.append(box);
    });
    const add = document.createElement("button");
    add.type = "button"; add.textContent = t("reg.cat.ajouter");
    add.addEventListener("click", () => { b.categories.push({ name: t("reg.cat.nouvelle"), keywords: "", must: "", exclude: "", prefer: "", active: true }); modifie(); dessinerPage(); });
    p.append(add);
  } else if (pageReglages === "listes") {
    p.append(paragraphe(t("reg.listesAide")));
    b.lists.forEach((l) => {
      const box = document.createElement("div");
      box.className = "cat";
      box.append(champ(t("reg.liste.nom"), entree(l, "name")), champ(t("reg.liste.mots"), entree(l, "words", "textarea", { rows: 6 })));
      p.append(box);
    });
    const add = document.createElement("button");
    add.type = "button"; add.textContent = t("reg.liste.ajouter");
    add.addEventListener("click", () => { b.lists.push({ name: t("reg.liste.nouvelle"), words: "" }); modifie(); dessinerPage(); });
    p.append(add);
  } else if (pageReglages === "types") {
    p.append(zoneTexte(b.types, (ty) => `${ty.label} : ${ty.keywords}`,
      (ls) => { b.types = ls.map((l) => { const i = l.indexOf(":"); return i < 0 ? { label: l, keywords: l } : { label: l.slice(0, i).trim(), keywords: l.slice(i + 1).trim() }; }); },
      t("reg.typesAide")));
  } else if (pageReglages === "exclusions") {
    p.append(zoneTexte(b.exclusions, (e) => (e.reason ? `${e.word} ; ${e.reason}` : e.word),
      (ls) => { b.exclusions = ls.map((l) => { const [w, ...r] = l.split(";"); return { word: w.trim(), reason: r.join(";").trim() }; }); },
      t("reg.exclusionsAide")));
  } else if (pageReglages === "costco") {
    p.append(paragraphe(t("reg.costcoAide")));
    p.append(tableau(b.costco, [["product", t("reg.co.produit")], ["brand", t("reg.co.marque")], ["qty", t("reg.co.qte"), "number", { step: "any", style: "width:5em" }],
      ["unit", t("reg.co.unite"), "text", { style: "width:4em" }], ["price", t("reg.co.prix"), "number", { step: "0.01", style: "width:6em" }],
      ["date", t("reg.co.date"), "date"], ["keywords", t("reg.co.mots")], ["must", t("reg.co.doit")], ["exclude", t("reg.co.exclure")], ["note", t("reg.co.note")]],
    { nouveau: () => ({ product: "", unit: "kg", date: aujourdhui() }) }));
  }
}

$("#b-enregistrer").addEventListener("click", async () => {
  const b = brouillon;
  b.postal = cleanPostal(b.postal);
  if (!POSTAL_RE.test(b.postal)) { $("#reglages-msg").textContent = t("postal.invalide"); return; }
  b.stores = b.stores.filter((s) => s.name && s.name.trim());
  b.costco = b.costco.filter((c) => c.product && c.product.trim());
  try { compileConfig(b); } catch (e) { $("#reglages-msg").textContent = e.message; return; }
  conf = structuredClone(b);
  await kvSet("config", conf);
  await produireRapport();
  $("#reglages-msg").textContent = t("reg.enregistre");
});

// ------------------------------------------------------------------ sauvegarde
$("#b-sauver").addEventListener("click", async () => {
  const data = await exporter();
  telecharger(new Blob([JSON.stringify(data)], { type: "application/json" }), `circulaires-sauvegarde-${aujourdhui()}.json`);
});
$("#i-restaurer").addEventListener("change", async (ev) => {
  const f = ev.target.files[0];
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!data || data.format !== "circulaires-sauvegarde") throw new Error(t("sauve.pasSauvegarde"));
    const n = (data.obs || []).length;
    if (!(await demander(t("sauve.remplacerQ", { n }), { oui: t("sauve.remplacer") }))) return;
    await restaurer(data);
    await demarrer();
    informer(t("sauve.ok", { n }));
  } catch (e) { informer(t("sauve.impossible", { m: e.message })); }
  ev.target.value = "";
});
$("#b-effacer").addEventListener("click", async () => {
  if (!(await demander(t("sauve.effacerQ"), { oui: t("aide.effacer") }))) return;
  await toutEffacer();
  location.reload();
});

// ------------------------------------------------------------------ langue
$("#langue").value = lang;
$("#langue").addEventListener("change", (e) => changerLangue(e.target.value));
quandLangueChange(async () => {
  $("#langue").value = lang;
  if (accueilMsg) $("#accueil-msg").textContent = t(...accueilMsg);
  if (trouvees.length) dessinerListeAccueil();
  if (!$("#vue-reglages").hidden) ouvrirReglages(true);
  if (conf) await produireRapport();
  else if (!enCours) etat("");
});
appliquer();

// ------------------------------------------------------------------ démarrage
async function demarrer() {
  conf = await kvGet("config");
  if (!conf) { etat(""); montrer("accueil"); return; }
  conf.mapNames ||= structuredClone(DEFAUTS.mapNames);
  await produireRapport();
  montrer("rapport");
  const d = await kvGet("dernier");
  if (conf.autoUpdate !== false && (!d || d.date !== aujourdhui())) mettreAJour();
}
demarrer();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => { /* hors ligne indisponible : la page marche quand même */ });
