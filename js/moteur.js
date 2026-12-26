// Moteur de classement — traduction fidèle de circulaires.py (texte, règles, prix, types de produits).

import { t as tr } from "./i18n.js";

export const LB_KG = 0.45359237;

/** Minuscules, sans accents, ponctuation → espaces ; « 0 % » → « 0% ». Entouré d'espaces. */
export function norm(s) {
  s = String(s ?? "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/\u2011/g, "-");
  s = s.normalize("NFKD").replace(/\p{M}/gu, "");
  s = s.replace(/(\d)\s+%/g, "$1%");
  s = s.replace(/[^a-z0-9%.,]+/g, " ");
  return " " + s.trim() + " ";
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\\/-]/g, "\\$&");

/** Expression qui trouve le mot-clé, au singulier ou au pluriel, masculin ou féminin. */
export function kwPattern(kw) {
  const words = norm(kw).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const parts = words.map((w) => {
    if (/[a-z]$/.test(w)) {
      const stem = w.length > 3 && /[sx]$/.test(w) ? w.slice(0, -1) : w;
      return escapeRe(stem) + "(?:e)?(?:s|x)?";
    }
    return escapeRe(w);
  });
  return new RegExp("(?<![a-z0-9])" + parts.join("\\s+") + "(?![a-z0-9])");
}

export function splitList(v) {
  if (v === null || v === undefined) return [];
  return String(v).split(/[,;\n]/).map((p) => p.trim()).filter(Boolean);
}

export const anyMatch = (pats, text) => pats.some((p) => p.test(text));
const pats = (words) => words.map(kwPattern).filter(Boolean);

/** Mots-clés (au moins un) + doit aussi contenir (au moins un) − exclusions. */
export class Rule {
  constructor(name, keywords, must = [], exclude = [], prefer = []) {
    this.name = name;
    this.kws = pats(keywords);
    this.must = pats(must);
    this.excl = pats(exclude);
    this.pref = pats(prefer);
  }
  candidate(t) { return anyMatch(this.kws, t); }
  matches(t) {
    return anyMatch(this.kws, t) && (!this.must.length || anyMatch(this.must, t)) && !anyMatch(this.excl, t);
  }
  preferred(t) { return this.pref.length > 0 && anyMatch(this.pref, t); }
}

export function toFloat(v) {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return v;
  const m = String(v).match(/\d+(?:[.,]\d+)?/);
  return m ? parseFloat(m[0].replace(",", ".")) : null;
}

// ------------------------------------------------------------------ prix

const SIZE_UNITS = { kg: 1000, g: 1, lb: 453.59237, l: 1000, ml: 1 };
const NUM = "(\\d+(?:[.,]\\d+)?)";
const f = (s) => parseFloat(s.replace(",", "."));

/** Grammes (ou ml) trouvés dans le texte → [quantité, approximatif]. */
export function parseSize(text) {
  let t = String(text).toLowerCase().replace(/\u00a0/g, " ");
  const unit = "(kg|g|lb|l|ml)(?![a-z])";
  const found = []; // [position, grammes, approximatif]
  const take = (pattern, fn) => {
    const re = new RegExp(pattern, "g");
    for (const m of t.matchAll(re)) found.push([m.index, ...fn(m)]);
    t = t.replace(re, (m0) => " ".repeat(m0.length));
  };
  take("(?<![\\d.,/])(\\d+)\\s*[x×]\\s*" + NUM + "\\s*" + unit,
    (m) => [parseInt(m[1], 10) * f(m[2]) * SIZE_UNITS[m[3]], false]);
  take("(?<![\\d.,/])" + NUM + "\\s*(?:-|à|/|a|ou)\\s*" + NUM + "\\s*" + unit, (m) => {
    const a = f(m[1]), b = f(m[2]), u = m[3];
    if (m[0].includes("/") && a <= 24 && b >= 50) return [a * b * SIZE_UNITS[u], false]; // « 4/100 g »
    return [a * SIZE_UNITS[u], true]; // plusieurs formats : on prend le 1er
  });
  take("(?<![\\d.,/])" + NUM + "\\s*" + unit, (m) => [f(m[1]) * SIZE_UNITS[m[2]], false]);
  if (!found.length) return [null, false];
  let pool = found.filter((x) => x[1] >= 20);
  if (!pool.length) pool = found;
  pool.sort((x, y) => x[0] - y[0] || x[1] - y[1] || (x[2] - y[2]));
  const g = pool[0][1];
  return [g, pool[0][2] || pool.some((x) => Math.abs(x[1] - g) > 0.05 * g)];
}

/** Prix de vente, unité de vente, prix au kg (ou L), approximatif. */
export function parsePrice(d) {
  const price = toFloat(d.current_price);
  const pre = String(d.pre_price_text || "").trim();
  const pt = norm(d.price_text || "").trim();
  const desc = d.description || "";
  const name = d.name || "";
  let n = 1;
  const m = pre.toLowerCase().match(/^\s*(\d+)\s*(?:\/|pour|for)/);
  if (m && parseInt(m[1], 10) > 1) n = parseInt(m[1], 10);
  const unitPrice = price !== null ? price / n : null;
  let saleUnit = /^(?:la )?(?:lb|livre)$/.test(pt) ? "/lb"
    : /^(?:le )?kg$/.test(pt) ? "/kg"
    : /^(?:les )?100 ?g$/.test(pt) ? "/100 g"
    : /^(?:ch|chacun|ea|each|l unite)$/.test(pt) ? "ch." : "";
  if (n > 1) saleUnit = `${n} pour` + (saleUnit ? " " + saleUnit : "");
  let priceKg = null, approx = false;
  if (unitPrice !== null) {
    if (saleUnit.endsWith("/lb")) priceKg = unitPrice / LB_KG;
    else if (saleUnit.endsWith("/kg")) priceKg = unitPrice;
    else if (saleUnit.endsWith("/100 g")) priceKg = unitPrice * 10;
    else {
      const mk = desc.toLowerCase().match(new RegExp(NUM + "\\s*\\$?\\s*/\\s*kg"));
      let grams;
      [grams, approx] = parseSize(name + " " + desc + " " + (d.price_text || ""));
      if (mk && !saleUnit) priceKg = null; // prix au kg affiché mais vendu à l'unité : ambigu
      if (grams) priceKg = unitPrice / (grams / 1000);
    }
  }
  return [price, saleUnit, priceKg, approx];
}

