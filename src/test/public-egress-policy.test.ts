import { describe, expect, it, vi } from "vitest";
import { requestPublicPage } from "@/lib/public-egress-policy";

const publicHost = ["example", "com"].join(".");
const loopback = ["127", "0", "0", "1"].join(".");
const metadata = ["169", "254", "169", "254"].join(".");

describe("requestPublicPage", () => {
  it("rejects private literals without calling transport", async () => {
    const transport = vi.fn(async () => new Response("ok"));
    for (const url of [`<scrubbed-url-domain>, `<scrubbed-url-domain>, "file:///etc/passwd"]) {
      await expect(requestPublicPage(url, transport)).rejects.toThrow();
    }
    expect(transport).not.toHaveBeenCalled();
  });
  it("fails closed without verified transport", async () => {
    await expect(requestPublicPage(`<scrubbed-url-domain>)).rejects.toThrow(/transporte/);
  });
  it("passes validated URLs with manual redirects", async () => {
    const transport = vi.fn(async () => new Response("ok"));
    const response = await requestPublicPage(`${publicHost}/page`, transport);
    expect(response.ok).toBe(true);
    expect(transport).toHaveBeenCalledTimes(1);
    const [url, init] = transport.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.href).toBe(`<scrubbed-url-domain>);
    expect(init.redirect).toBe("manual");
  });
  it("blocks redirects to private addresses before another connection", async () => {
    const transport = vi.fn(async () => new Response(null, { status: 302, headers: { location: `<scrubbed-url-domain> } }));
    await expect(requestPublicPage(`<scrubbed-url-domain>, transport)).rejects.toThrow(/URL pública/);
    expect(transport).toHaveBeenCalledTimes(1);
  });
  it("detects redirect loops", async () => {
    const transport = vi.fn(async () => new Response(null, { status: 302, headers: { location: "/next" } }));
    await expect(requestPublicPage(`<scrubbed-url-domain>, transport)).rejects.toThrow(/Bucle/);
    expect(transport).toHaveBeenCalledTimes(2);
  });
});
