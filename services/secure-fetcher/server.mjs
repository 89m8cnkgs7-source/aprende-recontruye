import { isIP } from "node:net";

export function isBlockedIPv4(address) {
  if (isIP(address) !== 4) return true;
  const [a, b, c] = address.split(".").map(Number);
  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 88 && c === 99) ||
    (a === 192 && b === 88 && c === 99) ||
    (a === 192 && b === 0) ||
    (a === 198 && b >= 18 && b <= 19) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 88) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 0) ||
    a >= 224
  );
}

export function isBlockedIPv6(address) {
  if (isIP(address) !== 6) return true;
  return true;
}

export function isBlockedIP(address) {
  const version = isIP(address);
  if (version === 4) return isBlockedIPv4(address);
  if (version === 6) return isBlockedIPv6(address);
  return true;
}

export async function validateDnsResults(hostname, lookup) {
  const addresses = await lookup(hostname, { all: true, verbatim: true });
  if (!Array.isArray(addresses) || addresses.length === 0 || addresses.length > 32) return { ok: false };
  const valid = addresses.every((entry) => entry && typeof entry.address === "string" && entry.family === isIP(entry.address) && !isBlockedIP(entry.address));
  if (!valid) return { ok: false };
  return { ok: true, addresses };
}
