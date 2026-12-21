import { describe, expect, it, vi } from "vitest";
import { createReconstructionBudget, logReconstructionStage } from "@/lib/reconstruction-budget";

describe("reconstruction budget", () => {
  it("caps each call by the total remaining time", () => {
    let now = 1_000;
    const budget = createReconstructionBudget(5_000, () => now);
    expect(budget.timeoutMs(90_000)).toBe(5_000);
    now = 4_500;
    expect(budget.timeoutMs(90_000)).toBe(1_500);
    now = 6_000;
    expect(() => budget.timeoutMs(90_000)).toThrow("RECONSTRUCTION_DEADLINE_EXCEEDED");
  });

  it("records only stage, outcome and duration", () => {
    const spy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    try {
      logReconstructionStage("judge", "timeout", 123.6);
      expect(spy).toHaveBeenCalledWith("APRENDE_STAGE", {
        stage: "judge",
        outcome: "timeout",
        elapsedMs: 124,
      });
    } finally {
      spy.mockRestore();
    }
  });
});