export function productKey(name) {
  let s = norm(String(name).split("|")[0]);
  s = s.replace(/\d+(?:[.,]\d+)?\s*(?:x\s*\d+(?:[.,]\d+)?\s*)?(?:kg|g|lb|l|ml|un)(?![a-z])/g, " ");
  s = s.replace(/\b(certaines varietes|choix varie|format club|sac de)\b/g, " ");
  s = s.replace(/[^a-z0-9% ]/g, " ");
  return s.split(/\s+/).filter(Boolean).join(" ");
}

export const isoDate = (s) => String(s || "").slice(0, 10);

// ------------------------------------------------------- types de produits

export const CANNED = /\d\s*ml(?![a-z])|(?<![a-z])(?:conserves?|coulis|passata|canned|entieres pelees|en des|broyees|en creme)(?![a-z])/;

/** Type de produit : le mot-clé qui apparaît le plus tôt dans le texte (le plus long en cas d'égalité). */
export function productType(types, ...texts) {
  for (const text of texts) {
    const t = norm(text);
    let best = null;
    for (const [label, ps] of types) {
      for (const p of ps) {
        const m = p.exec(t);
        if (!m) continue;
        const key = [m.index, -m[0].length];
        if (!best || key[0] < best[0][0] || (key[0] === best[0][0] && key[1] < best[0][1])) best = [key, label];
      }
    }
    if (best) return best[1];
  }
  return "Autre";
}

// -------------------------------------------------------- configuration

export function truthy(v, dflt = true) {
  if (v === null || v === undefined || v === "") return dflt;
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  return ["oui", "o", "yes", "y", "x", "1", "vrai", "true", "actif"].includes(norm(v).trim());
}

/** Configuration (objet JSON enregistré) → règles compilées. */
export function compileConfig(conf) {
  const c = { raw: conf };
  c.postal = String(conf.postal || "").replace(/\s/g, "").toUpperCase();
  c.period = conf.period === "mois" ? "mois" : "semaine";
  c.locale = conf.locale || "fr-ca";
  c.autoAdd = conf.autoAdd !== false;
  c.home = conf.home || "";
  c.allStores = (conf.stores || []).filter((s) => s.name && s.name.trim()).map((s) => compileStore(s, conf.mapNames));
  c.stores = c.allStores.filter((s) => s.active);
  c.globalExcl = pats((conf.exclusions || []).map((e) => e.word).filter(Boolean));
  const catRows = (conf.categories || []).filter((r) => r.name && r.active !== false);
  const byName = {};
  for (const r of catRows) byName[norm(r.name).trim()] = splitList(r.keywords);
  for (const l of conf.lists || []) if (l.name) byName[norm(l.name).trim()] = splitList(l.words);
  const expand = (lst) => lst.flatMap((w) => {
    if (!w.startsWith("@")) return [w];
    const k = norm(w.slice(1)).trim();
    if (!(k in byName)) throw new Error(tr("moteur.listeInconnue", { w }));
    return byName[k];
  });
  c.categories = catRows.map((r) => new Rule(r.name.trim(), expand(splitList(r.keywords)), expand(splitList(r.must)),
    expand(splitList(r.exclude)), expand(splitList(r.prefer))));
  c.costco = (conf.costco || []).filter((r) => r.product).map(compileCostco);
  c.types = (conf.types || []).filter((t) => t.label).map((t) => [t.label.trim(), pats(splitList(t.keywords))]);
  return c;
}

export function compileStore(s, mapNames = {}) {
  const name = s.name.trim();
  const map = s.map || (mapNames || {})[name];
  return {
    name, site: s.site || "", active: s.active !== false, address: (s.address || "").trim() || null,
    pat: kwPattern(name), mapPats: pats(splitList(map).length ? splitList(map) : [name]),
  };
}

export function compileCostco(r) {
  const c = { ...r };
  c.qty = toFloat(r.qty);
  c.price = toFloat(r.price);
  c.rule = new Rule("costco:" + r.product, splitList(r.keywords), splitList(r.must), splitList(r.exclude));
  const u = norm(r.unit || "").trim();
  const factor = { kg: 1, g: 0.001, lb: LB_KG, l: 1, ml: 0.001 }[u];
  c.priceKg = null;
  if (factor && c.qty && c.price) c.priceKg = c.price / (c.qty * factor);
  if (["un", "unite", "unites", "ch", ""].includes(u) && c.qty && c.price) c.priceKg = c.price / c.qty;
  c.formatText = (c.qty ? String(+c.qty.toFixed(6)) : "?") + " " + (r.unit || "");
  return c;
}
