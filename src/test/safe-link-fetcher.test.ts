import { describe, expect, it, vi } from "vitest";
import { fetchThroughProtectedEgress } from "@/lib/safe-link-fetcher";

describe("protected gateway fetcher", () => {
  it("rejects unsafe input without network access", async () => {
    const egress = vi.fn();
    expect((await fetchThroughProtectedEgress("http://<scrubbed-url-domain>", egress)).ok).toBe(false);
    expect(egress).not.toHaveBeenCalled();
  });
  it("rejects private redirect before the next connection", async () => {
    const egress = vi.fn(async () => new Response(null, { status: 302, headers: { location: "http://<scrubbed-url-domain>" } }));
    expect((await fetchThroughProtectedEgress("https://<scrubbed-url-domain>", egress)).ok).toBe(false);
    expect(egress).toHaveBeenCalledTimes(1);
  });
  it("reads bounded public text", async () => {
    const egress = vi.fn(async () => new Response("Hola mundo", { headers: { "content-type": "text/plain" } }));
    expect(await fetchThroughProtectedEgress("https://<scrubbed-url-domain>", egress)).toEqual({ ok: true, text: "Hola mundo" });
  });
});
