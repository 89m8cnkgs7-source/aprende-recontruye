import { describe, expect, it } from "vitest";
import { LINK_FETCH_ENABLED, linkFetchUnavailable } from "@/lib/link-policy";

describe("URL fetch release policy", () => {
  it("fails closed while network egress protection is not verified", () => {
    expect(LINK_FETCH_ENABLED).toBe(false);
    expect(linkFetchUnavailable()).toEqual({
      ok: false,
      error:
        "La lectura directa de enlaces está temporalmente deshabilitada por seguridad. Copia el texto de la página y utiliza la opción Texto.",
    });
  });
});
