// Construction du rapport (traduction de build_report de circulaires.py).
// Un rapport = liste de feuilles : {name, widths (cm), freeze, autofilter, wrap, rows: [{cells, color, bold}]}.
// Valeurs de cellule : texte, nombre, null, ou {t:"money"|"pct"|"date"|"link", ...}, éventuellement
// enveloppées dans {cell: valeur, bold, color, wrap} pour une mise en forme propre à la case.
import { norm, productType, CANNED } from "./moteur.js";

export const M = (v) => (v === null || v === undefined ? null : { t: "money", v });
export const P = (v) => (v === null || v === undefined ? null : { t: "pct", v });
export const D = (iso) => (iso ? { t: "date", v: String(iso).slice(0, 10) } : null);
export const L = (text, url) => ({ t: "link", text, url });
export const C = (cell, o = {}) => ({ cell, ...o });

class Sheet {
  constructor(name, { widths = [], freeze = 0, autofilter = false, wrap = true } = {}) {
    Object.assign(this, { name: name.slice(0, 31), widths, freeze, autofilter, wrap, rows: [] });
  }
  add(cells, color = null, bold = false) { this.rows.push({ cells, color, bold }); }
  header(cells) { this.rows.push({ cells, color: "entete", bold: true }); }
}

// Textes du rapport, par langue. Le rapport français doit rester identique à celui du programme Linux.
const RT = {
  fr: {
    ouvrir: "ouvrir", autre: "Autre", conserve: " (conserve)", resume: "Résumé",
    periodeMois: "30 derniers jours (circulaires valides depuis le {s})",
    periodeSemaine: "Semaine en cours (circulaires valides le {t} ou à venir)",
    head: ["Type", "Épicerie", "Distance (km)", "Produit", "Détails", "Prix", "Vente", "Prix régulier", "Rabais",
      "Prix au kg (ou L)", "Valide du", "au", "★", "Plus bas prix observé", "au kg (ou L)", "Observé le", "Chez",
      "Offre / note", "Lien"],
    kgApprox: "prix au kg approximatif (plusieurs formats)", voirOffre: "voir offre",
    aucunArticle: "Aucun article trouvé pour cette période.",
    comparaison: "Comparaison Costco",
    csHead: ["Produit Costco", "Prix Costco", "Format", "Costco au kg (ou L)", "Plus bas Costco noté", "le", "Épicerie",
      "Offre en circulaire", "Prix", "Vente", "Circulaire au kg (ou L)", "Écart", "Verdict"],
    aucuneOffre: "Aucune offre en circulaire pour cette période.", nonComparable: "Non comparable (prix au kg inconnu)",
    circMoins: "Circulaire moins chère de {n} %", costcoMoins: "Costco moins cher de {n} %", egal: "Prix égal",
    formatApprox: " (format approximatif)",
    historique: "Historique",
    hsHead: ["Catégorie", "Type", "Produit", "Plus bas prix", "Vente", "au kg (ou L)", "Chez", "Observé le", "Valide du", "au",
      "Nb d'observations", "Dernière observation"],
    costcoHist: "Costco historique", chHead: ["Produit", "Date", "Prix", "Quantité", "Unité", "au kg (ou L)"],
    titre: "Aubaines des circulaires", postal: "Code postal", periode: "Période", produitLe: "Rapport produit le",
    parEpicerie: "Nombre d'articles par épicerie", distance: "Distance (km)", total: "Total", nouvelle: " (nouvelle)",
    distances: "Distances à vol d'oiseau depuis le {h} jusqu'à la succursale la plus proche (carte OpenStreetMap); « ? » = introuvable sur la carte.",
    nouvelles: "Nouvelles épiceries trouvées dans les circulaires : {l} (ajoutées aux réglages)",
    plusBas: "Au plus bas prix jamais vu", epicerie: "Épicerie", prix: "Prix", auKg: "au kg (ou L)", produit: "Produit",
    aucunBas: "Aucun pour l'instant : l'historique se construit au fil des semaines.",
    meilleurs: "Meilleurs rabais", rabais: "Rabais", legende: "Légende",
    vert: "Vert", vertTxt: "Prix le plus bas jamais observé par le programme pour ce produit",
    jaune: "Jaune ★", jauneTxt: "Correspond aux mots préférés de la catégorie (ex. 0 %, nature)",
    kgTxt: "Calculé à partir du format indiqué; « approximatif » quand plusieurs formats sont offerts",
    avertissements: "Avertissements", disponibles: "Épiceries disponibles près de ce code postal",
  },
  en: {
    ouvrir: "open", autre: "Other", conserve: " (canned)", resume: "Summary",
    periodeMois: "Last 30 days (flyers valid since {s})",
    periodeSemaine: "Current week (flyers valid on {t} or later)",
    head: ["Type", "Store", "Distance (km)", "Product", "Details", "Price", "Sold", "Regular price", "Discount",
      "Price per kg (or L)", "Valid from", "to", "★", "Lowest price seen", "per kg (or L)", "Seen on", "At",
      "Offer / note", "Link"],
    kgApprox: "approximate price per kg (several sizes)", voirOffre: "see offer",
    aucunArticle: "No item found for this period.",
    comparaison: "Costco comparison",
    csHead: ["Costco product", "Costco price", "Size", "Costco per kg (or L)", "Lowest Costco noted", "on", "Store",
      "Flyer offer", "Price", "Sold", "Flyer per kg (or L)", "Difference", "Verdict"],
    aucuneOffre: "No flyer offer for this period.", nonComparable: "Not comparable (price per kg unknown)",
    circMoins: "Flyer cheaper by {n}%", costcoMoins: "Costco cheaper by {n}%", egal: "Same price",
    formatApprox: " (approximate size)",
    historique: "History",
    hsHead: ["Category", "Type", "Product", "Lowest price", "Sold", "per kg (or L)", "At", "Seen on", "Valid from", "to",
      "Times seen", "Last seen"],
    costcoHist: "Costco history", chHead: ["Product", "Date", "Price", "Quantity", "Unit", "per kg (or L)"],
    titre: "Flyer deals", postal: "Postal code", periode: "Period", produitLe: "Report made on",
    parEpicerie: "Number of items per store", distance: "Distance (km)", total: "Total", nouvelle: " (new)",
    distances: "Distances as the crow flies from the {h} to the nearest branch (OpenStreetMap); “?” = not found on the map.",
    nouvelles: "New stores found in the flyers: {l} (added to Settings)",
    plusBas: "At the lowest price ever seen", epicerie: "Store", prix: "Price", auKg: "per kg (or L)", produit: "Product",
    aucunBas: "None yet: the history builds up over the weeks.",
    meilleurs: "Best discounts", rabais: "Discount", legende: "Legend",
    vert: "Green", vertTxt: "Lowest price ever seen by the program for this product",
    jaune: "Yellow ★", jauneTxt: "Matches the category's preferred words (e.g. 0%, plain)",
    kgTxt: "Computed from the stated size; “approximate” when several sizes are offered",
    avertissements: "Warnings", disponibles: "Grocery stores available near this postal code",
  },
};
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
// unité de vente notée par le moteur (« ch. », « 2 pour /lb ») → anglais
const uniteEn = (u) => (u ? String(u).replace(/^(\d+) pour/, "$1 for").replace(/^ch\.$/, "ea.") : u);
export const fmtKm = (d) => (d ? Math.round(d[0] * 10) / 10 : null);
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const cmpTuple = (a, b) => { for (let i = 0; i < a.length; i++) { const c = cmp(a[i], b[i]); if (c) return c; } return 0; };
const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/**
 * cfg : configuration compilée; allObs : observations; extra : {today, warnings, nearby, added, distances,
 * homeDesc, costcoHist}. Retourne {sheets, total, nLow}.
 */
