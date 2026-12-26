// Stockage dans le navigateur (IndexedDB) : tout reste sur l'appareil de l'utilisateur.
//   kv      : réglages, caches (carte, adresses), historique Costco, journal des mises à jour
//   details : détails d'articles Flipp (cache)
//   obs     : articles observés (avec leurs catégories)

const NOM = "circulaires", VERSION = 1;
let dbp = null;

function ouvrir() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const r = indexedDB.open(NOM, VERSION);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
      if (!db.objectStoreNames.contains("details")) db.createObjectStore("details", { keyPath: "id" });
      if (!db.objectStoreNames.contains("obs")) {
        const s = db.createObjectStore("obs", { keyPath: "item_id" });
        s.createIndex("flyer_id", "flyer_id");
      }
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  return dbp;
}

const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

async function tx(store, mode, fn) {
  const db = await ouvrir();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    let out;
    Promise.resolve(fn(t.objectStore(store))).then((v) => { out = v; });
    t.oncomplete = () => resolve(out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

export const kvGet = (k) => tx("kv", "readonly", (s) => req(s.get(k)));
export const kvSet = (k, v) => tx("kv", "readwrite", (s) => { s.put(v, k); });
export const detailGet = (id) => tx("details", "readonly", (s) => req(s.get(id)));
export const detailPut = (rec) => tx("details", "readwrite", (s) => { s.put(rec); });
export const obsAll = () => tx("obs", "readonly", (s) => req(s.getAll()));
export const obsGet = (id) => tx("obs", "readonly", (s) => req(s.get(id)));
export const obsPut = (rec) => tx("obs", "readwrite", (s) => { s.put(rec); });
export const obsByFlyer = (fid) => tx("obs", "readonly", (s) => req(s.index("flyer_id").getAll(fid)));
export const obsPutMany = (recs) => tx("obs", "readwrite", (s) => { for (const r of recs) s.put(r); });

/** Sauvegarde complète (sans le cache des détails, qui se reconstruit). */
export async function exporter() {
  const db = await ouvrir();
  const keys = await tx("kv", "readonly", (s) => req(s.getAllKeys()));
  const kv = {};
  for (const k of keys) kv[k] = await kvGet(k);
  return { format: "circulaires-sauvegarde", version: 1, cree: new Date().toISOString(), kv, obs: await obsAll() };
}

export async function restaurer(data) {
  if (!data || data.format !== "circulaires-sauvegarde") throw new Error("Ce fichier n'est pas une sauvegarde Circulaires.");
  const db = await ouvrir();
  await new Promise((resolve, reject) => {
    const t = db.transaction(["kv", "obs"], "readwrite");
    t.objectStore("kv").clear();
    t.objectStore("obs").clear();
    for (const [k, v] of Object.entries(data.kv || {})) t.objectStore("kv").put(v, k);
    for (const o of data.obs || []) t.objectStore("obs").put(o);
    t.oncomplete = resolve;
    t.onerror = () => reject(t.error);
  });
}

export async function toutEffacer() {
  const db = await ouvrir();
  await new Promise((resolve, reject) => {
    const t = db.transaction(["kv", "obs", "details"], "readwrite");
    for (const s of ["kv", "obs", "details"]) t.objectStore(s).clear();
    t.oncomplete = resolve;
    t.onerror = () => reject(t.error);
  });
}
