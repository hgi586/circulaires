// Collecte des circulaires (données Flipp) — traduction de collect() de circulaires.py.
import { norm, anyMatch, productKey, parsePrice, toFloat, isoDate, compileStore } from "./moteur.js";
import { t } from "./i18n.js";
import { detailGet, detailPut, obsGet, obsPutMany, obsByFlyer, kvGet, kvSet } from "./base.js";

const API = "https://backflipp.wishabi.com/flipp";
const DELAI = 350; // ms entre deux requêtes : on reste poli avec Flipp
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

export class Flipp {
  constructor(locale, signal) { this.locale = locale; this.calls = 0; this.signal = signal; }
  async get(path, params = {}) {
    const q = new URLSearchParams({ locale: this.locale, ...params });
    const url = `${API}/${path}?${q}`;
    let last;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (this.signal?.aborted) throw new DOMException("Annulé", "AbortError");
      try {
        await dormir(DELAI);
        this.calls++;
        const r = await fetch(url, { headers: { Accept: "application/json" }, signal: this.signal });
        if (!r.ok) throw new Error("HTTP " + r.status);
        return await r.json();
      } catch (e) {
        if (e.name === "AbortError") throw e;
        last = e;
        await dormir(3000 * (attempt + 1));
      }
    }
    throw new Error(t("collecte.echec", { p: path, m: last }));
  }
  async item(id) {
    const rec = await detailGet(id);
    if (rec) return rec.json;
    const d = (await this.get(`items/${id}`)).item || {};
    await detailPut({ id, json: d, fetched: new Date().toISOString() });
    return d;
  }
}

/** Épiceries (« Groceries ») ayant une circulaire pour ce code postal. */
export async function epiceriesDuSecteur(postal, locale = "fr-ca", signal) {
  const flipp = new Flipp(locale, signal);
  const flyers = (await flipp.get("flyers", { postal_code: postal })).flyers || [];
  return [...new Set(flyers.filter((f) => (f.categories || []).includes("Groceries")).map((f) => f.merchant || ""))]
    .filter((m) => m.trim()).sort((a, b) => a.localeCompare(b, "fr"));
}

/**
 * Collecte : interroge Flipp, classe les articles, enregistre les observations.
 * progress(texte, fraction) est appelé au fil du travail. Retourne {nearby, added, warnings, nItems, calls}.
 */
