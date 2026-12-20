import { describe, expect, it } from "vitest";
import { createSafeLinkGatewayRequest } from "@/lib/safe-link-gateway";

describe("safe link gateway request contract", () => {
  it("rejects unsafe literal destinations before sending to a gateway", () => {
    expect(createSafeLinkGatewayRequest("http://<scrubbed-url-domain>/private")).toBeNull();
    expect(createSafeLinkGatewayRequest("file:///etc/passwd")).toBeNull();
  });

  it("normalizes a public URL and sets strict resource limits", () => {
    expect(createSafeLinkGatewayRequest("https://<scrubbed-url-domain>/article")).toEqual({
      url: "https://<scrubbed-url-domain>/article",
      maxBytes: 2_000_000,
      maxRedirects: 4,
      timeoutMs: 15_000,
    });
  });
});
