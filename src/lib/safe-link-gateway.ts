import { checkPublicUrl } from "./reconstruct.shared";

/**
 * Contract for a separately deployed, authenticated egress gateway.
 * This module does not make network requests or enable URL ingestion.
 * The gateway must enforce destination-IP restrictions at connection time.
 */
export type SafeLinkGatewayRequest = {
  url: string;
  maxBytes: number;
  maxRedirects: number;
  timeoutMs: number;
};

export type SafeLinkGatewayResponse =
  | { ok: true; text: string }
  | { ok: false; error: string };

export function createSafeLinkGatewayRequest(rawUrl: string): SafeLinkGatewayRequest | null {
  const checked = checkPublicUrl(rawUrl);
  if (!checked.ok) return null;
  return {
    url: checked.url.toString(),
    maxBytes: 2_000_000,
    maxRedirects: 4,
    timeoutMs: 15_000,
  };
}
