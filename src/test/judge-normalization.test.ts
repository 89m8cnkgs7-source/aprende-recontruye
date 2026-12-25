import { describe, expect, it } from "vitest";
import { normalizeJudgeEvaluations, type JudgeEvaluation } from "@/lib/judge-normalization";
const item = (requirementId: string, verdict: JudgeEvaluation["verdict"]): JudgeEvaluation => ({
  requirementId,
  verdict,
  evidence: "fragmento",
  explanation: "evaluación",
});
describe("normalización del juez semántico", () => {
  it("prioriza el dictamen más restrictivo entre duplicados", () => {
    const result = normalizeJudgeEvaluations(
      ["R1", "R2"],
      [
        item("R1", "cumplido"),
        item("R2", "cumplido"),
        item("R1", "indeterminado"),
        item("R1", "incumplido"),
      ],
    );
    expect(result.evaluaciones.map((x) => x.verdict)).toEqual(["incumplido", "cumplido"]);
    expect(result.missingIds).toEqual([]);
  });
  it("mantiene el orden esperado independientemente del orden recibido", () => {
    const result = normalizeJudgeEvaluations(
      ["R1", "R2", "R3"],
      [item("R3", "cumplido"), item("R1", "cumplido"), item("R2", "indeterminado")],
    );
    expect(result.evaluaciones.map((x) => x.requirementId)).toEqual(["R1", "R2", "R3"]);
  });
  it("ignora IDs ajenos", () => {
    const result = normalizeJudgeEvaluations(
      ["R1"],
      [item("EXTRA", "incumplido"), item("R1", "cumplido")],
    );
    expect(result.evaluaciones).toHaveLength(1);
    expect(result.missingIds).toEqual([]);
  });
  it("informa IDs faltantes aun después de deduplicar", () => {
    const result = normalizeJudgeEvaluations(
      ["R1", "R2"],
      [item("R1", "cumplido"), item("R1", "incumplido")],
    );
    expect(result.missingIds).toEqual(["R2"]);
  });
});
