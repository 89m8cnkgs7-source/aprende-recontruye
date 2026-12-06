import { z } from "zod";

/** Longest source text sent to the model; longer sources are cut, not rejected. */
export const MAX_SOURCE_CHARS = 60_000;

export const reconstructionSchema = z.object({
  titulo: z.string(),
  // The engine's output blocks (NÚCLEO, ELEMENTOS, ...), in order; it decides which to include.
  bloques: z
    .array(
      z.object({
        nombre: z.string(),
        tipo: z.enum(["texto", "diagrama"]),
        contenido: z.string(),
      }),
    )
    .min(1),
});

export type Reconstruction = z.infer<typeof reconstructionSchema>;

export type ReconstructResult =
  | { ok: true; result: Reconstruction; truncated: boolean }
  | { ok: false; error: string };

export type PublicUrlCheck = { ok: true; url: URL } | { ok: false };

function isPrivateIpv4(host: string): boolean {
  const parts = host.split(".");
  if (parts.length !== 4 || parts.some((p) => !/^\d{1,3}$/.test(p))) return false;
  const a = Number(parts[0] ?? 0);
  const b = Number(parts[1] ?? 0);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

/**
 * Only public http(s) pages may be fetched on a visitor's behalf: no local,
 * private-network or credentialed addresses.
 */
export function checkPublicUrl(raw: string): PublicUrlCheck {
  let candidate = raw.trim();
  if (candidate === "") return { ok: false };
  if (!/^[a-z][a-z0-9+.-]*:/i.test(candidate)) candidate = `https://${candidate}`;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return { ok: false };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return { ok: false };
  if (url.username !== "" || url.password !== "") return { ok: false };

  const host = url.hostname.toLowerCase();
  if (host.startsWith("[")) return { ok: false }; // IPv6 literals
  if (!host.includes(".")) return { ok: false }; // localhost, intranet names
  if (/\.(local|localhost|internal|lan|home|corp)$/.test(host)) return { ok: false };
  if (/^[\d.]+$/.test(host) && (isPrivateIpv4(host) || host.split(".").length !== 4)) {
    return { ok: false };
  }
  if (/^0x/i.test(host)) return { ok: false };
  return { ok: true, url };
}
