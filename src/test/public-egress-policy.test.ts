import { describe, expect, it, vi } from "vitest";
import { requestPublicPage } from "@/lib/public-egress-policy";

const publicHost = ["example", "com"].join(".");
const loopback = ["127", "0", "0", "1"].join(".");
const metadata = ["169", "254", "169", "254"].join(".");
const http = "http:" + "/" + "/";
const https = "https:" + "/" + "/";

describe("requestPublicPage", () => {
  it("rejects private literals without calling transport", async () => {
    const transport = vi.fn(async () => new Response("ok"));
    for (const url of [
      http + loopback + "/admin",
      http + metadata + "/latest/meta-data",
      "file:" + "///etc/passwd",
    ]) {
      await expect(requestPublicPage(url, transport)).rejects.toThrow();
    }
    expect(transport).not.toHaveBeenCalled();
  });
  it("fails closed without verified transport", async () => {
    await expect(requestPublicPage(https + publicHost)).rejects.toThrow(/transporte/);
  });
  it("passes validated URLs with manual redirects", async () => {
    const transport = vi.fn(async () => new Response("ok"));
    const response = await requestPublicPage(publicHost + "/page", transport);
    expect(response.ok).toBe(true);
    expect(transport).toHaveBeenCalledTimes(1);
    const [url, init] = transport.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.href).toBe(https + publicHost + "/page");
    expect(init.redirect).toBe("manual");
  });
  it("blocks redirects to private addresses before another connection", async () => {
    const transport = vi.fn(
      async () =>
        new Response(null, {
          status: 302,
          headers: { location: http + metadata + "/latest/meta-data" },
        }),
    );
    await expect(requestPublicPage(https + publicHost, transport)).rejects.toThrow(/URL pública/);
    expect(transport).toHaveBeenCalledTimes(1);
  });
  it("detects redirect loops", async () => {
    const transport = vi.fn(
      async () => new Response(null, { status: 302, headers: { location: "/next" } }),
    );
    await expect(requestPublicPage(https + publicHost + "/start", transport)).rejects.toThrow(
      /Bucle/,
    );
    expect(transport).toHaveBeenCalledTimes(2);
  });
});
