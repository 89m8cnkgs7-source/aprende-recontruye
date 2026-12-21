import { describe, expect, it } from "vitest";
import { checkPublicUrl } from "@/lib/reconstruct.shared";

describe("checkPublicUrl", () => {
  it("accepts public web pages and adds https when missing", () => {
    const check = checkPublicUrl(
      "es.wikipedia.org/wiki/Fotosíntesis",
    );

    expect(check.ok).toBe(true);

    if (check.ok) {
      expect(check.url.protocol).toBe("https:");
    }

    expect(
      checkPublicUrl("http://example.com/a").ok,
    ).toBe(true);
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
  ])("rejects unsafe URL %s", (raw) => {
    expect(checkPublicUrl(raw).ok).toBe(false);
  });

  it("documents the DNS rebinding limitation", () => {
    const check = checkPublicUrl(
      "https://public-looking.example/resource",
    );

    expect(check.ok).toBe(true);

    // URL validation alone cannot verify the destination IP.
    // The network transport must enforce that restriction.
  });
});