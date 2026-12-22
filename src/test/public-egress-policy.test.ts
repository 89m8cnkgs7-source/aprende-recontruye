import { describe, expect, it, vi } from "vitest";
import { requestPublicPage } from "@/lib/public-egress-policy";

describe("requestPublicPage", () => {
  it("rejects unsafe URLs before calling transport", async () => {
    const transport = vi.fn(async () => new Response("ok"));
    for (const url of ["http://<scrubbed-url-domain>/admin", "http://<scrubbed-url-domain>/latest/meta-data", "file:///etc/passwd"]) {
      await expect(requestPublicPage(url, transport)).rejects.toThrow();
    }
    expect(transport).not.toHaveBeenCalled();
  });

  it("fails closed without verified transport", async () => {
    await expect(requestPublicPage("https://<scrubbed-url-domain>")).rejects.toThrow(/transporte/);
  });

  it("passes validated URLs with manual redirects", async () => {
    const transport = vi.fn(async () => new Response("ok"));
    const response = await requestPublicPage("example.com/page", transport);
    expect(response.ok).toBe(true);
    expect(transport).toHaveBeenCalledTimes(1);
    const [url, init] = transport.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.href).toBe("https://<scrubbed-url-domain>/page");
    expect(init.redirect).toBe("manual");
  });

  it("blocks redirects to private addresses before another connection", async () => {
    const transport = vi.fn(async () => new Response(null, { status: 302, headers: { location: "http://<scrubbed-url-domain>/latest/meta-data" } }));
    await expect(requestPublicPage("https://<scrubbed-url-domain>", transport)).rejects.toThrow(/URL pública/);
    expect(transport).toHaveBeenCalledTimes(1);
  });

  it("validates each public redirect and limits redirect chains", async () => {
    const transport = vi.fn(async () => new Response(null, { status: 302, headers: { location: "/next" } }));
    await expect(requestPublicPage("https://<scrubbed-url-domain>/start", transport)).rejects.toThrow(/Bucle/);
    expect(transport).toHaveBeenCalledTimes(2);
  });
});
