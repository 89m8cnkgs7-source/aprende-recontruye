import { checkPublicUrl } from "./reconstruct.shared";

/**
 * A URL check is not a network security boundary. The transport must verify
 * the destination IP at connection time, including every redirect and DNS
 * resolution. DNS preflight alone is vulnerable to rebinding.
 */
export type VerifiedPublicTransport = (
  url: URL,
  init: RequestInit,
) => Promise<Response>;

export async function requestPublicPage(
  rawUrl: string,
  transport?: VerifiedPublicTransport,
  signal?: AbortSignal,
): Promise<Response> {
  const checked = checkPublicUrl(rawUrl);
  if (!checked.ok) throw new Error("URL pública inválida");
  if (!transport) {
    throw new Error("No hay transporte de salida con verificación de IP configurado");
  }
  return transport(checked.url, { redirect: "manual", signal });
}
