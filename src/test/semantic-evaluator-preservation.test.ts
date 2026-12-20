import { describe, expect, it } from "vitest";
import { createSemanticEvaluator } from "@/lib/semantic-evaluator";
import type {
  ComprehensionPlan,
  Reconstruction,
} from "@/lib/reconstruct.shared";

const plan: ComprehensionPlan = { objetivo: "Comprender", requisitos: [] };
const result: Reconstruction = {
  titulo: "Prueba",
  bloques: [
    { nombre: "Unidad", tipo: "texto", contenido: "Contenido" },
  ],
};

describe("semantic review integrity", () => {
  it("preserves indeterminate verdicts and factual defects", async () => {
    const review = {
      evaluaciones: [
        {
          requirementId: "r1",
          verdict: "indeterminado" as const,
          evidence: "",
          explanation: "Evidencia insuficiente",
        },
      ],
      erroresFactuales: [
        {
          severity: "relevante" as const,
          claim: "A",
          explanation: "Error",
          correction: "B",
        },
      ],
    };
    const evaluate = createSemanticEvaluator(async () => review);
    expect(await evaluate(plan, result)).toEqual(review);
  });
});
