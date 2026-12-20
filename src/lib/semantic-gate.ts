import type {
  SemanticJudge,
  SemanticJudgment,
  SemanticReview,
} from "./semantic-evaluator";

import { convertJudgments } from "./semantic-evaluator";

import {
  validateReconstruction,
  validateSemanticAssessment,
  type Reconstruction,
  type ComprehensionPlan,
  type QualityGateResult,
  type QualityDefect,
} from "./reconstruct.shared";

export async function evaluateExplanation(
  plan: ComprehensionPlan,
  result: Reconstruction,
  evaluator: SemanticJudge | ((
    plan: ComprehensionPlan,
    result: Reconstruction,
  ) => Promise<SemanticJudgment[]>),
): Promise<QualityGateResult> {
  const structural = validateReconstruction(result);

  const response = await evaluator(plan, result);

  const review: SemanticReview = Array.isArray(response)
    ? {
        evaluaciones: response,
        erroresFactuales: [],
      }
    : response;

  const semantic = validateSemanticAssessment(
    plan,
    convertJudgments(review.evaluaciones),
    result,
  );

  const factualDefects: QualityDefect[] =
    review.erroresFactuales.map((error) => ({
      severity: error.severity,
      code: "FACTUAL_ERROR",
      message: [
        `Afirmación: ${error.claim}`,
        `Problema: ${error.explanation}`,
        `Corrección: ${error.correction}`,
      ].join("\n"),
    }));

  const defects: QualityDefect[] = [
    ...structural.defects,
    ...semantic.defects,
    ...factualDefects,
  ];

  return {
    passed: !defects.some(
      (defect) =>
        defect.severity === "critica" ||
        defect.severity === "relevante",
    ),
    defects,
  };
}