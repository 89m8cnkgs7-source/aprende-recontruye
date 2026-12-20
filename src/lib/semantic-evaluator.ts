import type {
  ComprehensionPlan,
  SemanticAssessment,
  Reconstruction,
} from "./reconstruct.shared";

export type SemanticVerdict = "cumplido" | "incumplido" | "indeterminado";
export type FactualDefect = {
  severity: "critica" | "relevante" | "menor";
  claim: string;
  explanation: string;
  correction: string;
};
export type SemanticJudgment = {
  requirementId: string;
  verdict: SemanticVerdict;
  evidence: string;
  explanation: string;
};
export type SemanticReview = {
  evaluaciones: SemanticJudgment[];
  erroresFactuales: FactualDefect[];
};
export type SemanticJudge = (
  plan: ComprehensionPlan,
  result: Reconstruction,
) => Promise<SemanticReview>;

export function convertJudgments(
  judgments: SemanticJudgment[],
): SemanticAssessment[] {
  return judgments.map((item) => ({
    requirementId: item.requirementId,
    fulfilled: item.verdict === "cumplido",
    evidence: item.evidence,
    explanation: item.explanation,
  }));
}

export function createSemanticEvaluator(judge: SemanticJudge) {
  return async (
    plan: ComprehensionPlan,
    result: Reconstruction,
  ): Promise<SemanticAssessment[]> => {
    const review = await judge(plan, result);
    return convertJudgments(review.evaluaciones);
  };
}

export const SEMANTIC_JUDGE_INSTRUCTIONS = `
Evalúa la explicación de APC frente al plan de comprensión de ARC.

Para cada requisito obligatorio:
1. Determina si está realmente desarrollado.
2. Comprueba fundamentos, relaciones y mecanismos necesarios.
3. Distingue mencionar un concepto de explicar su funcionamiento.
4. Identifica evidencia textual exacta de la explicación, conservando las palabras y la puntuación.
5. Justifica brevemente el dictamen.

Devuelve:
- cumplido: desarrollo suficiente.
- incumplido: desarrollo insuficiente.
- indeterminado: evidencia insuficiente para decidir.

No apruebes por longitud, palabras clave o metadatos.
No inventes evidencia ni sustituyas la cita por una paráfrasis.
`;

export const ARC_PLAN_INSTRUCTIONS = `
Reconstruye el objetivo de comprensión antes de redactar.

Identifica únicamente los requisitos indispensables:
- Fundamentos necesarios.
- Dependencias conceptuales.
- Relaciones que deben explicarse.
- Mecanismos que necesitan desarrollo.
- Condiciones y límites relevantes.

Devuelve un plan con:
- objetivo
- requisitos: id, descripcion, tipo, obligatorio

No impongas una plantilla temática fija.
Ajusta la profundidad a la solicitud.
No inventes requisitos innecesarios.
`;