export async function collect(cfg, today, progress = () => {}, signal) {
  const warnings = [], added = [];
  const flipp = new Flipp(cfg.locale, signal);
  progress(t("collecte.recherche"), 0);
  const flyers = (await flipp.get("flyers", { postal_code: cfg.postal })).flyers || [];
  const nearby = [...new Set(flyers.filter((f) => (f.categories || []).includes("Groceries"))
    .map((f) => f.merchant || ""))].sort((a, b) => a.localeCompare(b, "fr"));
  if (cfg.autoAdd) {
    for (const merchant of nearby) {
      const m = norm(merchant);
      if (merchant.trim() && !cfg.allStores.some((st) => st.pat && st.pat.test(m))) {
        const st = compileStore({ name: merchant.trim(), active: true }, cfg.raw.mapNames);
        cfg.allStores.push(st);
        cfg.stores.push(st);
        added.push(st.name);
      }
    }
  }
  const found = Object.fromEntries(cfg.stores.map((s) => [s.name, 0]));
  const chosen = [];
  for (const f of flyers) {
    const merchant = f.merchant || "";
    const store = cfg.stores.find((s) => s.pat && s.pat.test(norm(merchant)));
    if (!store || !(f.categories || []).includes("Groceries")) continue;
    if (isoDate(f.valid_to) < today) continue;
    chosen.push([store, f]);
    found[store.name]++;
  }
  for (const s of cfg.stores) {
    if (!found[s.name]) warnings.push(t("collecte.aucune", { s: s.name, p: cfg.postal }));
  }

  const rules = [...cfg.categories, ...cfg.costco.map((c) => c.rule)];
  const now = today;
  const seen = new Set();
  let nItems = 0;
  for (let k = 0; k < chosen.length; k++) {
    const [store, f] = chosen[k];
    progress(`${store.name} — ${f.name || t("collecte.circulaire")} (${k + 1}/${chosen.length})`, (k + 0.05) / chosen.length);
    let items;
    try {
      items = (await flipp.get(`flyers/${f.id}`)).items || [];
    } catch (e) {
      if (e.name === "AbortError") throw e;
      warnings.push(t("collecte.circIllisible", { s: store.name, id: f.id, m: e.message }));
      continue;
    }
    const kept = new Set(), batch = [];
    for (let j = 0; j < items.length; j++) {
      const it = items[j];
      const name = String(it.name || "").trim();
      if (!name) continue;
      const nn = norm(name);
      if (anyMatch(cfg.globalExcl, nn) || !rules.some((r) => r.candidate(nn))) continue;
      const dedup = `${store.name}\u0000${productKey(name)}\u0000${it.price}`;
      if (seen.has(dedup)) continue;
      seen.add(dedup);
      let d;
      try {
        d = { ...(await flipp.item(it.id)) };
      } catch (e) {
        if (e.name === "AbortError") throw e;
        warnings.push(t("collecte.artIllisible", { s: store.name, n: name, m: e.message }));
        continue;
      }
      progress(null, (k + 0.05 + 0.95 * (j + 1) / items.length) / chosen.length);
      if (d.name === undefined || d.name === null) d.name = name;
      const desc = d.description || "";
      const full = norm(name + " " + desc + " " + (d.sale_story || ""));
      if (anyMatch(cfg.globalExcl, full)) continue;
      const tags = cfg.categories.filter((r) => r.matches(full)).map((r) => [r.name, r.preferred(full)]);
      for (const c of cfg.costco) if (c.rule.matches(full)) tags.push([c.rule.name, false]);
      if (!tags.length) continue;
      const [price, saleUnit, priceKg, approx] = parsePrice(d);
      if (price === null && !(d.sale_story || d.pre_price_text)) continue; // en-tête de section
      const orig = toFloat(d.original_price);
      let disc = toFloat(d.percent_off);
      if (!disc && orig && price && orig > price) disc = (orig - price) / orig * 100;
      const offer = [...new Set([d.pre_price_text, d.sale_story, d.disclaimer_text].filter(Boolean))].join(" · ");
      const vf = isoDate(d.valid_from || it.valid_from || f.valid_from);
      const vt = isoDate(d.valid_to || it.valid_to || f.valid_to);
      const old = await obsGet(it.id);
      const upd = { last_seen: now, price, sale_unit: saleUnit, price_kg: priceKg, kg_approx: approx ? 1 : 0,
        offer, store: store.name, tags };
      batch.push(old ? { ...old, ...upd } : {
        item_id: it.id, flyer_id: f.id, merchant: f.merchant, name, description: desc, product_key: productKey(name),
        original_price: orig, discount: disc, valid_from: vf, valid_to: vt, url: d.ttm_url || store.site,
        first_seen: now, ...upd,
      });
      kept.add(it.id);
      nItems++;
    }
    // Articles de cette circulaire qui ne sont plus retenus (réglages modifiés) : retirer leurs catégories
    for (const o of await obsByFlyer(f.id)) if (!kept.has(o.item_id) && o.tags?.length) batch.push({ ...o, tags: [] });
    await obsPutMany(batch);
  }
  return { nearby, added, warnings, nItems, calls: flipp.calls };
}

/** Prix Costco notés à la main : historique (produit, date, prix) sans doublon. */
export async function recordCostco(cfg, today) {
  const hist = (await kvGet("costcoHist")) || [];
  const have = new Set(hist.map((h) => `${h.product}\u0000${h.date}\u0000${h.price}`));
  for (const c of cfg.costco) {
    if (c.price === null) continue;
    const date = c.date || today;
    const k = `${c.product}\u0000${date}\u0000${c.price}`;
    if (have.has(k)) continue;
    have.add(k);
    hist.push({ product: c.product, date, price: c.price, qty: c.qty, unit: c.unit, price_kg: c.priceKg });
  }
  await kvSet("costcoHist", hist);
}
