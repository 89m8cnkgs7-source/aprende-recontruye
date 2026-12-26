export type JudgeEvaluation = {
  requirementId: string;
  verdict: "cumplido" | "incumplido" | "indeterminado";
  evidence: string;
  explanation: string;
};

const restrictiveness = { cumplido: 0, indeterminado: 1, incumplido: 2 } as const;

/** Ignore unknown IDs; select the most restrictive verdict for each expected ID. */
export function normalizeJudgeEvaluations(
  expectedIds: readonly string[],
  evaluations: readonly JudgeEvaluation[],
): { evaluaciones: JudgeEvaluation[]; missingIds: string[] } {
  const expected = new Set(expectedIds);
  const byId = new Map<string, JudgeEvaluation>();
  for (const evaluation of evaluations) {
    if (!expected.has(evaluation.requirementId)) continue;
    const previous = byId.get(evaluation.requirementId);
    if (!previous || restrictiveness[evaluation.verdict] > restrictiveness[previous.verdict]) {
      byId.set(evaluation.requirementId, evaluation);
    }
  }
  return {
    evaluaciones: expectedIds.flatMap((id) => {
      const evaluation = byId.get(id);
      return evaluation ? [evaluation] : [];
    }),
    missingIds: expectedIds.filter((id) => !byId.has(id)),
  };
}
