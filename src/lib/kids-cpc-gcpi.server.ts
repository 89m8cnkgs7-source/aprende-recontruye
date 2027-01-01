import { z } from "zod";
import { KIDS_CPC_GCPI_PROMPT } from "./kids-cpc-gcpi.prompt";
import { MAX_SOURCE_CHARS, reconstructionSchema, type ReconstructResult } from "./reconstruct.shared";

const blockSchema = z.object({ contenido: z.string().min(1), nombre: z.string().optional(), pausa: z.string().optional(), enfasis: z.array(z.object({ texto: z.string(), peso: z.string().optional() })).optional() });
const outputSchema = z.object({ titulo: z.string().min(1), bloques: z.array(blockSchema).min(1).max(24) });
const apiSchema = z.object({ choices: z.array(z.object({ finish_reason: z.string().nullable().optional(), message: z.object({ content: z.string().nullable().optional() }) })).min(1) });

export function validateKidsCpcGcpi(value: unknown): { ok: boolean; issues: string[] } {
  const parsed = outputSchema.safeParse(value);
  if (!parsed.success) return { ok: false, issues: ["Formato o contenido incompleto"] };
  const issues: string[] = [];
  for (const block of parsed.data.bloques) {
    if (block.contenido.length > 8000) {
      issues.push("Bloque demasiado largo");
    }
    for (const emphasis of block.enfasis ?? []) {
      if (!emphasis.texto.trim() || !block.contenido.includes(emphasis.texto)) {
        issues.push("Énfasis inexistente en el contenido");
      }
    }
  }
  return { ok: !issues.length, issues };
}

function parseExplanation(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try { return JSON.parse(cleaned) as unknown; } catch { /* tolerate code fences */ }
  const start = cleaned.indexOf("{"); const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(cleaned.slice(start, end + 1)) as unknown; } catch { return null; }
}

function normalizeExplanation(value: unknown) {
  const parsed = outputSchema.safeParse(value);
  if (!parsed.success) return null;
  const compatible = reconstructionSchema.safeParse({
    titulo: parsed.data.titulo,
    bloques: parsed.data.bloques.map((block) => ({
      nombre: block.nombre ?? "", tipo: "texto", contenido: block.contenido,
      pausa: block.pausa === "parrafo" || block.pausa === "unidad" || block.pausa === "seccion" ? block.pausa : "ninguna",
      enfasis: (block.enfasis ?? []).filter((e) => e.texto.trim() && block.contenido.includes(e.texto)).map((e) => ({ texto: e.texto, peso: e.peso === "bold" || e.peso === "medium" ? e.peso : "semibold" })),
    })),
  });
  return compatible.success ? compatible.data : null;
}

// Log only bounded error classifications, never request headers, API keys, prompts or response bodies.
function safeFailure(error: unknown): { name: string; message: string; causeName: string; causeMessage: string } {
  const item = error instanceof Error ? error : null;
  const cause = item?.cause instanceof Error ? item.cause : null;
  const classify = (message: string): string => {
    const value = message.toLowerCase();
    if (value.includes("fetch failed")) return "fetch failed";
    if (value.includes("network")) return "network failure";
    if (value.includes("timeout") || value.includes("timed out")) return "timeout";
    if (value.includes("certificate") || value.includes("tls") || value.includes("ssl")) return "TLS/certificate failure";
    if (value.includes("dns") || value.includes("enotfound")) return "DNS resolution failure";
    if (value.includes("abort")) return "aborted";
    return "other (details withheld)";
  };
  return { name: item?.name ?? typeof error, message: classify(item?.message ?? ""), causeName: cause?.name ?? "none", causeMessage: classify(cause?.message ?? "") };
}

export async function reconstructKidsSource(source: string): Promise<ReconstructResult> {
  const content = source.trim();
  if (!content) return { ok: false, error: "Escribe una pregunta o un tema." };
  if (content.length > MAX_SOURCE_CHARS) return { ok: false, error: "El texto es demasiado largo. Divídelo en partes." };
  const key = process.env["OPENROUTER_API_KEY"];
  if (!key) return { ok: false, error: "Falta OPENROUTER_API_KEY en el servidor." };
  const configured = process.env["OPENROUTER_MODELS"]?.split(",").map((model) => model.trim()).filter(Boolean);
  const models = configured?.length ? configured : ["nvidia/nemotron-3.5-super-vl:free"];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  let stage: "request" | "response-json" | "validation" = "request";
  try {
    const response = await fetch("https://<scrubbed-url-domain>/api/v1/chat/completions", {
      method: "POST", signal: controller.signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ models, stream: false, reasoning: { enabled: false }, max_tokens: 6000, messages: [
        { role: "system", content: `${KIDS_CPC_GCPI_PROMPT}\nResponde únicamente con JSON válido: {"titulo":"...","bloques":[{"nombre":"","contenido":"...","pausa":"parrafo","enfasis":[]}]}. Cada bloque debe tener contenido legible y completo. Sin texto fuera del JSON.` },
        { role: "user", content: `Pregunta o contenido del niño:\n${content}` },
      ] }),
    });
    if (!response.ok) {
      console.error("KIDS_OPENROUTER_HTTP", { status: response.status });
      if (response.status === 401 || response.status === 403) return { ok: false, error: "La clave de OpenRouter no es válida." };
      if (response.status === 402) return { ok: false, error: "La cuenta de OpenRouter no tiene saldo." };
      if (response.status === 429) return { ok: false, error: "Se alcanzó el límite de OpenRouter." };
      if (response.status === 404) return { ok: false, error: "El modelo no está disponible. Revisa OPENROUTER_MODELS." };
      return { ok: false, error: `OpenRouter devolvió HTTP ${response.status}.` };
    }
    stage = "response-json";
    const payload: unknown = await response.json();
    stage = "validation";
    const envelope = apiSchema.safeParse(payload);
    if (!envelope.success) return { ok: false, error: "OpenRouter devolvió una respuesta inesperada." };
    const choice = envelope.data.choices[0];
    if (!choice?.message.content) {
      console.error("KIDS_EMPTY_CONTENT", { finishReason: choice?.finish_reason ?? "unknown" });
      return { ok: false, error: "El modelo no entregó texto. Prueba otro modelo en OPENROUTER_MODELS." };
    }
    const parsed = parseExplanation(choice.message.content);
    const quality = validateKidsCpcGcpi(parsed);
    if (!quality.ok) {
      console.error("KIDS_INVALID_OUTPUT", { issues: quality.issues, finishReason: choice.finish_reason });
      return { ok: false, error: "El modelo entregó una explicación incompleta o sin formato válido." };
    }
    const result = normalizeExplanation(parsed);
    if (!result) return { ok: false, error: "No se pudo mostrar la explicación." };
    return { ok: true, result, truncated: false };
  } catch (error) {
    console.error("KIDS_CPC_GCPI_DIAGNOSTIC", { stage, aborted: controller.signal.aborted, ...safeFailure(error) });
    return { ok: false, error: controller.signal.aborted ? "La generación superó los 90 segundos." : `Falló la conexión con OpenRouter (etapa: ${stage}).` };
  } finally { clearTimeout(timer); }
}

