import {createHmac} from 'node:crypto';
// V3.9 · COD-03: utilidades comunes de /api/envio y /api/stats (antes copiadas en cada función).
// Respuesta JSON sin caché; «h» añade o cambia cabeceras.
export const json=(d,s=200,h={})=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json','cache-control':'no-store',...h}});
// HMAC con clave secreta (STATS_SALT): sin la clave no se puede revertir el identificador a una IP. IPv6 se agrupa por /64 para que rotar dentro de su rango no evite el límite.
export const norm=ip=>{const s=String(ip||'').trim();if(!s.includes(':'))return s;const m=s.match(/^((?:[0-9a-f]{1,4}:){4})/i);return m?m[1].toLowerCase()+'/64':s.toLowerCase()};
export const hid=(salt,s)=>createHmac('sha256',salt).update(norm(s)).digest('hex').slice(0,24);
// Rechaza peticiones entre sitios (Origin / Sec-Fetch-Site). Devuelve la respuesta 403 o null si pasa.
export const checkOrigin=req=>{
  const org=req.headers.get('origin'),sfs=req.headers.get('sec-fetch-site');
  if(sfs&&!['same-origin','same-site','none'].includes(sfs))return json({error:'origin'},403);
  if(org){let ok=false;try{ok=new URL(org).host===new URL(req.url).host}catch{}if(!ok)return json({error:'origin'},403)}
  return null};
