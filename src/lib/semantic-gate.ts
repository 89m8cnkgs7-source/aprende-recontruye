import type { SemanticJudge } from "./semantic-evaluator";
import { convertJudgments } from "./semantic-evaluator";

import {
  validateReconstruction,
  validateSemanticAssessment,
  type Reconstruction,
  type ComprehensionPlan,
  type QualityGateResult,
} from "./reconstruct.shared";

export async function evaluateExplanation(
  plan: ComprehensionPlan,
  result: Reconstruction,
  evaluator: SemanticJudge,
): Promise<QualityGateResult> {
  const structural = validateReconstruction(result);
  const judgments = await evaluator(plan, result);

  const semantic = validateSemanticAssessment(
    plan,
    convertJudgments(judgments),
    result,
  );

  const defects = [
    ...structural.defects,
    ...semantic.defects,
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
