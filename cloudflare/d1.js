// Sustituto de Netlify Blobs sobre Cloudflare D1: misma interfaz (get, setJSON, delete, list).
// list() trae ya los valores y los guarda en memoria durante la petición, para no pasar
// del límite de consultas por invocación del plan gratuito al reconstruir el índice.
export const store = (db, name) => {
  const cache = new Map();
  return {
    async get(k) {
      if (cache.has(k)) return JSON.parse(cache.get(k));
      const r = await db.prepare('SELECT v FROM kv WHERE store=?1 AND k=?2').bind(name, k).first();
      return r ? JSON.parse(r.v) : null;
    },
    async setJSON(k, value) {
      cache.delete(k);
      await db.prepare('INSERT OR REPLACE INTO kv(store,k,v) VALUES(?1,?2,?3)').bind(name, k, JSON.stringify(value)).run();
    },
    async delete(k) {
      cache.delete(k);
      await db.prepare('DELETE FROM kv WHERE store=?1 AND k=?2').bind(name, k).run();
    },
    async list({ prefix = '' } = {}) {
      const { results } = await db.prepare('SELECT k,v FROM kv WHERE store=?1 AND k>=?2 AND k<?3')
        .bind(name, prefix, prefix + '\uffff').all();
      for (const r of results) cache.set(r.k, r.v);
      return { blobs: results.map(r => ({ key: r.k })) };
    }
  };
};

// Limpieza diaria (equivale a gc() de stats.mjs) en dos consultas.
export const limpieza = db => async (stats, votes, now) => {
  const last = await stats.get('_gc');
  if (last && now - last.t < 86400e3) return;
  await stats.setJSON('_gc', { t: now });
  await db.batch([
    db.prepare("DELETE FROM kv WHERE store='mod-votes' AND k LIKE 'rl:%' AND k NOT LIKE ?1").bind(`rl:${new Date(now).toISOString().slice(0, 7)}:%`),
    db.prepare("DELETE FROM kv WHERE store='mod-votes' AND k NOT LIKE 'rl:%' AND json_extract(v,'$.u') < ?1").bind(now - 365 * 86400e3)
  ]);
};
