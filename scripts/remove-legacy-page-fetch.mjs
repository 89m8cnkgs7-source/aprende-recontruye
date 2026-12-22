// Run from repository root. Transactional: no write unless all guards pass.
import { readFileSync, writeFileSync } from "node:fs";
const path = "src/lib/reconstruct.server.ts";
const raw = readFileSync(path, "utf8");
const crlf = raw.includes("\r\n");
let source = raw.replace(/\r\n/g, "\n");
const start = source.indexOf("const MAX_PAGE_BYTES = 2_000_000;");
const end = source.indexOf("const OUTPUT_ADAPTER = `APRENDE OUTPUT PROTOCOL V1.1");
if (
  start < 0 ||
  end <= start ||
  source.indexOf("const MAX_PAGE_BYTES = 2_000_000;", start + 1) !== -1 ||
  source.indexOf("const OUTPUT_ADAPTER = `APRENDE OUTPUT PROTOCOL V1.1", end + 1) !== -1
) {
  throw new Error("Legacy fetch boundaries not unique; no changes written");
}
const removed = source.slice(start, end);
for (const token of [
  "export async function fetchPageText(",
  "async function readCapped(",
  "function htmlToText(",
]) {
  if (!removed.includes(token)) throw new Error("Expected legacy function missing: " + token);
}
const importToken = "  checkPublicUrl,\n";
if (source.split(importToken).length !== 2)
  throw new Error("Expected exactly one checkPublicUrl import");
source = source.slice(0, start) + source.slice(end);
source = source.replace(importToken, "");
if (source.includes("fetchPageText") || source.includes("checkPublicUrl"))
  throw new Error("Legacy references remain; no changes written");
writeFileSync(path, crlf ? source.replace(/\n/g, "\r\n") : source, "utf8");
console.log("Removed obsolete unrestricted page fetcher from", path);
