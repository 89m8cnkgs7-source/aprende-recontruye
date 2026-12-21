import { describe, expect, it, vi } from "vitest";
import { requestPublicPage } from "@/lib/public-egress-policy";

describe("requestPublicPage", () => {
  it("rejects invalid and private literal URLs before calling transport", async () => {
    const transport = vi.fn(async () => new Response("ok"));
    await expect(requestPublicPage("http://<scrubbed-url-domain>/admin", transport)).rejects.toThrow();
    await expect(requestPublicPage("http://<scrubbed-url-domain>/latest/meta-data", transport)).rejects.toThrow();
    await expect(requestPublicPage("file:///etc/passwd", transport)).rejects.toThrow();
    expect(transport).not.toHaveBeenCalled();
  });

  it("fails closed without a verified transport", async () => {
    await expect(requestPublicPage("https://<scrubbed-url-domain>")).rejects.toThrow(/transporte/);
  });

  it("passes only validated URLs and manual redirects to injected transport", async () => {
    const transport = vi.fn(async () => new Response("ok"));
    const response = await requestPublicPage("example.com/page", transport);
    expect(response.ok).toBe(true);
    expect(transport).toHaveBeenCalledTimes(1);
    const [url, init] = transport.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.href).toBe("https://<scrubbed-url-domain>/page");
    expect(init.redirect).toBe("manual");
  });
});
