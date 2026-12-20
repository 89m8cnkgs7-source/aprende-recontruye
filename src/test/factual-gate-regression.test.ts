import { describe, expect, it } from "vitest";
import { evaluateExplanation } from "../lib/semantic-gate";
import type { ComprehensionPlan, Reconstruction } from "../lib/reconstruct.shared";

const plan: ComprehensionPlan = {
  objetivo: "Explicar la gravedad",
  requisitos: [{ id: "R1", descripcion: "Fuerzas recíprocas", tipo: "relacion", obligatorio: true }],
};
const result: Reconstruction = {
  titulo: "Gravedad",
  bloques: [{ nombre: "Fuerzas", tipo: "texto", contenido: "La Tierra y la persona ejercen fuerzas iguales y opuestas." }],
};
const evaluaciones = [{
  requirementId: "R1", verdict: "cumplido" as const,
  evidence: "La Tierra y la persona ejercen fuerzas iguales y opuestas.",
  explanation: "Describe fuerzas recíprocas.",
}];

describe("Quality Gate factual", () => {
  it("bloquea errores factuales relevantes", async () => {
    const gate = await evaluateExplanation(plan, result, async () => ({
      evaluaciones,
      erroresFactuales: [{ severity: "relevante", claim: "Afirmación errónea", explanation: "Contradice la evidencia", correction: "Corregir la afirmación" }],
    }));
    expect(gate.passed).toBe(false);
    expect(gate.defects.some((defect) => defect.code === "FACTUAL_ERROR")).toBe(true);
  });

  it("mantiene las observaciones menores sin bloquear", async () => {
    const gate = await evaluateExplanation(plan, result, async () => ({
      evaluaciones,
      erroresFactuales: [{ severity: "menor", claim: "Detalle", explanation: "Imprecisión menor", correction: "Precisar" }],
    }));
    expect(gate.passed).toBe(true);
  });
});
