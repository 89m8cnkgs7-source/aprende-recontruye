import { checkPublicUrl } from "./reconstruct.shared";

/**
 * Implementations MUST resolve and verify every destination IP, pin the verified
 * address to the actual connection (including TLS SNI/Host), and prohibit proxy
 * bypass or automatic redirects. Never pass an unrestricted fetch here.
 */
export type VerifiedPublicTransport = (
  url: URL,
  init: RequestInit,
) => Promise<Response>;

const MAX_REDIRECTS = 5;

export async function requestPublicPage(
  rawUrl: string,
  transport?: VerifiedPublicTransport,
  signal?: AbortSignal,
): Promise<Response> {
  if (!transport) {
    throw new Error("No hay transporte de salida con verificación de IP configurado");
  }

  let next = rawUrl;
  const visited = new Set<string>();

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const checked = checkPublicUrl(next);
    if (!checked.ok) throw new Error("URL pública inválida");
    const url = checked.url;
    if (visited.has(url.href)) throw new Error("Bucle de redirecciones");
    visited.add(url.href);

    const response = await transport(url, { redirect: "manual", signal });
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;

    const location = response.headers.get("location");
    if (!location) throw new Error("Redirección sin destino");
    if (hop === MAX_REDIRECTS) throw new Error("Demasiadas redirecciones");
    next = new URL(location, url).href;
    await response.body?.cancel();
  }

  throw new Error("Demasiadas redirecciones");
}
