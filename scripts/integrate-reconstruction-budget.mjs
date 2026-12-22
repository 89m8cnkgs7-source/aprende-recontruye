// Run from repository root: node scripts/integrate-reconstruction-budget.mjs
// Refuse to write unless every expected anchor matches exactly once.
import { readFileSync, writeFileSync } from "node:fs";
const file = "src/lib/reconstruct.server.ts";
const raw = readFileSync(file, "utf8");
const crlf = raw.includes("\r\n");
let source = raw.replace(/\r\n/g, "\n");
const original = source;
function replaceOnce(before, after) {
  const count = source.split(before).length - 1;
  if (count !== 1)
    throw new Error(`Expected one occurrence, found ${count}: ${before.slice(0, 80)}`);
  source = source.replace(before, after);
}
replaceOnce(
  'import { evaluateExplanation } from "./semantic-gate";',
  'import { evaluateExplanation } from "./semantic-gate";\nimport { createReconstructionBudget, logReconstructionStage, type ReconstructionStage } from "./reconstruction-budget";',
);
replaceOnce(
  "  systemInstructions: string = INSTRUCTIONS,\n): Promise<{ text: string; refusal: string }> {",
  "  systemInstructions: string = INSTRUCTIONS,\n  budget?: ReturnType<typeof createReconstructionBudget>,\n  stage?: ReconstructionStage,\n): Promise<{ text: string; refusal: string }> {",
);
replaceOnce(
  "  const controller = new AbortController();\n\n  const timeout = setTimeout(\n    () => controller.abort(),\n    QUALITY_LIMITS.openRouterTimeoutMs,\n  );",
  '  const started = Date.now();\n  const controller = new AbortController();\n  const timeoutMs = budget ? budget.timeoutMs(QUALITY_LIMITS.openRouterTimeoutMs) : QUALITY_LIMITS.openRouterTimeoutMs;\n  let outcome: "ok" | "error" | "timeout" = "error";\n  const timeout = setTimeout(() => controller.abort(), timeoutMs);',
);
replaceOnce(
  "    return { text, refusal };\n  } catch (error) {\n    if (controller.signal.aborted) {",
  '    outcome = "ok";\n    return { text, refusal };\n  } catch (error) {\n    if (controller.signal.aborted) {\n      outcome = "timeout";',
);
replaceOnce(
  "  } finally {\n    clearTimeout(timeout);\n  }\n}\n\nfunction parseJson",
  "  } finally {\n    clearTimeout(timeout);\n    if (stage) logReconstructionStage(stage, outcome, Date.now() - started);\n  }\n}\n\nfunction parseJson",
);
replaceOnce(
  "async function generateArcPlan(\n  content: string,\n): Promise<ComprehensionPlan | null> {",
  "async function generateArcPlan(\n  content: string,\n  budget: ReturnType<typeof createReconstructionBudget>,\n): Promise<ComprehensionPlan | null> {",
);
replaceOnce(
  "    ARC_PLAN_RESPONSE_FORMAT,\n    ARC_PLAN_INSTRUCTIONS,\n  );",
  '    ARC_PLAN_RESPONSE_FORMAT,\n    ARC_PLAN_INSTRUCTIONS,\n    budget,\n    "arc",\n  );',
);
replaceOnce(
  "const semanticJudge: SemanticJudge = async (\n  plan,\n  result,\n): Promise<SemanticReview> => {",
  "const makeSemanticJudge = (budget: ReturnType<typeof createReconstructionBudget>): SemanticJudge => async (\n  plan,\n  result,\n): Promise<SemanticReview> => {",
);
replaceOnce(
  "    SEMANTIC_JUDGE_RESPONSE_FORMAT,\n    instructions,\n  );",
  '    SEMANTIC_JUDGE_RESPONSE_FORMAT,\n    instructions,\n    budget,\n    "judge",\n  );',
);
replaceOnce(
  "  const content = truncated\n    ? trimmed.slice(0, MAX_SOURCE_CHARS)\n    : trimmed;\n\n  try {",
  "  const content = truncated\n    ? trimmed.slice(0, MAX_SOURCE_CHARS)\n    : trimmed;\n  const budget = createReconstructionBudget();\n\n  try {",
);
replaceOnce(
  "      plan = await generateArcPlan(content);",
  "      plan = await generateArcPlan(content, budget);",
);
replaceOnce(
  "      await completeWithOpenRouter(generationInput);",
  '      await completeWithOpenRouter(generationInput, RESPONSE_FORMAT, INSTRUCTIONS, budget, "generation");',
);
replaceOnce(
  "            semanticJudge,\n          );",
  "            makeSemanticJudge(budget),\n          );",
);
replaceOnce(
  '            buildCorrectionInstruction(blocking),\n          ]\n            .filter(Boolean)\n            .join("\\n\\n"),\n        );',
  '            buildCorrectionInstruction(blocking),\n          ]\n            .filter(Boolean)\n            .join("\\n\\n"),\n          RESPONSE_FORMAT, INSTRUCTIONS, budget, "correction",\n        );',
);
replaceOnce(
  "    if (error instanceof OpenRouterError) {",
  '    if (error instanceof Error && error.message === "RECONSTRUCTION_DEADLINE_EXCEEDED") {\n      return { ok: false, error: "La reconstrucción superó el límite total de 180 segundos." };\n    }\n\n    if (error instanceof OpenRouterError) {',
);
if (source === original) throw new Error("No changes generated");
writeFileSync(file, crlf ? source.replace(/\n/g, "\r\n") : source, "utf8");
console.log("Integrated budget and stage telemetry into", file);
