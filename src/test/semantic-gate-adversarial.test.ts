import { describe, expect, it } from "vitest";
import { evaluateExplanation } from "@/lib/semantic-gate";
import type {
  ComprehensionPlan,
  Reconstruction,
} from "@/lib/reconstruct.shared";

const plan: ComprehensionPlan = {
  objetivo: "Comprender la órbita",
  requisitos: [
    {
      id: "orbita",
      descripcion: "Explicar el mecanismo orbital",
      tipo: "mecanismo",
      obligatorio: true,
    },
  ],
};
const result: Reconstruction = {
  titulo: "Órbita",
  bloques: [
    {
      nombre: "Mecanismo",
      tipo: "texto",
      contenido:
        "La gravedad acelera el satélite hacia la Tierra y su velocidad tangencial lo desplaza lateralmente.",
    },
  ],
};

describe("Quality Gate: casos adversariales", () => {
  it("no aprueba un requisito indeterminado", async () => {
    const gate = await evaluateExplanation(plan, result, async () => [
      {
        requirementId: "orbita",
        verdict: "indeterminado",
        evidence: "",
        explanation: "No hay evidencia suficiente",
      },
    ]);
    expect(gate.passed).toBe(false);
  });

  it("no aprueba errores factuales relevantes aunque el requisito esté cumplido", async () => {
    const gate = await evaluateExplanation(plan, result, async () => ({
      evaluaciones: [
        {
          requirementId: "orbita",
          verdict: "cumplido",
          evidence: "La gravedad acelera el satélite hacia la Tierra",
          explanation: "Se describe el mecanismo",
        },
      ],
      erroresFactuales: [
        {
          severity: "relevante",
          claim: "La órbita no requiere gravedad",
          explanation: "Contradice el mecanismo",
          correction: "La gravedad determina la aceleración orbital",
        },
      ],
    }));
    expect(gate.passed).toBe(false);
    expect(gate.defects.some((defect) => defect.code === "FACTUAL_ERROR")).toBe(
      true,
    );
  });

  it("no aprueba evidencia inventada", async () => {
    const gate = await evaluateExplanation(plan, result, async () => [
      {
        requirementId: "orbita",
        verdict: "cumplido",
        evidence: "Esta frase no aparece en la explicación",
        explanation: "Evidencia supuesta",
      },
    ]);
    expect(gate.passed).toBe(false);
  });
});
