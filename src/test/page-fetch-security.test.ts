import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPageText } from "@/lib/reconstruct.server";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("page fetch redirect safety", () => {
  it.each([
    "http://<scrubbed-url-domain>/private",
    "http://<scrubbed-url-domain>/latest/meta-data",
    "http://<scrubbed-url-domain>",
    "file:///etc/passwd",
  ])("rejects unsafe redirect %s without requesting its target", async (location) => {
    const mocked = vi.fn(
      async () =>
        new Response(null, {
          status: 302,
          headers: { location },
        }),
    );
    globalThis.fetch = mocked as typeof fetch;
    const result = await fetchPageText("https://<scrubbed-url-domain>/start");
    expect(result.ok).toBe(false);
    expect(mocked).toHaveBeenCalledTimes(1);
    expect(mocked.mock.calls[0]?.[0]).toEqual(new URL("https://<scrubbed-url-domain>/start"));
    expect(mocked.mock.calls[0]?.[1]).toMatchObject({ redirect: "manual" });
  });

  it("allows a public relative redirect", async () => {
    const mocked = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 302, headers: { location: "/article" } }))
      .mockResolvedValueOnce(
        new Response("A".repeat(100), { status: 200, headers: { "content-type": "text/plain" } }),
      );
    globalThis.fetch = mocked as typeof fetch;
    const result = await fetchPageText("https://<scrubbed-url-domain>/start");
    expect(result.ok).toBe(true);
    expect(mocked).toHaveBeenCalledTimes(2);
    expect(mocked.mock.calls[1]?.[0]).toEqual(new URL("https://<scrubbed-url-domain>/article"));
  });

  it("rejects redirect loops after the configured limit", async () => {
    const mocked = vi.fn(
      async () => new Response(null, { status: 302, headers: { location: "/again" } }),
    );
    globalThis.fetch = mocked as typeof fetch;
    const result = await fetchPageText("https://<scrubbed-url-domain>/start");
    expect(result.ok).toBe(false);
    expect(mocked).toHaveBeenCalledTimes(5);
  });
});
