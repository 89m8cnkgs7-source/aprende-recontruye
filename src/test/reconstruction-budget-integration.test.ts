import { afterEach, describe, expect, it, vi } from "vitest";
import { reconstructSource } from "@/lib/reconstruct.server";

const originalKey = process.env["OPENROUTER_API_KEY"];
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (originalKey === undefined) delete process.env["OPENROUTER_API_KEY"];
  else process.env["OPENROUTER_API_KEY"] = originalKey;
});

describe("reconstruction shared deadline (mock transport)", () => {
  it("does not start generation after ARC consumes the global 180 seconds", async () => {
    let clock = 1_000;
    vi.spyOn(Date, "now").mockImplementation(() => clock);
    process.env["OPENROUTER_API_KEY"] = "test-only-not-a-real-key";
    const plan = JSON.stringify({
      objetivo: "Comprender",
      requisitos: [{ id: "R1", descripcion: "Fundamento", tipo: "fundamento", obligatorio: true }],
    });
    const event = "data: " + JSON.stringify({ choices: [{ delta: { content: plan } }] }) + "\n\n";
    const transport = vi.fn(async () => {
      clock = 181_001;
      return new Response(event, { status: 200, headers: { "content-type": "text/event-stream" } });
    });
    vi.stubGlobal("fetch", transport);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "info").mockImplementation(() => undefined);

    const result = await reconstructSource("Texto de prueba sobre un concepto");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/180 segundos/);
    expect(transport).toHaveBeenCalledTimes(1);
    expect(console.info).toHaveBeenCalledWith("APRENDE_STAGE", {
      stage: "arc",
      outcome: "ok",
      elapsedMs: 180_001,
    });
  });
});
