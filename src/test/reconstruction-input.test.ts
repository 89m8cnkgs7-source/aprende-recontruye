import { describe, expect, it } from "vitest";
import { reconstructionInputSchema } from "@/lib/reconstruct.functions";

describe("reconstruction server input", () => {
  it("accepts only search and text", () => {
    expect(reconstructionInputSchema.safeParse({ kind: "search", query: "Gravedad" }).success).toBe(
      true,
    );
    expect(
      reconstructionInputSchema.safeParse({ kind: "text", text: "Texto original" }).success,
    ).toBe(true);
  });
  it("rejects removed link and PDF input modes", () => {
    expect(reconstructionInputSchema.safeParse({ kind: "link", url: "example.com" }).success).toBe(
      false,
    );
    expect(reconstructionInputSchema.safeParse({ kind: "pdf", text: "documento" }).success).toBe(
      false,
    );
  });
});
