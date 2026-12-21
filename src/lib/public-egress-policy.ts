import { checkPublicUrl } from "./reconstruct.shared";

export type VerifiedPublicTransport = (
  url: URL,
  init: RequestInit,
) => Promise<Response>;

/**
 * El transporte debe verificar la IP efectiva de destino
 * en cada conexión. Validar la URL no basta para impedir SSRF.
 */
export async function requestPublicPage(
  rawUrl: string,
  transport?: VerifiedPublicTransport,
  signal?: AbortSignal,
): Promise<Response> {
  const checked = checkPublicUrl(rawUrl);

  if (!checked.ok) {
    throw new Error("URL pública inválida");
  }

  if (!transport) {
    throw new Error(
      "No hay transporte de salida con verificación de IP configurado",
    );
  }

  return transport(checked.url, {
    redirect: "manual",
    ...(signal ? { signal } : {}),
  });
}