import { describe, expect, it } from "vitest";
import { checkPublicUrl } from "@/lib/reconstruct.shared";

// These cases document non-public IPv4 targets that should be rejected.
// DNS resolution and connection-level SSRF protections require separate tests.
describe("public URL reserved IPv4 regression", () => {
  it.each([
    "http://<scrubbed-url-domain>",
    "http://<scrubbed-url-domain>",
    "http://<scrubbed-url-domain>",
    "http://<scrubbed-url-domain>",
    "http://<scrubbed-url-domain>",
  ])("rejects non-public IPv4 %s", (url) => {
    expect(checkPublicUrl(url).ok).toBe(false);
  });
});
