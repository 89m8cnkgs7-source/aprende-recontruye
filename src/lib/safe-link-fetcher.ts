import { createSafeLinkGatewayRequest } from "./safe-link-gateway";

export type ProtectedEgress = (url: string, init: RequestInit) => Promise<Response>;
export type SafeFetchResult = { ok: true; text: string } | { ok: false; error: string };

/** Egress MUST enforce public destination IP at connection time, for every request. */
export async function fetchThroughProtectedEgress(
  rawUrl: string,
  egress: ProtectedEgress,
): Promise<SafeFetchResult> {
  const request = createSafeLinkGatewayRequest(rawUrl);
  if (!request) return { ok: false, error: "Enlace no permitido." };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), request.timeoutMs);
  try {
    let url = request.url;
    for (let hop = 0; hop <= request.maxRedirects; hop++) {
      const response = await egress(url, {
        redirect: "manual",
        signal: controller.signal,
        headers: { Accept: "text/html,text/plain" },
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location || hop === request.maxRedirects)
          return { ok: false, error: "Redirección no permitida." };
        const next = createSafeLinkGatewayRequest(new URL(location, url).toString());
        if (!next) return { ok: false, error: "Redirección no permitida." };
        url = next.url;
        continue;
      }
      if (!response.ok) return { ok: false, error: "No se pudo leer la página." };
      const mime = response.headers.get("content-type") ?? "";
      if (mime && !/^text\/(html|plain)(?:\s*;|$)/i.test(mime))
        return { ok: false, error: "Tipo de contenido no admitido." };
      const reader = response.body?.getReader();
      if (!reader) return { ok: false, error: "Página vacía." };
      const chunks: Uint8Array[] = [];
      let size = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > request.maxBytes) return { ok: false, error: "Página demasiado grande." };
          chunks.push(value);
        }
      } finally {
        await reader.cancel().catch(() => undefined);
      }
      const bytes = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
      }
      return { ok: true, text: new TextDecoder().decode(bytes) };
    }
    return { ok: false, error: "Demasiadas redirecciones." };
  } catch {
    return {
      ok: false,
      error: controller.signal.aborted
        ? "Tiempo de espera agotado."
        : "Error al recuperar la página.",
    };
  } finally {
    clearTimeout(timer);
  }
}
