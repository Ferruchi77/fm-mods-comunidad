// Uso: node cloudflare/importar-contadores.js stats.json   (o una URL). Crea cloudflare/importar.sql
const fs = require('fs');
(async () => {
  const src = process.argv[2] || 'https://fm-mods-comunidad.netlify.app/api/stats';
  const data = JSON.parse(/^https?:/.test(src) ? await (await fetch(src)).text() : fs.readFileSync(src, 'utf8'));
  if (data.error) throw new Error('La API devolvió un error: ' + data.error);
  const ren = JSON.parse(fs.readFileSync('scripts/renombrados.json', 'utf8')).slugs;
  const viejo = Object.fromEntries(Object.entries(ren).map(([o, n]) => [n, o]));
  const q = s => "'" + s.replace(/'/g, "''") + "'";
  const sql = Object.entries(data).map(([slug, v]) =>
    `INSERT OR REPLACE INTO kv(store,k,v) VALUES('mod-stats',${q(viejo[slug] || slug)},${q(JSON.stringify(v))});`);
  sql.push("DELETE FROM kv WHERE store='mod-stats' AND k='_index';");
  fs.writeFileSync('cloudflare/importar.sql', sql.join('\n') + '\n');
  console.log(`${sql.length - 1} fichas → cloudflare/importar.sql`);
})().catch(e => { console.error(e.message); process.exit(1); });
