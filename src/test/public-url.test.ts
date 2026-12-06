import { describe, expect, it } from "vitest";

import { checkPublicUrl } from "@/lib/reconstruct.shared";

describe("checkPublicUrl", () => {
  it("accepts public web pages, adding https when the scheme is missing", () => {
    const check = checkPublicUrl("es.wikipedia.org/wiki/Fotosíntesis");
    expect(check.ok && check.url.protocol).toBe("https:");
    expect(checkPublicUrl("http://example.com/a").ok).toBe(true);
  });

  it.each([
    "",
    "no es un enlace",
    "ftp://example.com/file",
    "file:///etc/passwd",
    "http://localhost:3000",
    "http://127.0.0.1/admin",
    "http://10.0.0.5",
    "http://192.168.1.1",
    "http://172.20.0.1",
    "http://169.254.169.254/latest/meta-data",
    "http://[::1]/",
    "http://user:pass@example.com",
    "http://router.local",
  ])("rejects %s", (raw) => {
    expect(checkPublicUrl(raw).ok).toBe(false);
  });
});
