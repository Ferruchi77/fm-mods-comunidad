import handler from '../../netlify/functions/callback.mjs';

export const onRequest = ({ request, env }) => {
  for (const [k, v] of Object.entries(env)) if (typeof v === 'string') process.env[k] = v;
  return handler(request);
};
