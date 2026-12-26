import { readFileSync, writeFileSync } from "node:fs";

const path = "src/lib/reconstruct.server.ts";
const original = readFileSync(path, "utf8");
const eol = original.includes("\r\n") ? "\r\n" : "\n";
const changes = [
  {
    pattern: /const SEMANTIC_GATE_ENABLED = true;/g,
    replacement: `const ARC_ENABLED = true;${eol}const SEMANTIC_GATE_ENABLED = false;`,
  },
  {
    pattern: /if \(SEMANTIC_GATE_ENABLED\) \{(\r?\n\s*plan = await generateArcPlan)/g,
    replacement: "if (ARC_ENABLED) {$1",
  },
  {
    pattern: /if \(plan && !blocking\.length\) \{/g,
    replacement: "if (SEMANTIC_GATE_ENABLED && plan && !blocking.length) {",
  },
];
let updated = original;
for (const { pattern, replacement } of changes) {
  const matches = [...updated.matchAll(pattern)];
  if (matches.length !== 1) throw new Error(`Cambio no seguro: ${pattern}`);
  updated = updated.replace(pattern, replacement);
}
writeFileSync(path, updated);
console.log("ARC conservado; juez externo desactivado. Validar pruebas antes de integrar.");
