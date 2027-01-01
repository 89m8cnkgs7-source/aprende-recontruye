import { afterEach, describe, expect, it, vi } from "vitest";
const originalKey = process.env["OPENROUTER_API_KEY"];
const originalArc = process.env["ARC_ENABLED"];
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetModules();
  if (originalKey === undefined) delete process.env["OPENROUTER_API_KEY"];
  else process.env["OPENROUTER_API_KEY"] = originalKey;
  if (originalArc === undefined) delete process.env["ARC_ENABLED"];
  else process.env["ARC_ENABLED"] = originalArc;
});

async function loadReconstruct(arc: boolean) {
  vi.resetModules();
  if (arc) process.env["ARC_ENABLED"] = "true";
  else delete process.env["ARC_ENABLED"];
  return import("@/lib/reconstruct.server");
}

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

    process.env["ARC_ENABLED"] = "true";
    const { reconstructSource } = await loadReconstruct(true);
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

  it("deduplicates ARC ids and continues when ARC is empty", async () => {
    process.env["OPENROUTER_API_KEY"] = "test-only-not-a-real-key";
    const valid = JSON.stringify({
      titulo: "Prueba",
      bloques: [{ nombre: "", tipo: "texto", contenido: "Una explicación válida." }],
    });
    const generation =
      "data: " + JSON.stringify({ choices: [{ delta: { content: valid } }] }) + "\n\n";
    const duplicatePlan = JSON.stringify({
      objetivo: "Comprender",
      requisitos: [
        { id: "R1", descripcion: "Uno", tipo: "fundamento", obligatorio: true },
        { id: "R1", descripcion: "Dos", tipo: "relacion", obligatorio: true },
      ],
    });
    const emptyPlan = JSON.stringify({ objetivo: "Comprender", requisitos: [] });
    const transport = vi.fn(async (_url: string, init?: RequestInit) => {
      const call = transport.mock.calls.length;
      if (call === 1)
        return new Response(
          "data: " + JSON.stringify({ choices: [{ delta: { content: duplicatePlan } }] }) + "\n\n",
          { status: 200 },
        );
      if (call === 2) return new Response(generation, { status: 200 });
      if (call === 3)
        return new Response(
          "data: " + JSON.stringify({ choices: [{ delta: { content: emptyPlan } }] }) + "\n\n",
          { status: 200 },
        );
      return new Response(generation, { status: 200 });
    });
    vi.stubGlobal("fetch", transport);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "info").mockImplementation(() => undefined);

    process.env["ARC_ENABLED"] = "true";
    const { reconstructSource } = await loadReconstruct(true);
    const first = await reconstructSource("Texto de prueba");
    expect(first.ok).toBe(true);
    const secondBody = JSON.parse(String(transport.mock.calls[1]?.[1]?.body));
    const generationContent = secondBody.messages[1].content;
    expect(generationContent).toContain('"id":"R1"');
    expect(generationContent).toContain('"id":"R1-2"');

    const second = await reconstructSource("Otro texto");
    expect(second.ok).toBe(true);
  });

  it("keeps the last valid result if correction returns incomplete JSON", async () => {
    process.env["OPENROUTER_API_KEY"] = "test-only-not-a-real-key";
    const generation = JSON.stringify({
      titulo: "",
      bloques: [{ nombre: "", tipo: "texto", contenido: "Explicación estructuralmente válida." }],
    });
    const event = (text: string) =>
      "data: " + JSON.stringify({ choices: [{ delta: { content: text } }] }) + "\n\n";
    const transport = vi.fn(async () => {
      const call = transport.mock.calls.length;
      if (call === 1)
        return new Response(event(JSON.stringify({ objetivo: "X", requisitos: [] })), {
          status: 200,
        });
      if (call === 2) return new Response(event(generation), { status: 200 });
      return new Response(event('{"titulo":'), { status: 200 });
    });
    vi.stubGlobal("fetch", transport);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    process.env["ARC_ENABLED"] = "true";
    const { reconstructSource } = await loadReconstruct(true);
    const result = await reconstructSource("Texto");
    expect(result.ok).toBe(true);
  });

  it("distinguishes daily 429 from temporary saturation", async () => {
    process.env["OPENROUTER_API_KEY"] = "test-only-not-a-real-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("per-day limit", { status: 429 })),
    );
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { reconstructSource } = await loadReconstruct(false);
    const daily = await reconstructSource("Texto");
    expect(daily.ok).toBe(false);
    if (!daily.ok) expect(daily.error).toContain("límite diario");

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("too many requests", { status: 429 })),
    );
    const temporary = await reconstructSource("Texto");
    expect(temporary.ok).toBe(false);
    if (!temporary.ok) expect(temporary.error).toContain("Demasiadas solicitudes");
  });
});
