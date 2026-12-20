import { lookup as dnsLookup } from 'node:dns/promises';
import https from 'node:https';
import { validateDnsResults, isBlockedIP } from './server.mjs';
import { createPinnedHttpsOptions } from './https-client.mjs';

const MAX_BYTES = 2_000_000;
const MAX_HOPS = 4;
const TIMEOUT_MS = 15_000;

function parseTarget(input) {
  const url = new URL(input);
  if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hostname.endsWith('.local')) throw new Error('URL no permitida');
  if (url.hostname.length > 253 || !url.hostname || url.hostname.includes('%')) throw new Error('Dominio no permitido');
  return url;
}

export async function retrievePage(input, { lookup = dnsLookup, transport = https.request } = {}) {
  let url;
  try { url = parseTarget(input); } catch { return { ok: false, error: 'URL no permitida' }; }
  const deadline = Date.now() + TIMEOUT_MS;
  for (let hop = 0; hop <= MAX_HOPS; hop++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) return { ok: false, error: 'Tiempo agotado' };
    let dns;
    try { dns = await validateDnsResults(url.hostname, lookup); } catch { return { ok: false, error: 'DNS no disponible' }; }
    if (!dns.ok) return { ok: false, error: 'Destino DNS no permitido' };
    const selected = dns.addresses.find((entry) => entry.family === 4 && !isBlockedIP(entry.address));
    if (!selected) return { ok: false, error: 'No existe IPv4 pública autorizada' };
    let options;
    try { options = createPinnedHttpsOptions(url.hostname, selected.address); } catch { return { ok: false, error: 'Destino no permitido' }; }
    let response;
    try {
      response = await new Promise((resolve, reject) => {
        const req = transport({ ...options, path: `${url.pathname}${url.search}`, method: 'GET', headers: { Accept: 'text/html,text/plain' }, timeout: remaining, maxHeaderSize: 16_384 }, resolve);
        req.on('error', reject);
        req.on('timeout', () => req.destroy(new Error('Tiempo agotado')));
        req.end();
      });
    } catch { return { ok: false, error: 'Conexión HTTPS fallida' }; }
    const status = response.statusCode ?? 0;
    if (status >= 300 && status < 400) {
      response.destroy();
      if (hop === MAX_HOPS) return { ok: false, error: 'Demasiadas redirecciones' };
      const location = response.headers.location;
      if (typeof location !== 'string') return { ok: false, error: 'Redirección inválida' };
      try { url = parseTarget(new URL(location, url).href); } catch { return { ok: false, error: 'Redirección no permitida' }; }
      continue;
    }
    if (status !== 200) { response.destroy(); return { ok: false, error: 'Respuesta HTTP no válida' }; }
    const type = String(response.headers['content-type'] ?? '');
    if (!/^text\/(html|plain)(?:\s*;|$)/i.test(type)) { response.destroy(); return { ok: false, error: 'Contenido no admitido' }; }
    const length = Number(response.headers['content-length']);
    if (Number.isFinite(length) && length > MAX_BYTES) { response.destroy(); return { ok: false, error: 'Página demasiado grande' }; }
    const chunks = [];
    let size = 0;
    try {
      for await (const chunk of response) {
        if (Date.now() > deadline) throw new Error('Tiempo agotado');
        size += chunk.length;
        if (size > MAX_BYTES) throw new Error('Página demasiado grande');
        chunks.push(chunk);
      }
    } catch { response.destroy(); return { ok: false, error: 'Lectura interrumpida o demasiado grande' }; }
    return { ok: true, text: Buffer.concat(chunks).toString('utf8') };
  }
  return { ok: false, error: 'Demasiadas redirecciones' };
}
