import { handle } from '../../netlify/functions/envio.mjs';
import { store } from '../../cloudflare/d1.js';

export const onRequest = ({ request, env }) => handle(request, request.headers.get('cf-connecting-ip') || '', {
  store: env.DB && store(env.DB, 'mod-envios'),
  salt: env.STATS_SALT || undefined,
  token: env.ENVIOS_GITHUB_TOKEN || undefined,
  repo: env.ENVIOS_REPO || undefined,
  branch: env.ENVIOS_BRANCH || undefined
});
