import { describe, expect, it } from "vitest";

import { checkPublicUrl } from "@/lib/reconstruct.shared";

describe("checkPublicUrl", () => {
  it("accepts public web pages, adding https when the scheme is missing", () => {
    const check = checkPublicUrl("es.wikipedia.org/wiki/Fotosíntesis");
    expect(check.ok && check.url.protocol).toBe("https:");
    expect(checkPublicUrl("http://<scrubbed-url-domain>/a").ok).toBe(true);
  });

  it.each([
    "",
    "no es un enlace",
    "ftp://example.com/file",
    "file:///etc/passwd",
    "http://<scrubbed-url-domain>",
    "http://<scrubbed-url-domain>/admin",
    "http://<scrubbed-url-domain>",
    "http://<scrubbed-url-domain>",
    "http://<scrubbed-url-domain>",
    "http://<scrubbed-url-domain>/latest/meta-data",
    "http://<scrubbed-url-domain>",
    "http://<scrubbed-url-domain>",
    "http://<scrubbed-url-domain>",
  ])("rejects %s", (raw) => {
    expect(checkPublicUrl(raw).ok).toBe(false);
  });

  it("documents the DNS rebinding gap: a public hostname can resolve to a private address", () => {
    // This is an expected limitation of URL-only validation, not a security pass.
    // The network fetch layer must independently enforce public destination IPs.
    const check = checkPublicUrl("https://<scrubbed-url-domain>/resource");
    expect(check.ok).toBe(true);
    // A DNS lookup returning 127.0.0.1 or 169.254.169.254 is not checked here.
  });
});
