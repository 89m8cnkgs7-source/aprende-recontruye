export const RECONSTRUCTION_BUDGET_MS = 180_000;

export type ReconstructionStage = "arc" | "generation" | "judge" | "correction";
export type StageOutcome = "ok" | "error" | "timeout";

export function createReconstructionBudget(
  totalMs = RECONSTRUCTION_BUDGET_MS,
  now: () => number = Date.now,
) {
  const deadline = now() + totalMs;
  return {
    remainingMs(): number {
      return Math.max(0, deadline - now());
    },
    timeoutMs(perCallMs: number): number {
      const remaining = this.remainingMs();
      if (remaining <= 0) throw new Error("RECONSTRUCTION_DEADLINE_EXCEEDED");
      return Math.min(perCallMs, remaining);
    },
  };
}

/** Never log prompts, responses, URLs, keys, or user-provided content. */
export function logReconstructionStage(
  stage: ReconstructionStage,
  outcome: StageOutcome,
  elapsedMs: number,
): void {
  console.info("APRENDE_STAGE", {
    stage,
    outcome,
    elapsedMs: Math.max(0, Math.round(elapsedMs)),
  });
}
