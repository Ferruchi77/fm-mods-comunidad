import { handle } from '../../netlify/functions/stats.mjs';
import { store, limpieza } from '../../cloudflare/d1.js';
import renombrados from '../../scripts/renombrados.json';

const alias = Object.fromEntries(Object.entries(renombrados.slugs || {}).map(([o, n]) => [n, o]));

export const onRequest = ({ request, env }) => handle(request, request.headers.get('cf-connecting-ip') || '', {
  stats: env.DB && store(env.DB, 'mod-stats'),
  votes: env.DB && store(env.DB, 'mod-votes'),
  limpiar: env.DB && limpieza(env.DB),
  salt: env.STATS_SALT || undefined,
  alias,
  exists: slug => env.ASSETS.fetch(new URL(`/mod/${slug}/`, request.url), { method: 'HEAD' }).then(r => r.ok).catch(() => false)
});
