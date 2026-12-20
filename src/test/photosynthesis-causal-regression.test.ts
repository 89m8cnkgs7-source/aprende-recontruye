import { describe, expect, it } from "vitest";
import { evaluateExplanation } from "@/lib/semantic-gate";
import type { ComprehensionPlan, Reconstruction } from "@/lib/reconstruct.shared";

const plan: ComprehensionPlan = {
  objetivo: "Comprender cómo la fotosíntesis transforma energía y materia",
  requisitos: [
    { id: "energia", descripcion: "Explicar cómo la energía luminosa permite formar energía química", tipo: "mecanismo", obligatorio: true },
    { id: "materia", descripcion: "Relacionar agua y dióxido de carbono con la formación de compuestos orgánicos y la liberación de oxígeno", tipo: "mecanismo", obligatorio: true },
  ],
};

const superficial: Reconstruction = {
  titulo: "Fotosíntesis en plantas",
  bloques: [{ nombre: "Transformación", tipo: "texto", contenido: "La fotosíntesis transforma energía luminosa en energía química. Las plantas utilizan agua y dióxido de carbono, producen compuestos orgánicos y liberan oxígeno." }],
};

describe("Suficiencia causal de la fotosíntesis", () => {
  it("rechaza una descripción correcta que no desarrolla los mecanismos", async () => {
    const gate = await evaluateExplanation(plan, superficial, async () => [
      { requirementId: "energia", verdict: "incumplido", evidence: "La fotosíntesis transforma energía luminosa en energía química.", explanation: "Nombra la transformación sin desarrollar el mecanismo." },
      { requirementId: "materia", verdict: "incumplido", evidence: "Las plantas utilizan agua y dióxido de carbono, producen compuestos orgánicos y liberan oxígeno.", explanation: "Enumera insumos y productos sin explicar sus relaciones." },
    ]);
    expect(gate.passed).toBe(false);
    expect(gate.defects.some((defect) => defect.severity === "relevante")).toBe(true);
  });
});
