import { readFileSync, writeFileSync } from "node:fs";

const path = "src/lib/reconstruct.server.ts";
let code = readFileSync(path, "utf8");
const changes = [
  [
    "const SEMANTIC_GATE_ENABLED = true;",
    "const ARC_ENABLED = true;\nconst SEMANTIC_GATE_ENABLED = false;",
  ],
  ["if (SEMANTIC_GATE_ENABLED) {\n    plan = await generateArcPlan", "if (ARC_ENABLED) {\n    plan = await generateArcPlan"],
  ["if (plan && !blocking.length) {", "if (SEMANTIC_GATE_ENABLED && plan && !blocking.length) {"],
];
for (const [before, after] of changes) {
  if (code.split(before).length !== 2) throw new Error(`Cambio no seguro: ${before}`);
  code = code.replace(before, after);
}
writeFileSync(path, code);
console.log("ARC conservado; juez externo no bloqueante. Ejecuta pruebas antes de integrar.");
