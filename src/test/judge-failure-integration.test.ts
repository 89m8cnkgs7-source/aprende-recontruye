import { afterEach, describe, expect, it, vi } from "vitest";
const originalKey = process.env["OPENROUTER_API_KEY"];
const originalArc = process.env["ARC_ENABLED"];
const plan = {
  objetivo: "Explicar cómo funciona una órbita",
  requisitos: [
    {
      id: "orbita",
      descripcion: "Explicar cómo la gravedad y la velocidad tangencial producen una órbita.",
      tipo: "mecanismo",
      obligatorio: true,
    },
  ],
};
const explanation = {
  titulo: "Cómo funciona una órbita",
  bloques: [
    {
      nombre: "Órbita",
      tipo: "texto",
      contenido:
        "La gravedad acelera al satélite hacia la Tierra. " +
        "Al mismo tiempo, el satélite tiene velocidad tangencial. " +
        "Por eso, mientras cae, avanza lateralmente. " +
        "Con una velocidad adecuada, su trayectoria curva acompaña la curvatura terrestre " +
        "y continúa en caída libre sin alcanzar la superficie.",
      relaciones: ["gravedad y órbita"],
      secuencias: ["movimiento orbital"],
    },
  ],
};
function sse(content: string): Response {
  const event = `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;
  return new Response(event, { status: 200, headers: { "content-type": "text/event-stream" } });
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (originalKey === undefined) delete process.env["OPENROUTER_API_KEY"];
  else process.env["OPENROUTER_API_KEY"] = originalKey;
  if (originalArc === undefined) delete process.env["ARC_ENABLED"];
  else process.env["ARC_ENABLED"] = originalArc;
  vi.resetModules();
});
async function loadReconstructWithArc() {
  vi.resetModules();
  process.env["ARC_ENABLED"] = "true";
  return import("@/lib/reconstruct.server");
}

describe("reconstruction without blocking external judge (mock transport)", () => {
  it("keeps ARC and releases locally valid content without a third request", async () => {
    process.env["OPENROUTER_API_KEY"] = "test-only-not-a-real-key";
    const transport = vi
      .fn()
      .mockResolvedValueOnce(sse(JSON.stringify(plan)))
      .mockResolvedValueOnce(sse(JSON.stringify(explanation)));
    vi.stubGlobal("fetch", transport);
    const { reconstructSource } = await loadReconstructWithArc();
    const result = await reconstructSource("Explica cómo funciona una órbita");
    expect(result.ok).toBe(true);
    expect(transport).toHaveBeenCalledTimes(2);
    const arcRequest = JSON.parse(String(transport.mock.calls[0]?.[1]?.body));
    expect(arcRequest.response_format.json_schema.name).toBe("plan_comprension");
  });

  it("rejects invalid generated JSON without invoking a judge", async () => {
    process.env["OPENROUTER_API_KEY"] = "test-only-not-a-real-key";
    const transport = vi
      .fn()
      .mockResolvedValueOnce(sse(JSON.stringify(plan)))
      .mockResolvedValueOnce(sse("invalid JSON"));
    vi.stubGlobal("fetch", transport);
    const { reconstructSource } = await loadReconstructWithArc();
    const result = await reconstructSource("Explica cómo funciona una órbita");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/incompleta/);
    expect(transport).toHaveBeenCalledTimes(2);
  });
});
