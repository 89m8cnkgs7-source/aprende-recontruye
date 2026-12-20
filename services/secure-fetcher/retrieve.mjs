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

function withinDeadline(operation, remaining, onTimeout = () => {}) {
  if (remaining <= 0) return Promise.reject(new Error('Tiempo agotado'));
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      try { onTimeout(); } finally { reject(new Error('Tiempo agotado')); }
    }, remaining);
    Promise.resolve().then(operation).then(
      value => { clearTimeout(timer); resolve(value); },
      error => { clearTimeout(timer); reject(error); }
    );
  });
}

export async function retrievePage(input, { lookup = dnsLookup, transport = https.request } = {}) {
  let url;
  try { url = parseTarget(input); } catch { return { ok: false, error: 'URL no permitida' }; }
  const deadline = Date.now() + TIMEOUT_MS;
  for (let hop = 0; hop <= MAX_HOPS; hop++) {
    let dns;
    try { dns = await withinDeadline(() => validateDnsResults(url.hostname, lookup), deadline - Date.now()); }
    catch { return { ok: false, error: 'DNS no disponible o tiempo agotado' }; }
    if (!dns.ok) return { ok: false, error: 'Destino DNS no permitido' };
    const selected = dns.addresses.find(entry => entry.family === 4 && !isBlockedIP(entry.address));
    if (!selected) return { ok: false, error: 'No existe IPv4 pública autorizada' };
    let options;
    try { options = createPinnedHttpsOptions(url.hostname, selected.address); }
    catch { return { ok: false, error: 'Destino no permitido' }; }
    let response;
    let request;
    try {
      response = await withinDeadline(() => new Promise((resolve, reject) => {
        request = transport({ ...options, path: `${url.pathname}${url.search}`, method: 'GET', headers: { Accept: 'text/html,text/plain' }, timeout: Math.max(1, deadline - Date.now()), maxHeaderSize: 16_384 }, resolve);
        request.on('error', reject);
        request.on('timeout', () => request.destroy(new Error('Tiempo agotado')));
        request.end();
      }), deadline - Date.now(), () => request?.destroy(new Error('Tiempo agotado')));
    } catch { return { ok: false, error: 'Conexión HTTPS fallida' }; }
    const status = response.statusCode ?? 0;
    if (status >= 300 && status < 400) {
      response.destroy();
      if (hop === MAX_HOPS) return { ok: false, error: 'Demasiadas redirecciones' };
      const location = response.headers.location;
      if (typeof location !== 'string') return { ok: false, error: 'Redirección inválida' };
      try { url = parseTarget(new URL(location, url).href); }
      catch { return { ok: false, error: 'Redirección no permitida' }; }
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
      return await withinDeadline(async () => {
        for await (const chunk of response) {
          size += chunk.length;
          if (size > MAX_BYTES) throw new Error('Página demasiado grande');
          chunks.push(chunk);
        }
        return { ok: true, text: Buffer.concat(chunks).toString('utf8') };
      }, deadline - Date.now(), () => response.destroy(new Error('Tiempo agotado')));
    } catch { response.destroy(); return { ok: false, error: 'Lectura interrumpida o demasiado grande' }; }
  }
  return { ok: false, error: 'Demasiadas redirecciones' };
}