export function buildReport(cfg, allObs, extra) {
  const { today, warnings = [], nearby = [], added = [], distances = {}, homeDesc = "", costcoHist = [], lang = "fr" } = extra;
  const T = RT[lang] || RT.fr;
  const U = lang === "en" ? uniteEn : (u) => u;
  // « Autre » et « (conserve) » complètent les noms de types des réglages : même langue que ces réglages
  const TT = RT[String(cfg.locale || "fr-ca").startsWith("en") ? "en" : "fr"];
  const fmtSite = (url) => (url ? L(T.ouvrir, url.startsWith("http") ? url : "https://" + url) : null);
  const active = new Set(cfg.stores.map((s) => s.name));
  const obs = new Map(allObs.filter((o) => active.has(o.store)).map((o) => [o.item_id, o]));
  const tags = {};
  for (const o of obs.values()) for (const [tag, pref] of o.tags || []) (tags[tag] ||= []).push([o.item_id, !!pref]);

  const start = cfg.period === "mois" ? addDays(today, -30) : today;
  const inPeriod = new Set([...obs.values()].filter((o) => o.valid_to >= start).map((o) => o.item_id));
  const periodTxt = cfg.period === "mois" ? fill(T.periodeMois, { s: start }) : fill(T.periodeSemaine, { t: today });
  const storeOrder = Object.fromEntries(cfg.stores.map((s, i) => [s.name, i]));

  const lowest = (cat, key, wantKg) => {
    let same = (tags[cat] || []).map(([i]) => obs.get(i)).filter((o) => o.product_key === key);
    const f = wantKg ? "price_kg" : "price";
    same = same.filter((o) => o[f] !== null && o[f] !== undefined);
    let best = null;
    for (const o of same) if (!best || cmpTuple([o[f], o.first_seen, o.item_id], [best[f], best.first_seen, best.item_id]) < 0) best = o;
    return [best, same];
  };
  const ptype = (o) => {
    let t = productType(cfg.types, o.name, o.description || "");
    if (t === "Autre") return TT.autre;
    if (CANNED.test(norm(o.name + " " + (o.description || "")))) t += TT.conserve;
    return t;
  };
  const typeOrder = (t) => [t === TT.autre ? 1 : 0, norm(t)];
  const dist = (store) => { const d = distances[store]; return d ? fmtKm(d) : (store in distances ? "?" : null); };

  const sheets = [];
  const summary = new Sheet(T.resume, { widths: [7, 3.5, ...Array(Math.max(cfg.categories.length + 1, 5)).fill(2.6)], wrap: false });
  sheets.push(summary);

  const head = T.head;
  const widths = [3.2, 2.6, 1.8, 6.5, 6.5, 1.8, 1.6, 1.9, 1.4, 2.2, 2.2, 2.2, 0.8, 2.3, 2.0, 2.2, 2.6, 5, 1.6];
  const counts = {};
  const bestDeals = [], atLow = [];
  const nz = (v) => (v === null || v === undefined ? 1e9 : v);
  for (const cat of cfg.categories) {
    const sh = new Sheet(cat.name, { widths, freeze: 1, autofilter: true });
    sh.header(head);
    const rows = (tags[cat.name] || []).filter(([i]) => inPeriod.has(i)).map(([i, p]) => [obs.get(i), p, ptype(obs.get(i))]);
    rows.sort((a, b) => cmpTuple(
      [...typeOrder(a[2]), nz(a[0].price_kg), nz(a[0].price), storeOrder[a[0].store] ?? 99, a[0].item_id],
      [...typeOrder(b[2]), nz(b[0].price_kg), nz(b[0].price), storeOrder[b[0].store] ?? 99, b[0].item_id]));
    let band = false, prev = null;
    for (const [o, pref, typ] of rows) {
      const first = typ !== prev;
      if (first) { band = !band; prev = typ; }
      const ck = cat.name + "\u0000" + o.store;
      counts[ck] = (counts[ck] || 0) + 1;
      const wantKg = o.price_kg !== null && o.price_kg !== undefined;
      const [best, same] = lowest(cat.name, o.product_key, wantKg);
      const earlier = same.some((x) => x.first_seen < o.first_seen);
      const isLow = !!best && earlier && (
        (wantKg && o.price_kg <= best.price_kg + 1e-9) ||
        (!wantKg && o.price !== null && o.price <= best.price + 1e-9));
      const color = isLow ? "vert" : (pref ? "jaune" : null);
      const kg = wantKg ? M(o.price_kg) : null;
      let note = o.offer || "";
      if (o.kg_approx && kg) note = T.kgApprox + (note ? " · " + note : "");
      sh.add([C(typ, { bold: first, color: band ? "bande" : "bande2" }), o.store, dist(o.store), o.name, o.description,
        o.price !== null ? M(o.price) : T.voirOffre, U(o.sale_unit), o.original_price ? M(o.original_price) : null,
        o.discount ? P(o.discount) : null, kg, D(o.valid_from), D(o.valid_to), pref ? "★" : "",
        best && best.price !== null ? M(best.price) : null,
        best && best.price_kg !== null && best.price_kg !== undefined ? M(best.price_kg) : null,
        best ? D(best.first_seen) : null, best ? best.store : null, note, fmtSite(o.url)], color);
      if (o.discount) bestDeals.push([o.discount, cat.name, o]);
      if (isLow) atLow.push([cat.name, o]);
    }
    if (!rows.length) sh.add([T.aucunArticle]);
    sheets.push(sh);
  }

  // ---- Comparaison Costco
  const cs = new Sheet(T.comparaison, { freeze: 1, autofilter: true,
    widths: [5, 1.8, 2, 2.2, 2.4, 2.2, 2.6, 6.5, 1.8, 1.6, 2.2, 1.8, 5] });
  cs.header(T.csHead);
  const hist = {};
  for (const h of [...costcoHist].sort((a, b) => cmp(a.date, b.date))) (hist[h.product] ||= []).push(h);
  for (const c of cfg.costco) {
    let low = null;
    for (const h of hist[c.product] || []) if (!low || cmpTuple([h.price_kg || 1e9, h.date], [low.price_kg || 1e9, low.date]) < 0) low = h;
    let base = [C(c.product + (c.brand ? ` (${c.brand})` : ""), { bold: true }), c.price !== null ? M(c.price) : null,
      c.formatText, c.priceKg ? M(c.priceKg) : null, low ? M(low.price) : null, low ? D(low.date) : null];
    const matches = (tags[c.rule.name] || []).filter(([i]) => inPeriod.has(i)).map(([i]) => obs.get(i));
    matches.sort((a, b) => nz(a.price_kg) - nz(b.price_kg) || a.item_id - b.item_id);
    if (!matches.length) { cs.add([...base, "", T.aucuneOffre], "gris"); continue; }
    for (const o of matches) {
      let gap = null, verdict = T.nonComparable, color = null;
      if (o.price_kg !== null && o.price_kg !== undefined && c.priceKg) {
        const g = (o.price_kg - c.priceKg) / c.priceKg * 100;
        gap = P(g);
        if (g < 0) { verdict = fill(T.circMoins, { n: Math.round(-g) }); color = "vert"; }
        else verdict = g ? fill(T.costcoMoins, { n: Math.round(g / (1 + g / 100)) }) : T.egal;
        if (o.kg_approx) verdict += T.formatApprox;
      }
      cs.add([...base, o.store, o.name + (o.description ? "\n" + o.description : ""),
        o.price !== null ? M(o.price) : T.voirOffre, U(o.sale_unit), o.price_kg !== null ? M(o.price_kg) : null, gap, verdict], color);
      base = Array(6).fill("");
    }
  }
  sheets.push(cs);

  // ---- Historique des plus bas prix
  const hs = new Sheet(T.historique, { freeze: 1, autofilter: true, widths: [3.5, 3.2, 7, 2, 1.6, 2.2, 2.6, 2.2, 2.2, 2.2, 1.8, 2.4] });
  hs.header(T.hsHead);
  for (const cat of cfg.categories) {
    const keys = {};
    for (const [i] of tags[cat.name] || []) (keys[obs.get(i).product_key] ||= []).push(obs.get(i));
    const order = Object.keys(keys).sort((a, b) => cmpTuple([...typeOrder(ptype(keys[a][0])), a], [...typeOrder(ptype(keys[b][0])), b]));
    for (const key of order) {
      const group = keys[key];
      const withKg = group.filter((o) => o.price_kg !== null && o.price_kg !== undefined);
      const pool = withKg.length ? withKg : group.filter((o) => o.price !== null);
      if (!pool.length) continue;
      const f = withKg.length ? "price_kg" : "price";
      let best = null;
      for (const o of pool) if (!best || cmpTuple([o[f], o.first_seen, o.item_id], [best[f], best.first_seen, best.item_id]) < 0) best = o;
      hs.add([cat.name, ptype(best), best.name, best.price !== null ? M(best.price) : null, U(best.sale_unit),
        best.price_kg !== null && best.price_kg !== undefined ? M(best.price_kg) : null, best.store, D(best.first_seen),
        D(best.valid_from), D(best.valid_to), group.length, D(group.map((o) => o.last_seen).sort().at(-1))]);
    }
  }
  sheets.push(hs);

  const ch = new Sheet(T.costcoHist, { freeze: 1, widths: [6, 2.4, 2, 2, 1.6, 2.2] });
  ch.header(T.chHead);
  for (const [prod, hh] of Object.entries(hist))
    for (const h of hh) ch.add([prod, D(h.date), M(h.price), h.qty, h.unit, h.price_kg ? M(h.price_kg) : null]);
  sheets.push(ch);

  // ---- Résumé
  const S = summary;
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  S.add([C(T.titre, { bold: true, color: "titre" })]);
  S.add([T.postal, cfg.postal.slice(0, 3) + " " + cfg.postal.slice(3)]);
  S.add([T.periode, periodTxt]);
  S.add([T.produitLe, `${today} ${pad(now.getHours())}:${pad(now.getMinutes())}`]);
  S.add([]);
  S.add([C(T.parEpicerie, { wrap: true }), C(T.distance, { wrap: true }),
    ...cfg.categories.map((c) => C(c.name, { wrap: true })), C(T.total, { wrap: true })], "entete", true);
  for (const st of cfg.stores) {
    const vals = cfg.categories.map((c) => counts[c.name + "\u0000" + st.name] || 0);
    const sum = vals.reduce((a, b) => a + b, 0);
    S.add([st.name + (added.includes(st.name) ? T.nouvelle : ""), dist(st.name), ...vals, sum], sum ? null : "gris");
  }
  const tot = cfg.categories.map((c) => cfg.stores.reduce((a, st) => a + (counts[c.name + "\u0000" + st.name] || 0), 0));
  const total = tot.reduce((a, b) => a + b, 0);
  S.add([T.total, null, ...tot, total], null, true);
  if (homeDesc) S.add([fill(T.distances, { h: homeDesc })]);
  if (added.length) S.add([fill(T.nouvelles, { l: added.join(", ") })], "jaune");
  S.add([]);
  S.add([T.plusBas, T.epicerie, T.prix, T.auKg, T.produit], "entete", true);
  if (atLow.length) {
    for (const [catName, o] of atLow.slice(0, 25))
      S.add([catName, o.store, o.price !== null ? M(o.price) : null, o.price_kg !== null && o.price_kg !== undefined ? M(o.price_kg) : null,
        o.name.split("|")[0].trim()], "vert");
  } else S.add([T.aucunBas]);
  S.add([]);
  S.add([T.meilleurs, T.epicerie, T.prix, T.rabais, T.produit], "entete", true);
  for (const [disc, catName, o] of [...bestDeals].sort((a, b) => b[0] - a[0]).slice(0, 15))
    S.add([catName, o.store, o.price !== null ? M(o.price) : null, P(disc), o.name.split("|")[0].trim()]);
  S.add([]);
  S.add([T.legende], "entete", true);
  S.add([C(T.vert, { color: "vert" }), T.vertTxt]);
  S.add([C(T.jaune, { color: "jaune" }), T.jauneTxt]);
  S.add([T.auKg, T.kgTxt]);
  if (warnings.length) {
    S.add([]);
    S.add([T.avertissements], "rouge", true);
    for (const w of warnings) S.add([w]);
  }
  if (nearby.length) {
    S.add([]);
    S.add([T.disponibles], "entete", true);
    S.add([nearby.join(", ")]);
  }
  return { sheets, total, nLow: atLow.length };
}
