import { describe, expect, it } from "vitest";
import { validateSemanticAssessment, type ComprehensionPlan, type Reconstruction } from "../lib/reconstruct.shared";

const plan: ComprehensionPlan = {
  objetivo: "Explicar la gravedad",
  requisitos: [{ id: "R1", descripcion: "Relación entre fuerza y masa", tipo: "relacion", obligatorio: true }],
};

const result: Reconstruction = {
  titulo: "Gravedad",
  bloques: [{ nombre: "Explicación", tipo: "texto", contenido: "La fuerza gravitatoria actúa sobre ambos cuerpos.\n\nSus aceleraciones difieren por sus masas." }],
};

const assessment = (evidence: string) => [{
  requirementId: "R1",
  fulfilled: true,
  evidence,
  explanation: "Se desarrolla la relación.",
}];

describe("integridad de evidencias semánticas", () => {
  it("admite diferencias de espacios y saltos de línea", () => {
    const gate = validateSemanticAssessment(plan, assessment("La fuerza gravitatoria actúa sobre ambos cuerpos. Sus aceleraciones difieren por sus masas."), result);
    expect(gate.passed).toBe(true);
  });

  it("rechaza evidencia inventada", () => {
    const gate = validateSemanticAssessment(plan, assessment("La Tierra no ejerce ninguna fuerza gravitatoria."), result);
    expect(gate.passed).toBe(false);
  });

  it("rechaza un requisito declarado incumplido", () => {
    const gate = validateSemanticAssessment(plan, [{ ...assessment("La fuerza gravitatoria actúa sobre ambos cuerpos.")[0]!, fulfilled: false }], result);
    expect(gate.passed).toBe(false);
  });
});
