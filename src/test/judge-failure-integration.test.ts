import { afterEach, describe, expect, it, vi } from "vitest";
import { reconstructSource } from "@/lib/reconstruct.server";

const originalKey = process.env["OPENROUTER_API_KEY"];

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
  return new Response(event, {
    status: 200,
    headers: { "content-type": "text/event-stream" },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (originalKey === undefined) delete process.env["OPENROUTER_API_KEY"];
  else process.env["OPENROUTER_API_KEY"] = originalKey;
});

describe("judge failure integration (mock transport)", () => {
  it("does not release a generated explanation when the judge returns invalid JSON", async () => {
    process.env["OPENROUTER_API_KEY"] = "test-only-not-a-real-key";
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const transport = vi
      .fn()
      .mockResolvedValueOnce(sse(JSON.stringify(plan)))
      .mockResolvedValueOnce(sse(JSON.stringify(explanation)))
      .mockResolvedValueOnce(sse("not valid JSON"));
    vi.stubGlobal("fetch", transport);

    const result = await reconstructSource("Explica cómo funciona una órbita");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/evaluación semántica no pudo completarse/);
    expect(transport).toHaveBeenCalledTimes(3);
  });

  it("does not release a generated explanation when judge transport fails", async () => {
    process.env["OPENROUTER_API_KEY"] = "test-only-not-a-real-key";
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const transport = vi
      .fn()
      .mockResolvedValueOnce(sse(JSON.stringify(plan)))
      .mockResolvedValueOnce(sse(JSON.stringify(explanation)))
      .mockRejectedValueOnce(new DOMException("Simulated judge abort", "AbortError"));
    vi.stubGlobal("fetch", transport);

    const result = await reconstructSource("Explica cómo funciona una órbita");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/evaluación semántica no pudo completarse/);
    expect(transport).toHaveBeenCalledTimes(3);
  });
});
