// Distances approximatives domicile → épicerie (traduction de lieux.py).
// Domicile : centre du secteur postal (3 premiers caractères), table GeoNames (CC BY 4.0) livrée avec le site :
// le code postal n'est jamais envoyé. Épiceries : OpenStreetMap (ODbL), via Overpass; adresses via Nominatim.
import { norm } from "./moteur.js";
import { kvGet, kvSet } from "./base.js";
import { t as tr } from "./i18n.js";

const OVERPASS = "https://overpass-api.de/api/interpreter";
export const RAYON_KM = 25;
const CACHE_JOURS = 30;
const SHOP_TYPES = "supermarket|convenience|greengrocer|wholesale|department_store|general|chemist|" +
  "health_food|food|variety_store|deli|farm|grocery|bakery";

let fsa = null;
async function fsaTable() {
  if (fsa) return fsa;
  const txt = await (await fetch(new URL("../data/secteurs_postaux_ca.tsv", import.meta.url))).text();
  fsa = {};
  for (const line of txt.split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    const [k, lat, lon, place] = line.split("\t");
    fsa[k] = [parseFloat(lat), parseFloat(lon), place || ""];
  }
  return fsa;
}

/** [lat, lon, description] — position saisie, sinon centre du secteur postal. */
export async function homePosition(postal, override) {
  if (override && String(override).trim()) {
    const nums = String(override).replace(/;/g, ",").split(",").filter((x) => x.trim()).map(Number);
    if (nums.length === 2 && nums.every(Number.isFinite) && Math.abs(nums[0]) <= 90 && Math.abs(nums[1]) <= 180)
      return [nums[0], nums[1], tr("lieux.saisie")];
    throw new Error(tr("lieux.illisible", { v: override }));
  }
  const k = String(postal).slice(0, 3).toUpperCase();
  const t = await fsaTable();
  if (!t[k]) throw new Error(tr("lieux.secteurInconnu", { k }));
  const [lat, lon, place] = t[k];
  return [lat, lon, tr("lieux.centre", { k, p: place })];
}

const joursEntre = (a, b) => (new Date(b) - new Date(a)) / 86400000;

export async function nearbyShops(lat, lon, today) {
  const key = `osm:${lat.toFixed(3)},${lon.toFixed(3)},${RAYON_KM}`;
  const c = await kvGet(key);
  if (c && joursEntre(c.fetched, today) < CACHE_JOURS) return c.shops;
  const q = `[out:json][timeout:90];nwr(around:${RAYON_KM * 1000},${lat.toFixed(4)},${lon.toFixed(4)})` +
    `[shop~"^(${SHOP_TYPES})$"];out center tags;`;
  const r = await fetch(OVERPASS, { method: "POST", body: new URLSearchParams({ data: q }) });
  if (!r.ok) throw new Error(tr("lieux.osm", { s: r.status }));
  const data = await r.json();
  const shops = [];
  for (const e of data.elements || []) {
    const t = e.tags || {};
    const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon;
    const names = [...new Set(["name", "brand", "operator", "name:fr", "name:en"].map((k) => t[k]).filter(Boolean))].join(" | ");
    if (la === undefined || lo === undefined || !names) continue;
    const addr = [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" ");
    shops.push({ names, lat: la, lon: lo, addr: [addr, t["addr:city"] || ""].filter(Boolean).join(", ") });
  }
  await kvSet(key, { fetched: today, shops });
  return shops;
}

export function km(lat1, lon1, lat2, lon2) {
  const rad = (x) => x * Math.PI / 180;
  const p1 = rad(lat1), p2 = rad(lat2), dp = p2 - p1, dl = rad(lon2 - lon1);
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Succursale la plus proche dont le nom correspond : [km, nom, adresse] ou null. */
export function nearest(patterns, shops, lat, lon) {
  let best = null;
  for (const s of shops) {
    const text = norm(s.names);
    if (patterns.some((p) => p.test(text))) {
      const d = km(lat, lon, s.lat, s.lon);
      if (!best || d < best[0]) best = [d, s.names.split(" | ")[0], s.addr];
    }
  }
  return best;
}

let dernierNominatim = 0;
/** Position d'une adresse de succursale (Nominatim), en cache. [lat, lon, libellé] ou null. */
export async function geocode(address) {
  const key = "geo:" + String(address).split(/\s+/).filter(Boolean).join(" ");
  const c = await kvGet(key);
  if (c !== undefined) return c;
  const attente = 1100 - (Date.now() - dernierNominatim); // 1 requête par seconde au plus
  if (attente > 0) await new Promise((r) => setTimeout(r, attente));
  dernierNominatim = Date.now();
  const url = "https://nominatim.openstreetmap.org/search?" +
    new URLSearchParams({ q: key.slice(4), countrycodes: "ca", format: "json", limit: "1" });
  const res = await (await fetch(url)).json();
  const out = res.length ? [parseFloat(res[0].lat), parseFloat(res[0].lon), res[0].display_name || ""] : null;
  if (out) await kvSet(key, out);
  return out;
}

/** {épicerie: [km, nom, adresse] | null} pour toutes les épiceries de la configuration. */
export async function computeDistances(cfg, today, warnings) {
  const out = {};
  let lat, lon, desc, shops;
  try {
    [lat, lon, desc] = await homePosition(cfg.postal, cfg.home);
    shops = await nearbyShops(lat, lon, today);
  } catch (e) {
    warnings.push(tr("lieux.nonCalculees", { m: e.message }));
    return { distances: out, homeDesc: "" };
  }
  for (const st of cfg.allStores) {
    if (st.address) {
      let g = null;
      try { g = await geocode(st.address); } catch (e) { warnings.push(tr("lieux.adresseErreur", { s: st.name, m: e.message })); }
      if (g) { out[st.name] = [km(lat, lon, g[0], g[1]), st.name, st.address]; continue; }
      warnings.push(tr("lieux.adresseIntrouvable", { s: st.name, a: st.address }));
    }
    out[st.name] = nearest(st.mapPats, shops, lat, lon);
  }
  return { distances: out, homeDesc: desc };
}
